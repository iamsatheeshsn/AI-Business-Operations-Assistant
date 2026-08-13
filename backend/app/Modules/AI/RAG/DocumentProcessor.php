<?php

namespace App\Modules\AI\RAG;

use App\Models\Document;
use App\Models\DocumentChunk;
use App\Modules\AI\Contracts\EmbeddingProvider;
use App\Modules\AI\Contracts\VectorStore;
use Illuminate\Support\Facades\DB;
use Throwable;

class DocumentProcessor
{
    public function __construct(
        private readonly TextExtractor $extractor,
        private readonly Chunker $chunker,
        private readonly EmbeddingProvider $embeddings,
        private readonly VectorStore $vectors,
    ) {}

    public function process(Document $document): Document
    {
        $document->update([
            'status' => Document::STATUS_PROCESSING,
            'error' => null,
        ]);

        try {
            $text = $this->extractor->extract(
                $document->disk,
                $document->path,
                $document->mime_type,
                $document->original_name,
            );

            if ($text === '') {
                throw new \RuntimeException('No extractable text found in document.');
            }

            $chunks = $this->chunker->chunk($text);

            DB::transaction(function () use ($document, $chunks) {
                $this->vectors->deleteByDocument((int) $document->tenant_id, (int) $document->id);

                foreach ($chunks as $index => $content) {
                    $chunk = DocumentChunk::query()->create([
                        'document_id' => $document->id,
                        'tenant_id' => $document->tenant_id,
                        'chunk_index' => $index,
                        'content' => $content,
                        'metadata' => [
                            'tenant_id' => $document->tenant_id,
                            'document_id' => $document->id,
                            'document_type' => $document->document_type,
                            'access_level' => $document->access_level,
                            'created_by' => $document->uploaded_by,
                            'version' => $document->version,
                            'title' => $document->title,
                        ],
                    ]);

                    $embedding = $this->embeddings->embed($content);
                    $this->vectors->upsert($chunk, $embedding, [
                        'embedding_model' => $this->embeddings->model(),
                    ]);
                }

                $document->update([
                    'status' => Document::STATUS_INDEXED,
                    'chunk_count' => count($chunks),
                    'error' => null,
                ]);
            });
        } catch (Throwable $e) {
            $document->update([
                'status' => Document::STATUS_FAILED,
                'error' => $e->getMessage(),
                'chunk_count' => 0,
            ]);
        }

        return $document->fresh('chunks');
    }
}
