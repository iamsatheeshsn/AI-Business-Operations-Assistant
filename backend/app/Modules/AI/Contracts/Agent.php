<?php

namespace App\Modules\AI\Contracts;

interface Agent
{
    public function name(): string;

    public function label(): string;

    /**
     * @return array<int, string>
     */
    public function tools(): array;

    /**
     * Confidence 0..1 that this agent should handle the message.
     */
    public function confidence(string $message): float;
}
