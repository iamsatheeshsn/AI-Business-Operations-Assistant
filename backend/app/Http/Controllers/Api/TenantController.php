<?php

namespace App\Http\Controllers\Api;

use App\Core\Audit\AuditLogger;
use App\Core\Tenant\TenantContext;
use App\Http\Controllers\Controller;
use App\Http\Resources\TenantResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TenantController extends Controller
{
    public function show(TenantContext $tenantContext): TenantResource
    {
        $tenant = $tenantContext->ensure();
        $tenant->load(['subscription.plan.features']);

        return new TenantResource($tenant);
    }

    public function update(Request $request, TenantContext $tenantContext, AuditLogger $audit): JsonResponse
    {
        $tenant = $tenantContext->ensure();

        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'timezone' => ['sometimes', 'string', 'max:64'],
            'default_currency' => ['sometimes', 'string', 'size:3'],
            'locale' => ['sometimes', 'string', 'max:10'],
        ]);

        $tenant->update($data);

        $audit->log('tenant.updated', $request->user(), $tenant, $data, $request);

        $tenant->load(['subscription.plan.features']);

        return response()->json([
            'tenant' => new TenantResource($tenant),
        ]);
    }
}
