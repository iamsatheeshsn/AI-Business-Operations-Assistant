<?php

namespace App\Models;

use App\Models\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Model;

class ForecastSnapshot extends Model
{
    use BelongsToTenant;

    protected $fillable = [
        'tenant_id', 'forecast_type', 'horizon', 'series', 'prediction',
        'explanation', 'model',
    ];

    protected function casts(): array
    {
        return [
            'series' => 'array',
            'prediction' => 'array',
            'explanation' => 'array',
        ];
    }
}
