<?php

namespace App\Modules\AI\Tools;

use App\Models\Invoice;
use App\Models\Payment;
use App\Models\User;
use App\Modules\AI\Contracts\AiTool;

class GetCashPositionTool implements AiTool
{
    public function name(): string
    {
        return 'get_cash_position';
    }

    public function description(): string
    {
        return 'Cash-ish position from collected payments vs open receivables.';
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
        $tenantId = (int) $user->tenant_id;
        $collected = (float) Payment::query()->where('tenant_id', $tenantId)->sum('amount');
        $receivables = (float) Invoice::query()
            ->where('tenant_id', $tenantId)
            ->where('balance_due', '>', 0)
            ->sum('balance_due');

        return [
            'currency' => 'AED',
            'collected_total' => round($collected, 2),
            'open_receivables' => round($receivables, 2),
            'net_position_proxy' => round($collected - $receivables, 2),
            'note' => 'Proxy cash view from payments and receivables (no bank ledger yet).',
        ];
    }
}
