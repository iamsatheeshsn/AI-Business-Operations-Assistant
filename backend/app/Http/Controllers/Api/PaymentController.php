<?php

namespace App\Http\Controllers\Api;

use App\Core\Audit\AuditLogger;
use App\Http\Controllers\Controller;
use App\Http\Resources\InvoiceResource;
use App\Http\Resources\PaymentResource;
use App\Models\Invoice;
use App\Models\Payment;
use App\Services\InvoiceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PaymentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $payments = Payment::query()
            ->with('invoice.customer')
            ->when($request->integer('invoice_id'), fn ($q, int $invoiceId) => $q->where('invoice_id', $invoiceId))
            ->orderByDesc('paid_at')
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'data' => PaymentResource::collection($payments),
        ]);
    }

    public function store(
        Request $request,
        Invoice $invoice,
        InvoiceService $invoices,
        AuditLogger $audit,
    ): JsonResponse {
        $data = $request->validate([
            'amount' => ['required', 'numeric', 'gt:0'],
            'currency' => ['nullable', 'string', 'size:3'],
            'method' => ['nullable', 'string', 'max:50'],
            'paid_at' => ['required', 'date'],
            'reference' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string'],
        ]);

        $payment = $invoices->recordPayment($invoice, $data);

        $audit->log('finance.payment.created', $request->user(), $payment, [
            'invoice_id' => $invoice->id,
            'amount' => $payment->amount,
        ], $request);

        $invoice->refresh()->load(['customer', 'items', 'payments']);

        return response()->json([
            'payment' => new PaymentResource($payment),
            'invoice' => new InvoiceResource($invoice),
        ], 201);
    }
}
