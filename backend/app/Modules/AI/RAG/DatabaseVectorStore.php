<?php

namespace App\Modules\AI\RAG;

use App\Models\Document;
use App\Models\DocumentChunk;
use App\Modules\AI\Contracts\VectorStore;
use Illuminate\Support\Str;

class DatabaseVectorStore implements VectorStore
{
    public function upsert(DocumentChunk $chunk, array $embedding, array $metadata = []): string
    {
        $vectorId = $chunk->vector_id ?: ('doc_'.$chunk->document_id.'_'.$chunk->chunk_index.'_'.Str::lower(Str::random(6)));

        $chunk->update([
            'vector_id' => $vectorId,
            'embedding' => $embedding,
            'metadata' => array_merge($chunk->metadata ?? [], $metadata),
        ]);

        return $vectorId;
    }

    public function deleteByDocument(int $tenantId, int $documentId): void
    {
        DocumentChunk::query()
            ->where('tenant_id', $tenantId)
            ->where('document_id', $documentId)
            ->delete();
    }

    public function search(
        int $tenantId,
        array $queryEmbedding,
        array $allowedAccessLevels,
        int $topK = 5,
    ): array {
        $chunks = DocumentChunk::query()
            ->with('document')
            ->where('tenant_id', $tenantId)
            ->whereHas('document', function ($query) use ($allowedAccessLevels) {
                $query->where('status', Document::STATUS_INDEXED)
                    ->whereIn('access_level', $allowedAccessLevels);
            })
            ->whereNotNull('embedding')
            ->get();

        $scored = [];

        foreach ($chunks as $chunk) {
            $score = $this->cosine($queryEmbedding, $chunk->embedding ?? []);
            if ($score <= 0) {
                continue;
            }
            $scored[] = ['chunk' => $chunk, 'score' => $score];
        }

        usort($scored, fn ($a, $b) => $b['score'] <=> $a['score']);

        return array_slice($scored, 0, $topK);
    }

    /**
     * @param  array<int, float>  $a
     * @param  array<int, float>  $b
     */
    private function cosine(array $a, array $b): float
    {
        $len = min(count($a), count($b));
        if ($len === 0) {
            return 0.0;
        }

        $dot = 0.0;
        $normA = 0.0;
        $normB = 0.0;

        for ($i = 0; $i < $len; $i++) {
            $dot += $a[$i] * $b[$i];
            $normA += $a[$i] * $a[$i];
            $normB += $b[$i] * $b[$i];
        }

        if ($normA <= 0.0 || $normB <= 0.0) {
            return 0.0;
        }

        return $dot / (sqrt($normA) * sqrt($normB));
    }
}
