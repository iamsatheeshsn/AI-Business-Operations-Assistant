<?php

namespace Database\Seeders;

use App\Core\Tenant\TenantContext;
use App\Models\AiAction;
use App\Models\Automation;
use App\Models\Customer;
use App\Models\Document;
use App\Models\ForecastSnapshot;
use App\Models\InventoryItem;
use App\Models\Invoice;
use App\Models\Project;
use App\Models\ProjectTask;
use App\Models\Role;
use App\Models\User;
use App\Modules\AI\RAG\DocumentProcessor;
use App\Services\InvoiceService;
use App\Services\TenantProvisioner;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

/**
 * Seeds platform admin, 12 tenants, and a rich Demo Trading LLC workspace
 * so every list page has at least 10 realistic rows.
 */
class ApplicationDatasetSeeder extends Seeder
{
    public function run(
        TenantProvisioner $provisioner,
        InvoiceService $invoices,
        TenantContext $tenantContext,
        DocumentProcessor $processor,
    ): void {
        User::query()->create([
            'tenant_id' => null,
            'name' => 'Super Admin',
            'email' => 'superadmin@aiboa.local',
            'password' => 'password',
            'is_platform_admin' => true,
        ]);

        $platformTenants = [
            ['Demo Trading LLC', 'Sara Al Nahyan', 'owner@demo.local', 'professional', 'active', 0],
            ['Gulf Horizon Logistics', 'Khalid Mansour', 'owner@gulfhorizon.ae', 'business', 'active', 14],
            ['Marina Retail Group', 'Hessa Al Ketbi', 'owner@marinaretail.ae', 'growth', 'active', 7],
            ['Desert Bloom Foods', 'Yousef Farid', 'owner@desertbloom.ae', 'starter', 'active', 14],
            ['Pearl Finance Advisors', 'Amira Qureshi', 'owner@pearlfinance.ae', 'finance_suite', 'active', 0],
            ['Oasis Construction Co', 'Rashid Bin Tamim', 'owner@oasisbuild.ae', 'scale', 'active', 0],
            ['Falcon Digital Studio', 'Noura Saeed', 'owner@falcondigital.ae', 'professional', 'trialing', 21],
            ['Cedar Health Clinics', 'Dr. Lina Habib', 'owner@cedarhealth.ae', 'business', 'active', 0],
            ['Saffron Import House', 'Imran Malik', 'owner@saffronimport.ae', 'ops_lite', 'active', 10],
            ['Atlas Energy Services', 'Fatima Zahra', 'owner@atlasenergy.ae', 'enterprise', 'active', 0],
            ['Nomad Workspace Labs', 'Jad Khoury', 'owner@nomadlabs.ae', 'partner', 'active', 14],
            ['Green Crescent NGO', 'Salma Orfali', 'owner@greencrescent.org', 'nonprofit', 'active', 30],
        ];

        $demoTenant = null;
        $demoOwner = null;

        foreach ($platformTenants as [$company, $ownerName, $email, $plan, $status, $trialDays]) {
            $result = $provisioner->provision([
                'company_name' => $company,
                'owner_name' => $ownerName,
                'owner_email' => $email,
                'owner_password' => 'password',
                'plan_code' => $plan,
                'subscription_status' => $status === 'trialing' ? 'trialing' : 'active',
                'trial_days' => $trialDays,
                'timezone' => 'Asia/Dubai',
                'default_currency' => 'AED',
                'locale' => 'en',
            ]);

            if ($email === 'owner@demo.local') {
                $demoTenant = $result['tenant'];
                $demoOwner = $result['owner'];
            }
        }

        if (! $demoTenant || ! $demoOwner) {
            return;
        }

        $tenantContext->set($demoTenant);
        $this->seedDemoUsers($demoTenant->id);
        $customers = $this->seedCustomers($demoTenant->id);
        $this->seedInvoices($invoices, $demoTenant->id, $customers);
        $this->seedDocuments($processor, $demoTenant->id, $demoOwner->id);
        $this->seedOps($demoTenant->id);
        $this->seedAutomations($demoTenant->id);
        $this->seedApprovals($demoTenant->id, $demoOwner->id, $customers);
        $this->seedForecastSnapshots($demoTenant->id);
        $tenantContext->clear();
    }

    private function seedDemoUsers(int $tenantId): void
    {
        $specs = [
            ['admin@demo.local', 'Maya Al Hashimi', 'business_admin'],
            ['ops.admin@demo.local', 'Tariq El Hassan', 'business_admin'],
            ['hr.admin@demo.local', 'Rana Kassem', 'business_admin'],
            ['finance@demo.local', 'Omar Al Falasi', 'finance_manager'],
            ['ar.finance@demo.local', 'Leila Mansouri', 'finance_manager'],
            ['ap.finance@demo.local', 'Hassan Ibrahim', 'finance_manager'],
            ['viewer@demo.local', 'Noor Rahman', 'viewer'],
            ['sales.viewer@demo.local', 'Zainab Qadir', 'viewer'],
            ['support.viewer@demo.local', 'Karim Boutros', 'viewer'],
            ['audit.viewer@demo.local', 'Elena Petrova', 'viewer'],
        ];

        foreach ($specs as [$email, $name, $roleSlug]) {
            $user = User::query()->create([
                'tenant_id' => $tenantId,
                'name' => $name,
                'email' => $email,
                'password' => 'password',
                'is_platform_admin' => false,
            ]);

            $role = Role::query()
                ->where('tenant_id', $tenantId)
                ->where('slug', $roleSlug)
                ->firstOrFail();

            $user->roles()->sync([$role->id]);
        }
    }

    /** @return list<Customer> */
    private function seedCustomers(int $tenantId): array
    {
        $rows = [
            ['Layla Hassan', 'layla@desertbloom.ae', '+971501111001', 'Desert Bloom Trading'],
            ['Omar Al Falasi', 'omar@gulfcraft.ae', '+971502222002', 'Gulf Craft Supplies'],
            ['Noor Rahman', 'noor@marinaops.ae', '+971503333003', 'Marina Operations LLC'],
            ['ABC Trading LLC', 'accounts@abctrading.ae', '+971504444004', 'ABC Trading LLC'],
            ['Huda Al Mazrouei', 'huda@pearlports.ae', '+971505555005', 'Pearl Ports Agency'],
            ['Samir Nasser', 'samir@redsand.ae', '+971506666006', 'Red Sand Logistics'],
            ['Fatima Al Suwaidi', 'fatima@citrussupply.ae', '+971507777007', 'Citrus Supply Co'],
            ['Yazan Haddad', 'yazan@northgate.ae', '+971508888008', 'Northgate Retail'],
            ['Mariam Youssef', 'mariam@brightbay.ae', '+971509999009', 'Bright Bay Interiors'],
            ['Khaled Orabi', 'khaled@sunsetsteel.ae', '+971501010010', 'Sunset Steel Works'],
            ['Rania El Sayed', 'rania@azurefleet.ae', '+971501212012', 'Azure Fleet Services'],
            ['Jacob Mensah', 'jacob@saharatrade.ae', '+971501313013', 'Sahara Trade Partners'],
        ];

        $created = [];
        foreach ($rows as $i => [$name, $email, $phone, $company]) {
            $created[] = Customer::query()->create([
                'tenant_id' => $tenantId,
                'name' => $name,
                'email' => $email,
                'phone' => $phone,
                'whatsapp' => $phone,
                'company_name' => $company,
                'status' => $i === 11 ? 'inactive' : 'active',
                'notes' => 'Seeded account contact for Demo Trading LLC.',
            ]);
        }

        return $created;
    }

    /** @param list<Customer> $customers */
    private function seedInvoices(InvoiceService $invoices, int $tenantId, array $customers): void
    {
        $catalog = [
            ['Consulting package', 1, 12000],
            ['Warehouse fittings', 8, 850],
            ['Installation labour', 1, 1500],
            ['Annual support retainer', 1, 18000],
            ['Equipment supply', 2, 22000],
            ['Monthly operations support', 1, 4500],
            ['Customs clearance service', 3, 2200],
            ['Fleet maintenance bundle', 1, 7800],
            ['POS terminals lease', 5, 950],
            ['Marketing campaign kit', 1, 6400],
            ['Cold-chain packaging', 40, 125],
            ['Staff training workshop', 1, 3200],
            ['ERP onboarding hours', 20, 450],
            ['Spare parts consignment', 12, 310],
            ['Site safety audit', 1, 2800],
        ];

        // Mix of paid / partial / overdue aging / current open / draft
        $blueprints = [
            ['paid', 40, 10, 0, true],
            ['partial_1_30', 35, 5, 3000, false],
            ['overdue_31_60', 70, 40, 0, false],
            ['overdue_90', 140, 110, 0, false],
            ['open_current', 3, -12, 0, false],
            ['paid', 55, 25, 0, true],
            ['partial_31_60', 80, 45, 5000, false],
            ['overdue_61_90', 100, 70, 0, false],
            ['open_current', 1, -20, 0, false],
            ['paid', 20, 5, 0, true],
            ['overdue_1_30', 25, 8, 0, false],
            ['draft', 0, -30, 0, false],
            ['partial_1_30', 28, 6, 1500, false],
            ['overdue_90', 160, 125, 0, false],
            ['open_current', 2, -18, 0, false],
            ['paid', 90, 60, 0, true],
            ['overdue_1_30', 22, 9, 0, false],
            ['overdue_31_60', 65, 38, 0, false],
            ['overdue_61_90', 95, 68, 0, false],
            ['partial_1_30', 30, 7, 2200, false],
            ['overdue_90', 150, 118, 0, false],
        ];

        foreach ($blueprints as $index => [$kind, $issueAgo, $dueAgo, $partialAmount, $fullPay]) {
            $customer = $customers[$index % count($customers)];
            $item = $catalog[$index % count($catalog)];
            $second = $catalog[($index + 3) % count($catalog)];

            $status = $kind === 'draft' ? Invoice::STATUS_DRAFT : Invoice::STATUS_SENT;
            $invoice = $invoices->create($tenantId, [
                'customer_id' => $customer->id,
                'number' => sprintf('INV-2026-%04d', $index + 1),
                'status' => $status,
                'currency' => 'AED',
                'issue_date' => now()->subDays($issueAgo)->toDateString(),
                'due_date' => now()->subDays($dueAgo)->toDateString(),
                'items' => [
                    [
                        'description' => $item[0],
                        'quantity' => $item[1],
                        'unit_price' => $item[2],
                        'tax_rate' => 5,
                    ],
                    [
                        'description' => $second[0],
                        'quantity' => max(1, (int) ($second[1] / 2)),
                        'unit_price' => $second[2],
                        'tax_rate' => 5,
                    ],
                ],
                'notes' => 'Seeded finance document for Demo Trading LLC.',
            ]);

            if ($fullPay) {
                $invoices->recordPayment($invoice, [
                    'amount' => $invoice->total,
                    'paid_at' => now()->subDays(max($dueAgo - 2, 1))->toDateString(),
                    'method' => $index % 2 === 0 ? 'bank_transfer' : 'card',
                    'reference' => sprintf('TRX-PAID-%03d', $index + 1),
                ]);
            } elseif ($partialAmount > 0) {
                $invoices->recordPayment($invoice, [
                    'amount' => min($partialAmount, (float) $invoice->total - 1),
                    'paid_at' => now()->subDays(2)->toDateString(),
                    'method' => 'card',
                    'reference' => sprintf('TRX-PART-%03d', $index + 1),
                ]);
            }
        }
    }

    private function seedDocuments(DocumentProcessor $processor, int $tenantId, int $ownerId): void
    {
        $docs = [
            ['Employee Leave Policy', 'policy', 'company', "Demo Trading LLC — Employee Leave Policy\n\nAnnual leave: 30 calendar days.\nSick leave: 15 days with certificate.\nRemote work: up to 2 days/week with approval."],
            ['HR Confidential Notes', 'hr', 'hr', "HR Confidential: Probation exit checklist is restricted.\nSalary bands are not shared with sales managers."],
            ['Expense Reimbursement Guide', 'policy', 'finance', "Expenses above AED 500 need Finance Manager pre-approval.\nSubmit receipts within 14 days via the portal."],
            ['Customer Credit Policy', 'policy', 'finance', "Net-30 for active accounts. Overdue beyond 60 days pauses new orders.\nCredit limit reviews happen quarterly."],
            ['Warehouse Safety Manual', 'ops', 'company', "PPE required in Zone B. Forklift certification mandatory.\nIncident reports must be filed within 24 hours."],
            ['WhatsApp Collections Script', 'playbook', 'finance', "Friendly reminder day 3. Formal notice day 10.\nEscalate to Finance Manager after day 21."],
            ['Vendor Onboarding Checklist', 'ops', 'management', "Collect trade license, IBAN letter, and insurance certificate.\nApprove in Approvals before first PO."],
            ['IT Acceptable Use Policy', 'policy', 'company', "Company devices are monitored. No personal cloud sync of finance files.\nReport lost devices within 2 hours."],
            ['Sales Discount Matrix', 'playbook', 'management', "Up to 5% desk discount. 10% requires Business Admin.\nAbove 15% requires Owner approval."],
            ['AI Assistant Usage Notes', 'playbook', 'company', "Use AI for overdue summaries and document Q&A.\nWhatsApp actions always require approval."],
            ['Project Handover Template', 'ops', 'management', "Include budget vs spent, open tasks, and client contacts.\nArchive documents under Projects folder."],
            ['Data Retention Schedule', 'policy', 'hr', "Invoices retained 7 years. HR files retained 5 years after exit.\nChat exports purge after 24 months."],
        ];

        foreach ($docs as $i => [$title, $type, $access, $content]) {
            $slug = strtolower(preg_replace('/[^a-z0-9]+/i', '-', $title) ?? 'doc');
            $path = "tenants/{$tenantId}/documents/{$slug}-{$i}.txt";
            Storage::disk('local')->put($path, $content);

            $document = Document::query()->create([
                'tenant_id' => $tenantId,
                'uploaded_by' => $ownerId,
                'title' => $title,
                'document_type' => $type,
                'access_level' => $access,
                'original_name' => "{$slug}.txt",
                'mime_type' => 'text/plain',
                'disk' => 'local',
                'path' => $path,
                'size_bytes' => strlen($content),
                'status' => Document::STATUS_PENDING,
            ]);

            $processor->process($document);
        }
    }

    private function seedOps(int $tenantId): void
    {
        $inventory = [
            ['SKU-100', 'Shipping cartons', 8, 20],
            ['SKU-220', 'Thermal labels', 120, 50],
            ['SKU-330', 'Packing tape', 3, 15],
            ['SKU-401', 'Bubble wrap rolls', 18, 25],
            ['SKU-402', 'Pallet wrap', 6, 12],
            ['SKU-510', 'Safety gloves (L)', 40, 30],
            ['SKU-511', 'Safety helmets', 9, 10],
            ['SKU-620', 'Barcode scanners', 4, 5],
            ['SKU-630', 'Handheld printers', 2, 4],
            ['SKU-710', 'Cold packs', 55, 40],
            ['SKU-720', 'Insulated liners', 14, 20],
            ['SKU-800', 'Return totes', 22, 15],
        ];

        foreach ($inventory as $item) {
            InventoryItem::query()->create([
                'tenant_id' => $tenantId,
                'sku' => $item[0],
                'name' => $item[1],
                'qty_on_hand' => $item[2],
                'reorder_level' => $item[3],
                'status' => 'active',
            ]);
        }

        $projects = [
            ['Marina rollout', 40, 5, 100000, 108000, 12, 'blocked'],
            ['Warehouse fit-out', 20, -15, 75000, 42000, 4, 'open'],
            ['Support playbooks', 10, -30, 25000, 9000, 0, 'open'],
            ['POS refresh — Northgate', 25, -10, 48000, 21000, 2, 'open'],
            ['Fleet telematics', 45, 8, 92000, 88000, 9, 'blocked'],
            ['Cold-chain upgrade', 15, -20, 61000, 30500, 1, 'open'],
            ['Vendor portal launch', 8, -25, 18000, 7200, 0, 'open'],
            ['Q3 collections blitz', 12, -5, 12000, 4500, 3, 'open'],
            ['Safety audit remediation', 30, 2, 22000, 19500, 6, 'blocked'],
            ['CRM data cleanup', 18, -14, 9000, 3800, 0, 'open'],
            ['Document RAG expansion', 6, -40, 15000, 6100, 0, 'open'],
            ['Year-end stock count', 3, -7, 8000, 1200, 1, 'open'],
        ];

        foreach ($projects as $i => $p) {
            $project = Project::query()->create([
                'tenant_id' => $tenantId,
                'name' => 'Project '.chr(65 + ($i % 26)).' — '.$p[0],
                'status' => 'active',
                'start_date' => now()->subDays($p[1])->toDateString(),
                'due_date' => now()->subDays($p[2])->toDateString(),
                'budget' => $p[3],
                'spent' => $p[4],
                'schedule_delay_days' => $p[5],
            ]);

            ProjectTask::query()->create([
                'tenant_id' => $tenantId,
                'project_id' => $project->id,
                'title' => $p[6] === 'blocked' ? 'Blocked dependency' : 'Next milestone',
                'status' => $p[6],
                'due_date' => now()->addDays($i % 5)->toDateString(),
            ]);
        }
    }

    private function seedAutomations(int $tenantId): void
    {
        $defs = [
            ['Overdue invoice WhatsApp follow-up', 'invoice_overdue', 1, true],
            ['Overdue escalation to Finance', 'invoice_overdue', 15, true],
            ['90-day collections urgent path', 'invoice_overdue', 90, true],
            ['Weekly overdue digest', 'invoice_overdue', 7, true],
            ['Manual credit-hold review', 'manual', 0, true],
            ['Manual VIP customer outreach', 'manual', 0, true],
            ['Soft reminder day-3', 'invoice_overdue', 3, true],
            ['Hard reminder day-21', 'invoice_overdue', 21, true],
            ['Paused seasonal collections', 'invoice_overdue', 10, false],
            ['Draft invoice nudge (manual)', 'manual', 0, true],
            ['Partial-pay balance chase', 'invoice_overdue', 5, true],
            ['Owner escalation digest', 'invoice_overdue', 45, true],
        ];

        foreach ($defs as $i => [$name, $trigger, $minDays, $active]) {
            $automation = Automation::query()->create([
                'tenant_id' => $tenantId,
                'name' => $name,
                'trigger_type' => $trigger,
                'trigger_config' => $trigger === 'invoice_overdue'
                    ? ['min_days_overdue' => $minDays]
                    : ['source' => 'seed'],
                'is_active' => $active,
                'last_run_at' => $i % 3 === 0 ? now()->subHours($i + 1) : null,
            ]);

            $automation->steps()->createMany([
                [
                    'position' => 1,
                    'step_type' => 'delay',
                    'config' => ['days' => max(1, $minDays ?: 1)],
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
                        'message' => "Automation «{$name}» queued reminders for Finance review.",
                    ],
                ],
            ]);
        }
    }

    /** @param list<Customer> $customers */
    private function seedApprovals(int $tenantId, int $ownerId, array $customers): void
    {
        $finance = User::query()->where('email', 'finance@demo.local')->first();
        $actorId = $finance?->id ?? $ownerId;

        $statuses = [
            AiAction::STATUS_AWAITING_APPROVAL,
            AiAction::STATUS_AWAITING_APPROVAL,
            AiAction::STATUS_AWAITING_APPROVAL,
            AiAction::STATUS_AWAITING_APPROVAL,
            AiAction::STATUS_AWAITING_APPROVAL,
            AiAction::STATUS_AWAITING_APPROVAL,
            AiAction::STATUS_AWAITING_APPROVAL,
            AiAction::STATUS_AWAITING_APPROVAL,
            AiAction::STATUS_AWAITING_APPROVAL,
            AiAction::STATUS_AWAITING_APPROVAL,
            AiAction::STATUS_COMPLETED,
            AiAction::STATUS_REJECTED,
            AiAction::STATUS_APPROVED,
        ];

        foreach ($statuses as $i => $status) {
            $customer = $customers[$i % count($customers)];
            AiAction::query()->create([
                'tenant_id' => $tenantId,
                'user_id' => $actorId,
                'conversation_id' => null,
                'action_type' => $i % 2 === 0 ? 'send_whatsapp_reminder' : 'send_payment_link',
                'permission' => 'ai.actions.approve',
                'payload' => [
                    'customer_id' => $customer->id,
                    'customer_name' => $customer->name,
                    'channel' => 'whatsapp',
                    'to' => $customer->whatsapp,
                    'invoice_number' => sprintf('INV-2026-%04d', ($i % 12) + 1),
                    'amount_due' => 1500 + ($i * 375),
                    'currency' => 'AED',
                    'message' => "Reminder for {$customer->company_name}: please settle the outstanding balance.",
                ],
                'status' => $status,
                'executed_at' => in_array($status, [AiAction::STATUS_COMPLETED, AiAction::STATUS_REJECTED], true)
                    ? now()->subHours($i + 2)
                    : null,
                'result' => $status === AiAction::STATUS_COMPLETED
                    ? ['ok' => true, 'channel' => 'whatsapp']
                    : null,
                'error' => $status === AiAction::STATUS_REJECTED ? 'Rejected by Finance Manager during review.' : null,
                'created_at' => now()->subHours($i + 1),
                'updated_at' => now()->subHours($i + 1),
            ]);
        }
    }

    private function seedForecastSnapshots(int $tenantId): void
    {
        $months = [];
        for ($i = 5; $i >= 0; $i--) {
            $months[] = [
                'period' => now()->subMonths($i)->format('Y-m'),
                'actual' => 42000 + ($i * 3500) + (($i % 2) * 2000),
                'forecast' => 45000 + ($i * 3200),
            ];
        }

        ForecastSnapshot::query()->create([
            'tenant_id' => $tenantId,
            'forecast_type' => 'revenue',
            'horizon' => '3m',
            'series' => $months,
            'prediction' => [
                'next_3_months' => [52000, 54500, 57100],
                'confidence' => 0.78,
            ],
            'explanation' => [
                'summary' => 'Linear trend from recent invoice totals with seasonal uplift for Ramadan retail.',
            ],
            'model' => 'linear_trend_v1',
        ]);

        ForecastSnapshot::query()->create([
            'tenant_id' => $tenantId,
            'forecast_type' => 'cash',
            'horizon' => '3m',
            'series' => $months,
            'prediction' => [
                'cash_in' => [38000, 41000, 43500],
                'cash_out' => [22000, 24000, 25000],
            ],
            'explanation' => [
                'summary' => 'Cash projection from open balances and historical collection velocity.',
            ],
            'model' => 'linear_trend_v1',
        ]);

        $risks = [];
        foreach (Customer::query()->where('tenant_id', $tenantId)->limit(12)->get() as $idx => $customer) {
            $risks[] = [
                'customer_id' => $customer->id,
                'customer_name' => $customer->name,
                'score' => min(0.95, 0.25 + ($idx * 0.06)),
                'reason' => $idx > 7 ? 'Repeated overdue invoices' : 'Healthy payment history with minor lag',
            ];
        }

        ForecastSnapshot::query()->create([
            'tenant_id' => $tenantId,
            'forecast_type' => 'churn',
            'horizon' => 'now',
            'series' => $risks,
            'prediction' => ['high_risk_count' => 4, 'watch_count' => 5],
            'explanation' => [
                'summary' => 'Churn risk ranked from overdue aging and inactivity signals.',
            ],
            'model' => 'linear_trend_v1',
        ]);
    }
}
