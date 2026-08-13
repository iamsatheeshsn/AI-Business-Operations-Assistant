<?php

namespace App\Modules\AI\Tools;

use App\Models\InventoryItem;
use App\Models\User;
use App\Modules\AI\Contracts\AiTool;

class GetInventoryAlertsTool implements AiTool
{
    public function name(): string
    {
        return 'get_inventory_alerts';
    }

    public function description(): string
    {
        return 'Low-stock inventory alerts for the tenant.';
    }

    public function permission(): ?string
    {
        return 'ai.chat';
    }

    public function isWrite(): bool
    {
        return false;
    }

    public function execute(User $user, array $input = []): array
    {
        $items = InventoryItem::query()
            ->where('tenant_id', $user->tenant_id)
            ->orderBy('name')
            ->get();

        $low = $items->filter->isLowStock()->values();

        return [
            'items_total' => $items->count(),
            'low_stock_count' => $low->count(),
            'low_stock' => $low->map(fn (InventoryItem $item) => [
                'sku' => $item->sku,
                'name' => $item->name,
                'qty_on_hand' => $item->qty_on_hand,
                'reorder_level' => $item->reorder_level,
            ])->all(),
        ];
    }
}
