<?php

namespace App\Http\Controllers\Api;

use App\Core\Audit\AuditLogger;
use App\Core\Tenant\TenantContext;
use App\Http\Controllers\Controller;
use App\Http\Resources\DocumentResource;
use App\Models\Document;
use App\Modules\AI\RAG\DocumentProcessor;
use App\Services\PlanFeatureGate;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class DocumentController extends Controller
{
    public function index(): JsonResponse
    {
        $documents = Document::query()
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'data' => DocumentResource::collection($documents),
        ]);
    }

    public function store(
        Request $request,
        TenantContext $tenantContext,
        PlanFeatureGate $features,
        DocumentProcessor $processor,
        AuditLogger $audit,
    ): JsonResponse {
        $features->ensure($request->user(), 'rag_documents');
        $tenant = $tenantContext->ensure();

        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'document_type' => ['nullable', 'string', 'max:50'],
            'access_level' => ['nullable', Rule::in(['public', 'company', 'finance', 'hr', 'management'])],
            'file' => ['required', 'file', 'max:10240', 'mimes:pdf,txt,docx,md,csv'],
        ]);

        $file = $request->file('file');
        $path = $file->store('tenants/'.$tenant->id.'/documents', 'local');

        $document = Document::query()->create([
            'tenant_id' => $tenant->id,
            'uploaded_by' => $request->user()->id,
            'title' => $data['title'],
            'document_type' => $data['document_type'] ?? 'general',
            'access_level' => $data['access_level'] ?? 'company',
            'original_name' => $file->getClientOriginalName(),
            'mime_type' => $file->getClientMimeType(),
            'disk' => 'local',
            'path' => $path,
            'size_bytes' => $file->getSize() ?: 0,
            'status' => Document::STATUS_PENDING,
        ]);

        // Process inline for MVP reliability. Job remains available for async workers.
        $processor->process($document);

        $audit->log('rag.document.uploaded', $request->user(), $document->fresh(), [
            'title' => $document->title,
            'access_level' => $document->access_level,
        ], $request);

        return response()->json([
            'document' => new DocumentResource($document->fresh()),
        ], 201);
    }

    public function show(Document $document): JsonResponse
    {
        return response()->json([
            'document' => new DocumentResource($document),
        ]);
    }

    public function download(Document $document)
    {
        $disk = Storage::disk($document->disk ?: 'local');

        abort_unless($disk->exists($document->path), 404, 'Document file not found.');

        $filename = $document->original_name ?: ($document->title.'.bin');

        return $disk->download($document->path, $filename, [
            'Content-Type' => $document->mime_type ?: 'application/octet-stream',
        ]);
    }

    public function destroy(Request $request, Document $document, PlanFeatureGate $features, AuditLogger $audit): JsonResponse
    {
        $features->ensure($request->user(), 'rag_documents');

        Storage::disk($document->disk)->delete($document->path);
        $audit->log('rag.document.deleted', $request->user(), $document, [], $request);
        $document->delete();

        return response()->json(['message' => 'Document deleted.']);
    }

    public function reindex(Request $request, Document $document, PlanFeatureGate $features, DocumentProcessor $processor): JsonResponse
    {
        $features->ensure($request->user(), 'rag_documents');
        $document = $processor->process($document);

        return response()->json([
            'document' => new DocumentResource($document),
        ]);
    }
}
