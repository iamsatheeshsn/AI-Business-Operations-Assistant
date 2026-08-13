<?php

namespace App\Modules\AI\Tools;

use App\Models\Document;
use App\Models\User;
use App\Modules\AI\Contracts\AiTool;
use App\Modules\AI\RAG\RagRetriever;

class GetHrBriefTool implements AiTool
{
    public function __construct(private readonly RagRetriever $retriever) {}

    public function name(): string
    {
        return 'get_hr_brief';
    }

    public function description(): string
    {
        return 'HR brief from indexed HR/company policy documents.';
    }

    public function permission(): ?string
    {
        return 'ai.chat';
    }

    public function isWrite(): bool
    {
        return false;
    }

    public function execute(User $user, array $input = []): array
    {
        $docs = Document::query()
            ->where('tenant_id', $user->tenant_id)
            ->whereIn('document_type', ['hr', 'policy'])
            ->where('status', Document::STATUS_INDEXED)
            ->count();

        $rag = $this->retriever->retrieve($user, $input['query'] ?? 'employee leave attendance policy', 3);

        return [
            'hr_documents_indexed' => $docs,
            'rag' => $rag,
        ];
    }
}
