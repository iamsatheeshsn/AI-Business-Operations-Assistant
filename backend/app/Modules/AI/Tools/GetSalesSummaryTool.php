<?php

namespace App\Modules\AI\Tools;

use App\Models\Customer;
use App\Models\Invoice;
use App\Models\User;
use App\Modules\AI\Contracts\AiTool;

class GetSalesSummaryTool implements AiTool
{
    public function name(): string
    {
        return 'get_sales_summary';
    }

    public function description(): string
    {
        return 'Sales summary from invoices/customers for the current tenant.';
    }

    public function permission(): ?string
    {
        return 'crm.customers.view';
    }

    public function isWrite(): bool
    {
        return false;
    }

    public function execute(User $user, array $input = []): array
    {
        $tenantId = (int) $user->tenant_id;
        $canFinance = $user->hasPermission('finance.invoices.view');

        $customers = Customer::query()->where('tenant_id', $tenantId)->count();

        $monthInvoices = Invoice::query()
            ->where('tenant_id', $tenantId)
            ->whereBetween('issue_date', [now()->startOfMonth()->toDateString(), now()->toDateString()]);

        $monthTotal = $canFinance ? (float) (clone $monthInvoices)->sum('total') : null;
        $monthCount = $canFinance ? (clone $monthInvoices)->count() : null;

        $topCustomers = $canFinance
            ? Invoice::query()
                ->selectRaw('customer_id, SUM(total) as revenue')
                ->where('tenant_id', $tenantId)
                ->groupBy('customer_id')
                ->orderByDesc('revenue')
                ->with('customer')
                ->limit(5)
                ->get()
                ->map(fn ($row) => [
                    'customer' => $row->customer?->name,
                    'revenue' => round((float) $row->revenue, 2),
                ])->all()
            : [];

        return [
            'currency' => 'AED',
            'customers_total' => $customers,
            'invoices_this_month' => $monthCount,
            'revenue_this_month' => $monthTotal,
            'top_customers' => $topCustomers,
        ];
    }
}
