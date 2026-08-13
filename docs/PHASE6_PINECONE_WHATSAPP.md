# Phase 6 — Pinecone + WhatsApp Cloud

## Architecture

```
Upload document
  → extract / chunk (MySQL document_chunks)
  → EmbeddingProvider (local | OpenAI)
  → VectorStore (database | Pinecone)

Approve WhatsApp action
  → WhatsAppSender (stub | cloud)
  → Meta Graph API /messages
```

## Pinecone setup

1. Create a serverless index matching embedding dimensions:
   - Local hash embeddings: **256**
   - `text-embedding-3-small`: **1536**
2. Copy the index host into `PINECONE_HOST` (no `https://` prefix is also accepted).
3. Set:

```env
AI_VECTOR_STORE=pinecone
AI_EMBEDDING_PROVIDER=openai
AI_EMBEDDING_DIMENSIONS=1536
OPENAI_API_KEY=...
PINECONE_API_KEY=...
PINECONE_HOST=....pinecone.io
```

4. Reindex existing documents from Knowledge UI (or `POST /api/documents/{id}/reindex`).

Namespaces: `tenant_{tenant_id}`. Metadata includes `document_id`, `chunk_id`, `access_level`.

## WhatsApp Cloud setup

1. Create a Meta WhatsApp Business app + Cloud API phone number.
2. Generate a permanent system user token with `whatsapp_business_messaging`.
3. Set:

```env
WHATSAPP_DRIVER=cloud
WHATSAPP_ACCESS_TOKEN=...
WHATSAPP_PHONE_NUMBER_ID=...
WHATSAPP_MESSAGE_MODE=template
WHATSAPP_TEMPLATE_NAME=invoice_reminder
WHATSAPP_TEMPLATE_LANGUAGE=en
```

Template body parameters (default mapping):

1. Customer name  
2. Invoice list  
3. Balance due  

For sandbox / 24h session testing, use `WHATSAPP_MESSAGE_MODE=text`.

## Safety defaults

| Driver | When used |
|---|---|
| `database` vectors | Default, or Pinecone keys missing |
| `stub` WhatsApp | Default, or Cloud keys missing |

Write actions still require human approval before send.
