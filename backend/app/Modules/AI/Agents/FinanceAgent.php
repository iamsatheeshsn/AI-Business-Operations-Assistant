<?php

namespace App\Modules\AI\Agents;

class FinanceAgent extends BaseKeywordAgent
{
    public function name(): string
    {
        return 'finance';
    }

    public function label(): string
    {
        return 'Finance Agent';
    }

    public function tools(): array
    {
        return ['get_overdue_invoices', 'get_cash_position', 'get_forecast'];
    }

    protected function keywords(): array
    {
        return [
            'invoice', 'overdue', 'receivable', 'cash', 'finance', 'payment',
            'outstanding', 'afford', 'profit', 'forecast', 'expense',
        ];
    }
}
