# AI Business Operations Assistant — MVP Software Requirements Specification

**Product:** AI Business Operations Assistant (AI BOA)  
**Version:** MVP 0.1 (Thin Slice)  
**Database:** `ai_boa` (MySQL)  
**Stack:** Laravel 12 API + React (Vite) + Tailwind + Sanctum + Redis (later)

---

## 1. Purpose

Deliver a multi-tenant SaaS foundation and a thin business + AI slice that proves the product loop:

> **Ask → Understand → Recommend → Approve → Execute → Audit**

MVP is **not** a full ERP. It proves tenant-safe AI over CRM + Finance with one approved write action.

---

## 2. Goals & Non-Goals

### Goals
- Multi-tenant isolation from day one
- Auth (Sanctum) + RBAC that the AI must obey later
- Subscription plans with feature/usage limits
- CRM customers + Finance invoices/payments (seedable demo data)
- AI chat path: natural language → intent → **read tools only** initially
- One write path: WhatsApp payment reminder with preview + approval + audit (stub provider OK)
- Document upload + basic tenant-scoped RAG (Phase after foundation)
- “Business brief today” composite read tool

### Non-Goals (Deferred)
- Full HR / Procurement / Support ERP modules (specialist agents + thin ops data only in Phase 5)
- Anomaly ML / deep learning forecasting (Phase 5 uses linear trend + rules churn)
- Meilisearch, Reverb realtime (until needed)
- External CRM/accounting marketplace sync
- SSO, white-label, native mobile
- Arabic RTL (architecture-ready; EN UI first)

---

## 3. Personas & Roles

| Scope | Role | Capability summary |
|---|---|---|
| Platform | Super Admin | Manage tenants, plans, global settings |
| Platform | Support Admin | Read tenants, assist support |
| Tenant | Owner | Full tenant admin + billing |
| Tenant | Business Admin | Manage users, roles, org |
| Tenant | Finance Manager | Customers (read), invoices/payments, finance AI tools |
| Tenant | Sales Manager | Customers/leads, sales-oriented reads |
| Tenant | Employee | Limited self-scope (future) |
| Tenant | Viewer | Read-only dashboards |

MVP implements: **Super Admin, Owner, Business Admin, Finance Manager, Viewer**.

---

## 4. Functional Requirements

### 4.1 Phase 1 — SaaS Foundation (this delivery)

| ID | Requirement | Priority |
|---|---|---|
| F1.1 | User registration creates a tenant + Owner user | Must |
| F1.2 | Login / logout via Laravel Sanctum (SPA cookie or token) | Must |
| F1.3 | Every authenticated request resolves current tenant | Must |
| F1.4 | Cross-tenant data access is impossible via API | Must |
| F1.5 | Roles & permissions assignable per tenant | Must |
| F1.6 | Subscription plans: Starter / Professional / Enterprise | Must |
| F1.7 | Tenant has an active subscription with status | Must |
| F1.8 | Feature flags & AI request quotas per plan | Must |
| F1.9 | Super Admin can list tenants and plans | Must |

### 4.2 Phase 2 — Business Data (done)

| ID | Requirement | Priority | Status |
|---|---|---|---|
| F2.1 | CRUD customers (tenant-scoped) | Must | Done |
| F2.2 | CRUD invoices + line items + payments | Must | Done |
| F2.3 | Overdue invoice query (aging buckets) | Must | Done |
| F2.4 | Seeded demo tenant with AED sample data | Must | Done |

### 4.3 Phase 3 — AI Thin Slice (done)

| ID | Requirement | Priority | Status |
|---|---|---|---|
| F3.1 | Conversations + messages per tenant/user | Must | Done |
| F3.2 | Intent router → controlled tools (no raw SQL) | Must | Done |
| F3.3 | Tool `get_overdue_invoices` with permission check | Must | Done |
| F3.4 | Tool `get_business_brief` composites sales/finance KPIs | Must | Done |
| F3.5 | Write action `send_whatsapp_reminder` requires approval | Must | Done |
| F3.6 | Action statuses: PLANNED → AWAITING_APPROVAL → … | Must | Done |
| F3.7 | AI usage logged (tokens/cost/tenant/user) | Must | Done |

### 4.4 Phase 4 — RAG Thin Slice (done)

| ID | Requirement | Priority | Status |
|---|---|---|---|
| F4.1 | Upload PDF/DOCX/TXT (tenant-scoped) | Must | Done |
| F4.2 | Chunk → embed → vector store with tenant metadata | Must | Done |
| F4.3 | Retrieval filtered by tenant_id + access_level | Must | Done |
| F4.4 | Answers include citations | Should | Done |

### 4.5 Phase 5 — Agents, Automation, Forecasting (done)

| ID | Requirement | Priority | Status |
|---|---|---|---|
| F5.1 | Specialist agents: Sales, Finance, HR, Inventory, Ops, Document | Must | Done |
| F5.2 | Agent router merges specialist tools into orchestrator intents | Must | Done |
| F5.3 | Automation engine: trigger → delay/condition → action | Must | Done |
| F5.4 | Overdue invoice automation plans WhatsApp for approval | Must | Done |
| F5.5 | Scheduled `automations:run` (hourly) | Should | Done |
| F5.6 | Revenue/cash linear-trend forecasts + rules-based churn | Must | Done |
| F5.7 | AI explains forecast outputs; does not invent the math | Must | Done |

---

## 5. Non-Functional Requirements

| ID | Requirement |
|---|---|
| N1 | Tenant isolation on SQL, files, vectors, conversations, memory |
| N2 | AI never bypasses RBAC |
| N3 | Write actions never auto-execute without approval |
| N4 | Audit log for auth, role changes, AI actions |
| N5 | API is REST JSON; frontend is SPA |
| N6 | Currency default AED; multi-currency fields ready |
| N7 | LLM provider behind an abstraction interface |

---

## 6. Core Product Loop (MVP)

```
User: "Which customers haven't paid this month?"
  → Intent: OVERDUE_INVOICES
  → Permission: finance.invoices.view
  → Tool: get_overdue_invoices(tenant)
  → AI summary

User: "Send them a WhatsApp reminder."
  → Action planned (preview message + recipients)
  → Status: AWAITING_APPROVAL
  → User clicks Send
  → Queue → WhatsApp stub → COMPLETED + audit
```

---

## 7. Subscription Plans (MVP defaults)

| Plan | Max users | AI requests / month | Features |
|---|---|---|---|
| Starter | 5 | 10,000 | CRM, Finance, AI Chat (read tools) |
| Professional | 25 | 50,000 | + WhatsApp actions, RAG docs |
| Enterprise | Custom | Custom | + Priority support, higher limits |

Billing provider can be stubbed (manual status) in Phase 1.

---

## 8. API Surface (Phase 1)

| Method | Path | Description |
|---|---|---|
| POST | `/api/register` | Create tenant + owner |
| POST | `/api/login` | Issue Sanctum token |
| POST | `/api/logout` | Revoke current token |
| GET | `/api/me` | Current user + tenant + roles + permissions |
| GET | `/api/tenant` | Current tenant profile |
| PATCH | `/api/tenant` | Update tenant (Owner/Admin) |
| GET | `/api/users` | List tenant users |
| POST | `/api/users` | Invite/create user |
| PATCH | `/api/users/{id}` | Update user |
| GET | `/api/roles` | List roles + permissions |
| PUT | `/api/users/{id}/roles` | Sync roles |
| GET | `/api/subscription` | Current subscription + plan + usage |
| GET | `/api/plans` | Public plan catalog |
| GET | `/api/admin/tenants` | Super Admin only |

---

## 9. Success Criteria for MVP Slice

1. Two tenants cannot read each other’s users/customers/invoices (automated test).
2. Finance Manager can call overdue-invoice tool; Viewer without permission cannot.
3. WhatsApp reminder cannot send without approval record.
4. Starter tenant blocked when AI request quota exceeded.
5. Owner can open React app, register/login, see subscription status.

---

## 10. Delivery Phases (execution order)

1. ~~Phase 1:~~ Auth, tenancy, RBAC, subscriptions
2. ~~Phase 2:~~ CRM + Finance CRUD + seeders
3. ~~Phase 3:~~ AI orchestrator + read tools + approval WhatsApp stub
4. ~~Phase 4:~~ RAG pipeline + citations
5. ~~Phase 5:~~ Specialist agents + automation engine + statistical forecasts
6. ~~Phase 6:~~ Pinecone vectors + WhatsApp Cloud API (see `docs/PHASE6_PINECONE_WHATSAPP.md`)
7. **Next:** External integrations, SSO / white-label

---

## 11. Open Decisions

- Sanctum mode: **token-based API** for MVP (simpler with Vite SPA on separate origin); cookie SPA CSRF later if same-site.
- Tenancy model: **shared DB + `tenant_id`** (not DB-per-tenant).
- Vector DB: Pinecone in prod; local/pgvector optional for offline.
- WhatsApp: Meta Cloud API later; **log/stub** in MVP.
