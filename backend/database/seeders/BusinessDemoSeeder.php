<?php

namespace Database\Seeders;

use App\Core\Tenant\TenantContext;
use App\Models\Customer;
use App\Models\Invoice;
use App\Models\User;
use App\Services\InvoiceService;
use Illuminate\Database\Seeder;

class BusinessDemoSeeder extends Seeder
{
    public function run(InvoiceService $invoices, TenantContext $tenantContext): void
    {
        $owner = User::query()->where('email', 'owner@demo.local')->first();

        if (! $owner?->tenant) {
            return;
        }

        $tenant = $owner->tenant;
        $tenantContext->set($tenant);

        if (Customer::query()->where('tenant_id', $tenant->id)->exists()) {
            $tenantContext->clear();

            return;
        }

        $customers = [
            [
                'name' => 'Layla Hassan',
                'email' => 'layla@desertbloom.ae',
                'phone' => '+971501111001',
                'whatsapp' => '+971501111001',
                'company_name' => 'Desert Bloom Trading',
            ],
            [
                'name' => 'Omar Al Falasi',
                'email' => 'omar@gulfcraft.ae',
                'phone' => '+971502222002',
                'whatsapp' => '+971502222002',
                'company_name' => 'Gulf Craft Supplies',
            ],
            [
                'name' => 'Noor Rahman',
                'email' => 'noor@marinaops.ae',
                'phone' => '+971503333003',
                'whatsapp' => '+971503333003',
                'company_name' => 'Marina Operations LLC',
            ],
            [
                'name' => 'ABC Trading LLC',
                'email' => 'accounts@abctrading.ae',
                'phone' => '+971504444004',
                'whatsapp' => '+971504444004',
                'company_name' => 'ABC Trading LLC',
            ],
        ];

        $created = [];
        foreach ($customers as $customerData) {
            $created[] = Customer::query()->create([
                ...$customerData,
                'tenant_id' => $tenant->id,
                'status' => 'active',
            ]);
        }

        // Paid invoice
        $paid = $invoices->create($tenant->id, [
            'customer_id' => $created[0]->id,
            'number' => 'INV-2026-0001',
            'status' => Invoice::STATUS_SENT,
            'currency' => 'AED',
            'issue_date' => now()->subDays(40)->toDateString(),
            'due_date' => now()->subDays(10)->toDateString(),
            'items' => [
                ['description' => 'Consulting package', 'quantity' => 1, 'unit_price' => 12000, 'tax_rate' => 5],
            ],
        ]);
        $invoices->recordPayment($paid, [
            'amount' => $paid->total,
            'paid_at' => now()->subDays(8)->toDateString(),
            'method' => 'bank_transfer',
            'reference' => 'TRX-PAID-001',
        ]);

        // Partial payment, overdue 1-30
        $partial = $invoices->create($tenant->id, [
            'customer_id' => $created[1]->id,
            'number' => 'INV-2026-0002',
            'status' => Invoice::STATUS_SENT,
            'currency' => 'AED',
            'issue_date' => now()->subDays(35)->toDateString(),
            'due_date' => now()->subDays(5)->toDateString(),
            'items' => [
                ['description' => 'Warehouse fittings', 'quantity' => 10, 'unit_price' => 850, 'tax_rate' => 5],
                ['description' => 'Installation', 'quantity' => 1, 'unit_price' => 1500, 'tax_rate' => 5],
            ],
        ]);
        $invoices->recordPayment($partial, [
            'amount' => 3000,
            'paid_at' => now()->subDays(3)->toDateString(),
            'method' => 'card',
            'reference' => 'TRX-PART-002',
        ]);

        // Fully overdue 31-60
        $invoices->create($tenant->id, [
            'customer_id' => $created[2]->id,
            'number' => 'INV-2026-0003',
            'status' => Invoice::STATUS_SENT,
            'currency' => 'AED',
            'issue_date' => now()->subDays(70)->toDateString(),
            'due_date' => now()->subDays(40)->toDateString(),
            'items' => [
                ['description' => 'Annual support retainer', 'quantity' => 1, 'unit_price' => 18000, 'tax_rate' => 5],
            ],
        ]);

        // Overdue 90+
        $invoices->create($tenant->id, [
            'customer_id' => $created[3]->id,
            'number' => 'INV-2026-0004',
            'status' => Invoice::STATUS_SENT,
            'currency' => 'AED',
            'issue_date' => now()->subDays(140)->toDateString(),
            'due_date' => now()->subDays(110)->toDateString(),
            'items' => [
                ['description' => 'Equipment supply', 'quantity' => 2, 'unit_price' => 22000, 'tax_rate' => 5],
            ],
        ]);

        // Current open invoice (not overdue)
        $invoices->create($tenant->id, [
            'customer_id' => $created[0]->id,
            'number' => 'INV-2026-0005',
            'status' => Invoice::STATUS_SENT,
            'currency' => 'AED',
            'issue_date' => now()->subDays(3)->toDateString(),
            'due_date' => now()->addDays(12)->toDateString(),
            'items' => [
                ['description' => 'Monthly operations support', 'quantity' => 1, 'unit_price' => 4500, 'tax_rate' => 5],
            ],
        ]);

        $tenantContext->clear();
    }
}
