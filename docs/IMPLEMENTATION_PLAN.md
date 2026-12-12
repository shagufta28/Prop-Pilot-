# PropPilot — Phase 1 Implementation Plan

**Objective:** Build a reliable, enterprise-grade identity, organization, and authorization foundation that every future PropPilot module can depend on.

---

## Plan Structure

### Step 1: Firebase Admin SDK & Backend Authentication Middleware
1. Initialize Firebase Admin SDK (`server/src/lib/firebaseAdmin.ts`):
   - Safely initialize using application credentials, environment variables (`FIREBASE_SERVICE_ACCOUNT` / `GOOGLE_APPLICATION_CREDENTIALS`), or default Google Cloud runtime environment credentials.
   - If admin credentials or project are unavailable at runtime, fail safely with HTTP 401 and an actionable configuration message—never bypass security.
2. Build Token Verification Middleware (`server/src/middleware/authenticate.ts`):
   - Extract Bearer token from `Authorization: Bearer <token>`.
   - Verify token using `admin.auth().verifyIdToken(token)`.
   - Reject missing, invalid, or expired tokens with HTTP 401.
   - Strictly reject Firebase anonymous tokens from privileged operations.
   - Derive trusted `uid`, `email`, and `email_verified`.
   - Query Firestore for the user's authoritative organization membership record (`organizations/{orgId}/members/{userId}`).
   - Load role and status. If status is `suspended` or `inactive`, reject with HTTP 403.
   - Attach typed `req.user` context with authoritative `uid`, `organizationId`, `role`, and `email`.
   - Reject or ignore client-supplied spoofed headers (`x-user-role`, `x-organization-id`).

### Step 2: Organization Data Model & Centralized Permissions
1. Define the authoritative schema in `src/types/index.ts` and `firebase-blueprint.json`:
   - `organizations/{organizationId}`
   - `organizations/{organizationId}/members/{userId}`:
     - `userId`: string
     - `organizationId`: string
     - `role`: `'SUPER_ADMIN' | 'PROPERTY_MANAGER' | 'TECHNICIAN' | 'TENANT' | 'VENDOR'`
     - `displayName`: string
     - `email`: string
     - `status`: `'active' | 'suspended' | 'invited'`
     - `createdAt`: ISO timestamp string
     - `updatedAt`: ISO timestamp string
2. Centralize Permission Definitions (`server/src/lib/permissions.ts` / `src/lib/permissions.ts`):
   - Define exact permission flags for every action (`manage_organizations`, `manage_users`, `manage_properties`, `manage_units`, `manage_tenants`, `create_tickets`, `view_all_tickets`, `view_assigned_tickets`, `view_own_tickets`, `manage_finances`, `manage_invoices`).
3. Create Reusable Backend Authorization Middleware (`server/src/middleware/authorize.ts`):
   - `requireRole(allowedRoles: UserRole[])`
   - `requirePermission(permission: Permission)`
   - `requireOrganizationMembership()`
   - Strict ownership checks (Tenants can only access their own records; Technicians can only access assigned tickets).

### Step 3: Frontend Authentication & Token Management
1. Enhance `src/context/AuthContext.tsx`:
   - Integrate real Firebase Authentication state (`onAuthStateChanged`).
   - On login, obtain Firebase ID token via `user.getIdToken()`.
   - Pass `Authorization: Bearer <firebase_id_token>` in all API requests via `src/services/api.ts`.
   - Implement token refresh handling (`getIdToken(true)`).
   - Prevent automatic `SUPER_ADMIN` escalation for unknown Google logins; fetch trusted member profile from backend `/api/v1/auth/me`.
   - Loading states for smooth route transitions without flickering.
   - Clean logout revoking both Firebase and local session state.
2. Update `src/services/api.ts`:
   - Inject the current Firebase ID token (or demo token in demo mode) into Bearer header.
   - Handle 401 Unauthorized responses gracefully by notifying `AuthContext`.

### Step 4: Demo Mode Isolation
1. Clearly partition Demo Mode:
   - Explicit demo users with assigned roles in a dedicated isolated demonstration organization (`org-dubai-apex-facilities`).
   - Demo persona switching explicitly marked as demo mode; cannot alter real production records or elevate permissions outside the demo organization.
   - No hardcoded shared secrets or production credentials in client source code.

### Step 5: Firestore Rules Hardening
1. Update `firestore.rules`:
   - Enforce organization membership via `organizations/{orgId}/members/{userId}` lookup.
   - Restrict write operations to non-anonymous, email-verified users.
   - Enforce immutability of audit logs.
   - Document that backend Admin SDK bypasses rules and enforces organization scoping in backend code.
2. Deploy rules using `DeployRules` / `deploy_firebase`.

### Step 6: Phase 1 Acceptance Testing & Completion Report
1. Author comprehensive test suite (`scripts/phase1_acceptance_test.ts`):
   - Execute all 15 required acceptance test scenarios.
   - Record exact inputs, expected outputs, actual outputs, and PASS/FAIL/NOT CONFIGURED status.
2. Create `docs/PHASE_1_COMPLETION.md`.
