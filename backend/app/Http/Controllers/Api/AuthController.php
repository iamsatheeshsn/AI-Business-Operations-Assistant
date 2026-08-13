<?php

namespace App\Http\Controllers\Api;

use App\Core\Audit\AuditLogger;
use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\TenantProvisioner;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request, TenantProvisioner $provisioner, AuditLogger $audit): JsonResponse
    {
        $data = $request->validate([
            'company_name' => ['required', 'string', 'max:255'],
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::defaults()],
        ]);

        $result = $provisioner->register(
            $data['company_name'],
            $data['name'],
            $data['email'],
            $data['password'],
        );

        /** @var User $owner */
        $owner = $result['owner'];
        $token = $owner->createToken('api')->plainTextToken;

        $audit->log('auth.register', $owner, $result['tenant'], [
            'plan' => $result['subscription']->plan_id,
        ], $request);

        $owner->load(['tenant.subscription.plan.features', 'roles.permissions']);

        return response()->json([
            'token' => $token,
            'token_type' => 'Bearer',
            'user' => (new UserResource($owner))->resolve(),
        ], 201);
    }

    public function login(Request $request, AuditLogger $audit): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        /** @var User|null $user */
        $user = User::query()->where('email', $credentials['email'])->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        $token = $user->createToken('api')->plainTextToken;

        $audit->log('auth.login', $user, $user->tenant, [], $request);

        $user->load(['tenant.subscription.plan.features', 'roles.permissions']);

        return response()->json([
            'token' => $token,
            'token_type' => 'Bearer',
            'user' => (new UserResource($user))->resolve(),
        ]);
    }

    public function logout(Request $request, AuditLogger $audit): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $user->currentAccessToken()?->delete();

        $audit->log('auth.logout', $user, $user->tenant, [], $request);

        return response()->json(['message' => 'Logged out.']);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user();
        $user->load(['tenant.subscription.plan.features', 'roles.permissions']);

        return response()->json((new UserResource($user))->resolve());
    }

    public function updateProfile(Request $request, AuditLogger $audit): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email,'.$user->id],
        ]);

        $user->fill($data);
        $user->save();

        $audit->log('auth.profile_updated', $user, $user->tenant, [
            'email' => $user->email,
        ], $request);

        $user->load(['tenant.subscription.plan.features', 'roles.permissions']);

        return response()->json([
            'message' => 'Profile updated.',
            'user' => (new UserResource($user))->resolve(),
        ]);
    }

    public function changePassword(Request $request, AuditLogger $audit): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $data = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'confirmed', Password::defaults()],
        ]);

        if (! Hash::check($data['current_password'], $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => ['Current password is incorrect.'],
            ]);
        }

        $user->password = $data['password'];
        $user->save();

        $audit->log('auth.password_changed', $user, $user->tenant, [], $request);

        return response()->json([
            'message' => 'Password changed successfully.',
        ]);
    }
}
