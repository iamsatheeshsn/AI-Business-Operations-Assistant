<?php

return [
    'provider' => env('AI_PROVIDER', 'deterministic'),
    'openai' => [
        'api_key' => env('OPENAI_API_KEY'),
        'model' => env('OPENAI_MODEL', 'gpt-4o-mini'),
        'base_url' => env('OPENAI_BASE_URL', 'https://api.openai.com/v1'),
    ],
    'embeddings' => [
        'provider' => env('AI_EMBEDDING_PROVIDER', 'local'),
        'openai_model' => env('OPENAI_EMBEDDING_MODEL', 'text-embedding-3-small'),
        /*
         * Local hash embeddings use 256 dims. OpenAI text-embedding-3-small uses 1536.
         * Pinecone index dimension must match the active embedding provider.
         */
        'dimensions' => (int) env('AI_EMBEDDING_DIMENSIONS', 256),
    ],
    'vector_store' => env('AI_VECTOR_STORE', 'database'),
    'pinecone' => [
        'api_key' => env('PINECONE_API_KEY'),
        'host' => env('PINECONE_HOST'), // e.g. your-index-xxxx.svc.aped-xxxx.pinecone.io
        'index' => env('PINECONE_INDEX', 'aureon'),
        'namespace_prefix' => env('PINECONE_NAMESPACE_PREFIX', 'tenant'),
    ],
    'whatsapp' => [
        'driver' => env('WHATSAPP_DRIVER', 'stub'), // stub|cloud
        'cloud' => [
            'access_token' => env('WHATSAPP_ACCESS_TOKEN'),
            'phone_number_id' => env('WHATSAPP_PHONE_NUMBER_ID'),
            'business_account_id' => env('WHATSAPP_BUSINESS_ACCOUNT_ID'),
            'api_version' => env('WHATSAPP_API_VERSION', 'v21.0'),
            'base_url' => env('WHATSAPP_API_BASE', 'https://graph.facebook.com'),
            // text = session messages; template = approved HSM templates (production outbound)
            'message_mode' => env('WHATSAPP_MESSAGE_MODE', 'text'),
            'template_name' => env('WHATSAPP_TEMPLATE_NAME', 'invoice_reminder'),
            'template_language' => env('WHATSAPP_TEMPLATE_LANGUAGE', 'en'),
        ],
    ],
];
