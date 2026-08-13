<?php

namespace App\Modules\AI\Services;

use App\Modules\AI\Contracts\WhatsAppSender;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class WhatsAppStubService implements WhatsAppSender
{
    public function sendReminders(array $recipients, string $template): array
    {
        $deliveries = [];

        foreach ($recipients as $recipient) {
            $invoiceList = implode(', ', $recipient['invoice_numbers'] ?? []);
            $body = str_replace('{{invoice}}', $invoiceList ?: 'your invoice', $template);
            $deliveryId = 'stub_'.Str::lower(Str::random(12));

            $deliveries[] = [
                'delivery_id' => $deliveryId,
                'to' => $recipient['whatsapp'] ?: 'unknown',
                'customer' => $recipient['customer'],
                'body' => $body,
                'status' => 'queued_stub',
            ];

            Log::info('whatsapp.stub.send', end($deliveries));
        }

        return [
            'driver' => 'stub',
            'sent' => count($deliveries),
            'failed' => 0,
            'deliveries' => $deliveries,
        ];
    }
}
