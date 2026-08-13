<?php

namespace App\Models;

use App\Models\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Project extends Model
{
    use BelongsToTenant;

    protected $fillable = [
        'tenant_id', 'name', 'status', 'start_date', 'due_date',
        'budget', 'spent', 'schedule_delay_days',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'date',
            'due_date' => 'date',
            'budget' => 'decimal:2',
            'spent' => 'decimal:2',
        ];
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(ProjectTask::class);
    }

    public function riskLevel(): string
    {
        $overrun = $this->budget > 0 ? (($this->spent - $this->budget) / $this->budget) * 100 : 0;

        if ($this->schedule_delay_days >= 10 || $overrun >= 10) {
            return 'HIGH';
        }
        if ($this->schedule_delay_days >= 3 || $overrun >= 3 || $this->tasks()->where('status', 'blocked')->exists()) {
            return 'MEDIUM';
        }

        return 'LOW';
    }
}
