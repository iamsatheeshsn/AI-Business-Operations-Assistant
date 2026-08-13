<?php

namespace App\Modules\AI\Contracts;

interface LlmProvider
{
    /**
     * @param  array<int, array{role: string, content: string}>  $messages
     * @return array{content: string, model: string, input_tokens: int, output_tokens: int, cost: float}
     */
    public function chat(array $messages, array $options = []): array;
}
