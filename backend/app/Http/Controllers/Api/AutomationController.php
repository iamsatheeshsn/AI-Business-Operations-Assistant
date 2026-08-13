<?php

namespace App\Http\Controllers\Api;

use App\Core\Tenant\TenantContext;
use App\Http\Controllers\Controller;
use App\Models\Automation;
use App\Models\AutomationRun;
use App\Services\AutomationEngine;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AutomationController extends Controller
{
    public function index(): JsonResponse
    {
        $automations = Automation::query()->with('steps')->orderBy('name')->get();

        return response()->json([
            'data' => $automations->map(fn (Automation $automation) => $this->serialize($automation)),
        ]);
    }

    public function store(Request $request, TenantContext $tenantContext): JsonResponse
    {
        $tenant = $tenantContext->ensure();

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'trigger_type' => ['required', 'in:invoice_overdue,manual'],
            'trigger_config' => ['nullable', 'array'],
            'is_active' => ['nullable', 'boolean'],
            'steps' => ['required', 'array', 'min:1'],
            'steps.*.step_type' => ['required', 'in:delay,condition,action'],
            'steps.*.config' => ['required', 'array'],
        ]);

        $automation = Automation::query()->create([
            'tenant_id' => $tenant->id,
            'name' => $data['name'],
            'trigger_type' => $data['trigger_type'],
            'trigger_config' => $data['trigger_config'] ?? [],
            'is_active' => $data['is_active'] ?? true,
        ]);

        foreach (array_values($data['steps']) as $index => $step) {
            $automation->steps()->create([
                'position' => $index + 1,
                'step_type' => $step['step_type'],
                'config' => $step['config'],
            ]);
        }

        return response()->json([
            'automation' => $this->serialize($automation->fresh('steps')),
        ], 201);
    }

    public function runs(): JsonResponse
    {
        $runs = AutomationRun::query()
            ->with('automation')
            ->orderByDesc('id')
            ->limit(50)
            ->get();

        return response()->json([
            'data' => $runs->map(fn (AutomationRun $run) => [
                'id' => $run->id,
                'automation' => $run->automation?->name,
                'status' => $run->status,
                'context' => $run->context,
                'result' => $run->result,
                'error' => $run->error,
                'started_at' => $run->started_at,
                'finished_at' => $run->finished_at,
            ]),
        ]);
    }

    public function run(Automation $automation, AutomationEngine $engine): JsonResponse
    {
        // Force match for manual test runs.
        if ($automation->trigger_type === 'manual') {
            $automation->trigger_config = array_merge($automation->trigger_config ?? [], []);
        }

        $run = $engine->evaluateAndRun($automation);

        return response()->json([
            'run' => $run,
            'message' => $run ? 'Automation evaluated.' : 'Trigger did not match; no run created.',
        ]);
    }

    public function update(Request $request, Automation $automation): JsonResponse
    {
        $data = $request->validate([
            'is_active' => ['required', 'boolean'],
        ]);

        $automation->update([
            'is_active' => $data['is_active'],
        ]);

        return response()->json([
            'automation' => $this->serialize($automation->fresh('steps')),
            'message' => $data['is_active'] ? 'Automation activated.' : 'Automation deactivated.',
        ]);
    }

    private function serialize(Automation $automation): array
    {
        return [
            'id' => $automation->id,
            'name' => $automation->name,
            'trigger_type' => $automation->trigger_type,
            'trigger_config' => $automation->trigger_config,
            'is_active' => $automation->is_active,
            'last_run_at' => $automation->last_run_at,
            'steps' => $automation->steps->map(fn ($step) => [
                'id' => $step->id,
                'position' => $step->position,
                'step_type' => $step->step_type,
                'config' => $step->config,
            ])->values(),
        ];
    }
}
