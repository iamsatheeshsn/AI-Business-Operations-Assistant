<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\ForecastService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ForecastController extends Controller
{
    public function revenue(Request $request, ForecastService $forecasts): JsonResponse
    {
        return response()->json([
            'forecast' => $forecasts->revenueForecast($request->user()),
        ]);
    }

    public function cash(Request $request, ForecastService $forecasts): JsonResponse
    {
        return response()->json([
            'forecast' => $forecasts->cashForecast($request->user()),
        ]);
    }

    public function churn(Request $request, ForecastService $forecasts): JsonResponse
    {
        return response()->json([
            'forecast' => $forecasts->churnRisk($request->user()),
        ]);
    }

    public function overview(Request $request, ForecastService $forecasts): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'revenue' => $forecasts->revenueForecast($user),
            'cash' => $forecasts->cashForecast($user),
            'churn' => $forecasts->churnRisk($user),
        ]);
    }
}
