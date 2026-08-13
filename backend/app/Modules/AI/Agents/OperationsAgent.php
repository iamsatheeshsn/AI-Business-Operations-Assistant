<?php

namespace App\Modules\AI\Agents;

class OperationsAgent extends BaseKeywordAgent
{
    public function name(): string
    {
        return 'operations';
    }

    public function label(): string
    {
        return 'Operations Agent';
    }

    public function tools(): array
    {
        return ['get_project_risks'];
    }

    protected function keywords(): array
    {
        return ['project', 'operations', 'delayed', 'at risk', 'task', 'milestone', 'delivery'];
    }
}
