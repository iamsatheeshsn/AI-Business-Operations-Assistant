<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\Tenant;
use App\Models\User;
use App\Services\TenantProvisioner;
use Illuminate\Database\Seeder;

class DemoSeeder extends Seeder
{
    public function run(TenantProvisioner $provisioner): void
    {
        User::query()->updateOrCreate(
            ['email' => 'superadmin@aiboa.local'],
            [
                'tenant_id' => null,
                'name' => 'Super Admin',
                'password' => 'password',
                'is_platform_admin' => true,
            ]
        );

        if (! User::query()->where('email', 'owner@demo.local')->exists()) {
            $provisioner->register(
                'Demo Trading LLC',
                'Demo Owner',
                'owner@demo.local',
                'password'
            );
        }

        $owner = User::query()->where('email', 'owner@demo.local')->first();
        if (! $owner?->tenant_id) {
            return;
        }

        $tenant = Tenant::query()->findOrFail($owner->tenant_id);
        $provisioner->seedTenantRoles($tenant);

        $roleUsers = [
            [
                'email' => 'admin@demo.local',
                'name' => 'Demo Business Admin',
                'role' => 'business_admin',
            ],
            [
                'email' => 'finance@demo.local',
                'name' => 'Demo Finance Manager',
                'role' => 'finance_manager',
            ],
            [
                'email' => 'viewer@demo.local',
                'name' => 'Demo Viewer',
                'role' => 'viewer',
            ],
        ];

        foreach ($roleUsers as $spec) {
            $user = User::query()->updateOrCreate(
                ['email' => $spec['email']],
                [
                    'tenant_id' => $tenant->id,
                    'name' => $spec['name'],
                    'password' => 'password',
                    'is_platform_admin' => false,
                ]
            );

            $role = Role::query()
                ->where('tenant_id', $tenant->id)
                ->where('slug', $spec['role'])
                ->firstOrFail();

            $user->roles()->sync([$role->id]);
        }
    }
}
