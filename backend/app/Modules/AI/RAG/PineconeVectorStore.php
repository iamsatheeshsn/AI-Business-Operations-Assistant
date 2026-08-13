<?php

namespace App\Modules\AI\RAG;

use App\Models\Document;
use App\Models\DocumentChunk;
use App\Modules\AI\Contracts\VectorStore;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * Pinecone serverless / pod index via REST API.
 * Chunk text stays in MySQL; vectors live in tenant namespaces.
 */
class PineconeVectorStore implements VectorStore
{
    public function upsert(DocumentChunk $chunk, array $embedding, array $metadata = []): string
    {
        $vectorId = $chunk->vector_id ?: ('doc_'.$chunk->document_id.'_'.$chunk->chunk_index.'_'.Str::lower(Str::random(6)));
        $namespace = $this->namespaceFor((int) $chunk->tenant_id);

        $accessLevel = $chunk->document?->access_level
            ?? Document::query()->whereKey($chunk->document_id)->value('access_level')
            ?? 'company';

        $this->request('POST', '/vectors/upsert', [
            'namespace' => $namespace,
            'vectors' => [[
                'id' => $vectorId,
                'values' => array_values($embedding),
                'metadata' => array_filter([
                    'tenant_id' => (int) $chunk->tenant_id,
                    'document_id' => (int) $chunk->document_id,
                    'chunk_id' => (int) $chunk->id,
                    'chunk_index' => (int) $chunk->chunk_index,
                    'access_level' => (string) $accessLevel,
                    ...$metadata,
                ], fn ($value) => $value !== null),
            ]],
        ]);

        $chunk->update([
            'vector_id' => $vectorId,
            // Keep a local copy for offline/debug fallback; Pinecone is source of truth for search.
            'embedding' => $embedding,
            'metadata' => array_merge($chunk->metadata ?? [], $metadata, [
                'vector_backend' => 'pinecone',
                'namespace' => $namespace,
            ]),
        ]);

        return $vectorId;
    }

    public function deleteByDocument(int $tenantId, int $documentId): void
    {
        $chunks = DocumentChunk::query()
            ->where('tenant_id', $tenantId)
            ->where('document_id', $documentId)
            ->get(['id', 'vector_id']);

        $ids = $chunks->pluck('vector_id')->filter()->values()->all();

        if ($ids) {
            try {
                $this->request('POST', '/vectors/delete', [
                    'namespace' => $this->namespaceFor($tenantId),
                    'ids' => $ids,
                ]);
            } catch (\Throwable $e) {
                Log::warning('pinecone.delete_failed', [
                    'tenant_id' => $tenantId,
                    'document_id' => $documentId,
                    'error' => $e->getMessage(),
                ]);
            }
        }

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
        if (! $allowedAccessLevels) {
            return [];
        }

        $response = $this->request('POST', '/query', [
            'namespace' => $this->namespaceFor($tenantId),
            'vector' => array_values($queryEmbedding),
            'topK' => $topK,
            'includeMetadata' => true,
            'filter' => [
                'access_level' => ['$in' => array_values($allowedAccessLevels)],
                'tenant_id' => ['$eq' => $tenantId],
            ],
        ]);

        $matches = $response['matches'] ?? [];
        if (! is_array($matches) || $matches === []) {
            return [];
        }

        $chunkIds = collect($matches)
            ->map(fn ($match) => (int) data_get($match, 'metadata.chunk_id'))
            ->filter()
            ->unique()
            ->values()
            ->all();

        $chunks = DocumentChunk::query()
            ->with('document')
            ->where('tenant_id', $tenantId)
            ->whereIn('id', $chunkIds)
            ->whereHas('document', function ($query) use ($allowedAccessLevels) {
                $query->where('status', Document::STATUS_INDEXED)
                    ->whereIn('access_level', $allowedAccessLevels);
            })
            ->get()
            ->keyBy('id');

        $scored = [];
        foreach ($matches as $match) {
            $chunkId = (int) data_get($match, 'metadata.chunk_id');
            $chunk = $chunks->get($chunkId);
            if (! $chunk) {
                continue;
            }
            $scored[] = [
                'chunk' => $chunk,
                'score' => (float) ($match['score'] ?? 0),
            ];
        }

        usort($scored, fn ($a, $b) => $b['score'] <=> $a['score']);

        return array_slice($scored, 0, $topK);
    }

    private function namespaceFor(int $tenantId): string
    {
        $prefix = trim((string) config('ai.pinecone.namespace_prefix', 'tenant'));

        return $prefix.'_'.$tenantId;
    }

    /**
     * @return array<string, mixed>
     */
    private function request(string $method, string $path, array $payload = []): array
    {
        $apiKey = (string) config('ai.pinecone.api_key');
        $host = rtrim((string) config('ai.pinecone.host'), '/');

        if ($apiKey === '' || $host === '') {
            throw new RuntimeException('Pinecone is not configured (PINECONE_API_KEY / PINECONE_HOST).');
        }

        $url = str_starts_with($host, 'http') ? $host.$path : 'https://'.$host.$path;

        $response = Http::withHeaders([
            'Api-Key' => $apiKey,
            'Content-Type' => 'application/json',
            'Accept' => 'application/json',
        ])->{strtolower($method)}($url, $payload);

        if (! $response->successful()) {
            throw new RuntimeException(
                'Pinecone API error ('.$response->status().'): '.($response->json('message') ?? $response->body())
            );
        }

        return $response->json() ?? [];
    }
}
