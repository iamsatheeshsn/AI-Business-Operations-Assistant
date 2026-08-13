<?php

namespace App\Modules\AI\Tools;

use App\Models\User;
use App\Modules\AI\Contracts\AiTool;
use App\Services\InvoiceService;

class GetOverdueInvoicesTool implements AiTool
{
    public function __construct(private readonly InvoiceService $invoices) {}

    public function name(): string
    {
        return 'get_overdue_invoices';
    }

    public function description(): string
    {
        return 'List overdue invoices with aging buckets for the current tenant.';
    }

    public function permission(): ?string
    {
        return 'finance.invoices.view';
    }

    public function isWrite(): bool
    {
        return false;
    }

    public function execute(User $user, array $input = []): array
    {
        $summary = $this->invoices->overdueSummary((int) $user->tenant_id);

        return [
            'count' => $summary['count'],
            'total_outstanding' => $summary['total_outstanding'],
            'currency' => $summary['currency'],
            'buckets' => $summary['buckets'],
            'invoices' => $summary['invoices']->map(fn ($invoice) => [
                'id' => $invoice->id,
                'number' => $invoice->number,
                'customer' => $invoice->customer?->name,
                'whatsapp' => $invoice->customer?->whatsapp,
                'balance_due' => (float) $invoice->balance_due,
                'due_date' => $invoice->due_date?->toDateString(),
                'aging_bucket' => $invoice->agingBucket(),
                'status' => $invoice->status,
            ])->values()->all(),
        ];
    }
}
