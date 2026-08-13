<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\AiActionResource;
use App\Http\Resources\AiConversationResource;
use App\Http\Resources\AiMessageResource;
use App\Models\AiConversation;
use App\Modules\AI\Services\AiOrchestrator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AiConversationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $conversations = AiConversation::query()
            ->where('user_id', $request->user()->id)
            ->orderByDesc('updated_at')
            ->limit(50)
            ->get();

        return response()->json([
            'data' => AiConversationResource::collection($conversations),
        ]);
    }

    public function store(Request $request, AiOrchestrator $orchestrator): JsonResponse
    {
        $data = $request->validate([
            'message' => ['required', 'string', 'max:4000'],
        ]);

        $result = $orchestrator->handle($request->user(), $data['message']);

        return response()->json($this->chatPayload($result), 201);
    }

    public function show(Request $request, AiConversation $conversation): JsonResponse
    {
        $this->authorizeConversation($request, $conversation);

        $conversation->load(['messages' => fn ($q) => $q->orderBy('id')]);

        return response()->json([
            'conversation' => new AiConversationResource($conversation),
        ]);
    }

    public function message(Request $request, AiConversation $conversation, AiOrchestrator $orchestrator): JsonResponse
    {
        $this->authorizeConversation($request, $conversation);

        $data = $request->validate([
            'message' => ['required', 'string', 'max:4000'],
        ]);

        $result = $orchestrator->handle($request->user(), $data['message'], $conversation);

        return response()->json($this->chatPayload($result));
    }

    public function suggested(): JsonResponse
    {
        return response()->json([
            'data' => [
                'Which invoices are overdue?',
                'Give me a summary of my business today.',
                'Which projects are at risk?',
                'Which products are low in stock?',
                'Forecast next month revenue and churn risk.',
                'What is our leave policy?',
            ],
        ]);
    }

    private function authorizeConversation(Request $request, AiConversation $conversation): void
    {
        abort_unless(
            $conversation->tenant_id === $request->user()->tenant_id
            && $conversation->user_id === $request->user()->id,
            404
        );
    }

    /**
     * @param  array<string, mixed>  $result
     */
    private function chatPayload(array $result): array
    {
        return [
            'conversation' => new AiConversationResource($result['conversation']),
            'user_message' => new AiMessageResource($result['user_message']),
            'assistant_message' => new AiMessageResource($result['assistant_message']),
            'intent' => $result['intent'],
            'action' => $result['action']
                ? new AiActionResource($result['action'])
                : null,
            'citations' => $result['assistant_message']->meta['citations'] ?? [],
            'agents' => $result['intent']['agents'] ?? [],
        ];
    }
}
