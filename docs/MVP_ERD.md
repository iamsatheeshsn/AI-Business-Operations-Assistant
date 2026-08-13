# AI BOA — MVP Entity Relationship Diagram

**Tenancy model:** Shared MySQL database `ai_boa`, row-level isolation via `tenant_id`.  
**Scope:** Phase 1 tables implemented now; Phase 2–4 tables defined for forward design.

---

## 1. Mermaid ERD (MVP full thin slice)

```mermaid
erDiagram
  TENANTS ||--o{ USERS : has
  TENANTS ||--o| SUBSCRIPTIONS : has
  TENANTS ||--o{ ROLES : has
  SUBSCRIPTION_PLANS ||--o{ SUBSCRIPTIONS : offers
  SUBSCRIPTION_PLANS ||--o{ PLAN_FEATURES : defines
  ROLES ||--o{ ROLE_PERMISSION : grants
  PERMISSIONS ||--o{ ROLE_PERMISSION : granted_by
  USERS ||--o{ USER_ROLE : assigned
  ROLES ||--o{ USER_ROLE : assigned_to
  TENANTS ||--o{ AI_USAGE_LOGS : tracks

  TENANTS ||--o{ CUSTOMERS : owns
  TENANTS ||--o{ INVOICES : owns
  CUSTOMERS ||--o{ INVOICES : billed
  INVOICES ||--o{ INVOICE_ITEMS : contains
  INVOICES ||--o{ PAYMENTS : receives

  TENANTS ||--o{ AI_CONVERSATIONS : owns
  USERS ||--o{ AI_CONVERSATIONS : starts
  AI_CONVERSATIONS ||--o{ AI_MESSAGES : contains
  TENANTS ||--o{ AI_ACTIONS : owns
  AI_ACTIONS ||--o| AI_ACTION_APPROVALS : needs
  TENANTS ||--o{ DOCUMENTS : owns
  DOCUMENTS ||--o{ DOCUMENT_CHUNKS : split_into

  TENANTS {
    bigint id PK
    string uuid UK
    string name
    string slug UK
    string timezone
    string default_currency
    string locale
    string status
    timestamps timestamps
  }

  USERS {
    bigint id PK
    bigint tenant_id FK "nullable for platform admins"
    string name
    string email UK
    string password
    boolean is_platform_admin
    timestamp email_verified_at
    timestamps timestamps
  }

  SUBSCRIPTION_PLANS {
    bigint id PK
    string code UK
    string name
    int max_users
    int ai_requests_monthly
    decimal price_monthly
    string currency
    boolean is_active
    json metadata
  }

  SUBSCRIPTIONS {
    bigint id PK
    bigint tenant_id FK
    bigint plan_id FK
    string status
    timestamp starts_at
    timestamp ends_at
    timestamp trial_ends_at
    int ai_requests_used
  }

  PLAN_FEATURES {
    bigint id PK
    bigint plan_id FK
    string feature_key
    boolean enabled
    string limit_value
  }

  ROLES {
    bigint id PK
    bigint tenant_id FK "null = system role template"
    string name
    string slug
    string guard_name
  }

  PERMISSIONS {
    bigint id PK
    string name
    string slug UK
    string group_name
  }

  ROLE_PERMISSION {
    bigint role_id FK
    bigint permission_id FK
  }

  USER_ROLE {
    bigint user_id FK
    bigint role_id FK
  }

  CUSTOMERS {
    bigint id PK
    bigint tenant_id FK
    string name
    string email
    string phone
    string whatsapp
    string status
    timestamps timestamps
  }

  INVOICES {
    bigint id PK
    bigint tenant_id FK
    bigint customer_id FK
    string number
    string status
    string currency
    decimal subtotal
    decimal tax_total
    decimal total
    decimal balance_due
    date issue_date
    date due_date
    timestamps timestamps
  }

  INVOICE_ITEMS {
    bigint id PK
    bigint invoice_id FK
    string description
    decimal quantity
    decimal unit_price
    decimal line_total
  }

  PAYMENTS {
    bigint id PK
    bigint tenant_id FK
    bigint invoice_id FK
    decimal amount
    string currency
    string method
    date paid_at
    string reference
  }

  AI_CONVERSATIONS {
    bigint id PK
    bigint tenant_id FK
    bigint user_id FK
    string title
    string status
    timestamps timestamps
  }

  AI_MESSAGES {
    bigint id PK
    bigint conversation_id FK
    string role
    text content
    json meta
    timestamps timestamps
  }

  AI_ACTIONS {
    bigint id PK
    bigint tenant_id FK
    bigint user_id FK
    string action_type
    json payload
    string permission
    string status
    timestamp executed_at
    json result
    text error
  }

  AI_ACTION_APPROVALS {
    bigint id PK
    bigint action_id FK
    bigint approved_by FK
    string decision
    text note
    timestamp decided_at
  }

  AI_USAGE_LOGS {
    bigint id PK
    bigint tenant_id FK
    bigint user_id FK
    string model
    int input_tokens
    int output_tokens
    decimal cost
    string request_type
    timestamps timestamps
  }

  DOCUMENTS {
    bigint id PK
    bigint tenant_id FK
    bigint uploaded_by FK
    string title
    string document_type
    string access_level
    string path
    string status
    timestamps timestamps
  }

  DOCUMENT_CHUNKS {
    bigint id PK
    bigint document_id FK
    bigint tenant_id FK
    int chunk_index
    text content
    string vector_id
    json metadata
  }
```

---

## 2. Phase 1 tables (implemented now)

| Table | Purpose |
|---|---|
| `tenants` | SaaS company / workspace |
| `users` | Platform + tenant users |
| `subscription_plans` | Starter / Professional / Enterprise |
| `subscriptions` | Tenant plan binding + usage counters |
| `plan_features` | Feature toggles/limits per plan |
| `roles` | Tenant or system roles |
| `permissions` | Global permission catalog |
| `role_permission` | Role ↔ permission |
| `user_role` | User ↔ role |
| `personal_access_tokens` | Sanctum API tokens |
| `audit_logs` | Security/admin audit trail |

---

## 3. Key constraints

1. `users.email` is globally unique.
2. Platform admins have `tenant_id = NULL` and `is_platform_admin = true`.
3. Tenant users always have non-null `tenant_id`.
4. Unique `(tenant_id, slug)` on `roles` for tenant roles.
5. One *active/trialing* subscription per tenant (enforced in app + partial unique where supported).
6. All future business/AI tables **must** include `tenant_id` indexed.

---

## 4. Permission catalog (MVP seed)

| Group | Permission slug |
|---|---|
| tenant | `tenant.view`, `tenant.update` |
| users | `users.view`, `users.create`, `users.update`, `users.assign_roles` |
| billing | `billing.view`, `billing.manage` |
| crm | `crm.customers.view`, `crm.customers.manage` |
| finance | `finance.invoices.view`, `finance.invoices.manage`, `finance.payments.manage` |
| ai | `ai.chat`, `ai.actions.approve`, `ai.documents.manage` |
| platform | `platform.tenants.view`, `platform.plans.manage` |

---

## 5. Role → permission defaults

| Role | Permissions |
|---|---|
| Owner | All tenant permissions |
| Business Admin | tenant.*, users.*, billing.view, crm.*, finance.*, ai.* |
| Finance Manager | tenant.view, crm.customers.view, finance.*, ai.chat, ai.actions.approve |
| Viewer | tenant.view, crm.customers.view, finance.invoices.view, ai.chat (read-only tools) |
| Super Admin | platform.* |

---

## 6. Indexes (required)

- `tenants.slug`, `tenants.uuid`
- `users(tenant_id)`, `users.email`
- `subscriptions(tenant_id)`, `subscriptions(plan_id, status)`
- `roles(tenant_id, slug)`
- Future: `customers(tenant_id)`, `invoices(tenant_id, status, due_date)`, `ai_conversations(tenant_id, user_id)`
