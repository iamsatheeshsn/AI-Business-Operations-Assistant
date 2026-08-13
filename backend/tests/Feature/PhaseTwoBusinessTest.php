<?php

namespace Tests\Feature;

use App\Core\Tenant\TenantContext;
use App\Models\Customer;
use App\Models\Invoice;
use App\Services\InvoiceService;
use App\Services\TenantProvisioner;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PhaseTwoBusinessTest extends TestCase
{
    use RefreshDatabase;

    public function test_customers_and_invoices_are_tenant_isolated(): void
    {
        $this->seed();

        /** @var TenantProvisioner $provisioner */
        $provisioner = app(TenantProvisioner::class);
        $tenantA = $provisioner->register('A Co', 'Owner A', 'owner-a@test.local', 'password');
        $tenantB = $provisioner->register('B Co', 'Owner B', 'owner-b@test.local', 'password');

        app(TenantContext::class)->set($tenantA['tenant']);
        $customerA = Customer::query()->create([
            'tenant_id' => $tenantA['tenant']->id,
            'name' => 'Customer A',
            'email' => 'a@customer.test',
            'status' => 'active',
        ]);
        app(TenantContext::class)->clear();

        app(TenantContext::class)->set($tenantB['tenant']);
        Customer::query()->create([
            'tenant_id' => $tenantB['tenant']->id,
            'name' => 'Customer B',
            'email' => 'b@customer.test',
            'status' => 'active',
        ]);
        app(TenantContext::class)->clear();

        $tokenA = $tenantA['owner']->createToken('api')->plainTextToken;

        $this->withToken($tokenA)
            ->getJson('/api/customers')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.email', 'a@customer.test');

        $this->withToken($tokenA)
            ->getJson('/api/customers/'.$customerA->id)
            ->assertOk();

        $foreignId = Customer::withoutGlobalScopes()->where('email', 'b@customer.test')->value('id');

        $this->withToken($tokenA)
            ->getJson('/api/customers/'.$foreignId)
            ->assertNotFound();
    }

    public function test_overdue_summary_and_payment_flow(): void
    {
        $this->seed();

        /** @var TenantProvisioner $provisioner */
        $provisioner = app(TenantProvisioner::class);
        $result = $provisioner->register('Finance Co', 'Fin Owner', 'fin@test.local', 'password');
        $token = $result['owner']->createToken('api')->plainTextToken;

        app(TenantContext::class)->set($result['tenant']);

        $customer = Customer::query()->create([
            'tenant_id' => $result['tenant']->id,
            'name' => 'Overdue Customer',
            'email' => 'overdue@test.local',
            'status' => 'active',
        ]);

        /** @var InvoiceService $invoiceService */
        $invoiceService = app(InvoiceService::class);
        $invoice = $invoiceService->create($result['tenant']->id, [
            'customer_id' => $customer->id,
            'number' => 'INV-TEST-1',
            'status' => Invoice::STATUS_SENT,
            'currency' => 'AED',
            'issue_date' => now()->subDays(40)->toDateString(),
            'due_date' => now()->subDays(20)->toDateString(),
            'items' => [
                ['description' => 'Service', 'quantity' => 1, 'unit_price' => 1000, 'tax_rate' => 5],
            ],
        ]);

        app(TenantContext::class)->clear();

        $this->withToken($token)
            ->getJson('/api/invoices/overdue')
            ->assertOk()
            ->assertJsonPath('count', 1)
            ->assertJsonPath('currency', 'AED');

        $this->withToken($token)
            ->postJson('/api/invoices/'.$invoice->id.'/payments', [
                'amount' => 500,
                'paid_at' => now()->toDateString(),
                'method' => 'bank_transfer',
            ])
            ->assertCreated()
            ->assertJsonPath('invoice.status', 'overdue')
            ->assertJsonPath('invoice.amount_paid', '500.00');
    }

    public function test_demo_seed_creates_aed_business_data(): void
    {
        $this->seed();

        $this->assertTrue(Customer::withoutGlobalScopes()->where('company_name', 'ABC Trading LLC')->exists());
        $this->assertGreaterThanOrEqual(4, Invoice::withoutGlobalScopes()->count());
        $this->assertTrue(
            Invoice::withoutGlobalScopes()
                ->where('number', 'INV-2026-0004')
                ->where('balance_due', '>', 0)
                ->exists()
        );
    }
}
