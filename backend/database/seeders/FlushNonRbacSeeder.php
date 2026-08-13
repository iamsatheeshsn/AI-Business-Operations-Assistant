<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Truncates application data while preserving the global RBAC permission catalog.
 * Tenant roles are rebuilt during provisioning (roles are tenant-scoped).
 */
class FlushNonRbacSeeder extends Seeder
{
    public function run(): void
    {
        Schema::disableForeignKeyConstraints();

        $tables = [
            'personal_access_tokens',
            'password_reset_tokens',
            'sessions',
            'audit_logs',
            'automation_runs',
            'automation_steps',
            'automations',
            'forecast_snapshots',
            'ai_action_approvals',
            'ai_actions',
            'ai_messages',
            'ai_usage_logs',
            'ai_conversations',
            'document_chunks',
            'documents',
            'payments',
            'invoice_items',
            'invoices',
            'customers',
            'project_tasks',
            'projects',
            'inventory_items',
            'user_role',
            'role_permission',
            'roles',
            'subscriptions',
            'plan_features',
            'subscription_plans',
            'users',
            'tenants',
        ];

        foreach ($tables as $table) {
            if (Schema::hasTable($table)) {
                DB::table($table)->truncate();
            }
        }

        Schema::enableForeignKeyConstraints();
    }
}
