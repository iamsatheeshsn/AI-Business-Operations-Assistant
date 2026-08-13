<?php

namespace App\Http\Controllers\Api;

use App\Core\Audit\AuditLogger;
use App\Core\Tenant\TenantContext;
use App\Http\Controllers\Controller;
use App\Http\Resources\InvoiceResource;
use App\Models\Invoice;
use App\Services\InvoiceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class InvoiceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $invoices = Invoice::query()
            ->with('customer')
            ->when($request->string('status')->toString(), fn ($q, string $status) => $q->where('status', $status))
            ->when($request->integer('customer_id'), fn ($q, int $customerId) => $q->where('customer_id', $customerId))
            ->when($request->boolean('overdue'), fn ($q) => $q->overdue())
            ->orderByDesc('issue_date')
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'data' => InvoiceResource::collection($invoices),
        ]);
    }

    public function store(
        Request $request,
        TenantContext $tenantContext,
        InvoiceService $invoices,
        AuditLogger $audit,
    ): JsonResponse {
        $tenant = $tenantContext->ensure();

        $data = $this->validatedPayload($request, creating: true);
        $invoice = $invoices->create($tenant->id, $data);

        $audit->log('finance.invoice.created', $request->user(), $invoice, [
            'number' => $invoice->number,
        ], $request);

        return response()->json(['invoice' => new InvoiceResource($invoice)], 201);
    }

    public function show(Invoice $invoice): InvoiceResource
    {
        $invoice->load(['customer', 'items', 'payments']);

        return new InvoiceResource($invoice);
    }

    public function update(
        Request $request,
        Invoice $invoice,
        InvoiceService $invoices,
        AuditLogger $audit,
    ): JsonResponse {
        $data = $this->validatedPayload($request, creating: false);
        $invoice = $invoices->update($invoice, $data);

        $audit->log('finance.invoice.updated', $request->user(), $invoice, array_keys($data), $request);

        return response()->json(['invoice' => new InvoiceResource($invoice)]);
    }

    public function overdue(TenantContext $tenantContext, InvoiceService $invoices): JsonResponse
    {
        $summary = $invoices->overdueSummary($tenantContext->ensure()->id);

        return response()->json([
            'count' => $summary['count'],
            'total_outstanding' => $summary['total_outstanding'],
            'currency' => $summary['currency'],
            'buckets' => $summary['buckets'],
            'data' => InvoiceResource::collection($summary['invoices']),
        ]);
    }

    private function validatedPayload(Request $request, bool $creating): array
    {
        $tenantId = app(TenantContext::class)->ensure()->id;

        $rules = [
            'customer_id' => [
                $creating ? 'required' : 'sometimes',
                'integer',
                Rule::exists('customers', 'id')->where(fn ($q) => $q->where('tenant_id', $tenantId)),
            ],
            'number' => ['nullable', 'string', 'max:50'],
            'status' => ['nullable', 'in:draft,sent,partial,paid,overdue,void'],
            'currency' => ['nullable', 'string', 'size:3'],
            'issue_date' => [$creating ? 'required' : 'sometimes', 'date'],
            'due_date' => [$creating ? 'required' : 'sometimes', 'date', 'after_or_equal:issue_date'],
            'notes' => ['nullable', 'string'],
            'items' => [$creating ? 'required' : 'sometimes', 'array', 'min:1'],
            'items.*.description' => ['required_with:items', 'string', 'max:255'],
            'items.*.quantity' => ['required_with:items', 'numeric', 'gt:0'],
            'items.*.unit_price' => ['required_with:items', 'numeric', 'gte:0'],
            'items.*.tax_rate' => ['nullable', 'numeric', 'gte:0', 'lte:100'],
        ];

        return $request->validate($rules);
    }
}
