<?php

namespace App\Console\Commands;

use App\Services\AutomationEngine;
use Illuminate\Console\Command;

class RunAutomationsCommand extends Command
{
    protected $signature = 'automations:run';

    protected $description = 'Evaluate active automations and execute matching workflows';

    public function handle(AutomationEngine $engine): int
    {
        $runs = $engine->runDueAutomations();
        $this->info('Automation runs completed: '.count($runs));

        foreach ($runs as $run) {
            $this->line("#{$run->id} automation={$run->automation_id} status={$run->status}");
        }

        return self::SUCCESS;
    }
}
