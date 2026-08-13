<?php

namespace App\Modules\AI\Contracts;

interface WhatsAppSender
{
    /**
     * @param  array<int, array{customer:?string,whatsapp:?string,invoice_numbers:array<int,string>,balance_due:float}>  $recipients
     * @return array{driver:string,sent:int,failed?:int,deliveries:array<int,array<string,mixed>>}
     */
    public function sendReminders(array $recipients, string $template): array;
}
