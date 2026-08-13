<?php

namespace App\Http\Controllers\Api\Admin;

use App\Core\Audit\AuditLogger;
use App\Http\Controllers\Controller;
use App\Http\Resources\TenantResource;
use App\Models\Subscription;
use App\Models\SubscriptionPlan;
use App\Models\Tenant;
use App\Models\User;
use App\Services\TenantProvisioner;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class TenantAdminController extends Controller
{
    public function index(): JsonResponse
    {
        $tenants = Tenant::query()
            ->with(['subscription.plan'])
            ->withCount('users')
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'data' => TenantResource::collection($tenants),
        ]);
    }

    public function show(Tenant $tenant): JsonResponse
    {
        $tenant->load(['subscription.plan.features'])->loadCount('users');

        return response()->json([
            'tenant' => (new TenantResource($tenant))->resolve(),
        ]);
    }

    public function store(Request $request, TenantProvisioner $provisioner, AuditLogger $audit): JsonResponse
    {
        $data = $request->validate([
            'company_name' => ['required', 'string', 'max:255'],
            'owner_name' => ['required', 'string', 'max:255'],
            'owner_email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'owner_password' => ['required', Password::defaults()],
            'timezone' => ['nullable', 'string', 'max:64'],
            'default_currency' => ['nullable', 'string', 'size:3'],
            'locale' => ['nullable', 'string', 'max:10'],
            'status' => ['nullable', Rule::in([Tenant::STATUS_ACTIVE, Tenant::STATUS_SUSPENDED, Tenant::STATUS_INACTIVE])],
            'plan_code' => ['nullable', 'string', Rule::exists('subscription_plans', 'code')],
            'subscription_status' => ['nullable', Rule::in([
                Subscription::STATUS_TRIALING,
                Subscription::STATUS_ACTIVE,
                Subscription::STATUS_PAST_DUE,
                Subscription::STATUS_CANCELED,
            ])],
            'trial_days' => ['nullable', 'integer', 'min:0', 'max:365'],
        ]);

        $result = $provisioner->provision($data);

        $audit->log('platform.tenant.created', $request->user(), $result['tenant'], [
            'owner_email' => $result['owner']->email,
            'plan_id' => $result['subscription']->plan_id,
        ], $request);

        $result['tenant']->load(['subscription.plan'])->loadCount('users');

        return response()->json([
            'tenant' => (new TenantResource($result['tenant']))->resolve(),
            'owner' => [
                'id' => $result['owner']->id,
                'name' => $result['owner']->name,
                'email' => $result['owner']->email,
            ],
        ], 201);
    }

    public function update(Request $request, Tenant $tenant, AuditLogger $audit): JsonResponse
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'timezone' => ['sometimes', 'string', 'max:64'],
            'default_currency' => ['sometimes', 'string', 'size:3'],
            'locale' => ['sometimes', 'string', 'max:10'],
            'status' => ['sometimes', Rule::in([Tenant::STATUS_ACTIVE, Tenant::STATUS_SUSPENDED, Tenant::STATUS_INACTIVE])],
        ]);

        if (isset($data['default_currency'])) {
            $data['default_currency'] = strtoupper($data['default_currency']);
        }

        $tenant->update($data);

        $audit->log('platform.tenant.updated', $request->user(), $tenant, $data, $request);

        $tenant->load(['subscription.plan'])->loadCount('users');

        return response()->json([
            'tenant' => (new TenantResource($tenant))->resolve(),
        ]);
    }

    public function destroy(Request $request, Tenant $tenant, AuditLogger $audit): JsonResponse
    {
        $tenantId = $tenant->id;
        $tenantName = $tenant->name;

        DB::transaction(function () use ($tenant) {
            User::query()->where('tenant_id', $tenant->id)->each(function (User $user) {
                $user->tokens()->delete();
                $user->roles()->detach();
                $user->delete();
            });

            $tenant->delete();
        });

        $audit->log('platform.tenant.deleted', $request->user(), null, [
            'tenant_id' => $tenantId,
            'name' => $tenantName,
        ], $request);

        return response()->json(['message' => 'Tenant deleted.']);
    }

    public function suspend(Request $request, Tenant $tenant, AuditLogger $audit): JsonResponse
    {
        $tenant->update(['status' => Tenant::STATUS_SUSPENDED]);
        $audit->log('platform.tenant.suspended', $request->user(), $tenant, [], $request);
        $tenant->load(['subscription.plan'])->loadCount('users');

        return response()->json([
            'tenant' => (new TenantResource($tenant))->resolve(),
        ]);
    }

    public function activate(Request $request, Tenant $tenant, AuditLogger $audit): JsonResponse
    {
        $tenant->update(['status' => Tenant::STATUS_ACTIVE]);
        $audit->log('platform.tenant.activated', $request->user(), $tenant, [], $request);
        $tenant->load(['subscription.plan'])->loadCount('users');

        return response()->json([
            'tenant' => (new TenantResource($tenant))->resolve(),
        ]);
    }

    public function updateSubscription(Request $request, Tenant $tenant, AuditLogger $audit): JsonResponse
    {
        $data = $request->validate([
            'plan_code' => ['sometimes', 'string', Rule::exists('subscription_plans', 'code')],
            'status' => ['sometimes', Rule::in([
                Subscription::STATUS_TRIALING,
                Subscription::STATUS_ACTIVE,
                Subscription::STATUS_PAST_DUE,
                Subscription::STATUS_CANCELED,
            ])],
            'trial_ends_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date'],
            'reset_ai_usage' => ['sometimes', 'boolean'],
        ]);

        $subscription = $tenant->subscription;

        if (! $subscription) {
            $planCode = $data['plan_code'] ?? 'starter';
            $plan = SubscriptionPlan::query()->where('code', $planCode)->firstOrFail();
            $subscription = Subscription::query()->create([
                'tenant_id' => $tenant->id,
                'plan_id' => $plan->id,
                'status' => $data['status'] ?? Subscription::STATUS_ACTIVE,
                'starts_at' => now(),
                'trial_ends_at' => $data['trial_ends_at'] ?? null,
                'ends_at' => $data['ends_at'] ?? null,
                'ai_requests_used' => 0,
            ]);
        } else {
            if (isset($data['plan_code'])) {
                $plan = SubscriptionPlan::query()->where('code', $data['plan_code'])->firstOrFail();
                $subscription->plan_id = $plan->id;
            }
            if (isset($data['status'])) {
                $subscription->status = $data['status'];
            }
            if (array_key_exists('trial_ends_at', $data)) {
                $subscription->trial_ends_at = $data['trial_ends_at'];
            }
            if (array_key_exists('ends_at', $data)) {
                $subscription->ends_at = $data['ends_at'];
            }
            if (! empty($data['reset_ai_usage'])) {
                $subscription->ai_requests_used = 0;
            }
            $subscription->save();
        }

        $audit->log('platform.subscription.updated', $request->user(), $tenant, $data, $request);

        $tenant->load(['subscription.plan'])->loadCount('users');

        return response()->json([
            'tenant' => (new TenantResource($tenant))->resolve(),
        ]);
    }
}
