<?php

namespace App\Modules\AI\Services;

use App\Modules\AI\Contracts\WhatsAppSender;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;

/**
 * Meta WhatsApp Cloud API sender.
 *
 * @see https://developers.facebook.com/docs/whatsapp/cloud-api
 */
class WhatsAppCloudService implements WhatsAppSender
{
    public function sendReminders(array $recipients, string $template): array
    {
        $token = (string) config('ai.whatsapp.cloud.access_token');
        $phoneNumberId = (string) config('ai.whatsapp.cloud.phone_number_id');
        $version = (string) config('ai.whatsapp.cloud.api_version', 'v21.0');

        if ($token === '' || $phoneNumberId === '') {
            throw new RuntimeException('WhatsApp Cloud API is not configured (token / phone number id).');
        }

        $mode = (string) config('ai.whatsapp.cloud.message_mode', 'text');
        $templateName = (string) config('ai.whatsapp.cloud.template_name', 'invoice_reminder');
        $templateLang = (string) config('ai.whatsapp.cloud.template_language', 'en');
        $base = rtrim((string) config('ai.whatsapp.cloud.base_url', 'https://graph.facebook.com'), '/');

        $deliveries = [];
        $sent = 0;
        $failed = 0;

        foreach ($recipients as $recipient) {
            $to = $this->normalizePhone((string) ($recipient['whatsapp'] ?? ''));
            $invoiceList = implode(', ', $recipient['invoice_numbers'] ?? []);
            $body = str_replace('{{invoice}}', $invoiceList ?: 'your invoice', $template);

            if ($to === '') {
                $failed++;
                $deliveries[] = [
                    'delivery_id' => null,
                    'to' => null,
                    'customer' => $recipient['customer'] ?? null,
                    'body' => $body,
                    'status' => 'failed',
                    'error' => 'Missing WhatsApp number',
                ];
                continue;
            }

            $payload = $mode === 'template'
                ? $this->templatePayload($to, $templateName, $templateLang, $invoiceList ?: 'your invoice', $recipient)
                : $this->textPayload($to, $body);

            try {
                $response = Http::withToken($token)
                    ->acceptJson()
                    ->asJson()
                    ->post("{$base}/{$version}/{$phoneNumberId}/messages", $payload);

                if (! $response->successful()) {
                    $failed++;
                    $deliveries[] = [
                        'delivery_id' => null,
                        'to' => $to,
                        'customer' => $recipient['customer'] ?? null,
                        'body' => $body,
                        'status' => 'failed',
                        'error' => $response->json('error.message') ?? $response->body(),
                    ];
                    Log::warning('whatsapp.cloud.send_failed', [
                        'to' => $to,
                        'status' => $response->status(),
                        'body' => $response->json(),
                    ]);
                    continue;
                }

                $messageId = data_get($response->json(), 'messages.0.id');
                $sent++;
                $deliveries[] = [
                    'delivery_id' => $messageId,
                    'to' => $to,
                    'customer' => $recipient['customer'] ?? null,
                    'body' => $body,
                    'status' => 'accepted',
                    'mode' => $mode,
                ];
            } catch (\Throwable $e) {
                $failed++;
                $deliveries[] = [
                    'delivery_id' => null,
                    'to' => $to,
                    'customer' => $recipient['customer'] ?? null,
                    'body' => $body,
                    'status' => 'failed',
                    'error' => $e->getMessage(),
                ];
                Log::error('whatsapp.cloud.exception', ['to' => $to, 'error' => $e->getMessage()]);
            }
        }

        return [
            'driver' => 'cloud',
            'sent' => $sent,
            'failed' => $failed,
            'deliveries' => $deliveries,
        ];
    }

    private function textPayload(string $to, string $body): array
    {
        return [
            'messaging_product' => 'whatsapp',
            'recipient_type' => 'individual',
            'to' => $to,
            'type' => 'text',
            'text' => [
                'preview_url' => false,
                'body' => mb_substr($body, 0, 4096),
            ],
        ];
    }

    /**
     * @param  array<string, mixed>  $recipient
     */
    private function templatePayload(
        string $to,
        string $templateName,
        string $language,
        string $invoiceList,
        array $recipient,
    ): array {
        $customer = (string) ($recipient['customer'] ?? 'Customer');
        $balance = number_format((float) ($recipient['balance_due'] ?? 0), 2, '.', '');

        return [
            'messaging_product' => 'whatsapp',
            'recipient_type' => 'individual',
            'to' => $to,
            'type' => 'template',
            'template' => [
                'name' => $templateName,
                'language' => ['code' => $language],
                'components' => [
                    [
                        'type' => 'body',
                        'parameters' => [
                            ['type' => 'text', 'text' => mb_substr($customer, 0, 60)],
                            ['type' => 'text', 'text' => mb_substr($invoiceList, 0, 60)],
                            ['type' => 'text', 'text' => $balance],
                        ],
                    ],
                ],
            ],
        ];
    }

    private function normalizePhone(string $phone): string
    {
        return preg_replace('/\D+/', '', $phone) ?? '';
    }
}
