<?php

namespace App\Modules\AI\Agents;

use App\Modules\AI\Contracts\Agent;

abstract class BaseKeywordAgent implements Agent
{
    /**
     * @return array<int, string>
     */
    abstract protected function keywords(): array;

    public function confidence(string $message): float
    {
        $text = mb_strtolower($message);
        $hits = 0;

        foreach ($this->keywords() as $keyword) {
            if (preg_match('/'.$keyword.'/i', $text)) {
                $hits++;
            }
        }

        if ($hits === 0) {
            return 0.0;
        }

        return min(0.95, 0.55 + ($hits * 0.12));
    }
}
