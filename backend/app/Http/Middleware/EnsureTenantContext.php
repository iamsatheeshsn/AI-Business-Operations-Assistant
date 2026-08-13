<?php

namespace App\Http\Middleware;

use App\Core\Tenant\TenantContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureTenantContext
{
    public function __construct(private readonly TenantContext $tenantContext) {}

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        // Platform-only Super Admins use /admin routes — not tenant workspace APIs.
        if ($user->is_platform_admin && ! $user->tenant_id) {
            $this->tenantContext->clear();

            return response()->json([
                'message' => 'Tenant workspace required. Sign in as a tenant user to use AI and business tools.',
            ], 403);
        }

        if (! $user->tenant_id || ! $user->tenant) {
            return response()->json(['message' => 'User is not attached to a tenant.'], 403);
        }

        if ($user->tenant->status !== 'active') {
            return response()->json(['message' => 'Tenant is not active.'], 403);
        }

        $this->tenantContext->set($user->tenant);

        return $next($request);
    }
}
