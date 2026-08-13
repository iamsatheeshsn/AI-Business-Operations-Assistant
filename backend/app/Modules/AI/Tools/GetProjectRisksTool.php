<?php

namespace App\Modules\AI\Tools;

use App\Models\Project;
use App\Models\User;
use App\Modules\AI\Contracts\AiTool;

class GetProjectRisksTool implements AiTool
{
    public function name(): string
    {
        return 'get_project_risks';
    }

    public function description(): string
    {
        return 'Project risk overview for operations.';
    }

    public function permission(): ?string
    {
        return 'ai.chat';
    }

    public function isWrite(): bool
    {
        return false;
    }

    public function execute(User $user, array $input = []): array
    {
        $projects = Project::query()
            ->with('tasks')
            ->where('tenant_id', $user->tenant_id)
            ->orderByDesc('schedule_delay_days')
            ->get()
            ->map(function (Project $project) {
                $budget = (float) $project->budget;
                $spent = (float) $project->spent;
                $overrun = $budget > 0 ? round((($spent - $budget) / $budget) * 100, 1) : 0;

                return [
                    'name' => $project->name,
                    'risk' => $project->riskLevel(),
                    'schedule_delay_days' => $project->schedule_delay_days,
                    'cost_overrun_pct' => $overrun,
                    'open_tasks' => $project->tasks->where('status', '!=', 'done')->count(),
                    'status' => $project->status,
                ];
            })->all();

        return [
            'projects_total' => count($projects),
            'high_risk' => collect($projects)->where('risk', 'HIGH')->count(),
            'projects' => $projects,
        ];
    }
}
