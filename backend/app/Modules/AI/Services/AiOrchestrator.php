<?php

namespace App\Modules\AI\Services;

use App\Core\Audit\AuditLogger;
use App\Models\AiAction;
use App\Models\AiConversation;
use App\Models\AiMessage;
use App\Models\User;
use App\Modules\AI\Contracts\AiTool;
use App\Modules\AI\Contracts\LlmProvider;
use App\Modules\AI\Tools\ToolRegistry;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AiOrchestrator
{
    public function __construct(
        private readonly AgentRouter $agentRouter,
        private readonly ToolRegistry $tools,
        private readonly LlmProvider $llm,
        private readonly AiUsageTracker $usage,
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @return array{
     *   conversation: AiConversation,
     *   user_message: AiMessage,
     *   assistant_message: AiMessage,
     *   intent: array<string,mixed>,
     *   action: ?AiAction
     * }
     */
    public function handle(User $user, string $message, ?AiConversation $conversation = null): array
    {
        if (! $user->hasPermission('ai.chat')) {
            throw ValidationException::withMessages([
                'message' => ['Missing permission: ai.chat'],
            ]);
        }

        $this->usage->ensureQuota($user);

        return DB::transaction(function () use ($user, $message, $conversation) {
            $conversation ??= AiConversation::query()->create([
                'tenant_id' => $user->tenant_id,
                'user_id' => $user->id,
                'title' => mb_substr($message, 0, 80),
                'status' => 'active',
            ]);

            if ($conversation->tenant_id !== $user->tenant_id || $conversation->user_id !== $user->id) {
                throw ValidationException::withMessages([
                    'conversation' => ['Conversation not found for this user.'],
                ]);
            }

            $userMessage = AiMessage::query()->create([
                'conversation_id' => $conversation->id,
                'role' => 'user',
                'content' => $message,
            ]);

            $intent = $this->agentRouter->route($message);
            $toolResults = [];
            $action = null;
            $citations = [];

            $deniedPermissions = [];

            foreach ($intent['tools'] as $toolName) {
                $tool = $this->tools->get($toolName);
                $denied = $this->deniedPermission($user, $tool);

                if ($denied) {
                    $deniedPermissions[] = $denied;
                    $toolResults[$toolName] = ['denied_permission' => $denied];
                    continue;
                }

                $result = $tool->execute($user, ['query' => $message]);
                $toolResults[$toolName] = $result;

                if (! empty($result['citations'])) {
                    $citations = array_merge($citations, $result['citations']);
                }
                if (! empty($result['rag']['citations'])) {
                    $citations = array_merge($citations, $result['rag']['citations']);
                }

                AiMessage::query()->create([
                    'conversation_id' => $conversation->id,
                    'role' => 'tool',
                    'content' => json_encode($result),
                    'meta' => ['tool' => $tool->name(), 'agents' => $intent['agents']],
                ]);

                if ($tool->isWrite() && ! $action) {
                    $action = AiAction::query()->create([
                        'tenant_id' => $user->tenant_id,
                        'user_id' => $user->id,
                        'conversation_id' => $conversation->id,
                        'action_type' => $tool->name(),
                        'permission' => $tool->permission() ?? 'ai.actions.approve',
                        'payload' => $result,
                        'status' => AiAction::STATUS_AWAITING_APPROVAL,
                    ]);

                    $this->audit->log('ai.action.planned', $user, $action, [
                        'action_type' => $action->action_type,
                    ]);
                }
            }

            $successfulResults = collect($toolResults)
                ->reject(fn ($result) => is_array($result) && isset($result['denied_permission']));

            if ($intent['tools'] && $successfulResults->isEmpty()) {
                $needed = implode('|', array_values(array_unique($deniedPermissions)));

                return $this->deny(
                    $user,
                    $conversation,
                    $userMessage,
                    $intent,
                    "I can't run that request because you lack permission: {$needed}."
                );
            }

            $primaryResult = $successfulResults->get($intent['tool'] ?? '')
                ?? $successfulResults->first();

            $llm = $this->llm->chat([
                ['role' => 'user', 'content' => $message],
            ], [
                'intent' => $intent['intent'],
                'tool_result' => $primaryResult,
                'tool_results' => $toolResults,
                'agents' => $intent['agents'],
            ]);

            $assistantMessage = AiMessage::query()->create([
                'conversation_id' => $conversation->id,
                'role' => 'assistant',
                'content' => $llm['content'],
                'meta' => [
                    'intent' => $intent,
                    'tool' => $intent['tool'],
                    'tools' => $intent['tools'],
                    'agents' => $intent['agents'],
                    'action_id' => $action?->id,
                    'model' => $llm['model'],
                    'citations' => $citations,
                ],
            ]);

            $this->usage->record(
                $user,
                'chat',
                $intent['intent'],
                $llm,
                $conversation->id,
                ['tools' => $intent['tools'], 'agents' => $intent['agents']]
            );

            return [
                'conversation' => $conversation->fresh(),
                'user_message' => $userMessage,
                'assistant_message' => $assistantMessage->fresh(),
                'intent' => $intent,
                'action' => $action?->fresh(),
            ];
        });
    }

    private function deniedPermission(User $user, AiTool $tool): ?string
    {
        return match ($tool->name()) {
            'get_overdue_invoices', 'get_cash_position', 'get_forecast' => $user->hasPermission('finance.invoices.view')
                ? null
                : 'finance.invoices.view',
            'get_sales_summary' => (
                $user->hasPermission('crm.customers.view')
                || $user->hasPermission('finance.invoices.view')
            ) ? null : 'crm.customers.view',
            'get_business_brief' => (
                $user->hasPermission('finance.invoices.view')
                || $user->hasPermission('crm.customers.view')
            ) ? null : 'finance.invoices.view|crm.customers.view',
            'send_whatsapp_reminder' => ! $user->hasPermission('finance.invoices.view')
                ? 'finance.invoices.view'
                : (! $user->hasPermission('ai.actions.approve') ? 'ai.actions.approve' : null),
            'search_documents', 'get_hr_brief', 'get_inventory_alerts', 'get_project_risks' => $user->hasPermission('ai.chat')
                ? null
                : 'ai.chat',
            default => ($tool->permission() && ! $user->hasPermission($tool->permission()))
                ? $tool->permission()
                : null,
        };
    }

    /**
     * @param  array<string, mixed>  $intent
     * @return array{
     *   conversation: AiConversation,
     *   user_message: AiMessage,
     *   assistant_message: AiMessage,
     *   intent: array<string,mixed>,
     *   action: null
     * }
     */
    private function deny(
        User $user,
        AiConversation $conversation,
        AiMessage $userMessage,
        array $intent,
        string $content,
    ): array {
        $assistantMessage = AiMessage::query()->create([
            'conversation_id' => $conversation->id,
            'role' => 'assistant',
            'content' => $content,
            'meta' => ['intent' => $intent, 'denied' => true],
        ]);

        $this->usage->record($user, 'chat', $intent['intent'], [
            'model' => 'guardrail',
            'input_tokens' => 0,
            'output_tokens' => 0,
            'cost' => 0,
        ], $conversation->id, ['denied' => true]);

        return [
            'conversation' => $conversation->fresh(),
            'user_message' => $userMessage,
            'assistant_message' => $assistantMessage,
            'intent' => $intent,
            'action' => null,
        ];
    }
}
