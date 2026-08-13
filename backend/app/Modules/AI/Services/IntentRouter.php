<?php

namespace App\Modules\AI\Services;

class IntentRouter
{
    /**
     * @return array{intent: string, tool: ?string, confidence: float}
     */
    public function route(string $message): array
    {
        $text = mb_strtolower(trim($message));

        if ($this->matches($text, [
            'send.*whatsapp',
            'whatsapp reminder',
            'send.*reminder',
            'remind.*customer',
            'payment reminder',
        ])) {
            return [
                'intent' => 'send_whatsapp_reminder',
                'tool' => 'send_whatsapp_reminder',
                'confidence' => 0.92,
            ];
        }

        if ($this->matches($text, [
            'overdue',
            'haven\'t paid',
            'have not paid',
            'outstanding invoice',
            'which invoices',
            'unpaid',
            'receivable',
        ])) {
            return [
                'intent' => 'overdue_invoices',
                'tool' => 'get_overdue_invoices',
                'confidence' => 0.9,
            ];
        }

        if ($this->matches($text, [
            'business brief',
            'summary of my business',
            'business today',
            'today\'s summary',
            'how is business',
            'business overview',
            'give me a summary',
        ])) {
            return [
                'intent' => 'business_brief',
                'tool' => 'get_business_brief',
                'confidence' => 0.9,
            ];
        }

        if ($this->matches($text, [
            'forecast', 'predict', 'churn', 'cash position', 'cash flow', 'next month revenue',
        ])) {
            return [
                'intent' => 'forecast',
                'tool' => 'get_forecast',
                'confidence' => 0.9,
            ];
        }

        if ($this->matches($text, ['low stock', 'inventory', 'reorder', 'out of stock'])) {
            return [
                'intent' => 'inventory',
                'tool' => 'get_inventory_alerts',
                'confidence' => 0.9,
            ];
        }

        if ($this->matches($text, ['project.*risk', 'projects are at risk', 'delayed project', 'operations risk'])) {
            return [
                'intent' => 'operations',
                'tool' => 'get_project_risks',
                'confidence' => 0.9,
            ];
        }

        if ($this->matches($text, [
            'policy',
            'handbook',
            'sop',
            'according to',
            'knowledge base',
            'document',
            'contract says',
            'faq',
            'what is our',
            'leave policy',
            'expense policy',
            'remote work',
        ])) {
            return [
                'intent' => 'search_documents',
                'tool' => 'search_documents',
                'confidence' => 0.88,
            ];
        }

        if ($this->matches($text, ['help', 'what can you do', 'capabilities'])) {
            return [
                'intent' => 'help',
                'tool' => null,
                'confidence' => 0.8,
            ];
        }

        return [
            'intent' => 'general',
            'tool' => null,
            'confidence' => 0.4,
        ];
    }

    /**
     * @param  array<int, string>  $patterns
     */
    private function matches(string $text, array $patterns): bool
    {
        foreach ($patterns as $pattern) {
            if (preg_match('/'.$pattern.'/i', $text)) {
                return true;
            }
        }

        return false;
    }
}
