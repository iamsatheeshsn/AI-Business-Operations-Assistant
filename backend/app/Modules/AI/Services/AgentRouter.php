<?php

namespace App\Modules\AI\Services;

use App\Modules\AI\Contracts\Agent;
use App\Modules\AI\Tools\ToolRegistry;

class AgentRouter
{
    /** @param  iterable<Agent>  $agents */
    public function __construct(
        private readonly iterable $agents,
        private readonly IntentRouter $intentRouter,
        private readonly ToolRegistry $tools,
    ) {}

    /**
     * @return array{
     *   intent: string,
     *   tool: ?string,
     *   tools: array<int, string>,
     *   agents: array<int, array{name: string, label: string, confidence: float}>,
     *   confidence: float,
     *   multi_agent: bool
     * }
     */
    public function route(string $message): array
    {
        $base = $this->intentRouter->route($message);

        $scored = [];
        foreach ($this->agents as $agent) {
            $confidence = $agent->confidence($message);
            if ($confidence >= 0.55) {
                $scored[] = [
                    'agent' => $agent,
                    'confidence' => $confidence,
                ];
            }
        }

        usort($scored, fn ($a, $b) => $b['confidence'] <=> $a['confidence']);

        // Keep top agents; allow multi-agent for broad questions.
        $selected = array_slice($scored, 0, 3);
        if ($this->isBroadBusinessQuestion($message) && count($scored) >= 2) {
            $selected = array_slice($scored, 0, 3);
        } elseif ($selected) {
            // Prefer single best agent unless second is close.
            if (count($selected) > 1 && ($selected[0]['confidence'] - $selected[1]['confidence']) >= 0.15) {
                $selected = [$selected[0]];
            }
        }

        $toolNames = [];
        if ($base['tool']) {
            $toolNames[] = $base['tool'];
        }

        foreach ($selected as $row) {
            /** @var Agent $agent */
            $agent = $row['agent'];
            foreach ($agent->tools() as $toolName) {
                if ($this->toolsHas($toolName)) {
                    $toolNames[] = $toolName;
                }
            }
        }

        // Intent-specific tool first, then unique agent tools (cap 3 total executions).
        $toolNames = array_values(array_unique($toolNames));
        if (count($toolNames) > 3) {
            $toolNames = array_slice($toolNames, 0, 3);
        }

        if (! $toolNames && $base['tool']) {
            $toolNames = [$base['tool']];
        }

        return [
            'intent' => $base['intent'],
            'tool' => $toolNames[0] ?? $base['tool'],
            'tools' => $toolNames,
            'agents' => array_map(fn ($row) => [
                'name' => $row['agent']->name(),
                'label' => $row['agent']->label(),
                'confidence' => round($row['confidence'], 2),
            ], $selected),
            'confidence' => $selected[0]['confidence'] ?? $base['confidence'],
            'multi_agent' => count($selected) > 1,
        ];
    }

    private function toolsHas(string $name): bool
    {
        try {
            $this->tools->get($name);

            return true;
        } catch (\Throwable) {
            return false;
        }
    }

    private function isBroadBusinessQuestion(string $message): bool
    {
        return (bool) preg_match('/why|profit|decrease|overview|summary|business today|what is happening/i', $message);
    }
}
