# PropPilot — Enterprise AI-Powered Property & Facilities Management SaaS

> **Tagline**: One Platform. Every Property. Complete Control.
> **Target Market**: Dubai & UAE Real Estate Companies, Residential Tower Operators, Commercial Asset Managers (DIFC, Downtown Dubai, Dubai Marina), Facilities Engineers, and Tenants.

---

## 1. Executive Summary & Architecture

PropPilot is a full-stack, enterprise-grade Property and Facilities Management SaaS application built with modern cloud and AI technologies. It replaces fragmented spreadsheets, informal WhatsApp messages, and disconnected billing systems with a unified operations platform.

### Tech Stack:
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router 7, TanStack Query, Recharts, Lucide Icons.
- **Backend**: Node.js, Express.js REST API (`/api/v1`), TypeScript (`tsx`).
- **Database & Auth**: Google Cloud Firestore & Firebase Authentication (`firebase-applet-config.json`, `firestore.rules`, `firebase-blueprint.json`).
- **AI Engine**: Google Gemini API (`@google/genai` SDK on the server using `gemini-3.8-flash`) for complaint classification, SLA priority recommendations, technician skill matching, executive incident summarization, and natural language facility search.
- **Localization**: Full English (LTR) and Arabic (RTL) layout switching with UAE date and AED currency formatting.
- **Financial Compliance**: Accurate decimal arithmetic, multi-currency support (AED, USD, INR), and automated 5% UAE Federal Tax Authority (FTA) VAT calculation.

---

## 2. Multi-Tenant Role-Based Access Control (RBAC)

PropPilot isolates all business data by `organizationId`. Every property, unit, tenant, work order, invoice, and audit event belongs to a verified enterprise workspace.

### Primary Roles:
1. **SUPER_ADMIN**: Full system access, organization profile settings, financial audit trails, team management.
2. **PROPERTY_MANAGER**: Property & unit asset portfolio, tenant onboarding, contractor dispatch, invoice generation.
3. **TECHNICIAN**: Mobile-friendly job list, work execution timer, status updates (In Progress, Resolved, Hold for Parts), and technical progress notes.
4. **TENANT**: Resident portal for Penthouse / Suite lease tracking, service request logging with live AI safety advice, and SLA monitoring.
5. **VENDOR**: Certified external contractors (e.g., Otis Elevator, Al-Futtaim Engineering, Ecolab).

---

## 3. Server-Side REST API Reference (`/api/v1`)

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/v1/health` | GET | System health, platform version, and organization status |
| `/api/v1/organizations/current` | GET, PATCH | Manage company profile, UAE VAT rate, time zone, and currency |
| `/api/v1/properties` | GET, POST | Portfolio assets (Burj Crown, Marina Gate, DIFC Gate, Jumeirah Bay) |
| `/api/v1/properties/:id` | GET, PATCH, DELETE | Property dossier with 7 tabs (Overview, Units, Tenants, Maintenance, Expenses, Docs, Activity) |
| `/api/v1/units` | GET, POST, PATCH | Unit inventory, occupancy status, area in sq ft, and rental rates |
| `/api/v1/tenants` | GET, POST, PATCH | Tenant directory, lease agreements, emergency contacts, and portal invites |
| `/api/v1/maintenance` | GET, POST, PATCH | Work orders with SLA countdowns, category filters, and priority scoring |
| `/api/v1/maintenance/:id/assign`| POST | Dispatch technician or certified third-party vendor |
| `/api/v1/technicians` | GET, POST | Internal MEP engineers, workload statistics, and skill matrices |
| `/api/v1/vendors` | GET, POST | Certified contractors, trade licenses, payment terms, and ratings |
| `/api/v1/expenses` | GET, POST | Operating ledger with automatic 5% UAE VAT calculation |
| `/api/v1/invoices` | GET, POST | FTA-compliant commercial tax invoices with line items and print/PDF view |
| `/api/v1/reports/dashboard` | GET | Aggregated KPIs: occupancy %, open SLAs, monthly expenditures |
| `/api/v1/ai/classify-maintenance`| POST | Gemini AI complaint classification & structured JSON triage |
| `/api/v1/ai/summarize-ticket` | POST | Gemini AI executive briefing generator |
| `/api/v1/ai/search` | POST | Natural-language semantic query over authorized database records |
| `/api/v1/ai/generate-insights`| POST | Monthly facilities optimization digest |
| `/api/v1/audit-logs` | GET | Cryptographically timestamped immutable security log |
| `/api/v1/notifications` | GET, PATCH | In-app notification center |

---

## 4. Google Gemini Server-Side AI Integration

The AI assistant operates strictly on the backend to safeguard API keys and enforce Zod output validation:

```json
{
  "category": "Plumbing",
  "priority": "High",
  "summary": "Water leakage reported under kitchen sink.",
  "reasoning": "Active water leakage can cause structural damage to wooden parquet flooring.",
  "suggestedSkills": ["Plumbing", "Leak Detection"],
  "recommendedActions": [
    "Isolate angle stops under kitchen sink immediately.",
    "Place absorption towels or containment bucket.",
    "Dispatch duty technician with sanitary gasket kit."
  ],
  "requiresHumanReview": true
}
```

---

## 5. Quick Portfolio Reviewer Demo Access

For international employers and portfolio reviewers, PropPilot features a **1-Click Demo Persona Switcher**:
- **Super Admin**: Tariq Al-Mansoor (`admin@proppilot.ae`)
- **Property Manager**: Elena Rostova (`manager@proppilot.ae`)
- **MEP Technician**: Rashid Khan (`tech@proppilot.ae`)
- **Resident Tenant**: Marcus Vance (`tenant@proppilot.ae`, Penthouse 4201 Burj Crown)

---

## 6. How to Run Locally

```bash
# 1. Install dependencies
npm install

# 2. Run in Development Mode (starts Express + Vite SPA on port 3000)
npm run dev

# 3. Compile and Typecheck
npm run build
npm run lint

# 4. Production Mode
npm start
```
