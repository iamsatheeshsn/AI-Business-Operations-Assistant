<?php

namespace App\Http\Controllers\Api;

use App\Core\Audit\AuditLogger;
use App\Core\Tenant\TenantContext;
use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class UserController extends Controller
{
    public function index(TenantContext $tenantContext): JsonResponse
    {
        $tenant = $tenantContext->ensure();

        $users = User::query()
            ->where('tenant_id', $tenant->id)
            ->with('roles')
            ->orderBy('name')
            ->get();

        return response()->json([
            'data' => UserResource::collection($users),
        ]);
    }

    public function store(Request $request, TenantContext $tenantContext, AuditLogger $audit): JsonResponse
    {
        $tenant = $tenantContext->ensure();

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', Password::defaults()],
            'role_slugs' => ['required', 'array', 'min:1'],
            'role_slugs.*' => ['string'],
        ]);

        $roles = Role::query()
            ->where('tenant_id', $tenant->id)
            ->whereIn('slug', $data['role_slugs'])
            ->get();

        if ($roles->count() !== count(array_unique($data['role_slugs']))) {
            return response()->json(['message' => 'One or more roles are invalid for this tenant.'], 422);
        }

        $user = User::query()->create([
            'tenant_id' => $tenant->id,
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => $data['password'],
            'is_platform_admin' => false,
        ]);

        $user->roles()->sync($roles->pluck('id'));

        $audit->log('users.created', $request->user(), $user, [
            'roles' => $roles->pluck('slug'),
        ], $request);

        $user->load('roles.permissions');

        return response()->json(['user' => new UserResource($user)], 201);
    }

    public function update(Request $request, User $user, TenantContext $tenantContext, AuditLogger $audit): JsonResponse
    {
        $tenant = $tenantContext->ensure();

        if ($user->tenant_id !== $tenant->id) {
            return response()->json(['message' => 'User not found in this tenant.'], 404);
        }

        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'email' => ['sometimes', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'password' => ['sometimes', Password::defaults()],
        ]);

        $user->update($data);

        $audit->log('users.updated', $request->user(), $user, array_keys($data), $request);

        $user->load('roles.permissions');

        return response()->json(['user' => new UserResource($user)]);
    }

    public function syncRoles(Request $request, User $user, TenantContext $tenantContext, AuditLogger $audit): JsonResponse
    {
        $tenant = $tenantContext->ensure();

        if ($user->tenant_id !== $tenant->id) {
            return response()->json(['message' => 'User not found in this tenant.'], 404);
        }

        $data = $request->validate([
            'role_slugs' => ['required', 'array', 'min:1'],
            'role_slugs.*' => ['string'],
        ]);

        $roles = Role::query()
            ->where('tenant_id', $tenant->id)
            ->whereIn('slug', $data['role_slugs'])
            ->get();

        if ($roles->count() !== count(array_unique($data['role_slugs']))) {
            return response()->json(['message' => 'One or more roles are invalid for this tenant.'], 422);
        }

        $user->roles()->sync($roles->pluck('id'));

        $audit->log('users.roles_synced', $request->user(), $user, [
            'roles' => $roles->pluck('slug'),
        ], $request);

        $user->load('roles.permissions');

        return response()->json(['user' => new UserResource($user)]);
    }
}
