<?php

namespace App\Modules\AI\RAG;

use App\Models\User;

class RetrievalGuard
{
    /**
     * Access levels the user may retrieve in RAG answers.
     *
     * @return array<int, string>
     */
    public function allowedAccessLevels(User $user): array
    {
        $levels = ['public', 'company'];

        if ($user->hasPermission('finance.invoices.view') || $user->hasPermission('finance.invoices.manage')) {
            $levels[] = 'finance';
        }

        if ($user->hasAnyPermission(['users.assign_roles', 'tenant.update']) || $user->hasPermission('ai.documents.manage')) {
            $levels[] = 'management';
        }

        // Role-based HR gate until dedicated HR permissions exist.
        $roleSlugs = $user->roles()->pluck('slug')->all();
        if (array_intersect($roleSlugs, ['owner', 'business_admin'])) {
            $levels[] = 'hr';
            $levels[] = 'management';
        }

        return array_values(array_unique($levels));
    }
}
