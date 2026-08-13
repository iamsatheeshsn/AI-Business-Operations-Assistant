<?php

namespace App\Http\Controllers\Api;

use App\Core\Tenant\TenantContext;
use App\Http\Controllers\Controller;
use App\Http\Resources\RoleResource;
use App\Models\Role;
use Illuminate\Http\JsonResponse;

class RoleController extends Controller
{
    public function index(TenantContext $tenantContext): JsonResponse
    {
        $tenant = $tenantContext->ensure();

        $roles = Role::query()
            ->where('tenant_id', $tenant->id)
            ->with('permissions')
            ->orderBy('name')
            ->get();

        return response()->json([
            'data' => RoleResource::collection($roles),
        ]);
    }
}
