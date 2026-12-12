# PropPilot Enterprise — System Architecture & Design

## 1. Executive Summary & Architectural Overview

PropPilot is a production-grade, enterprise Multi-Tenant Facility and Real Estate Management SaaS platform engineered specifically for the United Arab Emirates (Dubai & Abu Dhabi) commercial and residential real estate market.

The system is designed with a **Defense-in-Depth** architecture that guarantees strict multi-tenant isolation, authoritative server-side fiscal and leasing logic, cryptographic demo session handling, and seamless Cloud Firestore persistence.

```
+----------------------------------------------------------------------------------------------------+
|                                      PROPPILOT CLIENT (SPA)                                        |
|  React 19 + TypeScript + Vite + Tailwind CSS v4 + Framer Motion                                    |
|  - Multi-Tenant Workspace Selector                                                                |
|  - Role-Based UI Rendering (Super Admin, Property Manager, Technician, Tenant, Vendor)            |
|  - Real-time RTL / LTR Toggle (English & Arabic) + Dark / Light Facility Operations Themes        |
|  - Cloud Storage Direct / Proxy Upload with Document Type Validation                              |
+-------------------------------------------------+--------------------------------------------------+
                                                  | HTTPS / REST + Bearer Token
                                                  v
+----------------------------------------------------------------------------------------------------+
|                                    PROPPILOT BACKEND (EXPRESS)                                     |
|  Node.js + Express 4 + TypeScript (tsx server.ts)                                                  |
|                                                                                                    |
|  [Middleware Pipeline]                                                                             |
|  1. Request Correlation ID & Structured Access Logger                                              |
|  2. Security Headers (Helmet, Strict CORS, Frame Isolation)                                       |
|  3. Authenticate Middleware:                                                                       |
|     * Firebase Admin SDK ID Token Verification (checks issuer, expiry, audience: PROJECT_ID)       |
|     * CSPRNG 256-bit Demo Session Validator with 2-Hour TTL & Strict Org Sandboxing               |
|  4. Authorize Role Guards (requireRole / requirePermission)                                        |
|  5. Multi-Tenant Organization Resolver & Context Injector                                          |
+-------------------------------------------------+--------------------------------------------------+
                                                  |
                         +------------------------+------------------------+
                         |                                                 |
                         v                                                 v
+---------------------------------------------------+  +---------------------------------------------+
|             AUTHORITATIVE DATA ENGINE             |  |           STORAGE & AI SERVICES             |
|  `server/src/services/dataRepository.ts`          |  |  `src/services/storageService.ts`           |
|                                                   |  |  - Firebase Cloud Storage Bucket:           |
|  - Cloud Firestore via Firebase Admin SDK         |  |    elite-dreamlet-0fx4d.firebasestorage.app |
|    (Transactions, Atomic Batches, FieldPath)      |  |  - Path Schema:                             |
|  - Dual-Tier Sandbox Durability Cache             |  |    `organizations/{orgId}/{cat}/{file}`    |
|  - Authoritative Financial Engine:                |  |  - MIME Whitelist & 15MB Size Guard         |
|    * Exact 5.00% UAE Federal VAT Calculations     |  |                                             |
|    * Partial Payment State & Balance Resolution   |  |  `server/src/services/geminiService.ts`     |
|  - Leasing Conflict Engine:                       |  |  - Gemini 2.5 Facility Diagnostic Engine    |
|    * Double-Leasing Invariant Check               |  |  - Work Order Severity & Skill Assessment   |
|    * Automated Unit Occupancy State Sync          |  |  - RERA Compliance Assistant                |
|  - Immutable Append-Only Audit Trail (Module 15)  |  |                                             |
+---------------------------------------------------+  +---------------------------------------------+
                         |
                         v
+----------------------------------------------------------------------------------------------------+
|                                  PERSISTENCE & SECURITY BOUNDARY                                   |
|  - Cloud Firestore: ai-studio-proppilotaiprope-e142c207-86aa-4ce0-8232-174b42791aa8              |
|  - Rules Engine: Hardened ABAC firestore.rules (Deployed to elite-dreamlet-0fx4d)                 |
|  - Storage Engine: Hardened ABAC storage.rules (Deployed to elite-dreamlet-0fx4d)                   |
|  - Migration Tooling: scripts/migrate_to_firestore.ts with --dry-run & automated backups           |
+----------------------------------------------------------------------------------------------------+
```

---

## 2. Core Architectural Principles

### 2.1 Single Source of Truth
Cloud Firestore is the authoritative database for all enterprise business data. All mutations (creates, updates, payments, terminations) are orchestrated server-side through `dataRepository.ts` using Firebase Admin SDK operations, guaranteeing that:
1. Operations return only after database persistence has succeeded or transactionally rolled back.
2. The UI never displays optimistic data that could be rejected by backend invariants.
3. In local development or restricted sandbox containers without service account keys, the repository persists to verified local JSON stores with zero silent failures and complete restart durability.

### 2.2 Strict Multi-Tenant Organization Isolation
1. Every business record (`properties`, `units`, `tenants`, `leases`, `tickets`, `invoices`, `expenses`, `audit_logs`) contains an `organizationId` attribute.
2. The backend middleware enforces organization scoping from the verified token or membership record; client-supplied `organizationId` parameters in request bodies are never trusted blindly.
3. Cross-organization reading, editing, or deleting is blocked both in backend endpoints and at the database layer via `firestore.rules`.

### 2.3 Double-Leasing Prevention & Automated Occupancy Sync
Units maintain an authoritative `occupancyStatus` (`Vacant`, `Occupied`, `Reserved`, `Under Maintenance`).
- Creating an active lease validates that no overlapping active lease exists for that unit.
- Upon lease activation, the unit's `occupancyStatus` is automatically transitioned to `Occupied` and linked to the active lease.
- Upon lease termination or expiration, the unit status is automatically reverted to `Vacant`, preventing orphaned occupancy states.

### 2.4 Authoritative UAE Fiscal Logic
- All invoices compute a standard 5.00% UAE Federal Tax Authority (FTA) VAT rate.
- Line items, subtotal, VAT amount, and total amount are calculated server-side to 2 decimal places.
- Payment settlement supports partial payments: decrements `balanceDue`, increments `paidAmount`, transitions status between `Partially Paid` and `Paid`, and sets `paidDate`.

---

## 3. Technology Stack & Dependencies

| Layer | Technologies |
|---|---|
| **Frontend Framework** | React 19.0.1, TypeScript 7.0.2, Vite 8.3.0 |
| **Styling & Motion** | Tailwind CSS v4.3.3 (`@import "tailwindcss";`), Motion 12.23.24, Lucide React 0.546.0 |
| **Backend Framework** | Node.js 22, Express 4.21.2, TypeScript Execution (`tsx`) |
| **Database & Auth** | Google Cloud Firestore, Firebase Authentication, Firebase Admin SDK 12.7.0 |
| **Object Storage** | Firebase Cloud Storage (`@google-cloud/storage`), fallback persistent disk |
| **AI Facility Diagnostic** | Google Gemini 2.5 API via `@google/genai` TypeScript SDK |
| **Security & Cryptography** | Node.js native `crypto` (CSPRNG 256-bit entropy, SHA-256), Firebase Auth Admin |
