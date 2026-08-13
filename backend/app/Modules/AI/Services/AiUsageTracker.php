<?php

namespace App\Modules\AI\Services;

use App\Models\AiUsageLog;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Validation\ValidationException;

class AiUsageTracker
{
    public function ensureQuota(User $user): Subscription
    {
        $subscription = $user->tenant?->subscription()?->with('plan')->first();

        if (! $subscription || ! $subscription->isUsable()) {
            throw ValidationException::withMessages([
                'subscription' => ['No active subscription available for AI usage.'],
            ]);
        }

        if (! $subscription->hasAiQuota()) {
            throw ValidationException::withMessages([
                'subscription' => ['AI request quota exceeded for this billing period.'],
            ]);
        }

        return $subscription;
    }

    public function record(
        User $user,
        string $requestType,
        ?string $intent,
        array $usage,
        ?int $conversationId = null,
        array $meta = [],
    ): AiUsageLog {
        $subscription = $this->ensureQuota($user);
        $subscription->increment('ai_requests_used');

        return AiUsageLog::query()->create([
            'tenant_id' => $user->tenant_id,
            'user_id' => $user->id,
            'conversation_id' => $conversationId,
            'model' => $usage['model'] ?? null,
            'request_type' => $requestType,
            'intent' => $intent,
            'input_tokens' => $usage['input_tokens'] ?? 0,
            'output_tokens' => $usage['output_tokens'] ?? 0,
            'cost' => $usage['cost'] ?? 0,
            'meta' => $meta ?: null,
        ]);
    }
}
