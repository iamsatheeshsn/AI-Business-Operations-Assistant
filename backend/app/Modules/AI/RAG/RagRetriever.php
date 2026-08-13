<?php

namespace App\Modules\AI\RAG;

use App\Models\User;
use App\Modules\AI\Contracts\EmbeddingProvider;
use App\Modules\AI\Contracts\VectorStore;

class RagRetriever
{
    public function __construct(
        private readonly EmbeddingProvider $embeddings,
        private readonly VectorStore $vectors,
        private readonly RetrievalGuard $guard,
    ) {}

    /**
     * @return array{
     *   query: string,
     *   matches: int,
     *   citations: array<int, array<string, mixed>>,
     *   contexts: array<int, string>
     * }
     */
    public function retrieve(User $user, string $query, int $topK = 5): array
    {
        $allowed = $this->guard->allowedAccessLevels($user);
        $embedding = $this->embeddings->embed($query);
        $hits = $this->vectors->search((int) $user->tenant_id, $embedding, $allowed, $topK);

        $citations = [];
        $contexts = [];

        foreach ($hits as $rank => $hit) {
            /** @var \App\Models\DocumentChunk $chunk */
            $chunk = $hit['chunk'];
            $document = $chunk->document;

            // Hard tenant verification before LLM context assembly.
            if ((int) $chunk->tenant_id !== (int) $user->tenant_id) {
                continue;
            }
            if ($document && (int) $document->tenant_id !== (int) $user->tenant_id) {
                continue;
            }
            if ($document && ! in_array($document->access_level, $allowed, true)) {
                continue;
            }

            $citationId = 'C'.($rank + 1);
            $excerpt = mb_substr($chunk->content, 0, 280);

            $citations[] = [
                'id' => $citationId,
                'document_id' => $document?->id,
                'document_title' => $document?->title,
                'document_type' => $document?->document_type,
                'access_level' => $document?->access_level,
                'chunk_index' => $chunk->chunk_index,
                'score' => round($hit['score'], 4),
                'excerpt' => $excerpt,
            ];

            $contexts[] = "[{$citationId}] {$document?->title}\n{$chunk->content}";
        }

        return [
            'query' => $query,
            'matches' => count($citations),
            'citations' => $citations,
            'contexts' => $contexts,
            'allowed_access_levels' => $allowed,
        ];
    }
}
