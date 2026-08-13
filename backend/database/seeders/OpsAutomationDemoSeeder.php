<?php

namespace Database\Seeders;

use App\Core\Tenant\TenantContext;
use App\Models\Automation;
use App\Models\InventoryItem;
use App\Models\Project;
use App\Models\ProjectTask;
use App\Models\User;
use Illuminate\Database\Seeder;

class OpsAutomationDemoSeeder extends Seeder
{
    public function run(TenantContext $tenantContext): void
    {
        $owner = User::query()->where('email', 'owner@demo.local')->first();
        if (! $owner?->tenant) {
            return;
        }

        $tenant = $owner->tenant;
        $tenantContext->set($tenant);

        if (! InventoryItem::query()->where('tenant_id', $tenant->id)->exists()) {
            foreach ([
                ['sku' => 'SKU-100', 'name' => 'Shipping cartons', 'qty_on_hand' => 8, 'reorder_level' => 20],
                ['sku' => 'SKU-220', 'name' => 'Thermal labels', 'qty_on_hand' => 120, 'reorder_level' => 50],
                ['sku' => 'SKU-330', 'name' => 'Packing tape', 'qty_on_hand' => 3, 'reorder_level' => 15],
            ] as $item) {
                InventoryItem::query()->create([
                    ...$item,
                    'tenant_id' => $tenant->id,
                    'status' => 'active',
                ]);
            }
        }

        if (! Project::query()->where('tenant_id', $tenant->id)->exists()) {
            $projectA = Project::query()->create([
                'tenant_id' => $tenant->id,
                'name' => 'Project A — Marina rollout',
                'status' => 'active',
                'start_date' => now()->subDays(40)->toDateString(),
                'due_date' => now()->subDays(5)->toDateString(),
                'budget' => 100000,
                'spent' => 108000,
                'schedule_delay_days' => 12,
            ]);
            ProjectTask::query()->create([
                'tenant_id' => $tenant->id,
                'project_id' => $projectA->id,
                'title' => 'Procurement pending',
                'status' => 'blocked',
                'due_date' => now()->subDays(2)->toDateString(),
            ]);

            $projectB = Project::query()->create([
                'tenant_id' => $tenant->id,
                'name' => 'Project B — Warehouse fit-out',
                'status' => 'active',
                'start_date' => now()->subDays(20)->toDateString(),
                'due_date' => now()->addDays(15)->toDateString(),
                'budget' => 75000,
                'spent' => 42000,
                'schedule_delay_days' => 4,
            ]);
            ProjectTask::query()->create([
                'tenant_id' => $tenant->id,
                'project_id' => $projectB->id,
                'title' => 'Vendor onboarding',
                'status' => 'open',
                'due_date' => now()->addDays(3)->toDateString(),
            ]);

            Project::query()->create([
                'tenant_id' => $tenant->id,
                'name' => 'Project C — Support playbooks',
                'status' => 'active',
                'start_date' => now()->subDays(10)->toDateString(),
                'due_date' => now()->addDays(30)->toDateString(),
                'budget' => 25000,
                'spent' => 9000,
                'schedule_delay_days' => 0,
            ]);
        }

        if (! Automation::query()->where('tenant_id', $tenant->id)->exists()) {
            $automation = Automation::query()->create([
                'tenant_id' => $tenant->id,
                'name' => 'Overdue invoice WhatsApp follow-up',
                'trigger_type' => 'invoice_overdue',
                'trigger_config' => ['min_days_overdue' => 1],
                'is_active' => true,
            ]);

            $automation->steps()->createMany([
                [
                    'position' => 1,
                    'step_type' => 'delay',
                    'config' => ['days' => 3],
                ],
                [
                    'position' => 2,
                    'step_type' => 'condition',
                    'config' => ['field' => 'count', 'op' => 'gte', 'value' => 1],
                ],
                [
                    'position' => 3,
                    'step_type' => 'action',
                    'config' => [
                        'action' => 'plan_whatsapp_reminder',
                        'require_approval' => true,
                    ],
                ],
                [
                    'position' => 4,
                    'step_type' => 'action',
                    'config' => [
                        'action' => 'notify_log',
                        'message' => 'Notify Finance Manager: overdue reminders awaiting approval.',
                    ],
                ],
            ]);
        }

        $tenantContext->clear();
    }
}
