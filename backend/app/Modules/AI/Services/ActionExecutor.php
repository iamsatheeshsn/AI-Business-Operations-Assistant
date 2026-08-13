<?php

namespace App\Modules\AI\Services;

use App\Core\Audit\AuditLogger;
use App\Models\AiAction;
use App\Models\AiActionApproval;
use App\Models\User;
use App\Modules\AI\Contracts\WhatsAppSender;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ActionExecutor
{
    public function __construct(
        private readonly WhatsAppSender $whatsapp,
        private readonly AuditLogger $audit,
    ) {}

    public function approve(AiAction $action, User $approver, ?string $note = null): AiAction
    {
        if ($action->status !== AiAction::STATUS_AWAITING_APPROVAL) {
            throw ValidationException::withMessages([
                'action' => ['Only actions awaiting approval can be approved.'],
            ]);
        }

        if (! $approver->hasPermission($action->permission) && ! $approver->hasPermission('ai.actions.approve')) {
            throw ValidationException::withMessages([
                'action' => ['You do not have permission to approve this action.'],
            ]);
        }

        return DB::transaction(function () use ($action, $approver, $note) {
            $action->update(['status' => AiAction::STATUS_APPROVED]);

            AiActionApproval::query()->create([
                'action_id' => $action->id,
                'decided_by' => $approver->id,
                'decision' => 'approved',
                'note' => $note,
                'decided_at' => now(),
            ]);

            $this->audit->log('ai.action.approved', $approver, $action, [
                'action_type' => $action->action_type,
            ]);

            return $this->execute($action->fresh());
        });
    }

    public function reject(AiAction $action, User $approver, ?string $note = null): AiAction
    {
        if ($action->status !== AiAction::STATUS_AWAITING_APPROVAL) {
            throw ValidationException::withMessages([
                'action' => ['Only actions awaiting approval can be rejected.'],
            ]);
        }

        return DB::transaction(function () use ($action, $approver, $note) {
            $action->update([
                'status' => AiAction::STATUS_REJECTED,
                'error' => $note,
            ]);

            AiActionApproval::query()->create([
                'action_id' => $action->id,
                'decided_by' => $approver->id,
                'decision' => 'rejected',
                'note' => $note,
                'decided_at' => now(),
            ]);

            $this->audit->log('ai.action.rejected', $approver, $action, [
                'action_type' => $action->action_type,
            ]);

            return $action->fresh('approval');
        });
    }

    public function execute(AiAction $action): AiAction
    {
        if (! in_array($action->status, [AiAction::STATUS_APPROVED, AiAction::STATUS_EXECUTING], true)) {
            throw ValidationException::withMessages([
                'action' => ['Action is not approved for execution.'],
            ]);
        }

        $action->update(['status' => AiAction::STATUS_EXECUTING]);

        try {
            $result = match ($action->action_type) {
                'send_whatsapp_reminder' => $this->whatsapp->sendReminders(
                    $action->payload['recipients'] ?? [],
                    $action->payload['message_preview'] ?? 'Your invoice {{invoice}} is overdue.'
                ),
                default => throw new \RuntimeException('Unsupported action type.'),
            };

            $action->update([
                'status' => AiAction::STATUS_COMPLETED,
                'executed_at' => now(),
                'result' => $result,
                'error' => null,
            ]);

            $this->audit->log('ai.action.completed', $action->user, $action, [
                'action_type' => $action->action_type,
                'sent' => $result['sent'] ?? null,
            ]);
        } catch (\Throwable $e) {
            $action->update([
                'status' => AiAction::STATUS_FAILED,
                'error' => $e->getMessage(),
            ]);

            $this->audit->log('ai.action.failed', $action->user, $action, [
                'error' => $e->getMessage(),
            ]);
        }

        return $action->fresh(['approval']);
    }
}
