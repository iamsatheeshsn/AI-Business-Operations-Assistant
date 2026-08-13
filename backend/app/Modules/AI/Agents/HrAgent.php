<?php

namespace App\Modules\AI\Agents;

class HrAgent extends BaseKeywordAgent
{
    public function name(): string
    {
        return 'hr';
    }

    public function label(): string
    {
        return 'HR Agent';
    }

    public function tools(): array
    {
        return ['search_documents', 'get_hr_brief'];
    }

    protected function keywords(): array
    {
        return ['hr', 'leave', 'employee', 'attendance', 'payroll', 'handbook', 'sick leave', 'remote work'];
    }
}
