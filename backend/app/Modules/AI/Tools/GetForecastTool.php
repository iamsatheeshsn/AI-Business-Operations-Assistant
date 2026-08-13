<?php

namespace App\Modules\AI\Tools;

use App\Models\User;
use App\Modules\AI\Contracts\AiTool;
use App\Services\ForecastService;

class GetForecastTool implements AiTool
{
    public function __construct(private readonly ForecastService $forecasts) {}

    public function name(): string
    {
        return 'get_forecast';
    }

    public function description(): string
    {
        return 'Statistical forecasts for revenue, cash collections, and churn risk.';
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
        $query = mb_strtolower((string) ($input['query'] ?? ''));

        if (str_contains($query, 'churn')) {
            return $this->forecasts->churnRisk($user);
        }
        if (str_contains($query, 'cash')) {
            return $this->forecasts->cashForecast($user);
        }

        return [
            'revenue' => $this->forecasts->revenueForecast($user),
            'cash' => $this->forecasts->cashForecast($user),
            'churn' => $this->forecasts->churnRisk($user),
        ];
    }
}
