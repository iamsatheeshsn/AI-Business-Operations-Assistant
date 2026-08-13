<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsurePermission
{
    public function handle(Request $request, Closure $next, string ...$permissions): Response
    {
        $user = $request->user();

        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        if (! $user->hasAnyPermission($permissions)) {
            return response()->json([
                'message' => 'Forbidden. Missing permission.',
                'required' => $permissions,
            ], 403);
        }

        return $next($request);
    }
}
