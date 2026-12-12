# PropPilot — Project Baseline Architecture & Audit (Phase 0)

**Date:** November 08, 2026  
**Auditor / Architect:** Principal Full-Stack Engineer & Security Architect  
**Project:** PropPilot Enterprise Facility & Property Management SaaS (Dubai & Abu Dhabi)

---

## 1. Executive Summary

This document establishes the verified baseline of the existing PropPilot application before executing Phase 1 (Authentication and Organization Foundation). All findings reflect actual codebase inspection, build outputs, and runtime test results.

---

## 2. Verified Technology Stack & Dependencies

- **Frontend Framework:** React 19 (`19.0.1`), React DOM 19 (`19.0.1`), TypeScript (`7.0.2`), Vite (`8.3.0` / `@vitejs/plugin-react` `6.1.1`).
- **Styling & Icons:** Tailwind CSS v4 (`@tailwindcss/vite` `4.3.3`), Lucide React (`0.546.0`), Motion (`12.23.24`).
- **Data & State Management:** `@tanstack/react-query` (`5.107.1`), React Hook Form (`7.91.0`), Zod (`4.6.7`), Recharts (`3.10.1`), React Router DOM (`7.18.5`).
- **Client Cloud Services:** Firebase Client SDK (`13.2.0`) connected to Cloud Firestore database `ai-studio-proppilotaiprope-e142c207-86aa-4ce0-8232-174b42791aa8` on project `elite-dreamlet-0fx4d`.
- **Backend Runtime:** Node.js + Express (`4.21.2`), `tsx` (`4.21.0`), `cors` (`2.8.6`), `dotenv` (`17.2.3`), Google GenAI (`@google/genai` `2.4.0`), `firebase-admin` (`^13.x`).

---

## 3. Discovered Working Screens & UI Component Inventory

### Working Screens (All Preserved)
1. **Landing Page (`/`):** Enterprise marketing overview featuring premier Dubai properties (Burj Crown, Marina Gate, DIFC Gate), statistics, capabilities, and CTA.
2. **Login & Registration (`/login`, `/register`):** Enterprise branded login page with 1-click portfolio reviewer persona switches, email/password form, and Google sign-in.
3. **Executive Dashboard (`/app/dashboard`):** Real-time occupancy gauge, portfolio metrics (total units, vacant, monthly expenses, open maintenance), quick action shortcuts, and recent audit activity.
4. **Properties Directory & Detail (`/app/properties`, `/app/properties/:propertyId`):** Property catalog with search, type filters, building specs, and property details.
5. **Units Inventory (`/app/units`):** Unit occupancy status, monthly rent, tenant association, and unit creation.
6. **Tenants Directory (`/app/tenants`):** Tenant records with lease start/end dates, monthly rent, security deposit, and Ejari contract compliance.
7. **Maintenance Operations (`/app/maintenance`, `/app/maintenance/:ticketId`):** Ticket management with status tabs (New, Assigned, In Progress, Resolved, Closed), priority indicators, technician dispatch, and AI incident diagnostics.
8. **Technicians Portal (`/app/technicians`):** Active duty technicians, trade specialties (HVAC, Plumbing, Electrical), ratings, and job load.
9. **Vendors Directory (`/app/vendors`):** Contractor records with ratings, service categories, and contact information.
10. **Finance & Expenses (`/app/finance`):** Expense tracking, category breakdowns, and monthly maintenance costs.
11. **Tax Invoices (`/app/invoices`):** UAE FTA 5% VAT compliant tax invoice generation, customer billing, and status tracking.
12. **Analytics & Reports (`/app/reports`):** Occupancy trends, expense breakdowns, and SLA response analytics.
13. **AI Assistant (`/app/ai-assistant`):** Gemini 3.8 Flash facility search and facility optimization digest.
14. **Notifications Center (`/app/notifications`):** Operational alerts, read/unread status, and email delivery status.
15. **Audit Logs (`/app/audit-logs`):** Append-only security and operational audit trail.
16. **Settings & Profile (`/app/settings`, `/app/profile`):** Organization profile and workspace preferences.
17. **Tenant Self-Service Portal (`/tenant/*`):** Isolated tenant residence view, maintenance submission, and lease details.
18. **Technician Field Portal (`/technician/*`):** Isolated field technician dashboard with assigned work orders.

### Reusable UI Components
- `AppLayout`: Layout shell with responsive collapsible navigation and top bar.
- `AppSidebar`: Dark navy (`#101B2D`) sidebar with collapsible state, active indicators, and user footer.
- `TopNavbar`: Dynamic breadcrumb path, AI search bar, theme toggle, and language selector (EN/AR).
- `StatCard`: Standardized metric display card with trend percentages.
- `Badges`: Category, priority, occupancy, and status badges.
- `EmptyState`: Clean illustrated empty-state feedback.
- `Modal`: Accessible modal dialog with backdrop and escape handling.
- `Pagination`: Reusable table pagination.

---

## 4. Discovered Backend Architecture & API Endpoints

The backend is an Express application mounted via `server.ts` with Vite middleware in development mode and static file serving in production.

### Existing Endpoints:
- `GET /api/v1/health`: Subsystem health diagnostic check.
- `POST /api/v1/auth/login`: Email/password authentication.
- `POST /api/v1/auth/logout`: Session token revocation.
- `GET /api/v1/auth/me`: Current user context.
- `GET /api/v1/organizations/current`: Current organization profile.
- `PATCH /api/v1/organizations/current`: Update organization profile (Super Admin).
- `GET /api/v1/properties`, `POST`, `PATCH`, `DELETE`: Properties management.
- `GET /api/v1/units`, `POST`, `PATCH`, `DELETE`: Units management.
- `GET /api/v1/tenants`, `POST`, `PATCH`, `DELETE`: Tenants management.
- `GET /api/v1/maintenance`, `POST`, `PATCH`, `DELETE`, `POST /:id/assign`: Maintenance work orders.
- `GET /api/v1/technicians`, `POST`: Technicians.
- `GET /api/v1/vendors`, `POST`: Vendors.
- `GET /api/v1/expenses`, `POST`, `DELETE`: Expenses.
- `GET /api/v1/invoices`, `POST`, `DELETE`: Tax invoices.
- `GET /api/v1/audit-logs`: Immutable audit trail.
- `GET /api/v1/notifications`, `PATCH /:id/read`, `POST /read-all`: Notifications.
- `GET /api/v1/notifications/email-logs`, `GET /notifications/email-status`: Email audit.
- `GET /api/v1/reports/dashboard`: Dynamically calculated metrics.
- `POST /api/v1/storage/upload`, `GET /storage/files/:fileId`, `DELETE`: Persistent file storage.
- `POST /api/v1/ai/classify-maintenance`, `/ai/summarize-ticket`, `/ai/search`, `/ai/generate-insights`: Gemini AI endpoints.

---

## 5. Identified Architectural Incompleteness & Security Deficiencies

1. **Dual/Conflicting Authentication Implementations:**
   - Client-side `AuthContext.tsx` uses Firebase Auth for Google login and anonymous auth, while simultaneously using a custom server session endpoint (`/api/v1/auth/login`) that returns custom bearer tokens (`pp_sess_...`).
   - The Express backend does not verify Firebase ID tokens using the Firebase Admin SDK (`verifyIdToken()`).
2. **Privilege Escalation on Google Sign-In:**
   - In `AuthContext.tsx`, an unmapped Google account defaulted to `role: 'SUPER_ADMIN'`. This allowed any external Google user to obtain administrator privileges.
3. **Organization Data Model Absence:**
   - The database currently lacks an explicit sub-collection structure for membership. The prompt explicitly specifies:
     `organizations/{organizationId}/members/{userId}`
     with trusted fields (`userId`, `organizationId`, `role`, `displayName`, `email`, `status`, `createdAt`, `updatedAt`).
4. **Demo Mode Coupling:**
   - Portfolio reviewer persona switching is currently merged with general authentication, rather than being isolated as a distinct, unprivileged demonstration mode with explicit identities.
5. **Backend Authorization Decoupling:**
   - While `server.ts` uses `requireRole()`, it checks an in-memory session rather than an authenticated Firebase Admin context verified against Firestore organization membership.

---

## 6. Baseline Validation Results

- **Frontend Compilation (`npm run build`):** **PASS** (`dist/` built cleanly in 2.51s, 2095 modules transformed).
- **TypeScript Static Analysis (`npm run lint`):** **PASS** (`tsc --noEmit` exited with code 0).
- **Existing Security Audit Suite (`npx tsx scripts/security_audit_test.ts`):** **PASS** (10/10 tests passed).
- **Restart Persistence Test (`npx tsx scripts/test_persistence_restart.ts`):** **PASS** (Binary document persisted and verified post-restart).
