<?php

namespace App\Providers;

use App\Core\Tenant\TenantContext;
use App\Modules\AI\Agents\DocumentAgent;
use App\Modules\AI\Agents\FinanceAgent;
use App\Modules\AI\Agents\HrAgent;
use App\Modules\AI\Agents\InventoryAgent;
use App\Modules\AI\Agents\OperationsAgent;
use App\Modules\AI\Agents\SalesAgent;
use App\Modules\AI\Contracts\EmbeddingProvider;
use App\Modules\AI\Contracts\LlmProvider;
use App\Modules\AI\Contracts\VectorStore;
use App\Modules\AI\Contracts\WhatsAppSender;
use App\Modules\AI\Providers\DeterministicLlmProvider;
use App\Modules\AI\Providers\OpenAiLlmProvider;
use App\Modules\AI\RAG\DatabaseVectorStore;
use App\Modules\AI\RAG\LocalHashEmbeddingProvider;
use App\Modules\AI\RAG\OpenAiEmbeddingProvider;
use App\Modules\AI\RAG\PineconeVectorStore;
use App\Modules\AI\Services\AgentRouter;
use App\Modules\AI\Services\WhatsAppCloudService;
use App\Modules\AI\Services\WhatsAppStubService;
use App\Modules\AI\Tools\GetBusinessBriefTool;
use App\Modules\AI\Tools\GetCashPositionTool;
use App\Modules\AI\Tools\GetForecastTool;
use App\Modules\AI\Tools\GetHrBriefTool;
use App\Modules\AI\Tools\GetInventoryAlertsTool;
use App\Modules\AI\Tools\GetOverdueInvoicesTool;
use App\Modules\AI\Tools\GetProjectRisksTool;
use App\Modules\AI\Tools\GetSalesSummaryTool;
use App\Modules\AI\Tools\SearchDocumentsTool;
use App\Modules\AI\Tools\SendWhatsappReminderTool;
use App\Modules\AI\Tools\ToolRegistry;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(TenantContext::class);

        $this->app->singleton(LlmProvider::class, function () {
            $provider = config('ai.provider', 'deterministic');

            if ($provider === 'openai' && config('ai.openai.api_key')) {
                return $this->app->make(OpenAiLlmProvider::class);
            }

            return $this->app->make(DeterministicLlmProvider::class);
        });

        $this->app->singleton(EmbeddingProvider::class, function () {
            $provider = config('ai.embeddings.provider', 'local');

            if ($provider === 'openai' && config('ai.openai.api_key')) {
                return $this->app->make(OpenAiEmbeddingProvider::class);
            }

            return new LocalHashEmbeddingProvider(
                (int) config('ai.embeddings.dimensions', 256)
            );
        });

        $this->app->singleton(VectorStore::class, function ($app) {
            $driver = config('ai.vector_store', 'database');

            if ($driver === 'pinecone' && config('ai.pinecone.api_key') && config('ai.pinecone.host')) {
                return $app->make(PineconeVectorStore::class);
            }

            return $app->make(DatabaseVectorStore::class);
        });

        $this->app->singleton(WhatsAppSender::class, function ($app) {
            $driver = config('ai.whatsapp.driver', 'stub');

            if ($driver === 'cloud'
                && config('ai.whatsapp.cloud.access_token')
                && config('ai.whatsapp.cloud.phone_number_id')) {
                return $app->make(WhatsAppCloudService::class);
            }

            return $app->make(WhatsAppStubService::class);
        });

        $this->app->singleton(ToolRegistry::class, function ($app) {
            return new ToolRegistry([
                $app->make(GetOverdueInvoicesTool::class),
                $app->make(GetBusinessBriefTool::class),
                $app->make(SendWhatsappReminderTool::class),
                $app->make(SearchDocumentsTool::class),
                $app->make(GetSalesSummaryTool::class),
                $app->make(GetCashPositionTool::class),
                $app->make(GetInventoryAlertsTool::class),
                $app->make(GetProjectRisksTool::class),
                $app->make(GetHrBriefTool::class),
                $app->make(GetForecastTool::class),
            ]);
        });

        $this->app->singleton(AgentRouter::class, function ($app) {
            return new AgentRouter([
                $app->make(SalesAgent::class),
                $app->make(FinanceAgent::class),
                $app->make(HrAgent::class),
                $app->make(InventoryAgent::class),
                $app->make(OperationsAgent::class),
                $app->make(DocumentAgent::class),
            ], $app->make(\App\Modules\AI\Services\IntentRouter::class), $app->make(ToolRegistry::class));
        });
    }

    public function boot(): void
    {
        //
    }
}
