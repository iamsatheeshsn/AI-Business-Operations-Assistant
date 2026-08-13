<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\SubscriptionPlan */
class SubscriptionPlanResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'name' => $this->name,
            'max_users' => $this->max_users,
            'ai_requests_monthly' => $this->ai_requests_monthly,
            'price_monthly' => $this->price_monthly,
            'currency' => $this->currency,
            'features' => $this->whenLoaded('features', function () {
                return $this->features->map(fn ($feature) => [
                    'key' => $feature->feature_key,
                    'enabled' => $feature->enabled,
                    'limit_value' => $feature->limit_value,
                ]);
            }),
        ];
    }
}
