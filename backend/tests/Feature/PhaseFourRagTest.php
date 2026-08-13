<?php

namespace Tests\Feature;

use App\Models\Document;
use App\Models\DocumentChunk;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class PhaseFourRagTest extends TestCase
{
    use RefreshDatabase;

    public function test_document_upload_indexes_chunks(): void
    {
        $this->seed();
        Storage::fake('local');

        $owner = User::query()->where('email', 'owner@demo.local')->firstOrFail();
        $token = $owner->createToken('api')->plainTextToken;

        $file = UploadedFile::fake()->createWithContent(
            'policy.txt',
            "Expense policy: receipts over AED 500 need Finance Manager approval within 14 days."
        );

        $response = $this->withToken($token)
            ->post('/api/documents', [
                'title' => 'Expense Policy',
                'document_type' => 'policy',
                'access_level' => 'company',
                'file' => $file,
            ], [
                'Accept' => 'application/json',
            ]);

        $response->assertCreated()
            ->assertJsonPath('document.status', Document::STATUS_INDEXED);

        $this->assertDatabaseHas('documents', [
            'tenant_id' => $owner->tenant_id,
            'title' => 'Expense Policy',
            'status' => Document::STATUS_INDEXED,
        ]);

        $this->assertTrue(
            DocumentChunk::query()
                ->where('tenant_id', $owner->tenant_id)
                ->whereNotNull('embedding')
                ->exists()
        );
    }

    public function test_rag_question_returns_citations(): void
    {
        $this->seed();

        $owner = User::query()->where('email', 'owner@demo.local')->firstOrFail();
        $token = $owner->createToken('api')->plainTextToken;

        $response = $this->withToken($token)
            ->postJson('/api/ai/conversations', [
                'message' => 'What is our leave policy?',
            ])
            ->assertCreated()
            ->assertJsonPath('intent.tool', 'search_documents');

        $this->assertNotEmpty($response->json('citations'));
        $this->assertStringContainsString('leave', strtolower((string) $response->json('assistant_message.content')));
    }

    public function test_hr_documents_are_hidden_from_limited_roles(): void
    {
        $this->seed();

        $owner = User::query()->where('email', 'owner@demo.local')->firstOrFail();

        $viewer = User::query()->create([
            'tenant_id' => $owner->tenant_id,
            'name' => 'Viewer AI',
            'email' => 'viewer-ai@demo.local',
            'password' => 'password',
        ]);

        $role = $owner->tenant->roles()->where('slug', 'viewer')->firstOrFail();
        $viewer->roles()->sync([$role->id]);

        $token = $viewer->createToken('api')->plainTextToken;

        $response = $this->withToken($token)
            ->postJson('/api/ai/conversations', [
                'message' => 'What does the HR confidential document say about salary bands?',
            ])
            ->assertCreated();

        $citations = collect($response->json('citations') ?? []);
        $this->assertTrue(
            $citations->every(fn ($citation) => ($citation['access_level'] ?? null) !== 'hr'),
            'Viewer should not receive HR-access citations.'
        );
    }

    public function test_knowledge_demo_seed_indexes_policy(): void
    {
        $this->seed();

        $this->assertTrue(
            Document::withoutGlobalScopes()
                ->where('title', 'Employee Leave Policy')
                ->where('status', Document::STATUS_INDEXED)
                ->exists()
        );
    }

    public function test_document_can_be_downloaded(): void
    {
        $this->seed();
        Storage::fake('local');

        $owner = User::query()->where('email', 'owner@demo.local')->firstOrFail();
        $token = $owner->createToken('api')->plainTextToken;
        $contents = "Leave policy: employees receive 22 days annual leave.";

        $upload = $this->withToken($token)
            ->post('/api/documents', [
                'title' => 'Downloadable Policy',
                'document_type' => 'policy',
                'access_level' => 'company',
                'file' => UploadedFile::fake()->createWithContent('leave.txt', $contents),
            ], [
                'Accept' => 'application/json',
            ])
            ->assertCreated();

        $id = (int) $upload->json('document.id');

        $response = $this->withToken($token)
            ->get("/api/documents/{$id}/download")
            ->assertOk()
            ->assertHeader('content-disposition');

        $this->assertStringContainsString($contents, $response->streamedContent());
    }
}
