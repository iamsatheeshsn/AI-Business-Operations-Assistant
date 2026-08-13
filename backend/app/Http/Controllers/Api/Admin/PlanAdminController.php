<?php

namespace App\Http\Controllers\Api\Admin;

use App\Core\Audit\AuditLogger;
use App\Http\Controllers\Controller;
use App\Http\Resources\SubscriptionPlanResource;
use App\Models\SubscriptionPlan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class PlanAdminController extends Controller
{
    public function index(): JsonResponse
    {
        $plans = SubscriptionPlan::query()
            ->with('features')
            ->withCount('subscriptions')
            ->orderBy('price_monthly')
            ->orderBy('name')
            ->get();

        return response()->json([
            'data' => $plans->map(fn (SubscriptionPlan $plan) => $this->serialize($plan)),
        ]);
    }

    public function store(Request $request, AuditLogger $audit): JsonResponse
    {
        $data = $this->validated($request);

        $plan = DB::transaction(function () use ($data) {
            $features = $data['features'] ?? [];
            unset($data['features']);

            $plan = SubscriptionPlan::query()->create($data);
            $this->syncFeatures($plan, $features);

            return $plan->load('features')->loadCount('subscriptions');
        });

        $audit->log('platform.plan.created', $request->user(), null, [
            'plan_id' => $plan->id,
            'code' => $plan->code,
        ], $request);

        return response()->json(['plan' => $this->serialize($plan)], 201);
    }

    public function update(Request $request, SubscriptionPlan $plan, AuditLogger $audit): JsonResponse
    {
        $data = $this->validated($request, $plan);

        $plan = DB::transaction(function () use ($plan, $data) {
            $features = $data['features'] ?? null;
            unset($data['features']);

            $plan->update($data);
            if (is_array($features)) {
                $this->syncFeatures($plan, $features);
            }

            return $plan->fresh(['features'])->loadCount('subscriptions');
        });

        $audit->log('platform.plan.updated', $request->user(), null, [
            'plan_id' => $plan->id,
            'code' => $plan->code,
        ], $request);

        return response()->json(['plan' => $this->serialize($plan)]);
    }

    public function destroy(Request $request, SubscriptionPlan $plan, AuditLogger $audit): JsonResponse
    {
        if ($plan->subscriptions()->exists()) {
            return response()->json([
                'message' => 'Plan has active subscriptions. Deactivate it instead of deleting.',
            ], 422);
        }

        $code = $plan->code;
        $plan->features()->delete();
        $plan->delete();

        $audit->log('platform.plan.deleted', $request->user(), null, [
            'code' => $code,
        ], $request);

        return response()->json(['message' => 'Plan deleted.']);
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request, ?SubscriptionPlan $plan = null): array
    {
        $codeRule = Rule::unique('subscription_plans', 'code');
        if ($plan) {
            $codeRule = $codeRule->ignore($plan->id);
        }

        $data = $request->validate([
            'code' => [$plan ? 'sometimes' : 'required', 'string', 'max:64', 'alpha_dash', $codeRule],
            'name' => [$plan ? 'sometimes' : 'required', 'string', 'max:255'],
            'max_users' => [$plan ? 'sometimes' : 'required', 'integer', 'min:1', 'max:100000'],
            'ai_requests_monthly' => [$plan ? 'sometimes' : 'required', 'integer', 'min:0', 'max:100000000'],
            'price_monthly' => [$plan ? 'sometimes' : 'required', 'numeric', 'min:0'],
            'currency' => [$plan ? 'sometimes' : 'required', 'string', 'size:3'],
            'is_active' => ['sometimes', 'boolean'],
            'features' => ['sometimes', 'array'],
            'features.*.key' => ['required_with:features', 'string', 'max:64'],
            'features.*.enabled' => ['required_with:features', 'boolean'],
            'features.*.limit_value' => ['nullable', 'string', 'max:64'],
        ]);

        if (isset($data['currency'])) {
            $data['currency'] = strtoupper($data['currency']);
        }
        if (isset($data['code'])) {
            $data['code'] = strtolower($data['code']);
        }
        if (! $plan && ! array_key_exists('is_active', $data)) {
            $data['is_active'] = true;
        }

        return $data;
    }

    /**
     * @param  array<int, array{key: string, enabled: bool, limit_value?: string|null}>  $features
     */
    private function syncFeatures(SubscriptionPlan $plan, array $features): void
    {
        $keep = [];
        foreach ($features as $feature) {
            $row = $plan->features()->updateOrCreate(
                ['feature_key' => $feature['key']],
                [
                    'enabled' => (bool) $feature['enabled'],
                    'limit_value' => $feature['limit_value'] ?? null,
                ]
            );
            $keep[] = $row->id;
        }

        $plan->features()->whereNotIn('id', $keep)->delete();
    }

    /**
     * @return array<string, mixed>
     */
    private function serialize(SubscriptionPlan $plan): array
    {
        $base = (new SubscriptionPlanResource($plan))->resolve();
        $base['is_active'] = (bool) $plan->is_active;
        $base['subscriptions_count'] = $plan->subscriptions_count ?? $plan->subscriptions()->count();

        return $base;
    }
}
