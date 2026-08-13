<?php

namespace App\Services;

use App\Core\RBAC\PermissionRegistry;
use App\Models\Permission;
use App\Models\Role;
use App\Models\Subscription;
use App\Models\SubscriptionPlan;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class TenantProvisioner
{
    public function register(string $companyName, string $ownerName, string $email, string $password): array
    {
        return $this->provision([
            'company_name' => $companyName,
            'owner_name' => $ownerName,
            'owner_email' => $email,
            'owner_password' => $password,
        ]);
    }

    /**
     * @param  array{
     *   company_name: string,
     *   owner_name: string,
     *   owner_email: string,
     *   owner_password: string,
     *   timezone?: string,
     *   default_currency?: string,
     *   locale?: string,
     *   status?: string,
     *   plan_code?: string,
     *   subscription_status?: string,
     *   trial_days?: int
     * }  $data
     * @return array{tenant: Tenant, owner: User, subscription: Subscription}
     */
    public function provision(array $data): array
    {
        return DB::transaction(function () use ($data) {
            $slug = $this->uniqueSlug($data['company_name']);

            $tenant = Tenant::query()->create([
                'name' => $data['company_name'],
                'slug' => $slug,
                'timezone' => $data['timezone'] ?? 'Asia/Dubai',
                'default_currency' => strtoupper($data['default_currency'] ?? 'AED'),
                'locale' => $data['locale'] ?? 'en',
                'status' => $data['status'] ?? Tenant::STATUS_ACTIVE,
            ]);

            $owner = User::query()->create([
                'tenant_id' => $tenant->id,
                'name' => $data['owner_name'],
                'email' => $data['owner_email'],
                'password' => $data['owner_password'],
                'is_platform_admin' => false,
            ]);

            $this->seedTenantRoles($tenant);
            $ownerRole = Role::query()
                ->where('tenant_id', $tenant->id)
                ->where('slug', 'owner')
                ->firstOrFail();

            $owner->roles()->sync([$ownerRole->id]);

            $planCode = $data['plan_code'] ?? 'starter';
            $plan = SubscriptionPlan::query()->where('code', $planCode)->firstOrFail();
            $trialDays = (int) ($data['trial_days'] ?? 14);
            $subscriptionStatus = $data['subscription_status']
                ?? ($trialDays > 0 ? Subscription::STATUS_TRIALING : Subscription::STATUS_ACTIVE);

            $subscription = Subscription::query()->create([
                'tenant_id' => $tenant->id,
                'plan_id' => $plan->id,
                'status' => $subscriptionStatus,
                'starts_at' => now(),
                'trial_ends_at' => $subscriptionStatus === Subscription::STATUS_TRIALING
                    ? now()->addDays(max($trialDays, 1))
                    : null,
                'ai_requests_used' => 0,
            ]);

            return compact('tenant', 'owner', 'subscription');
        });
    }

    public function seedTenantRoles(Tenant $tenant): void
    {
        $permissions = Permission::query()->pluck('id', 'slug');

        foreach (PermissionRegistry::rolePermissionMap() as $slug => $permissionSlugs) {
            $role = Role::query()->updateOrCreate(
                ['tenant_id' => $tenant->id, 'slug' => $slug],
                [
                    'name' => Str::headline($slug),
                    'guard_name' => 'sanctum',
                ]
            );

            $ids = collect($permissionSlugs)
                ->map(fn (string $permissionSlug) => $permissions[$permissionSlug] ?? null)
                ->filter()
                ->values()
                ->all();

            $role->permissions()->sync($ids);
        }
    }

    public function uniqueSlug(string $name): string
    {
        $base = Str::slug($name) ?: 'tenant';
        $slug = $base;
        $i = 1;

        while (Tenant::query()->where('slug', $slug)->exists()) {
            $slug = $base.'-'.$i;
            $i++;
        }

        return $slug;
    }
}
