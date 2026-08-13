<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\TenantProvisioner;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PhaseOneAuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_register_creates_tenant_owner_and_trial_subscription(): void
    {
        $this->seed();

        $response = $this->postJson('/api/register', [
            'company_name' => 'Oasis Retail',
            'name' => 'Aisha Owner',
            'email' => 'aisha@oasis.test',
            'password' => 'password',
            'password_confirmation' => 'password',
        ]);

        $response->assertCreated()
            ->assertJsonPath('user.email', 'aisha@oasis.test')
            ->assertJsonPath('user.roles.0', 'owner')
            ->assertJsonStructure(['token', 'user' => ['tenant' => ['subscription' => ['plan']]]]);
    }

    public function test_users_are_isolated_by_tenant(): void
    {
        $this->seed();

        /** @var TenantProvisioner $provisioner */
        $provisioner = app(TenantProvisioner::class);

        $tenantA = $provisioner->register('Tenant A', 'Owner A', 'a@test.local', 'password');
        $tenantB = $provisioner->register('Tenant B', 'Owner B', 'b@test.local', 'password');

        $tokenA = $tenantA['owner']->createToken('api')->plainTextToken;

        $this->withToken($tokenA)
            ->getJson('/api/users')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.email', 'a@test.local');

        $this->withToken($tokenA)
            ->patchJson('/api/users/'.$tenantB['owner']->id, ['name' => 'Hacked'])
            ->assertNotFound();
    }

    public function test_permission_middleware_blocks_unauthorized_access(): void
    {
        $this->seed();

        /** @var TenantProvisioner $provisioner */
        $provisioner = app(TenantProvisioner::class);
        $result = $provisioner->register('Perm Co', 'Viewer User', 'viewer@test.local', 'password');

        $viewerRole = $result['tenant']->roles()->where('slug', 'viewer')->firstOrFail();
        $result['owner']->roles()->sync([$viewerRole->id]);

        $token = $result['owner']->createToken('api')->plainTextToken;

        $this->withToken($token)
            ->postJson('/api/users', [
                'name' => 'New User',
                'email' => 'new@test.local',
                'password' => 'password',
                'role_slugs' => ['viewer'],
            ])
            ->assertForbidden();
    }

    public function test_platform_admin_can_list_tenants(): void
    {
        $this->seed();

        $admin = User::query()->where('email', 'superadmin@aiboa.local')->firstOrFail();
        $token = $admin->createToken('api')->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/admin/tenants')
            ->assertOk()
            ->assertJsonStructure(['data']);
    }
}
