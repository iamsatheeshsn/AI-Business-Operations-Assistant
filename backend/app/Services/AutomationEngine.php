<?php

namespace App\Services;

use App\Core\Audit\AuditLogger;
use App\Core\Tenant\TenantContext;
use App\Models\AiAction;
use App\Models\Automation;
use App\Models\AutomationRun;
use App\Models\Invoice;
use App\Models\User;
use App\Modules\AI\Contracts\WhatsAppSender;
use App\Modules\AI\Tools\SendWhatsappReminderTool;
use Illuminate\Support\Facades\Log;

class AutomationEngine
{
    public function __construct(
        private readonly TenantContext $tenantContext,
        private readonly SendWhatsappReminderTool $whatsappPlanner,
        private readonly WhatsAppSender $whatsapp,
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @return array<int, AutomationRun>
     */
    public function runDueAutomations(): array
    {
        $runs = [];
        $automations = Automation::withoutGlobalScopes()
            ->with('steps')
            ->where('is_active', true)
            ->get();

        foreach ($automations as $automation) {
            $run = $this->evaluateAndRun($automation);
            if ($run) {
                $runs[] = $run;
            }
        }

        return $runs;
    }

    public function evaluateAndRun(Automation $automation): ?AutomationRun
    {
        $this->tenantContext->set($automation->tenant);

        try {
            $context = $this->buildTriggerContext($automation);
            if (! ($context['matched'] ?? false)) {
                return null;
            }

            $run = AutomationRun::query()->create([
                'tenant_id' => $automation->tenant_id,
                'automation_id' => $automation->id,
                'status' => AutomationRun::STATUS_RUNNING,
                'context' => $context,
                'started_at' => now(),
            ]);

            $stepResults = [];
            foreach ($automation->steps as $step) {
                $stepResults[] = $this->executeStep($automation, $step->step_type, $step->config ?? [], $context);
            }

            $run->update([
                'status' => AutomationRun::STATUS_COMPLETED,
                'result' => ['steps' => $stepResults],
                'finished_at' => now(),
            ]);

            $automation->update(['last_run_at' => now()]);

            return $run->fresh();
        } catch (\Throwable $e) {
            Log::error('automation.failed', [
                'automation_id' => $automation->id,
                'error' => $e->getMessage(),
            ]);

            return AutomationRun::query()->create([
                'tenant_id' => $automation->tenant_id,
                'automation_id' => $automation->id,
                'status' => AutomationRun::STATUS_FAILED,
                'error' => $e->getMessage(),
                'started_at' => now(),
                'finished_at' => now(),
            ]);
        } finally {
            $this->tenantContext->clear();
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function buildTriggerContext(Automation $automation): array
    {
        return match ($automation->trigger_type) {
            'invoice_overdue' => $this->invoiceOverdueContext($automation),
            'manual' => ['matched' => true, 'reason' => 'manual'],
            default => ['matched' => false],
        };
    }

    /**
     * @return array<string, mixed>
     */
    private function invoiceOverdueContext(Automation $automation): array
    {
        $minDays = (int) ($automation->trigger_config['min_days_overdue'] ?? 1);
        $cutoff = now()->subDays($minDays)->toDateString();

        $overdue = Invoice::query()
            ->with('customer')
            ->where('tenant_id', $automation->tenant_id)
            ->where('balance_due', '>', 0)
            ->whereDate('due_date', '<=', $cutoff)
            ->get();

        return [
            'matched' => $overdue->isNotEmpty(),
            'trigger' => 'invoice_overdue',
            'count' => $overdue->count(),
            'total_outstanding' => round((float) $overdue->sum('balance_due'), 2),
            'invoice_ids' => $overdue->pluck('id')->all(),
        ];
    }

    /**
     * @param  array<string, mixed>  $config
     * @param  array<string, mixed>  $context
     * @return array<string, mixed>
     */
    private function executeStep(Automation $automation, string $type, array $config, array &$context): array
    {
        return match ($type) {
            'delay' => [
                'type' => 'delay',
                'days' => (int) ($config['days'] ?? 0),
                'status' => 'recorded',
                'note' => 'Delay acknowledged for workflow history (scheduler cadence enforces wait).',
            ],
            'condition' => $this->evaluateCondition($config, $context),
            'action' => $this->executeAction($automation, $config, $context),
            default => ['type' => $type, 'status' => 'skipped', 'reason' => 'unknown_step'],
        };
    }

    /**
     * @param  array<string, mixed>  $config
     * @param  array<string, mixed>  $context
     * @return array<string, mixed>
     */
    private function evaluateCondition(array $config, array $context): array
    {
        $field = $config['field'] ?? 'count';
        $op = $config['op'] ?? 'gte';
        $value = $config['value'] ?? 1;
        $actual = $context[$field] ?? 0;

        $pass = match ($op) {
            'gte' => $actual >= $value,
            'gt' => $actual > $value,
            'eq' => $actual == $value,
            default => false,
        };

        $context['condition_passed'] = $pass;

        return [
            'type' => 'condition',
            'field' => $field,
            'op' => $op,
            'expected' => $value,
            'actual' => $actual,
            'passed' => $pass,
        ];
    }

    /**
     * @param  array<string, mixed>  $config
     * @param  array<string, mixed>  $context
     * @return array<string, mixed>
     */
    private function executeAction(Automation $automation, array $config, array $context): array
    {
        if (($context['condition_passed'] ?? true) === false) {
            return ['type' => 'action', 'status' => 'skipped', 'reason' => 'condition_failed'];
        }

        $action = $config['action'] ?? null;

        return match ($action) {
            'plan_whatsapp_reminder' => $this->planWhatsapp($automation, $config),
            'send_whatsapp_stub' => $this->sendWhatsappStub($automation, $config),
            'notify_log' => [
                'type' => 'action',
                'action' => 'notify_log',
                'status' => 'completed',
                'message' => $config['message'] ?? 'Automation notification',
            ],
            default => ['type' => 'action', 'status' => 'skipped', 'reason' => 'unknown_action'],
        };
    }

    /**
     * @param  array<string, mixed>  $config
     * @return array<string, mixed>
     */
    private function planWhatsapp(Automation $automation, array $config): array
    {
        $owner = User::query()
            ->where('tenant_id', $automation->tenant_id)
            ->orderBy('id')
            ->first();

        if (! $owner) {
            return ['type' => 'action', 'status' => 'failed', 'reason' => 'no_tenant_user'];
        }

        $plan = $this->whatsappPlanner->execute($owner, []);

        $requireApproval = (bool) ($config['require_approval'] ?? true);

        if ($requireApproval) {
            $action = AiAction::query()->create([
                'tenant_id' => $automation->tenant_id,
                'user_id' => $owner->id,
                'conversation_id' => null,
                'action_type' => 'send_whatsapp_reminder',
                'permission' => 'ai.actions.approve',
                'payload' => array_merge($plan, ['source' => 'automation', 'automation_id' => $automation->id]),
                'status' => AiAction::STATUS_AWAITING_APPROVAL,
            ]);

            $this->audit->log('automation.whatsapp.planned', $owner, $action, [
                'automation_id' => $automation->id,
            ]);

            return [
                'type' => 'action',
                'action' => 'plan_whatsapp_reminder',
                'status' => 'awaiting_approval',
                'ai_action_id' => $action->id,
                'recipients' => $plan['recipient_count'] ?? 0,
            ];
        }

        $result = $this->whatsapp->sendReminders(
            $plan['recipients'] ?? [],
            $plan['message_preview'] ?? 'Your invoice {{invoice}} is overdue.'
        );

        return [
            'type' => 'action',
            'action' => 'send_whatsapp_stub',
            'status' => 'completed',
            'result' => $result,
        ];
    }

    /**
     * @param  array<string, mixed>  $config
     * @return array<string, mixed>
     */
    private function sendWhatsappStub(Automation $automation, array $config): array
    {
        return $this->planWhatsapp($automation, array_merge($config, ['require_approval' => false]));
    }
}
