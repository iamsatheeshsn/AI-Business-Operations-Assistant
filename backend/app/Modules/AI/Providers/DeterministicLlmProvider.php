<?php

namespace App\Modules\AI\Providers;

use App\Modules\AI\Contracts\LlmProvider;

/**
 * Offline-safe provider used when no OpenAI key is configured.
 * Summarizes structured tool results into readable assistant replies.
 */
class DeterministicLlmProvider implements LlmProvider
{
    public function chat(array $messages, array $options = []): array
    {
        $toolResult = $options['tool_result'] ?? null;
        $toolResults = $options['tool_results'] ?? [];
        $agents = $options['agents'] ?? [];
        $intent = $options['intent'] ?? 'general';
        $userMessage = collect($messages)->last(fn ($m) => ($m['role'] ?? null) === 'user')['content'] ?? '';

        $content = match ($intent) {
            'overdue_invoices' => $this->summarizeOverdue($toolResult),
            'business_brief' => $this->summarizeBrief($toolResult),
            'send_whatsapp_reminder' => $this->summarizeWhatsappPlan($toolResult),
            'search_documents' => $this->summarizeDocuments($toolResult, $userMessage),
            'help' => $this->helpText(),
            default => $this->summarizeMulti($toolResults, $agents, $userMessage, $toolResult, $intent),
        };

        $inputTokens = (int) ceil(strlen($userMessage) / 4);
        $outputTokens = (int) ceil(strlen($content) / 4);

        return [
            'content' => $content,
            'model' => 'deterministic-v1',
            'input_tokens' => $inputTokens,
            'output_tokens' => $outputTokens,
            'cost' => 0,
        ];
    }

    private function summarizeOverdue(?array $result): string
    {
        if (! $result) {
            return 'I could not retrieve overdue invoices.';
        }

        $count = $result['count'] ?? 0;
        $total = number_format((float) ($result['total_outstanding'] ?? 0), 2);
        $currency = $result['currency'] ?? 'AED';

        $lines = [
            "I found {$count} overdue invoice".($count === 1 ? '' : 's')." totaling {$currency} {$total}.",
            '',
            'Aging buckets:',
        ];

        foreach ($result['buckets'] ?? [] as $bucket => $data) {
            if (($data['count'] ?? 0) === 0) {
                continue;
            }
            $lines[] = sprintf(
                '- %s: %d invoice(s), %s %s',
                $bucket,
                $data['count'],
                $currency,
                number_format((float) $data['total'], 2)
            );
        }

        $lines[] = '';
        $lines[] = 'Would you like me to prepare a WhatsApp reminder for these customers?';

        return implode("\n", $lines);
    }

    private function summarizeBrief(?array $result): string
    {
        if (! $result) {
            return 'I could not build today\'s business brief.';
        }

        $currency = $result['currency'] ?? 'AED';

        return implode("\n", [
            "Today's Business Brief",
            '',
            sprintf('Customers: %s', $result['customers_total'] ?? 0),
            sprintf('Open invoices: %s', $result['open_invoices'] ?? 0),
            sprintf('Overdue invoices: %s', $result['overdue_count'] ?? 0),
            sprintf('Outstanding: %s %s', $currency, number_format((float) ($result['outstanding_total'] ?? 0), 2)),
            sprintf('Collected (payments recorded): %s %s', $currency, number_format((float) ($result['payments_total'] ?? 0), 2)),
            sprintf('Invoices issued this month: %s', $result['invoices_this_month'] ?? 0),
            '',
            'Insights:',
            ...array_map(fn ($insight) => '- '.$insight, $result['insights'] ?? ['No major risks detected.']),
            '',
            'Recommended actions:',
            ...array_map(fn ($action) => '- '.$action, $result['recommended_actions'] ?? ['Review overdue receivables.']),
        ]);
    }

    private function summarizeWhatsappPlan(?array $result): string
    {
        if (! $result) {
            return 'I could not prepare WhatsApp reminders.';
        }

        $count = $result['recipient_count'] ?? 0;
        $total = number_format((float) ($result['total_outstanding'] ?? 0), 2);
        $currency = $result['currency'] ?? 'AED';
        $preview = $result['message_preview'] ?? '';

        return implode("\n", [
            "I found {$count} overdue customer".($count === 1 ? '' : 's')." totaling {$currency} {$total}.",
            '',
            'I will send:',
            '"'.$preview.'"',
            '',
            'This write action needs your approval before anything is sent.',
        ]);
    }

    private function summarizeDocuments(?array $result, string $question): string
    {
        if (! $result || ($result['matches'] ?? 0) === 0) {
            return "I couldn't find permitted knowledge-base documents for: \"{$question}\".";
        }

        $lines = [
            'Based on your knowledge base:',
            '',
        ];

        foreach (array_slice($result['citations'] ?? [], 0, 3) as $citation) {
            $lines[] = sprintf(
                '%s %s — %s',
                $citation['id'] ?? 'C?',
                $citation['document_title'] ?? 'Document',
                $citation['excerpt'] ?? ''
            );
            $lines[] = '';
        }

        $lines[] = 'Sources: '.implode(', ', array_map(
            fn ($c) => ($c['id'] ?? 'C?').' '.($c['document_title'] ?? 'Document'),
            $result['citations'] ?? []
        ));

        return implode("\n", $lines);
    }

    private function helpText(): string
    {
        return implode("\n", [
            'I can help with controlled business questions:',
            '- Which invoices are overdue?',
            '- Give me a summary of my business today.',
            '- Send overdue payment reminders on WhatsApp.',
            '- What is our leave policy? (knowledge base / RAG)',
            '',
            'I only use approved tools — I never query the database directly.',
        ]);
    }

    private function summarizeMulti(array $toolResults, array $agents, string $userMessage, mixed $primary, string $intent): string
    {
        if ($agents) {
            $labels = collect($agents)->pluck('label')->implode(', ');
            $lines = ["Routed to: {$labels}", ''];
        } else {
            $lines = [];
        }

        foreach ($toolResults as $tool => $result) {
            if (! is_array($result)) {
                continue;
            }
            if (isset($result['denied_permission'])) {
                $lines[] = "{$tool}: denied ({$result['denied_permission']})";
                continue;
            }

            $lines[] = match ($tool) {
                'get_sales_summary' => sprintf(
                    'Sales: %s invoices this month, revenue AED %s, %s customers.',
                    $result['invoices_this_month'] ?? 'n/a',
                    number_format((float) ($result['revenue_this_month'] ?? 0), 2),
                    $result['customers_total'] ?? 0
                ),
                'get_cash_position' => sprintf(
                    'Cash proxy: collected AED %s, receivables AED %s, net AED %s.',
                    number_format((float) ($result['collected_total'] ?? 0), 2),
                    number_format((float) ($result['open_receivables'] ?? 0), 2),
                    number_format((float) ($result['net_position_proxy'] ?? 0), 2)
                ),
                'get_inventory_alerts' => sprintf(
                    'Inventory: %s low-stock item(s) of %s tracked.',
                    $result['low_stock_count'] ?? 0,
                    $result['items_total'] ?? 0
                ),
                'get_project_risks' => sprintf(
                    'Operations: %s project(s), %s high risk.',
                    $result['projects_total'] ?? 0,
                    $result['high_risk'] ?? 0
                ),
                'get_forecast' => $this->summarizeForecast($result),
                'get_hr_brief' => 'HR: reviewed indexed policy/HR documents.',
                'get_overdue_invoices' => $this->summarizeOverdue($result),
                'get_business_brief' => $this->summarizeBrief($result),
                'search_documents' => $this->summarizeDocuments($result, $userMessage),
                default => $tool.': data retrieved.',
            };
            $lines[] = '';
        }

        if (count($lines) <= 2 && is_array($primary)) {
            return $this->fallback($userMessage);
        }

        if (! $lines) {
            return $this->fallback($userMessage);
        }

        return implode("\n", $lines);
    }

    private function summarizeForecast(array $result): string
    {
        if (isset($result['revenue']) || isset($result['cash']) || isset($result['churn'])) {
            $rev = $result['revenue']['prediction']['points'][0]['value'] ?? null;
            $high = $result['churn']['prediction']['high_risk_count'] ?? null;

            return sprintf(
                'Forecast: next-month revenue ~ AED %s; high churn-risk customers: %s. (Statistical model + explanation.)',
                $rev !== null ? number_format((float) $rev, 2) : 'n/a',
                $high ?? 'n/a'
            );
        }

        $summary = $result['explanation']['summary'] ?? 'Forecast generated.';

        return 'Forecast: '.$summary;
    }

    private function fallback(string $userMessage): string
    {
        return "I understood: \"{$userMessage}\".\n\nTry sales, finance, inventory, projects, forecasts, WhatsApp reminders, or company policies.";
    }
}
