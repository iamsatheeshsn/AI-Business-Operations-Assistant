<?php

namespace App\Modules\AI\Contracts;

use App\Models\DocumentChunk;

interface VectorStore
{
    /**
     * @param  array<int, float>  $embedding
     */
    public function upsert(DocumentChunk $chunk, array $embedding, array $metadata = []): string;

    public function deleteByDocument(int $tenantId, int $documentId): void;

    /**
     * @param  array<int, float>  $queryEmbedding
     * @param  array<int, string>  $allowedAccessLevels
     * @return array<int, array{chunk: DocumentChunk, score: float}>
     */
    public function search(
        int $tenantId,
        array $queryEmbedding,
        array $allowedAccessLevels,
        int $topK = 5,
    ): array;
}
