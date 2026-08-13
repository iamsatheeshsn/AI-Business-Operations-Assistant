<?php

namespace App\Modules\AI\Tools;

use App\Models\User;
use App\Modules\AI\Contracts\AiTool;
use App\Services\InvoiceService;

/**
 * Plans a WhatsApp reminder write-action. Execution happens only after approval.
 */
class SendWhatsappReminderTool implements AiTool
{
    public function __construct(private readonly InvoiceService $invoices) {}

    public function name(): string
    {
        return 'send_whatsapp_reminder';
    }

    public function description(): string
    {
        return 'Prepare WhatsApp payment reminders for overdue customers (requires approval).';
    }

    public function permission(): ?string
    {
        return 'ai.actions.approve';
    }

    public function isWrite(): bool
    {
        return true;
    }

    public function execute(User $user, array $input = []): array
    {
        $summary = $this->invoices->overdueSummary((int) $user->tenant_id);

        $recipients = $summary['invoices']
            ->groupBy(fn ($invoice) => $invoice->customer?->whatsapp ?: ('customer-'.$invoice->customer_id))
            ->map(function ($invoices) {
                $first = $invoices->first();

                return [
                    'customer' => $first->customer?->name,
                    'whatsapp' => $first->customer?->whatsapp,
                    'invoice_numbers' => $invoices->pluck('number')->values()->all(),
                    'balance_due' => round((float) $invoices->sum('balance_due'), 2),
                ];
            })
            ->values()
            ->all();

        $messagePreview = 'Your invoice {{invoice}} is overdue. Please arrange payment at your earliest convenience.';

        return [
            'recipient_count' => count($recipients),
            'total_outstanding' => $summary['total_outstanding'],
            'currency' => $summary['currency'],
            'message_preview' => $messagePreview,
            'recipients' => $recipients,
            'requires_approval' => true,
        ];
    }
}
