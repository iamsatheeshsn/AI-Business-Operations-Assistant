<?php

namespace Database\Seeders;

use App\Core\Tenant\TenantContext;
use App\Models\Document;
use App\Models\User;
use App\Modules\AI\RAG\DocumentProcessor;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

class KnowledgeDemoSeeder extends Seeder
{
    public function run(DocumentProcessor $processor, TenantContext $tenantContext): void
    {
        $owner = User::query()->where('email', 'owner@demo.local')->first();
        if (! $owner?->tenant) {
            return;
        }

        $tenant = $owner->tenant;
        $tenantContext->set($tenant);

        if (Document::query()->where('tenant_id', $tenant->id)->exists()) {
            $tenantContext->clear();

            return;
        }

        $content = <<<'TXT'
Demo Trading LLC — Employee Leave Policy

1. Annual leave
Employees are entitled to 30 calendar days of paid annual leave each year after completing the probation period.

2. Sick leave
Employees may take up to 15 days of paid sick leave per year with a medical certificate for absences longer than two consecutive days.

3. Remote work
Remote work is allowed up to 2 days per week with manager approval. Customer-facing roles must be on-site on Mondays.

4. Expense policy
Business expenses above AED 500 require pre-approval from a Finance Manager. Receipts must be submitted within 14 days.

5. Document confidentiality
Finance and HR documents are restricted. Only authorized roles may access those knowledge articles.
TXT;

        $path = 'tenants/'.$tenant->id.'/documents/leave-policy-demo.txt';
        Storage::disk('local')->put($path, $content);

        $document = Document::query()->create([
            'tenant_id' => $tenant->id,
            'uploaded_by' => $owner->id,
            'title' => 'Employee Leave Policy',
            'document_type' => 'policy',
            'access_level' => 'company',
            'original_name' => 'leave-policy-demo.txt',
            'mime_type' => 'text/plain',
            'disk' => 'local',
            'path' => $path,
            'size_bytes' => strlen($content),
            'status' => Document::STATUS_PENDING,
        ]);

        $hrPath = 'tenants/'.$tenant->id.'/documents/hr-confidential-demo.txt';
        $hrContent = "HR Confidential: Probation exit checklist is only for HR managers and owners.\nSalary bands are not shared with sales managers.";
        Storage::disk('local')->put($hrPath, $hrContent);

        $hrDocument = Document::query()->create([
            'tenant_id' => $tenant->id,
            'uploaded_by' => $owner->id,
            'title' => 'HR Confidential Notes',
            'document_type' => 'hr',
            'access_level' => 'hr',
            'original_name' => 'hr-confidential-demo.txt',
            'mime_type' => 'text/plain',
            'disk' => 'local',
            'path' => $hrPath,
            'size_bytes' => strlen($hrContent),
            'status' => Document::STATUS_PENDING,
        ]);

        $processor->process($document);
        $processor->process($hrDocument);

        $tenantContext->clear();
    }
}
