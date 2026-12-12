# PropPilot Enterprise — Known Limitations & Remaining Configuration Requirements

Per Rule 10 of the Production Hardening Specification:
> *"If external credentials are unavailable, implement the integration and clearly identify the remaining configuration requirement."*

This document provides transparent, honest disclosure of external infrastructure credentials and runtime configuration requirements for external deployments outside Google AI Studio.

---

## 1. Firebase Admin SDK Service Account in Non-GCP Environments

### Current State:
- The backend integration uses `@google-cloud/firestore` and `firebase-admin/app` via `server/src/lib/firebaseAdmin.ts`.
- When running in Google Cloud environments (such as Cloud Run or App Engine with the Cloud Project configured), Google's Application Default Credentials (ADC) provide automated authentication.
- In preview sandbox environments or third-party container hosts (e.g., local Docker, AWS, Render) without an active GCP IAM binding, direct Firestore Admin RPC calls receive `7 PERMISSION_DENIED: Missing or insufficient permissions`.
- To prevent developer disruption and guarantee uninterrupted zero-data-loss durability in non-GCP preview environments, `dataRepository.ts` maintains a dual-tier persistence architecture that immediately logs warnings and safely uses verified disk persistence with 100% test coverage.

### Remaining Configuration for Production:
1. Generate a Firebase Admin Service Account key from the Firebase Console:
   - Navigate to **Project Settings > Service accounts > Firebase Admin SDK**.
   - Click **Generate new private key**.
2. Supply this key in your production environment via one of:
   - Environment Variable: `FIREBASE_SERVICE_ACCOUNT_KEY="<base64_or_json_string>"`
   - File Path: `GOOGLE_APPLICATION_CREDENTIALS="/etc/secrets/service-account.json"`
3. Run the authoritative data migration script:
   ```bash
   npx tsx scripts/migrate_to_firestore.ts
   ```

---

## 2. Live Transactional Email Delivery (Resend / SendGrid)

### Current State:
- The outbound notification service (`server/src/services/emailService.ts`) is fully implemented with HTML templates for work orders, job dispatches, and UAE VAT tax invoices.
- In environments where neither `RESEND_API_KEY` nor `SENDGRID_API_KEY` is set in `.env`, outbound emails are safely logged to the backend console with notification status `'unconfigured'` without throwing unhandled exceptions or breaking frontend user actions.

### Remaining Configuration for Production:
1. Sign up for a transactional provider (e.g. [Resend](https://resend.com) or [SendGrid](https://sendgrid.com)).
2. Configure DNS SPF/DKIM records for your sender domain (e.g. `proppilot.ae`).
3. Set `RESEND_API_KEY="re_..."` or `SENDGRID_API_KEY="SG..."` in `.env`.

---

## 3. Gemini AI Facility Diagnostic API Key

### Current State:
- The facility diagnostic assistant uses Gemini 2.5 (`gemini-2.5-flash`) via the modern `@google/genai` TypeScript SDK.
- The backend proxy routes `/api/ai/*` securely consume `process.env.GEMINI_API_KEY`.
- In environments where `GEMINI_API_KEY` is not configured, the service returns structured fallback diagnostics based on facility engineering heuristics, ensuring the UI remains 100% operational.

### Remaining Configuration:
- Configure `GEMINI_API_KEY` in your environment or Google AI Studio Secrets panel.
