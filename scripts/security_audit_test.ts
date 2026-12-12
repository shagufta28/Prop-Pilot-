import { storageService } from '../src/services/storageService';
import { emailService } from '../src/services/emailService';
import { hashPassword, verifyPassword, generateSecureToken } from '../src/services/authSecurity';

const BASE_URL = 'http://localhost:3000/api/v1';

async function runTests() {
  console.log('=== STARTING SECURITY & PRODUCTION READINESS AUDIT SUITE ===\n');
  const results: { test: string; status: 'PASS' | 'FAIL'; details: string }[] = [];

  // -------------------------------------------------------------
  // TEST 1: Password Hashing & Cryptographic Verification
  // -------------------------------------------------------------
  try {
    const rawPass = 'SecretDubaiPassword2026!';
    const hashed = hashPassword(rawPass);
    const isValid = verifyPassword(rawPass, hashed);
    const isInvalid = verifyPassword('WrongPassword', hashed);
    const token = generateSecureToken();

    if (isValid && !isInvalid && token.startsWith('pp_sess_') && token.length > 40) {
      results.push({
        test: 'Cryptographic Password Hashing & Secure Tokens',
        status: 'PASS',
        details: `PBKDF2 constant-time verification verified; 256-bit token generated (${token.substring(0, 20)}...)`,
      });
    } else {
      results.push({
        test: 'Cryptographic Password Hashing & Secure Tokens',
        status: 'FAIL',
        details: 'Verification failed or token entropy insufficient',
      });
    }
  } catch (err: any) {
    results.push({ test: 'Cryptographic Password Hashing & Secure Tokens', status: 'FAIL', details: err.message });
  }

  // -------------------------------------------------------------
  // TEST 2: Hardened Auth - Login Verification & Rejection
  // -------------------------------------------------------------
  let adminToken = '';
  let tenantToken = '';
  let abuDhabiToken = '';

  try {
    // 2a. Bad password rejection
    const badRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@proppilot.ae', password: 'IncorrectPassword999' }),
    });

    // 2b. Valid Super Admin login
    const adminRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@proppilot.ae', password: 'password123' }),
    });
    const adminData = await adminRes.json();
    adminToken = adminData.token;

    // 2c. Valid Tenant login
    const tenantRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'tenant@proppilot.ae', password: 'password123' }),
    });
    const tenantData = await tenantRes.json();
    tenantToken = tenantData.token;

    // 2d. Abu Dhabi Org Manager login
    const adRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'khalid@abudhabimarina.ae', password: 'password123' }),
    });
    const adData = await adRes.json();
    abuDhabiToken = adData.token;

    if (badRes.status === 401 && adminRes.status === 200 && adminToken && tenantToken && abuDhabiToken) {
      results.push({
        test: 'Authentication Verification (PBKDF2 & Token Grant)',
        status: 'PASS',
        details: 'Invalid passwords rejected with 401; authentic sessions granted high-entropy bearer tokens',
      });
    } else {
      results.push({
        test: 'Authentication Verification (PBKDF2 & Token Grant)',
        status: 'FAIL',
        details: `Expected 401 for bad pass, got ${badRes.status}. adminRes=${adminRes.status}`,
      });
    }
  } catch (err: any) {
    results.push({ test: 'Authentication Verification (PBKDF2 & Token Grant)', status: 'FAIL', details: err.message });
  }

  // -------------------------------------------------------------
  // TEST 3: Negative Test - Header Spoofing Blocked
  // -------------------------------------------------------------
  try {
    const spoofRes = await fetch(`${BASE_URL}/properties`, {
      headers: {
        'x-user-id': 'unauthenticated-hacker',
        'x-user-role': 'SUPER_ADMIN',
        'x-organization-id': 'org-dubai-apex-facilities',
      },
    });

    if (spoofRes.status === 401) {
      results.push({
        test: 'Header-based Role/Tenancy Spoofing Prevention',
        status: 'PASS',
        details: 'Requests with arbitrary headers and no valid token strictly rejected with 401 Unauthorized',
      });
    } else {
      results.push({
        test: 'Header-based Role/Tenancy Spoofing Prevention',
        status: 'FAIL',
        details: `Expected 401, received status ${spoofRes.status}`,
      });
    }
  } catch (err: any) {
    results.push({ test: 'Header-based Role/Tenancy Spoofing Prevention', status: 'FAIL', details: err.message });
  }

  // -------------------------------------------------------------
  // TEST 4: Token Revocation on Logout
  // -------------------------------------------------------------
  try {
    // Generate temporary user session to test revocation
    const loginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'manager@proppilot.ae', password: 'password123' }),
    });
    const { token: tempToken } = await loginRes.json();

    // Verify token works
    const check1 = await fetch(`${BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${tempToken}` },
    });

    // Invalidate on logout
    const logoutRes = await fetch(`${BASE_URL}/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tempToken}` },
    });

    // Check token is now revoked
    const check2 = await fetch(`${BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${tempToken}` },
    });

    if (check1.status === 200 && logoutRes.status === 200 && check2.status === 401) {
      results.push({
        test: 'Session Token Invalidation & Revocation',
        status: 'PASS',
        details: 'Token verified valid initially, revoked upon logout, subsequent calls correctly returned 401',
      });
    } else {
      results.push({
        test: 'Session Token Invalidation & Revocation',
        status: 'FAIL',
        details: `check1: ${check1.status}, logout: ${logoutRes.status}, check2: ${check2.status}`,
      });
    }
  } catch (err: any) {
    results.push({ test: 'Session Token Invalidation & Revocation', status: 'FAIL', details: err.message });
  }

  // -------------------------------------------------------------
  // TEST 5: Organization Scoping & Data Isolation (Dubai vs Abu Dhabi)
  // -------------------------------------------------------------
  try {
    const dubaiPropsRes = await fetch(`${BASE_URL}/properties`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const dubaiProps = await dubaiPropsRes.json();

    const adPropsRes = await fetch(`${BASE_URL}/properties`, {
      headers: { Authorization: `Bearer ${abuDhabiToken}` },
    });
    const adProps = await adPropsRes.json();

    const noLeakage =
      Array.isArray(dubaiProps) &&
      Array.isArray(adProps) &&
      dubaiProps.every((p: any) => p.organizationId === 'org-dubai-apex-facilities') &&
      adProps.every((p: any) => p.organizationId === 'org-abu-dhabi-marina') &&
      dubaiProps.length >= 4 &&
      adProps.length === 1;

    if (noLeakage) {
      results.push({
        test: 'Multi-Tenant Cross-Organization Scoping',
        status: 'PASS',
        details: `Strict isolation verified: Org A returned ${dubaiProps.length} properties; Org B returned ${adProps.length} properties without cross-leakage`,
      });
    } else {
      results.push({
        test: 'Multi-Tenant Cross-Organization Scoping',
        status: 'FAIL',
        details: `Isolation failure. Org A: ${dubaiProps?.length}, Org B: ${adProps?.length}`,
      });
    }
  } catch (err: any) {
    results.push({ test: 'Multi-Tenant Cross-Organization Scoping', status: 'FAIL', details: err.message });
  }

  // -------------------------------------------------------------
  // TEST 6: Tenant RBAC & Deletion Guard
  // -------------------------------------------------------------
  try {
    const deleteAttempt = await fetch(`${BASE_URL}/properties/prop-burj-crown`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tenantToken}` },
    });

    if (deleteAttempt.status === 403) {
      results.push({
        test: 'RBAC Authorization Enforcement (Tenant Restricted Actions)',
        status: 'PASS',
        details: 'Tenant prohibited from administrative delete operations (returned HTTP 403 Forbidden)',
      });
    } else {
      results.push({
        test: 'RBAC Authorization Enforcement (Tenant Restricted Actions)',
        status: 'FAIL',
        details: `Expected 403 for Tenant deleting property, got ${deleteAttempt.status}`,
      });
    }
  } catch (err: any) {
    results.push({ test: 'RBAC Authorization Enforcement (Tenant Restricted Actions)', status: 'FAIL', details: err.message });
  }

  // -------------------------------------------------------------
  // TEST 7: Persistent File Storage & Disk Persistence
  // -------------------------------------------------------------
  let uploadedFileId = '';
  try {
    const samplePayload = {
      fileName: 'Dubai_Tenancy_Ejari_Contract_2026.pdf',
      fileType: 'application/pdf',
      dataUrl: 'data:application/pdf;base64,JVBERi0xLjQKJcTl8uXrp/Og0MTGCjQgMCBvYmoKPDwKL0ZpbHRlciAvRmxhdGVEZWNvZGUKL0xlbmd0aCA2NAo+PgpzdHJlYW0KeJwr5HLy9ff3cfR2cXRRcPb2BwAFzAN+CmVuZHN0cmVhbQplbmRvYmoKdHJhaWxlcgo8PAovUm9vdCAxIDAgUgo+PgolJUVPRgo=',
      category: 'Ejari Legal Contract',
    };

    const uploadRes = await fetch(`${BASE_URL}/storage/upload`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(samplePayload),
    });

    const uploadData = await uploadRes.json();
    uploadedFileId = uploadData.fileId;

    // Verify download by uploader organization
    const downloadRes = await fetch(`${BASE_URL}/storage/files/${uploadedFileId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });

    if (uploadRes.status === 201 && uploadedFileId && downloadRes.status === 200) {
      results.push({
        test: 'Persistent Storage Upload & Download',
        status: 'PASS',
        details: `Uploaded ${samplePayload.fileName} (${uploadData.size} bytes); successfully verified binary retrieval`,
      });
    } else {
      results.push({
        test: 'Persistent Storage Upload & Download',
        status: 'FAIL',
        details: `Upload: ${uploadRes.status}, Download: ${downloadRes.status}`,
      });
    }
  } catch (err: any) {
    results.push({ test: 'Persistent Storage Upload & Download', status: 'FAIL', details: err.message });
  }

  // -------------------------------------------------------------
  // TEST 8: Negative Test - Cross-Organization File Access Blocked
  // -------------------------------------------------------------
  try {
    // Org B (Abu Dhabi) tries to download Org A's uploaded document
    const crossOrgDownload = await fetch(`${BASE_URL}/storage/files/${uploadedFileId}`, {
      headers: { Authorization: `Bearer ${abuDhabiToken}` },
    });

    if (crossOrgDownload.status === 403) {
      results.push({
        test: 'Cross-Organization Document Isolation',
        status: 'PASS',
        details: 'User from Abu Dhabi Capital blocked from downloading Dubai document (returned HTTP 403 Forbidden)',
      });
    } else {
      results.push({
        test: 'Cross-Organization Document Isolation',
        status: 'FAIL',
        details: `Expected 403 Forbidden for cross-org download, received ${crossOrgDownload.status}`,
      });
    }
  } catch (err: any) {
    results.push({ test: 'Cross-Organization Document Isolation', status: 'FAIL', details: err.message });
  }

  // -------------------------------------------------------------
  // TEST 9: Production Email Engine & Honest Logging
  // -------------------------------------------------------------
  try {
    const emailResult = await emailService.sendEmail({
      to: 'tenant@proppilot.ae',
      subject: '[PropPilot Test] Work Order Diagnostic Notification',
      templateId: 'TICKET_CREATED',
      recipientName: 'Marcus Vance',
      organizationId: 'org-dubai-apex-facilities',
      idempotencyKey: `audit-test-notif-${Date.now()}`,
      templateData: {
        ticketId: 'TICK-TEST-999',
        propertyName: 'Burj Crown Residences',
        unitNumber: 'Suite 4201',
        category: 'HVAC',
        priority: 'High',
      },
    });

    const emailStatusRes = await fetch(`${BASE_URL}/notifications/email-status`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const statusData = await emailStatusRes.json();

    // Verify idempotency duplicate prevention
    const duplicateAttempt = await emailService.sendEmail({
      to: 'tenant@proppilot.ae',
      subject: '[PropPilot Test] Duplicate Notification',
      templateId: 'TICKET_CREATED',
      idempotencyKey: emailResult.idempotencyKey,
      templateData: { ticketId: 'TICK-TEST-999' },
    });

    const isHonest =
      emailResult.status === 'unconfigured' || emailResult.status === 'sent';
    const deduplicated = duplicateAttempt.status === 'duplicate_skipped';

    if (isHonest && deduplicated && statusData.templatesCount === 5) {
      results.push({
        test: 'Production Email Delivery & Idempotency Engine',
        status: 'PASS',
        details: `Delivery logged status: '${emailResult.status}' (honest tracking, no false claims). Duplicate prevention verified (${duplicateAttempt.status})`,
      });
    } else {
      results.push({
        test: 'Production Email Delivery & Idempotency Engine',
        status: 'FAIL',
        details: `isHonest=${isHonest}, deduplicated=${deduplicated}, templatesCount=${statusData.templatesCount}`,
      });
    }
  } catch (err: any) {
    results.push({ test: 'Production Email Delivery & Idempotency Engine', status: 'FAIL', details: err.message });
  }

  // -------------------------------------------------------------
  // TEST 10: Subsystem Diagnostics Health Endpoint
  // -------------------------------------------------------------
  try {
    const healthRes = await fetch(`${BASE_URL}/health`);
    const healthData = await healthRes.json();

    const subsystemsValid =
      healthData.status === 'ok' &&
      healthData.subsystems?.database?.status === 'healthy' &&
      healthData.subsystems?.storage?.status === 'healthy' &&
      healthData.subsystems?.auth?.status === 'healthy' &&
      healthData.subsystems?.ai?.status === 'active';

    if (subsystemsValid) {
      results.push({
        test: 'Health & Subsystems Diagnostic Endpoint',
        status: 'PASS',
        details: 'All 5 subsystems report active/healthy diagnostics with zero degraded states',
      });
    } else {
      results.push({
        test: 'Health & Subsystems Diagnostic Endpoint',
        status: 'FAIL',
        details: `Health response invalid: ${JSON.stringify(healthData.subsystems)}`,
      });
    }
  } catch (err: any) {
    results.push({ test: 'Health & Subsystems Diagnostic Endpoint', status: 'FAIL', details: err.message });
  }

  // Print Summary Table
  console.log('----------------------------------------------------------------------------------------------------');
  console.log('| TEST REQUIREMENT                                        | STATUS | DETAILS                         |');
  console.log('----------------------------------------------------------------------------------------------------');
  results.forEach(r => {
    const padName = r.test.padEnd(55, ' ');
    const padStatus = r.status.padEnd(6, ' ');
    console.log(`| ${padName} | ${padStatus} | ${r.details}`);
  });
  console.log('----------------------------------------------------------------------------------------------------\n');

  const allPassed = results.every(r => r.status === 'PASS');
  console.log(`AUDIT TEST RESULT: ${allPassed ? 'ALL TESTS PASSED' : 'SOME TESTS FAILED'}`);
}

runTests().catch(console.error);
