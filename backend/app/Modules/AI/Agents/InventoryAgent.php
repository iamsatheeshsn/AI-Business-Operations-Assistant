<?php

namespace App\Modules\AI\Agents;

class InventoryAgent extends BaseKeywordAgent
{
    public function name(): string
    {
        return 'inventory';
    }

    public function label(): string
    {
        return 'Inventory Agent';
    }

    public function tools(): array
    {
        return ['get_inventory_alerts'];
    }

    protected function keywords(): array
    {
        return ['inventory', 'stock', 'sku', 'warehouse', 'reorder', 'low stock', 'out of stock'];
    }
}
