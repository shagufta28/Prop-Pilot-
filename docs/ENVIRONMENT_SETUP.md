# PropPilot Enterprise — Environment Setup & Configuration

## 1. Prerequisites

- **Node.js**: Version 20.x or 22.x LTS
- **Package Manager**: `npm` (v10+)
- **Google Cloud / Firebase Project**: `elite-dreamlet-0fx4d`
- **Cloud Firestore Database**: `ai-studio-proppilotaiprope-e142c207-86aa-4ce0-8232-174b42791aa8`
- **Firebase Storage Bucket**: `elite-dreamlet-0fx4d.firebasestorage.app`

---

## 2. Environment Variables Configuration

Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

| Variable | Description | Default / Example |
|---|---|---|
| `GEMINI_API_KEY` | Gemini AI API key for facility diagnostics & natural language search | User Secret |
| `APP_URL` | Self-referential application URL | Cloud Run service URL |
| `FIREBASE_PROJECT_ID` | Active Firebase Project ID | `elite-dreamlet-0fx4d` |
| `FIREBASE_DATABASE_ID` | Target Cloud Firestore Database ID | `ai-studio-proppilotaiprope-e142c207-86aa-4ce0-8232-174b42791aa8` |
| `FIREBASE_STORAGE_BUCKET` | Google Cloud Storage Bucket for KYC & contracts | `elite-dreamlet-0fx4d.firebasestorage.app` |
| `FIREBASE_SERVICE_ACCOUNT_KEY` | Optional Base64 or JSON file path for non-GCP hosts | `""` |
| `ENABLE_DEMO_MODE` | Set to `"true"` for demo/testing, `"false"` for strict production | `"true"` |
| `VITE_API_BASE_URL` | Frontend API base URL; leave empty locally; set to `https://<backend-host>/api/v1` on Vercel | `""` |
| `RESEND_API_KEY` | Optional API key for transactional email dispatches | `""` |
| `SENDGRID_API_KEY` | Optional fallback email delivery key | `""` |
| `EMAIL_FROM` | Authorized outbound email address | `PropPilot Operations <notifications@proppilot.ae>` |

---

## 3. Local Development Quickstart

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Start Full-Stack Development Server**:
   ```bash
   npm run dev
   ```
   This launches Express (`server.ts`) with Vite middlewares mounted on `http://localhost:3000`.

3. **Run Production Invariant & Acceptance Tests**:
   ```bash
   npx tsx scripts/system_acceptance_tests.ts
   npx tsx scripts/production_readiness_test.ts
   ```

4. **Verify TypeScript & Linting**:
   ```bash
   npm run build
   npm run lint
   ```
