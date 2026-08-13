<?php

namespace App\Modules\AI\RAG;

use App\Modules\AI\Contracts\EmbeddingProvider;

/**
 * Deterministic local embeddings for offline/dev use.
 * Not semantic SOTA — good enough for keyword-heavy policy retrieval demos.
 */
class LocalHashEmbeddingProvider implements EmbeddingProvider
{
    public function __construct(private readonly int $dimensions = 256) {}

    public function embed(string $text): array
    {
        $vector = array_fill(0, $this->dimensions, 0.0);
        $tokens = $this->tokenize($text);

        if (! $tokens) {
            return $vector;
        }

        foreach ($tokens as $token) {
            $index = (int) (crc32($token) % $this->dimensions);
            if ($index < 0) {
                $index += $this->dimensions;
            }
            $vector[$index] += 1.0;

            // bigram boost
            $bigramIndex = (int) (crc32('b:'.$token) % $this->dimensions);
            if ($bigramIndex < 0) {
                $bigramIndex += $this->dimensions;
            }
            $vector[$bigramIndex] += 0.5;
        }

        return $this->normalize($vector);
    }

    public function model(): string
    {
        return 'local-hash-v1';
    }

    /**
     * @return array<int, string>
     */
    private function tokenize(string $text): array
    {
        $text = mb_strtolower($text);
        $text = preg_replace('/[^a-z0-9\s]/u', ' ', $text) ?? '';
        $parts = preg_split('/\s+/', trim($text)) ?: [];

        return array_values(array_filter($parts, fn ($t) => mb_strlen($t) > 2));
    }

    /**
     * @param  array<int, float>  $vector
     * @return array<int, float>
     */
    private function normalize(array $vector): array
    {
        $norm = sqrt(array_sum(array_map(fn ($v) => $v * $v, $vector)));
        if ($norm <= 0.0) {
            return $vector;
        }

        return array_map(fn ($v) => $v / $norm, $vector);
    }
}
