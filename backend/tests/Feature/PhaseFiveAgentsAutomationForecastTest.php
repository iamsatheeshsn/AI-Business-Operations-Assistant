<?php

namespace Tests\Feature;

use App\Models\AiAction;
use App\Models\Automation;
use App\Models\AutomationRun;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PhaseFiveAgentsAutomationForecastTest extends TestCase
{
    use RefreshDatabase;

    public function test_agent_router_attaches_specialists(): void
    {
        $this->seed();

        $owner = User::query()->where('email', 'owner@demo.local')->firstOrFail();
        $token = $owner->createToken('api')->plainTextToken;

        $response = $this->withToken($token)
            ->postJson('/api/ai/conversations', [
                'message' => 'Which projects are at risk and what inventory is low in stock?',
            ])
            ->assertCreated();

        $agentNames = collect($response->json('agents'))->pluck('name');
        $this->assertTrue($agentNames->contains('operations') || $agentNames->contains('inventory'));
        $this->assertNotEmpty($response->json('intent.tools'));
    }

    public function test_forecast_endpoints_use_statistical_model(): void
    {
        $this->seed();

        $owner = User::query()->where('email', 'owner@demo.local')->firstOrFail();
        $token = $owner->createToken('api')->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/forecasts/revenue')
            ->assertOk()
            ->assertJsonPath('forecast.model', 'linear_trend_v1')
            ->assertJsonStructure(['forecast' => ['series', 'prediction', 'explanation']]);

        $this->withToken($token)
            ->getJson('/api/forecasts/churn')
            ->assertOk()
            ->assertJsonPath('forecast.forecast_type', 'churn');
    }

    public function test_overdue_automation_plans_whatsapp_for_approval(): void
    {
        $this->seed();

        $owner = User::query()->where('email', 'owner@demo.local')->firstOrFail();
        $token = $owner->createToken('api')->plainTextToken;

        $automation = Automation::withoutGlobalScopes()
            ->where('tenant_id', $owner->tenant_id)
            ->where('trigger_type', 'invoice_overdue')
            ->firstOrFail();

        $this->withToken($token)
            ->postJson('/api/automations/'.$automation->id.'/run')
            ->assertOk();

        $this->assertTrue(
            AutomationRun::withoutGlobalScopes()
                ->where('automation_id', $automation->id)
                ->where('status', AutomationRun::STATUS_COMPLETED)
                ->exists()
        );

        $this->assertTrue(
            AiAction::withoutGlobalScopes()
                ->where('tenant_id', $owner->tenant_id)
                ->where('action_type', 'send_whatsapp_reminder')
                ->where('status', AiAction::STATUS_AWAITING_APPROVAL)
                ->exists()
        );
    }

    public function test_ops_demo_seed_creates_inventory_and_projects(): void
    {
        $this->seed();

        $this->assertDatabaseHas('inventory_items', ['sku' => 'SKU-100']);
        $this->assertDatabaseHas('projects', ['name' => 'Project A — Marina rollout']);
        $this->assertDatabaseHas('automations', ['name' => 'Overdue invoice WhatsApp follow-up']);
    }
}
