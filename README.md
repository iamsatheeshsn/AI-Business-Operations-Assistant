# AI Business Operations Assistant

Multi-tenant AI Business OS (Laravel 12 API + React/Vite).  
Docs: [`docs/MVP_SRS.md`](docs/MVP_SRS.md) · [`docs/MVP_ERD.md`](docs/MVP_ERD.md)

## Stack

| Layer | Tech |
|---|---|
| Backend | Laravel 12, Sanctum, MySQL `ai_boa` |
| Frontend | React + Vite + Tailwind |
| Phase 1 | Auth, multi-tenancy, RBAC, subscriptions |
| Phase 2 | CRM customers, Finance invoices/payments, overdue aging |
| Phase 3 | AI chat, orchestrator, tools, WhatsApp approval actions |
| Phase 4 | RAG knowledge base, embeddings, retrieval, citations |
| Phase 5 | Specialist agents, automation engine, statistical forecasting |
| Phase 6 | Pinecone vectors + WhatsApp Cloud API |

## Quick start

### Backend

```bash
cd backend
# Ensure MySQL database ai_boa exists (XAMPP)
php artisan migrate:fresh --seed
php artisan serve
```

API: `http://127.0.0.1:8000/api`

### Frontend

```bash
cd frontend
npm install
npm run dev
```

App: `http://127.0.0.1:5173`

### Demo accounts

| Email | Password | Role |
|---|---|---|
| `owner@demo.local` | `password` | Tenant Owner (Demo Trading LLC) |
| `superadmin@aiboa.local` | `password` | Platform Super Admin |

## Phase 1 API

- `POST /api/register` — create tenant + owner + Starter trial
- `POST /api/login` · `POST /api/logout` · `GET /api/me`
- `GET/PATCH /api/tenant`
- `GET/POST /api/users` · `PATCH /api/users/{id}` · `PUT /api/users/{id}/roles`
- `GET /api/roles`
- `GET /api/subscription` · `GET /api/plans`
- `GET /api/admin/tenants` — platform admin

## Phase 2 API

- `GET/POST /api/customers` · `GET/PATCH/DELETE /api/customers/{id}`
- `GET/POST /api/invoices` · `GET/PATCH /api/invoices/{id}`
- `GET /api/invoices/overdue` — count, outstanding total, aging buckets
- `GET /api/payments` · `POST /api/invoices/{id}/payments`

## Phase 3 API

- `GET /api/ai/suggested`
- `GET/POST /api/ai/conversations`
- `GET /api/ai/conversations/{id}` · `POST /api/ai/conversations/{id}/messages`
- `GET /api/ai/actions` · `POST /api/ai/actions/{id}/approve|reject`
- Tools: `get_overdue_invoices`, `get_business_brief`, `send_whatsapp_reminder`
- Provider: `AI_PROVIDER=deterministic` (default) or `openai` with `OPENAI_API_KEY`

## Phase 4 API

- `GET/POST /api/documents` · `GET/DELETE /api/documents/{id}` · `POST /api/documents/{id}/reindex`
- Supported uploads: PDF, DOCX, TXT/MD/CSV
- Tool: `search_documents` (tenant + access_level filtered, citations in chat)
- Embeddings: `AI_EMBEDDING_PROVIDER=local` (default) or `openai`
- Vector store: `AI_VECTOR_STORE=database` (default) or `pinecone`

## Phase 5

- Agents: Sales, Finance, HR, Inventory, Operations, Document (+ router)
- Automations: `GET/POST /api/automations`, `POST /api/automations/{id}/run`, `php artisan automations:run`
- Forecasts: `GET /api/forecasts`, `/revenue`, `/cash`, `/churn` (linear trend + rules churn)

## Phase 6 — Pinecone + WhatsApp Cloud

### Pinecone
```env
AI_VECTOR_STORE=pinecone
AI_EMBEDDING_PROVIDER=openai
AI_EMBEDDING_DIMENSIONS=1536
OPENAI_API_KEY=sk-...
PINECONE_API_KEY=...
PINECONE_HOST=your-index-xxxx.svc.xxx.pinecone.io
```
- Tenant isolation via namespaces: `tenant_{id}`
- Chunk text stays in MySQL; vectors in Pinecone
- Falls back to database store if Pinecone keys are missing

### WhatsApp Cloud API
```env
WHATSAPP_DRIVER=cloud
WHATSAPP_ACCESS_TOKEN=...
WHATSAPP_PHONE_NUMBER_ID=...
WHATSAPP_MESSAGE_MODE=text   # or template
WHATSAPP_TEMPLATE_NAME=invoice_reminder
```
- Approval flow unchanged: plan → approve → send
- `text` mode for session messages; `template` for production outbound HSMs
- Falls back to stub if Cloud credentials are missing

## Tests

```bash
cd backend
php artisan test --filter=Phase
```

## Next

External integrations (accounting/CRM), SSO / white-label
