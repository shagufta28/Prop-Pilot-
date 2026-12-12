# PropPilot Enterprise — Authentication, RBAC & Security Hardening

## 1. Authentication Architecture

PropPilot uses a dual-layer security model engineered to satisfy enterprise security audits:

```
[Incoming Request] -> Bearer Token
        |
        +---> Starts with "demo_" ?
        |        |
        |        +-> Check ENABLE_DEMO_MODE === "true"
        |        +-> Validate in Active Demo Sessions Map (CSPRNG 256-bit token)
        |        +-> Check Session Expiry (2-Hour TTL)
        |        +-> Verify User is Sandboxed to Demo Organizations (`demo-*`)
        |        \-> Grant Scoped UserProfile
        |
        \---> Standard Firebase ID Token
                 |
                 +-> Verify Signature via Firebase Admin SDK
                 +-> Validate Project Audience (`decodedToken.aud === FIREBASE_PROJECT_ID`)
                 +-> Verify Token Expiry and Issuer
                 +-> Lookup Authoritative Membership in Firestore:
                 |      * Query by UID
                 |      * Email fallback REQUIRES `emailVerified === true`
                 |        (Prevents unverified OAuth account hijacking)
                 \-> Bind UserProfile & Role Context to `req.user`
```

---

## 2. Hardened Invariants & Security Controls

### 2.1 Project Audience Validation
All decoded Firebase ID tokens are validated against `process.env.FIREBASE_PROJECT_ID` (`elite-dreamlet-0fx4d`). Tokens issued for other Google Cloud / Firebase projects are unconditionally rejected with HTTP 401.

### 2.2 Unverified Email Linking Guard
When resolving user membership by email (e.g. for pre-seeded enterprise administrators), `organizationService.findMembership` strictly enforces `emailVerified === true`. If a user signs in via an unverified provider or self-reports an email address without completing verification, the account is quarantined and denied administrative privileges.

### 2.3 CSPRNG Demo Mode Entropy & Sandboxing
1. **Entropy**: Demo tokens are generated via `crypto.randomBytes(32)` providing 256 bits of cryptographic entropy (`demo_<64 hex chars>`).
2. **Lifespan**: Demo sessions expire automatically after 2 hours. Inactive and expired sessions are pruned periodically.
3. **Namespace Isolation**: Demo users are restricted to organizations with IDs starting with `demo-`. Any request by a demo user to access or mutate real enterprise organizations (`org-dubai-apex-facilities`, etc.) is rejected with HTTP 403 Forbidden.
4. **Environment Control**: `ENABLE_DEMO_MODE="false"` completely disables the demo token endpoint in production deployments.
5. **UI Indicator**: When demo mode is active, a persistent high-visibility badge `[DEMO MODE]` is displayed in the navigation bar.

### 2.4 Cloud Firestore Security Rules (`firestore.rules`)
PropPilot's `firestore.rules` enforces Attribute-Based Access Control (ABAC):
- **`isOrgMember(orgId)`**: Verifies that `request.auth.uid` has an active membership record in `organizations/{orgId}/members/{uid}`.
- **`isOrgAdmin(orgId)`**: Verifies that the member possesses `role in ['SUPER_ADMIN', 'PROPERTY_MANAGER']`.
- **`isSuperAdmin()`**: Grants cross-organization administrative rights only to verified root administrators.
- **Tenant PII Protection**: Tenants can only view their own records (`request.auth.uid == resource.data.userId`).
- **Audit Log Immutability**: All write/update/delete operations on `audit_logs` collections are strictly denied client-side (`allow update, delete: if false;`); only the backend Admin SDK may append records.

### 2.5 Cloud Storage Security Rules (`storage.rules`)
- Restricts document access to `organizations/{orgId}/{category}/{fileName}`.
- Grants read/write permissions only to authenticated members of `{orgId}`.
- Strictly denies write access to executable binaries and script file types.
- Enforces an upload payload limit of 15 MB.
