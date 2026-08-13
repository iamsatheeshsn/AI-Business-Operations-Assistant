<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\AiAction */
class AiActionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'action_type' => $this->action_type,
            'permission' => $this->permission,
            'payload' => $this->payload,
            'status' => $this->status,
            'result' => $this->result,
            'error' => $this->error,
            'executed_at' => $this->executed_at,
            'conversation_id' => $this->conversation_id,
            'approval' => $this->whenLoaded('approval', fn () => [
                'decision' => $this->approval?->decision,
                'note' => $this->approval?->note,
                'decided_at' => $this->approval?->decided_at,
                'decided_by' => $this->approval?->decided_by,
            ]),
            'created_at' => $this->created_at,
        ];
    }
}
