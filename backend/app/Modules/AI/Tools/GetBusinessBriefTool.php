<?php

namespace App\Modules\AI\Tools;

use App\Models\Customer;
use App\Models\Invoice;
use App\Models\Payment;
use App\Models\User;
use App\Modules\AI\Contracts\AiTool;
use App\Services\InvoiceService;

class GetBusinessBriefTool implements AiTool
{
    public function __construct(private readonly InvoiceService $invoices) {}

    public function name(): string
    {
        return 'get_business_brief';
    }

    public function description(): string
    {
        return 'Composite daily business brief across customers and finance.';
    }

    public function permission(): ?string
    {
        return null; // composite checks handled inside
    }

    public function isWrite(): bool
    {
        return false;
    }

    public function execute(User $user, array $input = []): array
    {
        $tenantId = (int) $user->tenant_id;
        $canFinance = $user->hasPermission('finance.invoices.view');
        $canCrm = $user->hasPermission('crm.customers.view');

        $customersTotal = $canCrm
            ? Customer::query()->where('tenant_id', $tenantId)->count()
            : null;

        $overdue = $canFinance
            ? $this->invoices->overdueSummary($tenantId)
            : ['count' => null, 'total_outstanding' => null, 'currency' => 'AED'];

        $openInvoices = $canFinance
            ? Invoice::query()->where('tenant_id', $tenantId)->open()->count()
            : null;

        $paymentsTotal = $canFinance
            ? (float) Payment::query()->where('tenant_id', $tenantId)->sum('amount')
            : null;

        $invoicesThisMonth = $canFinance
            ? Invoice::query()
                ->where('tenant_id', $tenantId)
                ->whereBetween('issue_date', [now()->startOfMonth()->toDateString(), now()->toDateString()])
                ->count()
            : null;

        $insights = [];
        $actions = [];

        if ($canFinance && ($overdue['count'] ?? 0) > 0) {
            $insights[] = sprintf(
                '%d invoices are overdue totaling AED %s.',
                $overdue['count'],
                number_format((float) $overdue['total_outstanding'], 2)
            );
            $actions[] = 'Follow up with high-value overdue customers.';
            $actions[] = 'Review receivables aging buckets.';
        } elseif ($canFinance) {
            $insights[] = 'No overdue invoices right now.';
        }

        if ($canCrm && $customersTotal === 0) {
            $insights[] = 'No customers in CRM yet.';
            $actions[] = 'Add customers to unlock finance workflows.';
        }

        if ($canFinance && ($invoicesThisMonth ?? 0) === 0) {
            $insights[] = 'No invoices issued this month yet.';
        }

        if (! $insights) {
            $insights[] = 'Limited permissions — showing only allowed metrics.';
        }

        return [
            'currency' => 'AED',
            'customers_total' => $customersTotal,
            'open_invoices' => $openInvoices,
            'overdue_count' => $overdue['count'],
            'outstanding_total' => $overdue['total_outstanding'],
            'payments_total' => $paymentsTotal,
            'invoices_this_month' => $invoicesThisMonth,
            'insights' => $insights,
            'recommended_actions' => $actions ?: ['Ask about overdue invoices or create a finance invoice.'],
            'permissions_applied' => [
                'crm.customers.view' => $canCrm,
                'finance.invoices.view' => $canFinance,
            ],
        ];
    }
}
