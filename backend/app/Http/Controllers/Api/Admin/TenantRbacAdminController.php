<?php

namespace App\Http\Controllers\Api\Admin;

use App\Core\Audit\AuditLogger;
use App\Core\RBAC\PermissionRegistry;
use App\Http\Controllers\Controller;
use App\Http\Resources\RoleResource;
use App\Http\Resources\UserResource;
use App\Models\Permission;
use App\Models\Role;
use App\Models\Tenant;
use App\Models\User;
use App\Services\TenantProvisioner;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class TenantRbacAdminController extends Controller
{
    public function overview(Tenant $tenant, TenantProvisioner $provisioner): JsonResponse
    {
        $provisioner->seedTenantRoles($tenant);

        $roles = Role::query()
            ->where('tenant_id', $tenant->id)
            ->with('permissions')
            ->withCount('users')
            ->orderBy('name')
            ->get();

        $users = User::query()
            ->where('tenant_id', $tenant->id)
            ->with('roles')
            ->orderBy('name')
            ->get();

        $permissions = collect(PermissionRegistry::all())
            ->reject(fn (array $p) => str_starts_with($p['slug'], 'platform.'))
            ->values()
            ->all();

        return response()->json([
            'tenant' => [
                'id' => $tenant->id,
                'name' => $tenant->name,
                'slug' => $tenant->slug,
                'status' => $tenant->status,
            ],
            'roles' => RoleResource::collection($roles),
            'users' => UserResource::collection($users),
            'permissions' => $permissions,
        ]);
    }

    public function syncRolePermissions(
        Request $request,
        Tenant $tenant,
        Role $role,
        AuditLogger $audit,
    ): JsonResponse {
        if ($role->tenant_id !== $tenant->id) {
            return response()->json(['message' => 'Role not found for this tenant.'], 404);
        }

        $data = $request->validate([
            'permission_slugs' => ['required', 'array'],
            'permission_slugs.*' => ['string'],
        ]);

        $allowed = collect(PermissionRegistry::all())
            ->reject(fn (array $p) => str_starts_with($p['slug'], 'platform.'))
            ->pluck('slug')
            ->all();

        $slugs = array_values(array_unique(array_intersect($data['permission_slugs'], $allowed)));
        $ids = Permission::query()->whereIn('slug', $slugs)->pluck('id');
        $role->permissions()->sync($ids);

        $audit->log('platform.rbac.role_permissions_synced', $request->user(), $tenant, [
            'role' => $role->slug,
            'permissions' => $slugs,
        ], $request);

        $role->load('permissions')->loadCount('users');

        return response()->json([
            'role' => (new RoleResource($role))->resolve(),
        ]);
    }

    public function syncUserRoles(
        Request $request,
        Tenant $tenant,
        User $user,
        AuditLogger $audit,
    ): JsonResponse {
        if ($user->tenant_id !== $tenant->id) {
            return response()->json(['message' => 'User not found for this tenant.'], 404);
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

        $audit->log('platform.rbac.user_roles_synced', $request->user(), $tenant, [
            'user_id' => $user->id,
            'roles' => $roles->pluck('slug'),
        ], $request);

        $user->load('roles.permissions');

        return response()->json([
            'user' => (new UserResource($user))->resolve(),
        ]);
    }

    public function storeUser(Request $request, Tenant $tenant, AuditLogger $audit): JsonResponse
    {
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

        $audit->log('platform.rbac.user_created', $request->user(), $tenant, [
            'user_id' => $user->id,
            'roles' => $roles->pluck('slug'),
        ], $request);

        $user->load('roles.permissions');

        return response()->json([
            'user' => (new UserResource($user))->resolve(),
        ], 201);
    }

    public function updateRole(Request $request, Tenant $tenant, Role $role, AuditLogger $audit): JsonResponse
    {
        if ($role->tenant_id !== $tenant->id) {
            return response()->json(['message' => 'Role not found for this tenant.'], 404);
        }

        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'slug' => [
                'sometimes',
                'string',
                'max:64',
                'alpha_dash',
                Rule::unique('roles', 'slug')->where(fn ($q) => $q->where('tenant_id', $tenant->id))->ignore($role->id),
            ],
        ]);

        if (isset($data['slug'])) {
            $data['slug'] = Str::lower($data['slug']);
        }

        $role->update($data);

        $audit->log('platform.rbac.role_updated', $request->user(), $tenant, [
            'role_id' => $role->id,
            ...$data,
        ], $request);

        $role->load('permissions')->loadCount('users');

        return response()->json([
            'role' => (new RoleResource($role))->resolve(),
        ]);
    }

    public function resetRoles(Request $request, Tenant $tenant, TenantProvisioner $provisioner, AuditLogger $audit): JsonResponse
    {
        $provisioner->seedTenantRoles($tenant);

        $audit->log('platform.rbac.roles_reset', $request->user(), $tenant, [], $request);

        return $this->overview($tenant, $provisioner);
    }
}
