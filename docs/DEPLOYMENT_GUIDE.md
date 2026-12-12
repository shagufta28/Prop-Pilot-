# PropPilot Enterprise — Deployment Guide & Production Checklist

## 1. Production Deployment Workflow

PropPilot is configured for deployment to Google Cloud Run, Firebase Hosting, or any modern containerized Node.js platform (AWS ECS, Docker, Render).

```
[Source Code]
      |
      +---> 1. Build Verification: `npm run build`
      |        * Client SPA compiled via Vite into `dist/`
      |        * TypeScript compilation (`tsc --noEmit`)
      |
      +---> 2. Test Verification:
      |        * `npx tsx scripts/system_acceptance_tests.ts` (21/21 PASS)
      |        * `npx tsx scripts/production_readiness_test.ts` (21/21 PASS)
      |
      +---> 3. Rules Deployment:
      |        * `firestore.rules` deployed to `elite-dreamlet-0fx4d`
      |        * `storage.rules` deployed to `elite-dreamlet-0fx4d`
      |
      +---> 4. Data Migration (Initial Provisioning):
      |        * `npx tsx scripts/migrate_to_firestore.ts --dry-run`
      |        * `npx tsx scripts/migrate_to_firestore.ts`
      |
      \---> 5. Container Launch:
               * `npm run start` -> `node server.ts` (port 3000)
```

---

## 2. Firebase Database Migration Execution

PropPilot includes a dedicated, resilient migration script (`scripts/migrate_to_firestore.ts`) designed to safely import local JSON seed data into Cloud Firestore.

### 2.1 Dry Run Mode
Validate schema integrity, missing fields, and collection counts without writing to the live database:
```bash
npx tsx scripts/migrate_to_firestore.ts --dry-run
```
Output:
```
============================================================
      PROPPILOT TO FIRESTORE MIGRATION RUNNER
============================================================
Target Project: elite-dreamlet-0fx4d
Target Database: ai-studio-proppilotaiprope-e142c207-86aa-4ce0-8232-174b42791aa8
Mode: DRY RUN (No writes will be committed)

[Collection: organizations] 2 valid records
[Collection: properties] 5 valid records
[Collection: units] 15 valid records
[Collection: tenants] 10 valid records
[Collection: leases] 8 valid records
[Collection: tickets] 20 valid records
[Collection: technicians] 5 valid records
[Collection: vendors] 6 valid records
[Collection: expenses] 20 valid records
[Collection: invoices] 25 valid records
[Collection: notifications] 15 valid records
[Collection: audit_logs] 30 valid records

Total Records Validated: 161
Total Errors: 0
```

### 2.2 Live Migration
When ready to execute live migration:
```bash
npx tsx scripts/migrate_to_firestore.ts
```
The script will:
1. Automatically create a timestamped JSON backup under `data/backups/backup-{timestamp}/`.
2. Process records in transactional chunks of 500 documents.
3. Validate entity organization references and unique keys.

---

## 3. Production Environment Flags

In your production deployment environment:
1. Set `ENABLE_DEMO_MODE="false"` to shut down all demo access routes.
2. Ensure `FIREBASE_PROJECT_ID` is set to `elite-dreamlet-0fx4d`.
3. Provide valid Google Cloud Application Default Credentials (ADC) or set `FIREBASE_SERVICE_ACCOUNT_KEY`.
