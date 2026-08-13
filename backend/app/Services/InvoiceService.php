<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\Invoice;
use App\Models\Payment;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class InvoiceService
{
    public function create(int $tenantId, array $data): Invoice
    {
        return DB::transaction(function () use ($tenantId, $data) {
            $customer = Customer::query()
                ->where('tenant_id', $tenantId)
                ->whereKey($data['customer_id'])
                ->firstOrFail();

            $invoice = Invoice::query()->create([
                'tenant_id' => $tenantId,
                'customer_id' => $customer->id,
                'number' => $data['number'] ?? $this->nextNumber($tenantId),
                'status' => $data['status'] ?? Invoice::STATUS_SENT,
                'currency' => $data['currency'] ?? 'AED',
                'issue_date' => $data['issue_date'],
                'due_date' => $data['due_date'],
                'notes' => $data['notes'] ?? null,
                'subtotal' => 0,
                'tax_total' => 0,
                'total' => 0,
                'amount_paid' => 0,
                'balance_due' => 0,
            ]);

            $this->syncItems($invoice, $data['items'] ?? []);
            $this->recalculate($invoice);

            return $invoice->fresh(['customer', 'items', 'payments']);
        });
    }

    public function update(Invoice $invoice, array $data): Invoice
    {
        return DB::transaction(function () use ($invoice, $data) {
            if (isset($data['customer_id'])) {
                Customer::query()
                    ->where('tenant_id', $invoice->tenant_id)
                    ->whereKey($data['customer_id'])
                    ->firstOrFail();
            }

            $invoice->fill(collect($data)->only([
                'customer_id',
                'number',
                'status',
                'currency',
                'issue_date',
                'due_date',
                'notes',
            ])->all());
            $invoice->save();

            if (array_key_exists('items', $data)) {
                $invoice->items()->delete();
                $this->syncItems($invoice, $data['items'] ?? []);
            }

            $this->recalculate($invoice);

            return $invoice->fresh(['customer', 'items', 'payments']);
        });
    }

    public function recordPayment(Invoice $invoice, array $data): Payment
    {
        return DB::transaction(function () use ($invoice, $data) {
            if (in_array($invoice->status, [Invoice::STATUS_VOID, Invoice::STATUS_DRAFT], true)) {
                throw ValidationException::withMessages([
                    'invoice' => ['Payments cannot be recorded on draft or void invoices.'],
                ]);
            }

            $amount = round((float) $data['amount'], 2);

            if ($amount <= 0) {
                throw ValidationException::withMessages([
                    'amount' => ['Payment amount must be greater than zero.'],
                ]);
            }

            if ($amount > (float) $invoice->balance_due + 0.00001) {
                throw ValidationException::withMessages([
                    'amount' => ['Payment exceeds invoice balance due.'],
                ]);
            }

            $payment = Payment::query()->create([
                'tenant_id' => $invoice->tenant_id,
                'invoice_id' => $invoice->id,
                'amount' => $amount,
                'currency' => $data['currency'] ?? $invoice->currency,
                'method' => $data['method'] ?? 'bank_transfer',
                'paid_at' => $data['paid_at'],
                'reference' => $data['reference'] ?? null,
                'notes' => $data['notes'] ?? null,
            ]);

            $this->recalculate($invoice);

            return $payment->fresh('invoice');
        });
    }

    public function recalculate(Invoice $invoice): Invoice
    {
        $invoice->load(['items', 'payments']);

        $subtotal = round((float) $invoice->items->sum('line_subtotal'), 2);
        $taxTotal = round((float) $invoice->items->sum('line_tax'), 2);
        $total = round($subtotal + $taxTotal, 2);
        $amountPaid = round((float) $invoice->payments->sum('amount'), 2);
        $balanceDue = round(max(0, $total - $amountPaid), 2);

        $status = $invoice->status;

        if ($status !== Invoice::STATUS_VOID && $status !== Invoice::STATUS_DRAFT) {
            if ($balanceDue <= 0 && $total > 0) {
                $status = Invoice::STATUS_PAID;
            } elseif ($balanceDue > 0 && $invoice->due_date->lt(now()->startOfDay())) {
                // Keep overdue even when partially paid — aging/AI tools key off this.
                $status = Invoice::STATUS_OVERDUE;
            } elseif ($amountPaid > 0 && $balanceDue > 0) {
                $status = Invoice::STATUS_PARTIAL;
            } else {
                $status = Invoice::STATUS_SENT;
            }
        }

        $invoice->forceFill([
            'subtotal' => $subtotal,
            'tax_total' => $taxTotal,
            'total' => $total,
            'amount_paid' => $amountPaid,
            'balance_due' => $balanceDue,
            'status' => $status,
        ])->save();

        return $invoice;
    }

    /**
     * @return array{
     *   count:int,
     *   total_outstanding:float,
     *   buckets: array<string, array{count:int, total:float}>,
     *   invoices: \Illuminate\Support\Collection
     * }
     */
    public function overdueSummary(int $tenantId): array
    {
        $invoices = Invoice::query()
            ->with('customer')
            ->where('tenant_id', $tenantId)
            ->overdue()
            ->orderBy('due_date')
            ->get();

        $buckets = [
            '1_30' => ['count' => 0, 'total' => 0.0],
            '31_60' => ['count' => 0, 'total' => 0.0],
            '61_90' => ['count' => 0, 'total' => 0.0],
            '90_plus' => ['count' => 0, 'total' => 0.0],
        ];

        foreach ($invoices as $invoice) {
            $bucket = $invoice->agingBucket();
            if (! $bucket || $bucket === 'current' || ! isset($buckets[$bucket])) {
                continue;
            }
            $buckets[$bucket]['count']++;
            $buckets[$bucket]['total'] = round($buckets[$bucket]['total'] + (float) $invoice->balance_due, 2);
        }

        return [
            'count' => $invoices->count(),
            'total_outstanding' => round((float) $invoices->sum('balance_due'), 2),
            'currency' => 'AED',
            'buckets' => $buckets,
            'invoices' => $invoices,
        ];
    }

    private function syncItems(Invoice $invoice, array $items): void
    {
        foreach ($items as $item) {
            $quantity = round((float) ($item['quantity'] ?? 1), 2);
            $unitPrice = round((float) ($item['unit_price'] ?? 0), 2);
            $taxRate = round((float) ($item['tax_rate'] ?? 5), 2);
            $lineSubtotal = round($quantity * $unitPrice, 2);
            $lineTax = round($lineSubtotal * ($taxRate / 100), 2);
            $lineTotal = round($lineSubtotal + $lineTax, 2);

            $invoice->items()->create([
                'description' => $item['description'],
                'quantity' => $quantity,
                'unit_price' => $unitPrice,
                'tax_rate' => $taxRate,
                'line_subtotal' => $lineSubtotal,
                'line_tax' => $lineTax,
                'line_total' => $lineTotal,
            ]);
        }
    }

    private function nextNumber(int $tenantId): string
    {
        $year = now()->format('Y');
        $count = Invoice::query()
            ->where('tenant_id', $tenantId)
            ->whereYear('created_at', now()->year)
            ->count() + 1;

        return sprintf('INV-%s-%04d', $year, $count);
    }
}
