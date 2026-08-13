<?php

namespace App\Modules\AI\RAG;

use App\Modules\AI\Contracts\EmbeddingProvider;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class OpenAiEmbeddingProvider implements EmbeddingProvider
{
    public function embed(string $text): array
    {
        $apiKey = config('ai.openai.api_key');
        if (! $apiKey) {
            throw new RuntimeException('OPENAI_API_KEY is not configured.');
        }

        $response = Http::baseUrl(rtrim((string) config('ai.openai.base_url'), '/'))
            ->withToken($apiKey)
            ->timeout(45)
            ->post('/embeddings', [
                'model' => config('ai.embeddings.openai_model', 'text-embedding-3-small'),
                'input' => mb_substr($text, 0, 8000),
            ]);

        if (! $response->successful()) {
            throw new RuntimeException('OpenAI embeddings failed: '.$response->body());
        }

        return array_map('floatval', data_get($response->json(), 'data.0.embedding', []));
    }

    public function model(): string
    {
        return (string) config('ai.embeddings.openai_model', 'text-embedding-3-small');
    }
}
