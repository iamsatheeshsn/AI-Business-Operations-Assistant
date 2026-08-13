<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Validation\ValidationException;

class PlanFeatureGate
{
    public function ensure(User $user, string $featureKey): void
    {
        $subscription = $user->tenant?->subscription()?->with('plan.features')->first();
        $enabled = $subscription?->plan?->features
            ?->firstWhere('feature_key', $featureKey)
            ?->enabled;

        if (! $enabled) {
            throw ValidationException::withMessages([
                'feature' => ["Your plan does not include [{$featureKey}]. Upgrade to use this feature."],
            ]);
        }
    }
}
