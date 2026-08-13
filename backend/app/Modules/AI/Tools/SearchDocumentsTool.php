<?php

namespace App\Modules\AI\Tools;

use App\Models\User;
use App\Modules\AI\Contracts\AiTool;
use App\Modules\AI\RAG\RagRetriever;

class SearchDocumentsTool implements AiTool
{
    public function __construct(private readonly RagRetriever $retriever) {}

    public function name(): string
    {
        return 'search_documents';
    }

    public function description(): string
    {
        return 'Permission-aware RAG search over tenant knowledge base documents.';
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
        $query = trim((string) ($input['query'] ?? ''));
        if ($query === '') {
            return [
                'matches' => 0,
                'citations' => [],
                'contexts' => [],
                'answer_hint' => 'No query provided.',
            ];
        }

        $result = $this->retriever->retrieve($user, $query, (int) ($input['top_k'] ?? 5));

        return [
            ...$result,
            'answer_hint' => $result['matches'] > 0
                ? 'Answer using only the provided contexts and cite sources like [C1].'
                : 'No permitted documents matched this question.',
        ];
    }
}
