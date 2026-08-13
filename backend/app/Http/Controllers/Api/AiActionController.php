<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\AiActionResource;
use App\Models\AiAction;
use App\Modules\AI\Services\ActionExecutor;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AiActionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $actions = AiAction::query()
            ->with('approval')
            ->when(
                $request->string('status')->toString(),
                fn ($q, string $status) => $q->where('status', $status)
            )
            ->orderByDesc('id')
            ->limit(50)
            ->get();

        return response()->json([
            'data' => AiActionResource::collection($actions),
        ]);
    }

    public function show(AiAction $action): JsonResponse
    {
        $action->load('approval');

        return response()->json([
            'action' => new AiActionResource($action),
        ]);
    }

    public function approve(Request $request, AiAction $action, ActionExecutor $executor): JsonResponse
    {
        $data = $request->validate([
            'note' => ['nullable', 'string', 'max:1000'],
        ]);

        $action = $executor->approve($action, $request->user(), $data['note'] ?? null);

        return response()->json([
            'action' => new AiActionResource($action->load('approval')),
            'message' => 'Action approved and executed.',
        ]);
    }

    public function reject(Request $request, AiAction $action, ActionExecutor $executor): JsonResponse
    {
        $data = $request->validate([
            'note' => ['nullable', 'string', 'max:1000'],
        ]);

        $action = $executor->reject($action, $request->user(), $data['note'] ?? null);

        return response()->json([
            'action' => new AiActionResource($action->load('approval')),
            'message' => 'Action rejected.',
        ]);
    }
}
