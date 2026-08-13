<?php

namespace App\Modules\AI\Agents;

class DocumentAgent extends BaseKeywordAgent
{
    public function name(): string
    {
        return 'document';
    }

    public function label(): string
    {
        return 'Document Agent';
    }

    public function tools(): array
    {
        return ['search_documents'];
    }

    protected function keywords(): array
    {
        return ['policy', 'sop', 'document', 'contract', 'knowledge', 'according to', 'faq', 'handbook'];
    }
}
