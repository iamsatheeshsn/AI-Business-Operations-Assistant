<?php

namespace Tests\Feature;

use App\Models\AiAction;
use App\Models\Permission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PhaseThreeAiTest extends TestCase
{
    use RefreshDatabase;

    public function test_overdue_intent_uses_tool_and_returns_summary(): void
    {
        $this->seed();

        $owner = User::query()->where('email', 'owner@demo.local')->firstOrFail();
        $token = $owner->createToken('api')->plainTextToken;

        $response = $this->withToken($token)
            ->postJson('/api/ai/conversations', [
                'message' => 'Which invoices are overdue?',
            ]);

        $response->assertCreated()
            ->assertJsonPath('intent.tool', 'get_overdue_invoices')
            ->assertJsonPath('intent.intent', 'overdue_invoices');

        $this->assertStringContainsString('overdue', strtolower((string) $response->json('assistant_message.content')));
        $this->assertDatabaseHas('ai_usage_logs', [
            'tenant_id' => $owner->tenant_id,
            'user_id' => $owner->id,
            'intent' => 'overdue_invoices',
        ]);
    }

    public function test_business_brief_tool_works(): void
    {
        $this->seed();

        $owner = User::query()->where('email', 'owner@demo.local')->firstOrFail();
        $token = $owner->createToken('api')->plainTextToken;

        $response = $this->withToken($token)
            ->postJson('/api/ai/conversations', [
                'message' => 'Give me a summary of my business today.',
            ])
            ->assertCreated()
            ->assertJsonPath('intent.tool', 'get_business_brief');

        $this->assertStringContainsString('Business Brief', (string) $response->json('assistant_message.content'));
    }

    public function test_whatsapp_reminder_requires_approval_then_executes_stub(): void
    {
        $this->seed();

        $owner = User::query()->where('email', 'owner@demo.local')->firstOrFail();
        $token = $owner->createToken('api')->plainTextToken;

        $chat = $this->withToken($token)
            ->postJson('/api/ai/conversations', [
                'message' => 'Send overdue payment reminders on WhatsApp.',
            ])
            ->assertCreated()
            ->assertJsonPath('intent.tool', 'send_whatsapp_reminder')
            ->assertJsonPath('action.status', AiAction::STATUS_AWAITING_APPROVAL);

        $actionId = $chat->json('action.id');

        $this->withToken($token)
            ->postJson('/api/ai/actions/'.$actionId.'/approve', [
                'note' => 'Send now',
            ])
            ->assertOk()
            ->assertJsonPath('action.status', AiAction::STATUS_COMPLETED)
            ->assertJsonPath('action.result.driver', 'stub');
    }

    public function test_ai_respects_missing_finance_permission(): void
    {
        $this->seed();

        $owner = User::query()->where('email', 'owner@demo.local')->firstOrFail();

        $limited = User::query()->create([
            'tenant_id' => $owner->tenant_id,
            'name' => 'Limited',
            'email' => 'limited@demo.local',
            'password' => 'password',
        ]);

        $role = $owner->tenant->roles()->create([
            'name' => 'AI Only',
            'slug' => 'ai_only',
            'guard_name' => 'sanctum',
        ]);
        $role->permissions()->sync(
            Permission::query()->whereIn('slug', ['ai.chat', 'tenant.view'])->pluck('id')
        );
        $limited->roles()->sync([$role->id]);

        $token = $limited->createToken('api')->plainTextToken;

        $response = $this->withToken($token)
            ->postJson('/api/ai/conversations', [
                'message' => 'Which invoices are overdue?',
            ])
            ->assertCreated();

        $this->assertStringContainsString(
            'finance.invoices.view',
            (string) $response->json('assistant_message.content')
        );
    }
}
