import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { UserProfile, UserRole } from '../../../src/types';
import { getAdminAuth, isFirebaseAdminReady, initError, PROJECT_ID } from '../lib/firebaseAdmin';
import { organizationService } from '../services/organizationService';

// Extend Express Request type
declare global {
  namespace Express {
    interface Request {
      user?: UserProfile;
      sessionToken?: string;
      authType?: 'firebase_id_token' | 'demo_session';
    }
  }
}

// Demo session registry strictly mapped to demo identities
interface DemoSession {
  token: string;
  user: UserProfile;
  expiresAt: number;
}

export const demoSessions = new Map<string, DemoSession>();

// Demo Mode Configuration Flag
export const isDemoModeConfigured = (): boolean => {
  if (process.env.ENABLE_DEMO_MODE === 'false') return false;
  if (process.env.NODE_ENV === 'production' && process.env.ENABLE_DEMO_MODE !== 'true') return false;
  return true;
};

// Seed persistent demo users (strictly isolated to test organizations)
export const SEED_DEMO_USERS: UserProfile[] = [
  {
    uid: 'demo-superadmin-01',
    organizationId: 'org-dubai-apex-facilities',
    email: 'admin@proppilot.ae',
    fullName: 'Tariq Al-Mansoor',
    role: 'SUPER_ADMIN',
    status: 'active',
    createdAt: '2026-01-15T09:00:00Z',
    isDemoUser: true,
  },
  {
    uid: 'demo-manager-02',
    organizationId: 'org-dubai-apex-facilities',
    email: 'manager@proppilot.ae',
    fullName: 'Elena Rostova',
    role: 'PROPERTY_MANAGER',
    status: 'active',
    createdAt: '2026-02-01T10:00:00Z',
    isDemoUser: true,
  },
  {
    uid: 'demo-tech-03',
    organizationId: 'org-dubai-apex-facilities',
    email: 'tech@proppilot.ae',
    fullName: 'Rashid Khan (Lead MEP)',
    role: 'TECHNICIAN',
    status: 'active',
    createdAt: '2026-02-15T11:00:00Z',
    isDemoUser: true,
  },
  {
    uid: 'demo-tenant-04',
    organizationId: 'org-dubai-apex-facilities',
    email: 'tenant@proppilot.ae',
    fullName: 'Marcus Vance',
    role: 'TENANT',
    status: 'active',
    createdAt: '2026-03-01T08:30:00Z',
    isDemoUser: true,
  },
  {
    uid: 'user-abudhabi-manager-01',
    organizationId: 'org-abu-dhabi-marina',
    email: 'khalid@abudhabimarina.ae',
    fullName: 'Khalid Al-Nuaimi',
    role: 'PROPERTY_MANAGER',
    status: 'active',
    createdAt: '2026-03-05T10:00:00Z',
    isDemoUser: true,
  },
];

/**
 * Generate a cryptographically secure random session token for demo persona
 */
export function issueDemoSession(user: UserProfile, durationHours = 2): string {
  if (!isDemoModeConfigured()) {
    throw new Error('DEMO_MODE_DISABLED: Demo sessions cannot be issued when demo mode is disabled.');
  }

  // Cryptographically secure 256-bit random token
  const token = `demo_sec_${crypto.randomBytes(32).toString('hex')}`;
  const expiresAt = Date.now() + durationHours * 60 * 60 * 1000;

  demoSessions.set(token, {
    token,
    user: { ...user, isDemoUser: true },
    expiresAt,
  });

  return token;
}

export function revokeSession(token: string): boolean {
  return demoSessions.delete(token);
}

// Clean up expired demo sessions periodically
setInterval(() => {
  const now = Date.now();
  for (const [token, sess] of demoSessions.entries()) {
    if (sess.expiresAt <= now) {
      demoSessions.delete(token);
    }
  }
}, 15 * 60 * 1000);

/**
 * Authentication Middleware:
 * 1. Checks Bearer token.
 * 2. If token is Firebase ID token, verifies via Firebase Admin SDK.
 * 3. Verifies Firebase project ID & audience.
 * 4. Rejects anonymous users from accessing privileged endpoints.
 * 5. Resolves trusted organization membership from backend records.
 * 6. Never trusts frontend role, permissions or organization headers.
 * 7. Enforces strict demo session expiry and isolation.
 */
export async function authenticate(req: Request, res: Response, next: NextFunction) {
  // Public non-authenticated endpoints
  const publicPaths = ['/health', '/auth/login', '/auth/demo-status'];
  if (publicPaths.some(p => req.path.startsWith(p))) {
    return next();
  }

  const authHeader = req.headers.authorization;
  let token: string | undefined;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7).trim();
  } else if (req.headers['x-session-token']) {
    token = String(req.headers['x-session-token']).trim();
  }

  if (!token) {
    return res.status(401).json({
      error: 'Unauthorized: Authentication token is required.',
      code: 'AUTH_TOKEN_MISSING',
    });
  }

  // 1. Check if token is a demo session token
  if (demoSessions.has(token) || token.startsWith('demo_sec_') || token.startsWith('pp_sess_')) {
    if (!isDemoModeConfigured()) {
      return res.status(403).json({
        error: 'Access Denied: Demo mode is disabled in this environment.',
        code: 'DEMO_MODE_DISABLED',
      });
    }

    const session = demoSessions.get(token);
    if (!session) {
      return res.status(401).json({
        error: 'Unauthorized: Demo session not found or revoked.',
        code: 'AUTH_SESSION_INVALID',
      });
    }

    if (session.expiresAt > Date.now()) {
      // Guard: Demo users can only access designated demo organizations
      const allowedDemoOrgs = ['org-dubai-apex-facilities', 'org-abu-dhabi-marina'];
      if (!allowedDemoOrgs.includes(session.user.organizationId)) {
        return res.status(403).json({
          error: 'Access Denied: Demo users cannot access production organizations.',
          code: 'DEMO_ISOLATION_VIOLATION',
        });
      }

      req.user = { ...session.user, isDemoUser: true };
      req.sessionToken = token;
      req.authType = 'demo_session';
      return next();
    } else {
      demoSessions.delete(token);
      return res.status(401).json({
        error: 'Unauthorized: Demo session has expired. Please re-authenticate.',
        code: 'AUTH_SESSION_EXPIRED',
      });
    }
  }

  // 2. Token is a Firebase ID Token -> Verify using Firebase Admin SDK
  if (isFirebaseAdminReady()) {
    try {
      const adminAuth = getAdminAuth();
      const decodedToken = await adminAuth.verifyIdToken(token, true);

      // Guard: Verify project audience
      if (decodedToken.aud && decodedToken.aud !== PROJECT_ID && !decodedToken.aud.includes(PROJECT_ID)) {
        return res.status(401).json({
          error: 'Unauthorized: Token audience does not match configured project.',
          code: 'TOKEN_AUDIENCE_MISMATCH',
        });
      }

      // Guard: Reject anonymous users
      if (decodedToken.firebase?.sign_in_provider === 'anonymous') {
        return res.status(403).json({
          error: 'Access Denied: Anonymous visitors cannot perform operations. Please sign in with an authorized account.',
          code: 'ANONYMOUS_AUTH_DISALLOWED',
        });
      }

      const uid = decodedToken.uid;
      const email = decodedToken.email || '';
      const emailVerified = !!decodedToken.email_verified;

      // Look up authoritative organization membership from database
      // Require emailVerified === true for email-based linking
      const membership = await organizationService.findMembership(uid, email, emailVerified);

      if (!membership) {
        // Unknown accounts do NOT automatically become SUPER_ADMIN!
        return res.status(403).json({
          error: 'Access Denied: Your account is not registered to an active organization workspace.',
          code: 'NO_ORGANIZATION_MEMBERSHIP',
        });
      }

      // Handle disabled or unapproved users
      if (membership.status !== 'active') {
        return res.status(403).json({
          error: `Access Denied: Your account membership status is '${membership.status}'.`,
          code: 'MEMBERSHIP_INACTIVE',
        });
      }

      // Populate typed authoritative context from trusted database record
      const userProfile: UserProfile = {
        uid,
        organizationId: membership.organizationId,
        email: email || membership.email,
        fullName: membership.displayName || email.split('@')[0],
        role: membership.role,
        status: membership.status,
        createdAt: membership.createdAt,
        updatedAt: membership.updatedAt,
        isDemoUser: false,
      };

      req.user = userProfile;
      req.sessionToken = token;
      req.authType = 'firebase_id_token';
      return next();
    } catch (err: any) {
      if (err.code === 'auth/id-token-expired') {
        return res.status(401).json({
          error: 'Unauthorized: Authentication token has expired. Please refresh your token.',
          code: 'TOKEN_EXPIRED',
        });
      }
      if (err.code === 'auth/id-token-revoked') {
        return res.status(401).json({
          error: 'Unauthorized: Authentication token has been revoked. Please sign in again.',
          code: 'TOKEN_REVOKED',
        });
      }
      return res.status(401).json({
        error: 'Unauthorized: Invalid authentication token.',
        code: 'TOKEN_INVALID',
        details: err.message,
      });
    }
  } else {
    // If Firebase Admin credentials are not configured, reject with clear explanation
    return res.status(401).json({
      error: 'Unauthorized: Firebase Admin SDK is not configured in this environment.',
      code: 'FIREBASE_ADMIN_UNCONFIGURED',
      details: initError || 'Set FIREBASE_SERVICE_ACCOUNT_KEY or GOOGLE_APPLICATION_CREDENTIALS.',
    });
  }
}
