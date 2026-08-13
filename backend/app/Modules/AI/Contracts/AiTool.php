<?php

namespace App\Modules\AI\Contracts;

use App\Models\User;

interface AiTool
{
    public function name(): string;

    public function description(): string;

    public function permission(): ?string;

    public function isWrite(): bool;

    /**
     * @param  array<string, mixed>  $input
     * @return array<string, mixed>
     */
    public function execute(User $user, array $input = []): array;
}
