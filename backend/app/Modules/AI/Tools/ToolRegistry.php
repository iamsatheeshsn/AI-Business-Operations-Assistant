<?php

namespace App\Modules\AI\Tools;

use App\Modules\AI\Contracts\AiTool;
use InvalidArgumentException;

class ToolRegistry
{
    /** @var array<string, AiTool> */
    private array $tools = [];

    public function __construct(iterable $tools)
    {
        foreach ($tools as $tool) {
            $this->tools[$tool->name()] = $tool;
        }
    }

    public function get(string $name): AiTool
    {
        if (! isset($this->tools[$name])) {
            throw new InvalidArgumentException("Unknown AI tool [{$name}].");
        }

        return $this->tools[$name];
    }

    /**
     * @return array<string, AiTool>
     */
    public function all(): array
    {
        return $this->tools;
    }
}
