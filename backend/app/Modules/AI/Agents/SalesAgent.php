<?php

namespace App\Modules\AI\Agents;

class SalesAgent extends BaseKeywordAgent
{
    public function name(): string
    {
        return 'sales';
    }

    public function label(): string
    {
        return 'Sales Agent';
    }

    public function tools(): array
    {
        return ['get_sales_summary', 'get_business_brief'];
    }

    protected function keywords(): array
    {
        return ['sales', 'revenue', 'customer', 'top customer', 'deal', 'order', 'sold', 'selling'];
    }
}
