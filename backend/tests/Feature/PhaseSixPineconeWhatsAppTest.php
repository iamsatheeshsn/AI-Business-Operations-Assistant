<?php

namespace Tests\Feature;

use App\Models\AiAction;
use App\Models\Document;
use App\Models\User;
use App\Modules\AI\Contracts\VectorStore;
use App\Modules\AI\Contracts\WhatsAppSender;
use App\Modules\AI\RAG\DatabaseVectorStore;
use App\Modules\AI\RAG\PineconeVectorStore;
use App\Modules\AI\Services\WhatsAppCloudService;
use App\Modules\AI\Services\WhatsAppStubService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class PhaseSixPineconeWhatsAppTest extends TestCase
{
    use RefreshDatabase;

    public function test_default_bindings_use_database_and_stub(): void
    {
        $this->assertInstanceOf(DatabaseVectorStore::class, app(VectorStore::class));
        $this->assertInstanceOf(WhatsAppStubService::class, app(WhatsAppSender::class));
    }

    public function test_pinecone_binding_and_upsert_search(): void
    {
        Storage::fake('local');

        Http::fake([
            'https://example.pinecone.io/vectors/upsert' => Http::response(['upsertedCount' => 1]),
            'https://example.pinecone.io/vectors/delete' => Http::response([]),
            'https://example.pinecone.io/query' => function () {
                $chunk = \App\Models\DocumentChunk::query()->latest('id')->first();

                return Http::response([
                    'matches' => [[
                        'id' => $chunk?->vector_id,
                        'score' => 0.91,
                        'metadata' => [
                            'chunk_id' => $chunk?->id,
                            'document_id' => $chunk?->document_id,
                            'tenant_id' => $chunk?->tenant_id,
                            'access_level' => 'company',
                        ],
                    ]],
                ]);
            },
        ]);

        // Seed with default database store, then switch to Pinecone for new uploads.
        $this->seed();

        config([
            'ai.vector_store' => 'pinecone',
            'ai.pinecone.api_key' => 'test-key',
            'ai.pinecone.host' => 'https://example.pinecone.io',
        ]);
        $this->app->forgetInstance(VectorStore::class);

        $this->assertInstanceOf(PineconeVectorStore::class, app(VectorStore::class));

        $owner = User::query()->where('email', 'owner@demo.local')->firstOrFail();
        $token = $owner->createToken('api')->plainTextToken;

        $file = UploadedFile::fake()->createWithContent(
            'leave.txt',
            "Employees must submit leave requests 7 days in advance.\nManager approval is required."
        );

        $this->withToken($token)
            ->post('/api/documents', [
                'title' => 'Leave Policy Pinecone',
                'document_type' => 'policy',
                'access_level' => 'company',
                'file' => $file,
            ], ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('document.status', Document::STATUS_INDEXED);

        Http::assertSent(fn ($request) => str_contains($request->url(), '/vectors/upsert'));

        $store = app(VectorStore::class);
        $chunk = \App\Models\DocumentChunk::query()->whereNotNull('vector_id')->latest('id')->firstOrFail();
        $results = $store->search(
            (int) $owner->tenant_id,
            $chunk->embedding ?? array_fill(0, 256, 0.01),
            ['company', 'public'],
            3,
        );

        $this->assertNotEmpty($results);
        $this->assertSame($chunk->id, $results[0]['chunk']->id);
        Http::assertSent(fn ($request) => str_contains($request->url(), '/query'));
    }

    public function test_whatsapp_cloud_sends_after_approval(): void
    {
        config([
            'ai.whatsapp.driver' => 'cloud',
            'ai.whatsapp.cloud.access_token' => 'wa-token',
            'ai.whatsapp.cloud.phone_number_id' => '123456789',
            'ai.whatsapp.cloud.message_mode' => 'text',
            'ai.whatsapp.cloud.base_url' => 'https://graph.facebook.com',
            'ai.whatsapp.cloud.api_version' => 'v21.0',
        ]);
        $this->app->forgetInstance(WhatsAppSender::class);

        $this->assertInstanceOf(WhatsAppCloudService::class, app(WhatsAppSender::class));

        Http::fake([
            'https://graph.facebook.com/*' => Http::response([
                'messages' => [['id' => 'wamid.TEST123']],
            ], 200),
        ]);

        $this->seed();

        $owner = User::query()->where('email', 'owner@demo.local')->firstOrFail();
        $token = $owner->createToken('api')->plainTextToken;

        $chat = $this->withToken($token)
            ->postJson('/api/ai/conversations', [
                'message' => 'Send overdue payment reminders on WhatsApp.',
            ])
            ->assertCreated()
            ->assertJsonPath('action.status', AiAction::STATUS_AWAITING_APPROVAL);

        $actionId = $chat->json('action.id');

        $this->withToken($token)
            ->postJson('/api/ai/actions/'.$actionId.'/approve', [
                'note' => 'Send via Cloud API',
            ])
            ->assertOk()
            ->assertJsonPath('action.status', AiAction::STATUS_COMPLETED)
            ->assertJsonPath('action.result.driver', 'cloud')
            ->assertJsonPath('action.result.sent', fn ($sent) => (int) $sent >= 1);

        Http::assertSent(function ($request) {
            return str_contains($request->url(), '/messages')
                && ($request['type'] ?? null) === 'text';
        });
    }

    public function test_health_reports_phase_six_drivers(): void
    {
        $this->getJson('/api/health')
            ->assertOk()
            ->assertJsonPath('phase', 6)
            ->assertJsonStructure(['vector_store', 'whatsapp_driver']);
    }
}
