# PropPilot Enterprise — Authoritative REST API Documentation

## 1. Authentication & Headers

Every request to protected `/api/*` routes requires a Bearer token:
```http
Authorization: Bearer <FIREBASE_ID_TOKEN_OR_DEMO_TOKEN>
```
If `x-organization-id` is supplied, the server validates whether the authenticated user has explicit membership in that organization. If omitted, the request defaults to the user's primary organization.

---

## 2. API Endpoints Reference

### 2.1 System & Health
- `GET /health` — Returns runtime status, database connection state, environment mode, and uptime.
- `GET /api/session/me` — Returns current authenticated user profile, organization binding, permissions, and active role.

### 2.2 Organizations (`/api/organizations`)
- `GET /api/organizations` — Lists organizations available to the user.
- `GET /api/organizations/:id` — Retrieves profile for a specific organization.
- `PATCH /api/organizations/:id` — *(Requires SUPER_ADMIN)* Updates organization profile and VAT rate.

### 2.3 Properties (`/api/properties`)
- `GET /api/properties?page=1&limit=20&search=...&status=...` — Lists properties with multi-parameter filtering and server-side pagination.
- `GET /api/properties/:id` — Fetches complete property details including occupancy counts and amenities.
- `POST /api/properties` — *(Requires SUPER_ADMIN or PROPERTY_MANAGER)* Creates a property.
- `PATCH /api/properties/:id` — Updates property configuration.
- `DELETE /api/properties/:id` — Removes property and cascades dependency checks.

### 2.4 Units (`/api/units`)
- `GET /api/units?propertyId=...&status=...&page=1&limit=50` — Retrieves units filtered by property and occupancy.
- `GET /api/units/:id` — Retrieves unit details and lease history.
- `POST /api/units` — Creates unit with initial `Vacant` state.
- `PATCH /api/units/:id` — Updates unit specifications.
- `DELETE /api/units/:id` — Deletes unit if no active lease is bound.

### 2.5 Leases & Ejari Contracts (`/api/leases`)
- `GET /api/leases?status=...&page=1&limit=25` — Lists leases.
- `GET /api/leases/:id` — Retrieves full contract details.
- `POST /api/leases` — Creates new lease. **Enforces double-leasing conflict checks and automatically updates unit occupancy to `Occupied`**.
- `PATCH /api/leases/:id` — Updates lease parameters.
- `POST /api/leases/:id/renew` — Renews lease for an extended period.
- `POST /api/leases/:id/terminate` — Terminates contract and **automatically reverts unit status to `Vacant`**.

### 2.6 Maintenance Tickets (`/api/maintenance`)
- `GET /api/maintenance?status=...&priority=...` — Returns work orders.
- `POST /api/maintenance` — Creates ticket with automatic SLA allocation.
- `PATCH /api/maintenance/:id` — Updates status or reassigns technician/vendor.
- `POST /api/maintenance/:id/assign` — Assigns technician with notification dispatch.

### 2.7 Invoices & Financials (`/api/invoices`)
- `GET /api/invoices` — Returns organization invoices.
- `GET /api/invoices/:id` — Retrieves single invoice with full line items and payment breakdown.
- `POST /api/invoices` — Generates official UAE VAT invoice with exact 5.00% VAT calculation and unique numbering.
- `POST /api/invoices/:id/pay` — Records partial or full payment. Atomically settles `balanceDue`, updates `paymentStatus`, and logs audit trail.

### 2.8 Expenses & Budgeting (`/api/expenses`)
- `GET /api/expenses` — Retrieves operating expenses.
- `POST /api/expenses` — Records operating expenditure with 5% VAT.

### 2.9 Storage & Document Management (`/api/storage`)
- `POST /api/storage/upload` — Uploads document to `organizations/{orgId}/{category}/...`. Validates MIME types (PDF, PNG, JPG, WEBP, DOCX) and 15MB size limit.
- `GET /api/storage/file?path=...` — Downloads or streams authorized file with organization-level access validation.
- `DELETE /api/storage/file` — Deletes document from storage bucket.

### 2.10 AI Facility Diagnostics (`/api/ai`)
- `POST /api/ai/analyze-ticket` — Analyzes issue description using Gemini 2.5 API; returns category, severity, skills, and emergency protocol.
- `POST /api/ai/search` — Natural language search across properties, units, tenants, and contracts.

### 2.11 Reports & Dynamic Metrics (`/api/reports`)
- `GET /api/reports/dashboard` — Returns 100% authoritative dashboard metrics computed live from database state (occupancy rate, revenues, overdue requests).
