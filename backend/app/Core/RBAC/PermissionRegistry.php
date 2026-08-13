<?php

namespace App\Core\RBAC;

class PermissionRegistry
{
    /**
     * @return array<int, array{name: string, slug: string, group_name: string}>
     */
    public static function all(): array
    {
        return [
            ['name' => 'View tenant', 'slug' => 'tenant.view', 'group_name' => 'tenant'],
            ['name' => 'Update tenant', 'slug' => 'tenant.update', 'group_name' => 'tenant'],

            ['name' => 'View users', 'slug' => 'users.view', 'group_name' => 'users'],
            ['name' => 'Create users', 'slug' => 'users.create', 'group_name' => 'users'],
            ['name' => 'Update users', 'slug' => 'users.update', 'group_name' => 'users'],
            ['name' => 'Assign roles', 'slug' => 'users.assign_roles', 'group_name' => 'users'],

            ['name' => 'View billing', 'slug' => 'billing.view', 'group_name' => 'billing'],
            ['name' => 'Manage billing', 'slug' => 'billing.manage', 'group_name' => 'billing'],

            ['name' => 'View customers', 'slug' => 'crm.customers.view', 'group_name' => 'crm'],
            ['name' => 'Manage customers', 'slug' => 'crm.customers.manage', 'group_name' => 'crm'],

            ['name' => 'View invoices', 'slug' => 'finance.invoices.view', 'group_name' => 'finance'],
            ['name' => 'Manage invoices', 'slug' => 'finance.invoices.manage', 'group_name' => 'finance'],
            ['name' => 'Manage payments', 'slug' => 'finance.payments.manage', 'group_name' => 'finance'],

            ['name' => 'Use AI chat', 'slug' => 'ai.chat', 'group_name' => 'ai'],
            ['name' => 'Approve AI actions', 'slug' => 'ai.actions.approve', 'group_name' => 'ai'],
            ['name' => 'Manage AI documents', 'slug' => 'ai.documents.manage', 'group_name' => 'ai'],

            ['name' => 'View tenants (platform)', 'slug' => 'platform.tenants.view', 'group_name' => 'platform'],
            ['name' => 'Manage tenants (platform)', 'slug' => 'platform.tenants.manage', 'group_name' => 'platform'],
            ['name' => 'Manage plans (platform)', 'slug' => 'platform.plans.manage', 'group_name' => 'platform'],
            ['name' => 'Manage subscriptions (platform)', 'slug' => 'platform.subscriptions.manage', 'group_name' => 'platform'],
            ['name' => 'Manage tenant RBAC (platform)', 'slug' => 'platform.rbac.manage', 'group_name' => 'platform'],
        ];
    }

    /**
     * @return array<string, array<int, string>>
     */
    public static function rolePermissionMap(): array
    {
        $tenantAll = collect(self::all())
            ->reject(fn (array $p) => str_starts_with($p['slug'], 'platform.'))
            ->pluck('slug')
            ->all();

        return [
            'owner' => $tenantAll,
            'business_admin' => [
                'tenant.view', 'tenant.update',
                'users.view', 'users.create', 'users.update', 'users.assign_roles',
                'billing.view',
                'crm.customers.view', 'crm.customers.manage',
                'finance.invoices.view', 'finance.invoices.manage', 'finance.payments.manage',
                'ai.chat', 'ai.actions.approve', 'ai.documents.manage',
            ],
            'finance_manager' => [
                'tenant.view',
                'crm.customers.view',
                'finance.invoices.view', 'finance.invoices.manage', 'finance.payments.manage',
                'ai.chat', 'ai.actions.approve',
            ],
            'viewer' => [
                'tenant.view',
                'crm.customers.view',
                'finance.invoices.view',
                'ai.chat',
            ],
        ];
    }
}
