<?php

namespace App\Http\Controllers\Api;

use App\Core\Audit\AuditLogger;
use App\Core\Tenant\TenantContext;
use App\Http\Controllers\Controller;
use App\Http\Resources\CustomerResource;
use App\Models\Customer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CustomerController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $customers = Customer::query()
            ->withCount('invoices')
            ->when($request->string('q')->toString(), function ($query, string $q) {
                $query->where(function ($inner) use ($q) {
                    $inner->where('name', 'like', "%{$q}%")
                        ->orWhere('email', 'like', "%{$q}%")
                        ->orWhere('company_name', 'like', "%{$q}%");
                });
            })
            ->when($request->string('status')->toString(), fn ($query, string $status) => $query->where('status', $status))
            ->orderBy('name')
            ->get();

        return response()->json([
            'data' => CustomerResource::collection($customers),
        ]);
    }

    public function store(Request $request, TenantContext $tenantContext, AuditLogger $audit): JsonResponse
    {
        $tenant = $tenantContext->ensure();

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'whatsapp' => ['nullable', 'string', 'max:50'],
            'company_name' => ['nullable', 'string', 'max:255'],
            'status' => ['nullable', 'in:active,inactive'],
            'notes' => ['nullable', 'string'],
        ]);

        $customer = Customer::query()->create([
            ...$data,
            'tenant_id' => $tenant->id,
            'status' => $data['status'] ?? 'active',
        ]);

        $audit->log('crm.customer.created', $request->user(), $customer, [], $request);

        return response()->json(['customer' => new CustomerResource($customer)], 201);
    }

    public function show(Customer $customer): CustomerResource
    {
        $customer->loadCount('invoices');

        return new CustomerResource($customer);
    }

    public function update(Request $request, Customer $customer, AuditLogger $audit): JsonResponse
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'whatsapp' => ['nullable', 'string', 'max:50'],
            'company_name' => ['nullable', 'string', 'max:255'],
            'status' => ['sometimes', 'in:active,inactive'],
            'notes' => ['nullable', 'string'],
        ]);

        $customer->update($data);

        $audit->log('crm.customer.updated', $request->user(), $customer, array_keys($data), $request);

        return response()->json(['customer' => new CustomerResource($customer)]);
    }

    public function destroy(Request $request, Customer $customer, AuditLogger $audit): JsonResponse
    {
        if ($customer->invoices()->exists()) {
            return response()->json([
                'message' => 'Customer has invoices and cannot be deleted. Mark inactive instead.',
            ], 422);
        }

        $audit->log('crm.customer.deleted', $request->user(), $customer, [], $request);
        $customer->delete();

        return response()->json(['message' => 'Customer deleted.']);
    }
}
