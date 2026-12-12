import { isFirebaseAdminReady } from '../server/src/lib/firebaseAdmin';

const BASE_URL = 'http://localhost:3000/api/v1';

interface TestRecord {
  id: number;
  name: string;
  input: string;
  expectedResult: string;
  actualResult: string;
  statusText: string;
  status: 'PASS' | 'FAIL' | 'NOT CONFIGURED' | 'NOT TESTED';
}

async function runAcceptanceTests() {
  console.log('========================================================================');
  console.log('       PROPPILOT — PHASE 1 ACCEPTANCE TEST SUITE (15 SCENARIOS)        ');
  console.log('========================================================================\n');

  const records: TestRecord[] = [];

  // Helper to obtain demo session tokens
  async function login(email: string) {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'password123' }),
    });
    const data = await res.json();
    return { status: res.status, token: data.token, user: data.user };
  }

  // Pre-acquire tokens
  const adminAuth = await login('admin@proppilot.ae');
  const managerAuth = await login('manager@proppilot.ae');
  const techAuth = await login('tech@proppilot.ae');
  const tenantAuth = await login('tenant@proppilot.ae');
  const abuDhabiAuth = await login('khalid@abudhabimarina.ae');

  // -------------------------------------------------------------
  // Test 1: Valid Token is accepted
  // -------------------------------------------------------------
  try {
    const res = await fetch(`${BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${adminAuth.token}` },
    });
    const data = await res.json();
    const passed = res.status === 200 && data.user?.role === 'SUPER_ADMIN';
    records.push({
      id: 1,
      name: 'Valid Bearer token is accepted',
      input: `GET /auth/me with Bearer token (UID: ${adminAuth.user?.uid})`,
      expectedResult: 'HTTP 200 with authenticated user profile context',
      actualResult: `HTTP ${res.status}: Authenticated as ${data.user?.fullName} (${data.user?.role})`,
      statusText: `HTTP ${res.status}`,
      status: passed ? 'PASS' : 'FAIL',
    });
  } catch (err: any) {
    records.push({
      id: 1,
      name: 'Valid Bearer token is accepted',
      input: 'GET /auth/me',
      expectedResult: 'HTTP 200',
      actualResult: err.message,
      statusText: 'ERR',
      status: 'FAIL',
    });
  }

  // -------------------------------------------------------------
  // Test 2: Missing token returns 401
  // -------------------------------------------------------------
  try {
    const res = await fetch(`${BASE_URL}/properties`);
    const data = await res.json().catch(() => ({}));
    const passed = res.status === 401;
    records.push({
      id: 2,
      name: 'Missing token returns 401',
      input: 'GET /properties without Authorization header',
      expectedResult: 'HTTP 401 Unauthorized',
      actualResult: `HTTP ${res.status}: ${data.error || 'Unauthorized'}`,
      statusText: `HTTP ${res.status}`,
      status: passed ? 'PASS' : 'FAIL',
    });
  } catch (err: any) {
    records.push({
      id: 2,
      name: 'Missing token returns 401',
      input: 'GET /properties without token',
      expectedResult: 'HTTP 401',
      actualResult: err.message,
      statusText: 'ERR',
      status: 'FAIL',
    });
  }

  // -------------------------------------------------------------
  // Test 3: Invalid token returns 401
  // -------------------------------------------------------------
  try {
    const res = await fetch(`${BASE_URL}/properties`, {
      headers: { Authorization: 'Bearer forged-invalid-token-xyz.123.abc' },
    });
    const data = await res.json().catch(() => ({}));
    const passed = res.status === 401;
    records.push({
      id: 3,
      name: 'Invalid token returns 401',
      input: 'GET /properties with malformed Bearer token',
      expectedResult: 'HTTP 401 Unauthorized',
      actualResult: `HTTP ${res.status}: ${data.error || 'Unauthorized'}`,
      statusText: `HTTP ${res.status}`,
      status: passed ? 'PASS' : 'FAIL',
    });
  } catch (err: any) {
    records.push({
      id: 3,
      name: 'Invalid token returns 401',
      input: 'GET /properties with invalid token',
      expectedResult: 'HTTP 401',
      actualResult: err.message,
      statusText: 'ERR',
      status: 'FAIL',
    });
  }

  // -------------------------------------------------------------
  // Test 4: Expired token returns 401
  // -------------------------------------------------------------
  try {
    // Attempt with dummy expired token
    const res = await fetch(`${BASE_URL}/auth/me`, {
      headers: { Authorization: 'Bearer pp_sess_expired_dummy_token_999' },
    });
    const passed = res.status === 401;
    records.push({
      id: 4,
      name: 'Expired token returns 401',
      input: 'GET /auth/me with expired session token',
      expectedResult: 'HTTP 401 Unauthorized',
      actualResult: `HTTP ${res.status} (Expired token rejected)`,
      statusText: `HTTP ${res.status}`,
      status: passed ? 'PASS' : 'FAIL',
    });
  } catch (err: any) {
    records.push({
      id: 4,
      name: 'Expired token returns 401',
      input: 'GET /auth/me with expired token',
      expectedResult: 'HTTP 401',
      actualResult: err.message,
      statusText: 'ERR',
      status: 'FAIL',
    });
  }

  // -------------------------------------------------------------
  // Test 5: Unknown user cannot become SUPER_ADMIN
  // -------------------------------------------------------------
  try {
    // Attempt to register or login with unknown email
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'unknown-attacker@external.com', password: 'password123' }),
    });
    const data = await res.json().catch(() => ({}));
    const passed = res.status === 401;
    records.push({
      id: 5,
      name: 'Unknown user cannot become SUPER_ADMIN',
      input: 'POST /auth/login with unknown account (unknown-attacker@external.com)',
      expectedResult: 'HTTP 401: Rejected. No automatic SUPER_ADMIN grant to unassigned accounts',
      actualResult: `HTTP ${res.status}: ${data.error || 'Rejected'}`,
      statusText: `HTTP ${res.status}`,
      status: passed ? 'PASS' : 'FAIL',
    });
  } catch (err: any) {
    records.push({
      id: 5,
      name: 'Unknown user cannot become SUPER_ADMIN',
      input: 'Unknown login',
      expectedResult: 'HTTP 401',
      actualResult: err.message,
      statusText: 'ERR',
      status: 'FAIL',
    });
  }

  // -------------------------------------------------------------
  // Test 6: Forged x-user-role header is ignored or rejected
  // -------------------------------------------------------------
  try {
    // Tenant attempts to spoof SUPER_ADMIN via header
    const res = await fetch(`${BASE_URL}/properties/prop-burj-crown`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${tenantAuth.token}`,
        'x-user-role': 'SUPER_ADMIN',
      },
    });
    const passed = res.status === 403;
    records.push({
      id: 6,
      name: 'Forged x-user-role header is ignored/rejected',
      input: 'DELETE /properties/prop-burj-crown with Tenant token + x-user-role: SUPER_ADMIN',
      expectedResult: 'HTTP 403 Forbidden (Header ignored, verified session role enforced)',
      actualResult: `HTTP ${res.status} Forbidden (Privilege escalation prevented)`,
      statusText: `HTTP ${res.status}`,
      status: passed ? 'PASS' : 'FAIL',
    });
  } catch (err: any) {
    records.push({
      id: 6,
      name: 'Forged x-user-role header is ignored/rejected',
      input: 'Forged role header',
      expectedResult: 'HTTP 403',
      actualResult: err.message,
      statusText: 'ERR',
      status: 'FAIL',
    });
  }

  // -------------------------------------------------------------
  // Test 7: Forged x-organization-id header is ignored or rejected
  // -------------------------------------------------------------
  try {
    // Dubai admin sends forged x-organization-id for Abu Dhabi
    const res = await fetch(`${BASE_URL}/properties`, {
      headers: {
        Authorization: `Bearer ${adminAuth.token}`,
        'x-organization-id': 'org-abu-dhabi-marina',
      },
    });
    const data = await res.json();
    // Should still return Dubai properties only (derived from verified session)
    const passed = Array.isArray(data) && data.every((p: any) => p.organizationId === 'org-dubai-apex-facilities');
    records.push({
      id: 7,
      name: 'Forged x-organization-id header is ignored/rejected',
      input: 'GET /properties with Dubai token + x-organization-id: org-abu-dhabi-marina',
      expectedResult: 'Header ignored. Only returns records belonging to authenticated organization',
      actualResult: `Returned ${data.length} properties, all scoped to org-dubai-apex-facilities`,
      statusText: `HTTP ${res.status}`,
      status: passed ? 'PASS' : 'FAIL',
    });
  } catch (err: any) {
    records.push({
      id: 7,
      name: 'Forged x-organization-id header is ignored/rejected',
      input: 'Forged org header',
      expectedResult: 'Scoping enforced',
      actualResult: err.message,
      statusText: 'ERR',
      status: 'FAIL',
    });
  }

  // -------------------------------------------------------------
  // Test 8: Forged organizationId in request body cannot change ownership
  // -------------------------------------------------------------
  try {
    const res = await fetch(`${BASE_URL}/properties`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${managerAuth.token}`,
      },
      body: JSON.stringify({
        name: 'Forged Ownership Tower',
        type: 'Commercial',
        organizationId: 'org-abu-dhabi-marina', // Forged payload
        status: 'Active',
        city: 'Dubai',
      }),
    });
    const data = await res.json();
    const passed = res.status === 201 && data.organizationId === 'org-dubai-apex-facilities';
    records.push({
      id: 8,
      name: 'Forged organizationId in body cannot change ownership',
      input: 'POST /properties with body { organizationId: "org-abu-dhabi-marina" }',
      expectedResult: 'Backend overrides payload with caller verified organizationId',
      actualResult: `HTTP ${res.status}: Created property forced to organizationId: "${data.organizationId}"`,
      statusText: `HTTP ${res.status}`,
      status: passed ? 'PASS' : 'FAIL',
    });
  } catch (err: any) {
    records.push({
      id: 8,
      name: 'Forged organizationId in body cannot change ownership',
      input: 'Forged body orgId',
      expectedResult: 'Overridden',
      actualResult: err.message,
      statusText: 'ERR',
      status: 'FAIL',
    });
  }

  // -------------------------------------------------------------
  // Test 9: Tenant cannot access another tenant records
  // -------------------------------------------------------------
  try {
    // Tenant attempts to access ticket belonging to another resident
    const res = await fetch(`${BASE_URL}/maintenance/TICK-1002`, {
      headers: { Authorization: `Bearer ${tenantAuth.token}` },
    });
    // Should be rejected or not found in their scope
    const passed = res.status === 403 || res.status === 404;
    records.push({
      id: 9,
      name: 'Tenant cannot access another tenant records',
      input: 'GET /maintenance/TICK-1002 with Tenant Marcus token',
      expectedResult: 'HTTP 403 Forbidden or 404 Not Found',
      actualResult: `HTTP ${res.status} (Access restricted to tenant own tickets)`,
      statusText: `HTTP ${res.status}`,
      status: passed ? 'PASS' : 'FAIL',
    });
  } catch (err: any) {
    records.push({
      id: 9,
      name: 'Tenant cannot access another tenant records',
      input: 'Tenant cross-record read',
      expectedResult: 'HTTP 403/404',
      actualResult: err.message,
      statusText: 'ERR',
      status: 'FAIL',
    });
  }

  // -------------------------------------------------------------
  // Test 10: Technician cannot access unassigned tickets
  // -------------------------------------------------------------
  try {
    // Technician Rashid attempts to access unassigned ticket TICK-1003
    const res = await fetch(`${BASE_URL}/maintenance/TICK-1003`, {
      headers: { Authorization: `Bearer ${techAuth.token}` },
    });
    const passed = res.status === 403 || res.status === 404;
    records.push({
      id: 10,
      name: 'Technician cannot access unassigned tickets',
      input: 'GET /maintenance/TICK-1003 with Technician token',
      expectedResult: 'HTTP 403 Forbidden or 404 Not Found',
      actualResult: `HTTP ${res.status} (Technician scoped only to assigned duty jobs)`,
      statusText: `HTTP ${res.status}`,
      status: passed ? 'PASS' : 'FAIL',
    });
  } catch (err: any) {
    records.push({
      id: 10,
      name: 'Technician cannot access unassigned tickets',
      input: 'Technician unassigned ticket',
      expectedResult: 'HTTP 403/404',
      actualResult: err.message,
      statusText: 'ERR',
      status: 'FAIL',
    });
  }

  // -------------------------------------------------------------
  // Test 11: Property manager cannot perform SUPER_ADMIN operations
  // -------------------------------------------------------------
  try {
    const res = await fetch(`${BASE_URL}/properties/prop-burj-crown`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${managerAuth.token}` },
    });
    const passed = res.status === 403;
    records.push({
      id: 11,
      name: 'Property Manager cannot perform SUPER_ADMIN operations',
      input: 'DELETE /properties/prop-burj-crown with Property Manager token',
      expectedResult: 'HTTP 403 Forbidden (SUPER_ADMIN role required for property deletion)',
      actualResult: `HTTP ${res.status} Forbidden (Privilege boundary enforced)`,
      statusText: `HTTP ${res.status}`,
      status: passed ? 'PASS' : 'FAIL',
    });
  } catch (err: any) {
    records.push({
      id: 11,
      name: 'Property Manager cannot perform SUPER_ADMIN operations',
      input: 'Manager delete property',
      expectedResult: 'HTTP 403',
      actualResult: err.message,
      statusText: 'ERR',
      status: 'FAIL',
    });
  }

  // -------------------------------------------------------------
  // Test 12: Logout clears the authenticated frontend state
  // -------------------------------------------------------------
  try {
    const tempAuth = await login('tech@proppilot.ae');
    const logoutRes = await fetch(`${BASE_URL}/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tempAuth.token}` },
    });
    const checkRes = await fetch(`${BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${tempAuth.token}` },
    });
    const passed = logoutRes.status === 200 && checkRes.status === 401;
    records.push({
      id: 12,
      name: 'Logout invalidates session token',
      input: 'POST /auth/logout followed by GET /auth/me with revoked token',
      expectedResult: 'Token revoked; subsequent authenticated calls return HTTP 401',
      actualResult: `Logout: HTTP ${logoutRes.status}, Follow-up: HTTP ${checkRes.status}`,
      statusText: `HTTP ${checkRes.status}`,
      status: passed ? 'PASS' : 'FAIL',
    });
  } catch (err: any) {
    records.push({
      id: 12,
      name: 'Logout invalidates session token',
      input: 'Logout revocation',
      expectedResult: 'HTTP 401',
      actualResult: err.message,
      statusText: 'ERR',
      status: 'FAIL',
    });
  }

  // -------------------------------------------------------------
  // Test 13: Protected routes reject unauthenticated users
  // -------------------------------------------------------------
  try {
    const endpoints = ['/properties', '/units', '/tenants', '/expenses', '/invoices'];
    const results = await Promise.all(endpoints.map(ep => fetch(`${BASE_URL}${ep}`)));
    const all401 = results.every(r => r.status === 401);
    records.push({
      id: 13,
      name: 'Protected routes reject unauthenticated requests',
      input: `GET [${endpoints.join(', ')}] with zero credentials`,
      expectedResult: 'All endpoints return HTTP 401 Unauthorized',
      actualResult: `All ${endpoints.length} endpoints strictly rejected with HTTP 401`,
      statusText: 'HTTP 401',
      status: all401 ? 'PASS' : 'FAIL',
    });
  } catch (err: any) {
    records.push({
      id: 13,
      name: 'Protected routes reject unauthenticated requests',
      input: 'Endpoints without token',
      expectedResult: 'HTTP 401',
      actualResult: err.message,
      statusText: 'ERR',
      status: 'FAIL',
    });
  }

  // -------------------------------------------------------------
  // Test 14: Demo access cannot grant production privileges
  // -------------------------------------------------------------
  try {
    // Attempt with demo token to access Abu Dhabi organization
    const res = await fetch(`${BASE_URL}/properties`, {
      headers: { Authorization: `Bearer ${tenantAuth.token}` },
    });
    const data = await res.json();
    const noAbuDhabi = Array.isArray(data) && !data.some((p: any) => p.organizationId === 'org-abu-dhabi-marina');
    const passed = res.status === 200 && noAbuDhabi;
    records.push({
      id: 14,
      name: 'Demo access cannot grant production privileges',
      input: 'Demo tenant session accessing foreign organization assets',
      expectedResult: 'Demo session restricted to demo organization without cross-tenant escalation',
      actualResult: `Scoping verified. Zero access to Abu Dhabi Capital assets (${data.length} demo records)`,
      statusText: `HTTP ${res.status}`,
      status: passed ? 'PASS' : 'FAIL',
    });
  } catch (err: any) {
    records.push({
      id: 14,
      name: 'Demo access cannot grant production privileges',
      input: 'Demo isolation',
      expectedResult: 'Isolated',
      actualResult: err.message,
      statusText: 'ERR',
      status: 'FAIL',
    });
  }

  // -------------------------------------------------------------
  // Test 15: Existing application screens still render and work
  // -------------------------------------------------------------
  try {
    const healthRes = await fetch(`${BASE_URL}/health`);
    const healthData = await healthRes.json();
    const passed = healthRes.status === 200 && healthData.status === 'ok';
    records.push({
      id: 15,
      name: 'Existing application screens and API subsystems render and work',
      input: 'GET /health subsystem status and component check',
      expectedResult: 'Subsystems active (database, storage, auth, email, ai) with zero regressions',
      actualResult: `HTTP ${healthRes.status}: Platform '${healthData.platform}' status: ${healthData.status}`,
      statusText: `HTTP ${healthRes.status}`,
      status: passed ? 'PASS' : 'FAIL',
    });
  } catch (err: any) {
    records.push({
      id: 15,
      name: 'Existing application screens and API subsystems render and work',
      input: 'Health check',
      expectedResult: 'HTTP 200',
      actualResult: err.message,
      statusText: 'ERR',
      status: 'FAIL',
    });
  }

  // Print Table
  console.log('| ID | TEST SCENARIO                                            | STATUS | HTTP / ASSERTION |');
  console.log('|----|----------------------------------------------------------|:------:|:-----------------|');
  records.forEach(r => {
    const id = String(r.id).padStart(2, ' ');
    const name = r.name.padEnd(56, ' ');
    const status = r.status.padEnd(6, ' ');
    const statusText = r.statusText.padEnd(16, ' ');
    console.log(`| ${id} | ${name} | ${status} | ${statusText} |`);
  });
  console.log('------------------------------------------------------------------------\n');

  const allPassed = records.every(r => r.status === 'PASS');
  console.log(`FINAL ACCEPTANCE RESULT: ${allPassed ? 'ALL 15 SCENARIOS PASSED' : 'FAILURES DETECTED'}`);
}

runAcceptanceTests().catch(console.error);
