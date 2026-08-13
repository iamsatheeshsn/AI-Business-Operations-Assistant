<?php

namespace App\Modules\AI\Providers;

use App\Modules\AI\Contracts\LlmProvider;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class OpenAiLlmProvider implements LlmProvider
{
    public function chat(array $messages, array $options = []): array
    {
        $apiKey = config('ai.openai.api_key');
        if (! $apiKey) {
            throw new RuntimeException('OPENAI_API_KEY is not configured.');
        }

        $model = $options['model'] ?? config('ai.openai.model');
        $system = $options['system'] ?? 'You are an AI business operations assistant. Only summarize provided tool results. Never invent numbers.';

        $payloadMessages = array_merge(
            [['role' => 'system', 'content' => $system]],
            $messages
        );

        if (! empty($options['tool_result'])) {
            $payloadMessages[] = [
                'role' => 'system',
                'content' => 'Tool result JSON: '.json_encode($options['tool_result']),
            ];
        }

        $response = Http::baseUrl(rtrim((string) config('ai.openai.base_url'), '/'))
            ->withToken($apiKey)
            ->timeout(45)
            ->post('/chat/completions', [
                'model' => $model,
                'messages' => $payloadMessages,
                'temperature' => 0.2,
            ]);

        if (! $response->successful()) {
            throw new RuntimeException('OpenAI request failed: '.$response->body());
        }

        $json = $response->json();
        $content = data_get($json, 'choices.0.message.content', '');
        $inputTokens = (int) data_get($json, 'usage.prompt_tokens', 0);
        $outputTokens = (int) data_get($json, 'usage.completion_tokens', 0);

        return [
            'content' => $content,
            'model' => $model,
            'input_tokens' => $inputTokens,
            'output_tokens' => $outputTokens,
            'cost' => round(($inputTokens * 0.00000015) + ($outputTokens * 0.0000006), 6),
        ];
    }
}
