<?php

namespace App\Modules\AI\RAG;

class Chunker
{
    public function __construct(
        private readonly int $chunkSize = 900,
        private readonly int $overlap = 120,
    ) {}

    /**
     * @return array<int, string>
     */
    public function chunk(string $text): array
    {
        $text = trim($text);
        if ($text === '') {
            return [];
        }

        $paragraphs = preg_split("/\n{2,}/", $text) ?: [$text];
        $chunks = [];
        $buffer = '';

        foreach ($paragraphs as $paragraph) {
            $paragraph = trim($paragraph);
            if ($paragraph === '') {
                continue;
            }

            if (mb_strlen($buffer) + mb_strlen($paragraph) + 2 <= $this->chunkSize) {
                $buffer = $buffer === '' ? $paragraph : $buffer."\n\n".$paragraph;
                continue;
            }

            if ($buffer !== '') {
                $chunks[] = $buffer;
                $buffer = $this->overlapTail($buffer).$paragraph;
            } else {
                $chunks = array_merge($chunks, $this->hardSplit($paragraph));
                $buffer = '';
            }
        }

        if (trim($buffer) !== '') {
            $chunks[] = trim($buffer);
        }

        return array_values(array_filter($chunks, fn ($chunk) => mb_strlen(trim($chunk)) > 0));
    }

    private function overlapTail(string $text): string
    {
        if ($this->overlap <= 0 || mb_strlen($text) <= $this->overlap) {
            return $text."\n\n";
        }

        return mb_substr($text, -$this->overlap)."\n\n";
    }

    /**
     * @return array<int, string>
     */
    private function hardSplit(string $text): array
    {
        $parts = [];
        $length = mb_strlen($text);

        for ($i = 0; $i < $length; $i += max(1, $this->chunkSize - $this->overlap)) {
            $parts[] = mb_substr($text, $i, $this->chunkSize);
        }

        return $parts;
    }
}
