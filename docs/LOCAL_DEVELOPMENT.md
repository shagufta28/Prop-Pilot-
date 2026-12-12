# PropPilot Enterprise — Local Development Guide

## Quick Start Guide

### 1. Starting the Development Server
PropPilot runs as a unified full-stack application using `tsx server.ts` mounted with Vite middlewares:

```bash
npm run dev
```

- **Dev Server URL**: `http://localhost:3000`
- **API Base**: `http://localhost:3000/api`
- **Auto-Reload**: Client updates reload via Vite; backend services update via `tsx`.

---

## 2. Running Automated Tests

### Comprehensive Master Acceptance Test Suite
PropPilot includes an automated 21-point system acceptance test verifying all 16 business modules and disk persistence across process restarts:

```bash
npx tsx scripts/system_acceptance_tests.ts
```

**Expected output**:
```
===============================================================
PROPPILOT ENTERPRISE — MASTER SYSTEM ACCEPTANCE TEST SUITE
Target: Full 16-Module Verification & Restart Durability
===============================================================
✅ [PASS] Module 1 (Authentication & RBAC): User Identity & Organization Binding
✅ [PASS] Module 2 (Organization & Multi-Tenancy): Multi-Workspace Isolation
✅ [PASS] Module 2 (Organization & Multi-Tenancy): Cross-Tenant Data Isolation
✅ [PASS] Module 3 (Property Management): Property Creation & Retrieval
✅ [PASS] Module 4 (Unit Management): Unit Creation with Vacant State
✅ [PASS] Module 5 (Tenant Management): Tenant Onboarding & Assignment
✅ [PASS] Module 6 (Lease Management): Automated Active Lease Binding
✅ [PASS] Module 6 (Lease Management): Double-Leasing Conflict Prevention
✅ [PASS] Module 6 (Lease Management): Lease Termination & Unit Vacancy Sync
✅ [PASS] Module 7 (Maintenance & Work Orders): Work Order Logging & SLA Assignment
✅ [PASS] Module 8 (AI Maintenance Assistant): Incident Categorization Context
✅ [PASS] Module 9 (Technician Dispatch): Technician Workload Assignment
✅ [PASS] Module 10 (Vendor Management): Vendor Registry & Trade Verification
✅ [PASS] Module 11 (Invoicing & Financials): UAE 5% VAT Exact Calculation
✅ [PASS] Module 11 (Invoicing & Financials): Atomic Payment Settlement
✅ [PASS] Module 12 (Expenses & Budgeting): Operating Expense Recording with 5% VAT
✅ [PASS] Module 13 (Tenant Portal): Tenant Self-Service Ticket Routing
✅ [PASS] Module 14 (Analytics & Reporting): Authoritative Dynamic Metrics
✅ [PASS] Module 15 (Audit Logging): Immutable Append-Only Audit Trail
✅ [PASS] Module 16 (Internationalization & UAE Standards): UAE Fiscal & Regional Compliance
--- SIMULATING BACKEND PROCESS RESTART ---
✅ [PASS] Module 0 (Persistence & Durability): Zero-Loss Restart Durability
===============================================================
ACCEPTANCE TEST RESULTS: 21/21 PASSED (Failures: 0)
===============================================================
```

---

## 3. Pre-Configured Test Personas

Use the **Demo Account Switcher** located in the top-right header to test different RBAC personas instantly without entering passwords:

| Persona | Name | Role | Focus / Permission |
| :--- | :--- | :--- | :--- |
| **Super Admin** | Tariq Al-Mansoor | `SUPER_ADMIN` | Full executive control across portfolio |
| **Property Manager** | Fatima Al-Zahra | `PROPERTY_MANAGER` | Leases, work orders, vendors, billing |
| **Leasing Agent** | Rashid Al-Maktoum | `LEASING_AGENT` | Resident onboarding, unit walkthroughs |
| **Senior Tech** | Hamza Rashid | `FACILITY_TECH` | Dispatch queue, work orders, SLA resolution |
| **Cooling Vendor** | Ziad Mansour | `VENDOR` | External contractor tickets & work orders |
| **Resident Tenant** | Marcus Vance | `TENANT` | Resident self-service, payments, complaints |

---

## 4. Persistent Database State Inspection
All state is stored deterministically in JSON format under `/data/db/`:
- `data/db/properties.json`: Registered property assets.
- `data/db/units.json`: Unit inventory and occupancy statuses.
- `data/db/leases.json`: Ejari contracts and financial payment schedules.
- `data/db/invoices.json`: UAE 5% VAT invoices and settlement records.
- `data/db/tickets.json`: Maintenance tickets and dispatched work orders.

To reset the database back to clean seed defaults at any time:
```bash
rm -rf data/db/*.json
npm run dev
```
The server will recreate clean defaults immediately.
