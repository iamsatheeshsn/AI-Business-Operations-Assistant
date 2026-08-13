<?php

namespace App\Models;

use App\Models\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Model;

class InventoryItem extends Model
{
    use BelongsToTenant;

    protected $fillable = [
        'tenant_id', 'sku', 'name', 'qty_on_hand', 'reorder_level', 'status',
    ];

    public function isLowStock(): bool
    {
        return $this->qty_on_hand <= $this->reorder_level;
    }
}
