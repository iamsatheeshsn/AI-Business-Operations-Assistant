<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Subscription */
class SubscriptionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'status' => $this->status,
            'starts_at' => $this->starts_at,
            'ends_at' => $this->ends_at,
            'trial_ends_at' => $this->trial_ends_at,
            'ai_requests_used' => $this->ai_requests_used,
            'ai_requests_remaining' => $this->whenLoaded('plan', fn () => $this->remainingAiRequests()),
            'plan' => new SubscriptionPlanResource($this->whenLoaded('plan')),
        ];
    }
}
