<?php

namespace App\Jobs;

use App\Models\Document;
use App\Modules\AI\RAG\DocumentProcessor;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class ProcessDocumentJob implements ShouldQueue
{
    use Queueable;

    public function __construct(public readonly int $documentId) {}

    public function handle(DocumentProcessor $processor): void
    {
        $document = Document::query()->find($this->documentId);
        if (! $document) {
            return;
        }

        $processor->process($document);
    }
}
