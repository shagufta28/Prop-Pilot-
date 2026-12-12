# PropPilot Enterprise — Production Deployment & Security Runbook

## 1. System Architecture Overview
PropPilot is an enterprise multi-tenant facility management SaaS engineered for premier residential and commercial towers in Dubai and Abu Dhabi.

### Core Stack
- **Frontend**: React 19 SPA, Tailwind CSS v4, Lucide Icons, Motion.
- **Backend**: Node.js & Express API (`/api/v1`) with cryptographic authentication (PBKDF2 + 256-bit entropy bearer sessions).
- **Database**: Cloud Firestore (`ai-studio-proppilotaiprope-e142c207-86aa-4ce0-8232-174b42791aa8`) with role & organization isolation security rules (`firestore.rules`).
- **File Storage**: Dual-tier persistent architecture. Files are stored on persistent disk under `data/storage/organizations/:orgId/` with strict MIME/size validation (15MB max) and synced to Firestore collection `storageFiles`. Cloud Storage rules (`storage.rules`) are provided for direct GCP Cloud Storage buckets.
- **Email Delivery**: Provider-agnostic engine (`emailService.ts`) supporting Resend and SendGrid with 5 branded UAE templates, idempotency deduplication, and honest unconfigured state tracking.
- **AI Diagnostics**: Google Gemini API (`gemini-3.8-flash`) for multi-lingual facility triage and diagnostic summary generation.

---

## 2. Environment Variables Configuration

| Variable | Required | Description | Example |
| :--- | :--- | :--- | :--- |
| `GEMINI_API_KEY` | **Yes** | Server-side Gemini API key for facility classification | `AIzaSy...` |
| `APP_URL` | Optional | Hosting URL for self-referential links | `https://proppilot.run.app` |
| `PORT` | Optional | Application listening port (defaults to 3000) | `3000` |
| `RESEND_API_KEY` | Optional | Outbound production transactional emails via Resend | `re_12345678...` |
| `SENDGRID_API_KEY`| Optional | Outbound production transactional emails via SendGrid | `SG.abcdef...` |
| `EMAIL_FROM` | Optional | Outbound notification sender string | `PropPilot <notifications@proppilot.ae>` |
| `FIREBASE_STORAGE_BUCKET` | Optional | Custom Google Cloud Storage bucket | `elite-dreamlet-0fx4d.firebasestorage.app` |

## 3. Deploying the backend and frontend

The Express API must run as a Node.js service; Vercel only serves the Vite frontend.
For example, deploy this project to Cloud Run from the repository root:

```bash
gcloud run deploy proppilot-api \
  --source . \
  --region <your-region> \
  --allow-unauthenticated \
  --set-env-vars "FIREBASE_PROJECT_ID=elite-dreamlet-0fx4d,FIREBASE_DATABASE_ID=ai-studio-proppilotaiprope-e142c207-86aa-4ce0-8232-174b42791aa8,ENABLE_DEMO_MODE=true"
```

Attach a Cloud Run service account with the required Firebase Authentication,
Firestore, and Cloud Storage permissions. The server uses Application Default
Credentials on Cloud Run. Add server-side secrets such as `GEMINI_API_KEY` through
Cloud Run's Secret Manager integration. Verify the API is live at
`https://<cloud-run-service-url>/api/v1/health` before configuring Vercel.

### Configure Vercel

Vercel serves the Vite frontend, but it does not run the Express server in `server.ts`.
After deploying the backend, set this environment variable in the Vercel project's
**Production** environment:

| Variable | Value |
|---|---|
| `VITE_API_BASE_URL` | `https://<your-backend-host>/api/v1` |

Set this variable for Preview as well if preview deployments should use the backend,
then redeploy so Vite includes the value in the frontend build. The URL must point to
the Express service, not the Vercel site. Leave it unset for local development, where
the frontend uses the same-origin `/api/v1` routes served by Express.

Set the variable for Preview as well if preview deployments should use the backend,
then redeploy so Vite includes the value in the frontend build. The URL must point to
the Express service, not the Vercel site. Leave it unset for local development, where
the frontend uses the same-origin `/api/v1` routes served by Express.

Configure backend secrets and `ENABLE_DEMO_MODE` on the backend host, never as
`VITE_*` variables in Vercel. Do not deploy this Express server as a Vercel function:
demo sessions and some local file state are held in process memory or local disk.

---

## 4. Storage Architecture & Cloud Storage Enablement
Because Cloud Storage was not provisioned during default project bootstrap, PropPilot provides a resilient dual-tier storage system:
1. **Local Persistent Storage**: Uploaded files are immediately saved to disk at `data/storage/organizations/:orgId/{documents,tickets}/` and indexed in `data/storage/file_index.json`. This survives server restarts and dev server reloads.
2. **Metadata Synchronization**: File metadata (name, size, mime, uploader, timestamp) is synced to Cloud Firestore collection `storageFiles`.
3. **Enabling GCP Cloud Storage (Optional)**:
   - Navigate to [Firebase Console](https://console.firebase.google.com/) -> Select project `elite-dreamlet-0fx4d`.
   - Click **Storage** -> Click **Get Started** -> Select Cloud Storage region (`asia-south1` or `europe-west1`).
   - The deployed `storage.rules` file enforces organization isolation on all bucket paths: `organizations/{orgId}/**`.

---

## 5. Email Notification Provider Setup
Outbound work orders, job dispatches, and UAE VAT tax invoices utilize `emailService.ts`.
- When `RESEND_API_KEY` is present, emails are dispatched via Resend's REST API.
- When `SENDGRID_API_KEY` is present, emails are dispatched via SendGrid's REST API.
- When neither key is present, the service marks notifications as `unconfigured` and logs them in `/api/v1/notifications/email-logs` without falsely claiming successful delivery.

---

## 6. Security & Access Control Hardening
- **Authentication**: Passwords verified via constant-time PBKDF2 (100,000 iterations with SHA-256). Active session tokens are 256-bit cryptographically secure random hex strings with revocation on logout (`/api/v1/auth/logout`).
- **Organization Isolation**: Every query and mutation is strictly scoped to `req.user.organizationId` derived from the server session. Header spoofing (`x-organization-id` or `x-user-role`) is completely blocked.
- **Tenant Privacy**: Tenants can only view properties, units, and tickets that belong to their tenancy. Technicians can only view assigned maintenance jobs.
- **Subsystem Diagnostics**: Verify system health at any time via `GET /api/v1/health`.
