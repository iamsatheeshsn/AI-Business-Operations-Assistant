<?php

namespace Tests\Feature;

use App\Models\Subscription;
use App\Models\SubscriptionPlan;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PlatformAdminManageTest extends TestCase
{
    use RefreshDatabase;

    private function platformToken(): string
    {
        $this->seed();
        $admin = User::query()->where('email', 'superadmin@aiboa.local')->firstOrFail();

        return $admin->createToken('api')->plainTextToken;
    }

    public function test_platform_admin_can_create_and_suspend_tenant(): void
    {
        $token = $this->platformToken();

        $created = $this->withToken($token)
            ->postJson('/api/admin/tenants', [
                'company_name' => 'Admin Created Co',
                'owner_name' => 'New Owner',
                'owner_email' => 'owner@admin-created.test',
                'owner_password' => 'password',
                'plan_code' => 'professional',
                'subscription_status' => Subscription::STATUS_ACTIVE,
                'trial_days' => 0,
            ])
            ->assertCreated()
            ->assertJsonPath('tenant.name', 'Admin Created Co')
            ->assertJsonPath('tenant.subscription.plan.code', 'professional');

        $tenantId = $created->json('tenant.id');

        $this->withToken($token)
            ->postJson('/api/admin/tenants/'.$tenantId.'/suspend')
            ->assertOk()
            ->assertJsonPath('tenant.status', Tenant::STATUS_SUSPENDED);

        $this->withToken($token)
            ->postJson('/api/admin/tenants/'.$tenantId.'/activate')
            ->assertOk()
            ->assertJsonPath('tenant.status', Tenant::STATUS_ACTIVE);
    }

    public function test_platform_admin_can_change_tenant_plan(): void
    {
        $token = $this->platformToken();
        $tenant = Tenant::query()->where('slug', 'demo-trading-llc')->firstOrFail();

        $this->withToken($token)
            ->patchJson('/api/admin/tenants/'.$tenant->id.'/subscription', [
                'plan_code' => 'enterprise',
                'status' => Subscription::STATUS_ACTIVE,
                'reset_ai_usage' => true,
            ])
            ->assertOk()
            ->assertJsonPath('tenant.subscription.plan.code', 'enterprise')
            ->assertJsonPath('tenant.subscription.status', Subscription::STATUS_ACTIVE);
    }

    public function test_platform_admin_can_manage_plans(): void
    {
        $token = $this->platformToken();

        $created = $this->withToken($token)
            ->postJson('/api/admin/plans', [
                'code' => 'growth',
                'name' => 'Growth',
                'max_users' => 40,
                'ai_requests_monthly' => 75000,
                'price_monthly' => 799,
                'currency' => 'AED',
                'features' => [
                    ['key' => 'crm', 'enabled' => true],
                    ['key' => 'ai_chat', 'enabled' => true],
                ],
            ])
            ->assertCreated()
            ->assertJsonPath('plan.code', 'growth');

        $planId = $created->json('plan.id');

        $this->withToken($token)
            ->patchJson('/api/admin/plans/'.$planId, [
                'name' => 'Growth Plus',
                'is_active' => false,
            ])
            ->assertOk()
            ->assertJsonPath('plan.name', 'Growth Plus')
            ->assertJsonPath('plan.is_active', false);

        $this->withToken($token)
            ->deleteJson('/api/admin/plans/'.$planId)
            ->assertOk();

        $this->assertDatabaseMissing('subscription_plans', ['id' => $planId]);
    }

    public function test_platform_admin_can_manage_tenant_rbac(): void
    {
        $token = $this->platformToken();
        $tenant = Tenant::query()->where('slug', 'demo-trading-llc')->firstOrFail();
        $viewer = User::query()->where('email', 'viewer@demo.local')->firstOrFail();

        $overview = $this->withToken($token)
            ->getJson('/api/admin/tenants/'.$tenant->id.'/rbac')
            ->assertOk();

        $roleId = collect($overview->json('roles'))->firstWhere('slug', 'viewer')['id'] ?? null;
        $this->assertNotNull($roleId);

        $this->withToken($token)
            ->putJson('/api/admin/tenants/'.$tenant->id.'/roles/'.$roleId.'/permissions', [
                'permission_slugs' => ['tenant.view', 'crm.customers.view', 'ai.chat'],
            ])
            ->assertOk()
            ->assertJsonPath('role.slug', 'viewer');

        $this->withToken($token)
            ->putJson('/api/admin/tenants/'.$tenant->id.'/users/'.$viewer->id.'/roles', [
                'role_slugs' => ['finance_manager'],
            ])
            ->assertOk()
            ->assertJsonPath('user.roles.0', 'finance_manager');
    }

    public function test_cannot_delete_plan_with_subscriptions(): void
    {
        $token = $this->platformToken();
        $plan = SubscriptionPlan::query()->where('code', 'starter')->firstOrFail();

        $this->withToken($token)
            ->deleteJson('/api/admin/plans/'.$plan->id)
            ->assertStatus(422);
    }
}
