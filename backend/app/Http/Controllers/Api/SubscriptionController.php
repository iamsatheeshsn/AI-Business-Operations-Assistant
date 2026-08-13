<?php

namespace App\Http\Controllers\Api;

use App\Core\Tenant\TenantContext;
use App\Http\Controllers\Controller;
use App\Http\Resources\SubscriptionPlanResource;
use App\Http\Resources\SubscriptionResource;
use App\Models\SubscriptionPlan;
use Illuminate\Http\JsonResponse;

class SubscriptionController extends Controller
{
    public function current(TenantContext $tenantContext): JsonResponse
    {
        $tenant = $tenantContext->ensure();
        $subscription = $tenant->subscription()->with('plan.features')->first();

        if (! $subscription) {
            return response()->json(['message' => 'No subscription found.'], 404);
        }

        return response()->json([
            'subscription' => new SubscriptionResource($subscription),
        ]);
    }

    public function plans(): JsonResponse
    {
        $plans = SubscriptionPlan::query()
            ->where('is_active', true)
            ->with('features')
            ->orderBy('price_monthly')
            ->get();

        return response()->json([
            'data' => SubscriptionPlanResource::collection($plans),
        ]);
    }
}
