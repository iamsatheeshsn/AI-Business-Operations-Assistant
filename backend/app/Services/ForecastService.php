<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\ForecastSnapshot;
use App\Models\Invoice;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Support\Carbon;

class ForecastService
{
    /**
     * @return array<string, mixed>
     */
    public function revenueForecast(User $user, int $monthsAhead = 3): array
    {
        $series = $this->monthlyInvoiceSeries((int) $user->tenant_id, 8);
        $prediction = $this->linearForecast($series, $monthsAhead);
        $explanation = $this->explainTrend('revenue', $series, $prediction);

        return $this->persist($user, 'revenue', $series, $prediction, $explanation, $monthsAhead.'m');
    }

    /**
     * @return array<string, mixed>
     */
    public function cashForecast(User $user, int $monthsAhead = 3): array
    {
        $collections = $this->monthlyPaymentSeries((int) $user->tenant_id, 8);
        $receivables = (float) Invoice::query()
            ->where('tenant_id', $user->tenant_id)
            ->where('balance_due', '>', 0)
            ->sum('balance_due');

        $prediction = $this->linearForecast($collections, $monthsAhead);
        $prediction['opening_receivables'] = round($receivables, 2);
        $prediction['expected_collections_next_period'] = $prediction['points'][0]['value'] ?? 0;

        $explanation = [
            'summary' => 'Cash forecast uses historical payment collections with a linear trend; receivables are shown as a separate drag on liquidity.',
            'drivers' => [
                'Recent collection trend slope: '.$prediction['slope'],
                'Current open receivables: AED '.number_format($receivables, 2),
            ],
            'confidence' => $prediction['confidence'],
            'caveats' => [
                'No bank balances or payables ledger yet — this is a collections proxy.',
                'Deterministic stats model; LLM only explains outputs.',
            ],
        ];

        return $this->persist($user, 'cash', $collections, $prediction, $explanation, $monthsAhead.'m');
    }

    /**
     * @return array<string, mixed>
     */
    public function churnRisk(User $user): array
    {
        $tenantId = (int) $user->tenant_id;
        $customers = Customer::query()->where('tenant_id', $tenantId)->get();

        $risks = $customers->map(function (Customer $customer) use ($tenantId) {
            $lastInvoice = Invoice::query()
                ->where('tenant_id', $tenantId)
                ->where('customer_id', $customer->id)
                ->orderByDesc('issue_date')
                ->first();

            $days = $lastInvoice?->issue_date
                ? $lastInvoice->issue_date->diffInDays(now())
                : 999;

            $invoiceCount = Invoice::query()
                ->where('tenant_id', $tenantId)
                ->where('customer_id', $customer->id)
                ->count();

            $overdueBalance = (float) Invoice::query()
                ->where('tenant_id', $tenantId)
                ->where('customer_id', $customer->id)
                ->where('balance_due', '>', 0)
                ->whereDate('due_date', '<', now()->toDateString())
                ->sum('balance_due');

            $score = 0;
            $reasons = [];
            if ($days >= 90) {
                $score += 40;
                $reasons[] = "No purchase/invoice in {$days} days";
            } elseif ($days >= 60) {
                $score += 25;
                $reasons[] = "Slowing activity ({$days} days since last invoice)";
            }
            if ($invoiceCount <= 1) {
                $score += 15;
                $reasons[] = 'Low historical order frequency';
            }
            if ($overdueBalance > 0) {
                $score += 30;
                $reasons[] = 'Unresolved overdue balance AED '.number_format($overdueBalance, 2);
            }

            $level = match (true) {
                $score >= 60 => 'HIGH',
                $score >= 30 => 'MEDIUM',
                default => 'LOW',
            };

            return [
                'customer' => $customer->name,
                'risk' => $level,
                'score' => $score,
                'days_since_last_invoice' => $days === 999 ? null : $days,
                'reasons' => $reasons ?: ['Stable recent activity'],
            ];
        })->sortByDesc('score')->values();

        $prediction = [
            'high_risk_count' => $risks->where('risk', 'HIGH')->count(),
            'medium_risk_count' => $risks->where('risk', 'MEDIUM')->count(),
            'customers' => $risks->take(10)->all(),
        ];

        $explanation = [
            'summary' => 'Churn risk is a rules/score model from recency, frequency, and overdue balances — not an LLM guess.',
            'drivers' => ['Recency of invoices', 'Order frequency', 'Overdue receivables'],
            'confidence' => 'medium',
            'caveats' => ['No support-ticket signals yet.'],
        ];

        return $this->persist($user, 'churn', [
            ['label' => 'customers_scored', 'value' => $customers->count()],
        ], $prediction, $explanation, 'now');
    }

    /**
     * @return array<int, array{label: string, value: float}>
     */
    private function monthlyInvoiceSeries(int $tenantId, int $months): array
    {
        $series = [];
        for ($i = $months - 1; $i >= 0; $i--) {
            $start = now()->startOfMonth()->subMonths($i);
            $end = (clone $start)->endOfMonth();
            $value = (float) Invoice::query()
                ->where('tenant_id', $tenantId)
                ->whereBetween('issue_date', [$start->toDateString(), $end->toDateString()])
                ->sum('total');
            $series[] = ['label' => $start->format('Y-m'), 'value' => round($value, 2)];
        }

        return $series;
    }

    /**
     * @return array<int, array{label: string, value: float}>
     */
    private function monthlyPaymentSeries(int $tenantId, int $months): array
    {
        $series = [];
        for ($i = $months - 1; $i >= 0; $i--) {
            $start = now()->startOfMonth()->subMonths($i);
            $end = (clone $start)->endOfMonth();
            $value = (float) Payment::query()
                ->where('tenant_id', $tenantId)
                ->whereBetween('paid_at', [$start->toDateString(), $end->toDateString()])
                ->sum('amount');
            $series[] = ['label' => $start->format('Y-m'), 'value' => round($value, 2)];
        }

        return $series;
    }

    /**
     * Simple least-squares linear trend.
     *
     * @param  array<int, array{label: string, value: float}>  $series
     * @return array<string, mixed>
     */
    private function linearForecast(array $series, int $ahead): array
    {
        $n = count($series);
        if ($n === 0) {
            return ['points' => [], 'slope' => 0, 'confidence' => 'low'];
        }

        $sumX = 0;
        $sumY = 0;
        $sumXY = 0;
        $sumXX = 0;

        foreach ($series as $i => $point) {
            $x = $i + 1;
            $y = (float) $point['value'];
            $sumX += $x;
            $sumY += $y;
            $sumXY += $x * $y;
            $sumXX += $x * $x;
        }

        $den = ($n * $sumXX) - ($sumX * $sumX);
        $slope = $den != 0.0 ? (($n * $sumXY) - ($sumX * $sumY)) / $den : 0.0;
        $intercept = ($sumY - ($slope * $sumX)) / $n;

        $points = [];
        for ($i = 1; $i <= $ahead; $i++) {
            $x = $n + $i;
            $label = Carbon::now()->startOfMonth()->addMonths($i)->format('Y-m');
            $points[] = [
                'label' => $label,
                'value' => round(max(0, $intercept + ($slope * $x)), 2),
            ];
        }

        $variance = 0.0;
        foreach ($series as $i => $point) {
            $fitted = $intercept + ($slope * ($i + 1));
            $variance += ($point['value'] - $fitted) ** 2;
        }
        $rmse = $n > 0 ? sqrt($variance / $n) : 0;
        $mean = $n > 0 ? $sumY / $n : 0;
        $confidence = $mean > 0 ? max(0.35, min(0.9, 1 - ($rmse / max($mean, 1)))) : 0.4;

        return [
            'points' => $points,
            'slope' => round($slope, 2),
            'intercept' => round($intercept, 2),
            'rmse' => round($rmse, 2),
            'confidence' => round($confidence, 2),
        ];
    }

    /**
     * @param  array<int, array{label: string, value: float}>  $series
     * @param  array<string, mixed>  $prediction
     * @return array<string, mixed>
     */
    private function explainTrend(string $type, array $series, array $prediction): array
    {
        $slope = (float) ($prediction['slope'] ?? 0);
        $direction = $slope > 50 ? 'upward' : ($slope < -50 ? 'downward' : 'flat');

        return [
            'summary' => ucfirst($type)." trend looks {$direction} based on a linear fit over recent months.",
            'drivers' => [
                'Slope AED/month: '.$slope,
                'Model RMSE: '.($prediction['rmse'] ?? 0),
            ],
            'confidence' => $prediction['confidence'] ?? 0.5,
            'caveats' => [
                'Statistical linear model only — not an LLM numerical forecast.',
                'Short history reduces reliability.',
            ],
        ];
    }

    /**
     * @param  array<int, array<string, mixed>>  $series
     * @param  array<string, mixed>  $prediction
     * @param  array<string, mixed>  $explanation
     * @return array<string, mixed>
     */
    private function persist(
        User $user,
        string $type,
        array $series,
        array $prediction,
        array $explanation,
        string $horizon,
    ): array {
        $snapshot = ForecastSnapshot::query()->create([
            'tenant_id' => $user->tenant_id,
            'forecast_type' => $type,
            'horizon' => $horizon,
            'series' => $series,
            'prediction' => $prediction,
            'explanation' => $explanation,
            'model' => 'linear_trend_v1',
        ]);

        return [
            'id' => $snapshot->id,
            'forecast_type' => $type,
            'horizon' => $horizon,
            'currency' => 'AED',
            'series' => $series,
            'prediction' => $prediction,
            'explanation' => $explanation,
            'model' => 'linear_trend_v1',
        ];
    }
}
