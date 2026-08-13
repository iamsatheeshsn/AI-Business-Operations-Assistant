<?php

namespace App\Modules\AI\RAG;

use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Smalot\PdfParser\Parser as PdfParser;
use ZipArchive;

class TextExtractor
{
    public function extract(string $disk, string $path, ?string $mimeType = null, ?string $originalName = null): string
    {
        $absolute = Storage::disk($disk)->path($path);
        if (! is_file($absolute)) {
            throw new RuntimeException('Document file not found.');
        }

        $extension = strtolower(pathinfo($originalName ?: $path, PATHINFO_EXTENSION));

        return match ($extension) {
            'txt', 'md', 'csv' => $this->fromPlainText($absolute),
            'docx' => $this->fromDocx($absolute),
            'pdf' => $this->fromPdf($absolute),
            default => match (true) {
                str_contains((string) $mimeType, 'text/') => $this->fromPlainText($absolute),
                str_contains((string) $mimeType, 'pdf') => $this->fromPdf($absolute),
                default => throw new RuntimeException("Unsupported document type [{$extension}]."),
            },
        };
    }

    private function fromPlainText(string $absolute): string
    {
        $text = file_get_contents($absolute);
        if ($text === false) {
            throw new RuntimeException('Unable to read text document.');
        }

        return $this->normalize($text);
    }

    private function fromPdf(string $absolute): string
    {
        $parser = new PdfParser;
        $pdf = $parser->parseFile($absolute);

        return $this->normalize($pdf->getText() ?? '');
    }

    private function fromDocx(string $absolute): string
    {
        $zip = new ZipArchive;
        if ($zip->open($absolute) !== true) {
            throw new RuntimeException('Unable to open DOCX archive.');
        }

        $xml = $zip->getFromName('word/document.xml');
        $zip->close();

        if ($xml === false) {
            throw new RuntimeException('DOCX is missing word/document.xml.');
        }

        $xml = str_replace('</w:p>', "\n", $xml);
        $text = strip_tags($xml);

        return $this->normalize(html_entity_decode($text, ENT_QUOTES | ENT_XML1, 'UTF-8'));
    }

    private function normalize(string $text): string
    {
        $text = preg_replace("/\r\n?/", "\n", $text) ?? $text;
        $text = preg_replace("/[ \t]+/", ' ', $text) ?? $text;
        $text = preg_replace("/\n{3,}/", "\n\n", $text) ?? $text;

        return trim($text);
    }
}
