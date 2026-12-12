import { OrganizationMember, UserRole } from '../../../src/types';
import { getAdminFirestore, isFirebaseAdminReady, DATABASE_ID } from '../lib/firebaseAdmin';

// Pre-seeded authoritative membership registry
const demoMembers: OrganizationMember[] = [
  {
    userId: 'demo-superadmin-01',
    organizationId: 'org-dubai-apex-facilities',
    role: 'SUPER_ADMIN',
    displayName: 'Tariq Al-Mansoor',
    email: 'admin@proppilot.ae',
    status: 'active',
    createdAt: '2026-01-15T09:00:00Z',
    updatedAt: '2026-11-01T12:00:00Z',
  },
  {
    userId: 'demo-manager-02',
    organizationId: 'org-dubai-apex-facilities',
    role: 'PROPERTY_MANAGER',
    displayName: 'Elena Rostova',
    email: 'manager@proppilot.ae',
    status: 'active',
    createdAt: '2026-02-01T10:00:00Z',
    updatedAt: '2026-11-01T12:00:00Z',
  },
  {
    userId: 'demo-tech-03',
    organizationId: 'org-dubai-apex-facilities',
    role: 'TECHNICIAN',
    displayName: 'Rashid Khan (Lead MEP)',
    email: 'tech@proppilot.ae',
    status: 'active',
    createdAt: '2026-02-15T11:00:00Z',
    updatedAt: '2026-11-01T12:00:00Z',
  },
  {
    userId: 'demo-tenant-04',
    organizationId: 'org-dubai-apex-facilities',
    role: 'TENANT',
    displayName: 'Marcus Vance',
    email: 'tenant@proppilot.ae',
    status: 'active',
    createdAt: '2026-03-01T08:30:00Z',
    updatedAt: '2026-11-01T12:00:00Z',
  },
  {
    userId: 'user-abudhabi-manager-01',
    organizationId: 'org-abu-dhabi-marina',
    role: 'PROPERTY_MANAGER',
    displayName: 'Khalid Al-Nuaimi',
    email: 'khalid@abudhabimarina.ae',
    status: 'active',
    createdAt: '2026-03-05T10:00:00Z',
    updatedAt: '2026-11-01T12:00:00Z',
  },
  {
    userId: 'superadmin-saifi',
    organizationId: 'org-dubai-apex-facilities',
    role: 'SUPER_ADMIN',
    displayName: 'Saifi Kaif (Admin)',
    email: 'saifikaif159@gmail.com',
    status: 'active',
    createdAt: '2026-01-10T08:00:00Z',
    updatedAt: '2026-11-01T12:00:00Z',
  },
];

// In-memory cache for fast, reliable membership lookup
const memberCache = new Map<string, OrganizationMember>();
demoMembers.forEach(m => {
  memberCache.set(`${m.organizationId}:${m.userId}`, m);
  memberCache.set(`email:${m.email.toLowerCase()}`, m);
});

export const organizationService = {
  /**
   * Look up member in organizations/{orgId}/members/{userId}
   */
  async getMember(organizationId: string, userId: string): Promise<OrganizationMember | null> {
    const cacheKey = `${organizationId}:${userId}`;
    if (memberCache.has(cacheKey)) {
      return memberCache.get(cacheKey)!;
    }

    if (isFirebaseAdminReady()) {
      try {
        const firestore = getAdminFirestore();
        // Use client or specific database instance
        const docRef = firestore
          .collection('organizations')
          .doc(organizationId)
          .collection('members')
          .doc(userId);
        const snap = await docRef.get();
        if (snap.exists) {
          const member = snap.data() as OrganizationMember;
          memberCache.set(cacheKey, member);
          return member;
        }
      } catch (err) {
        console.warn(`[OrganizationService] Firestore member lookup warning:`, err);
      }
    }

    return null;
  },

  /**
   * Find an authorized user's primary organization membership by UID or verified email
   */
  async findMembership(userId: string, email?: string, emailVerified?: boolean): Promise<OrganizationMember | null> {
    // 1. Direct UID match in authoritative cache
    for (const member of memberCache.values()) {
      if (member.userId === userId) {
        return member;
      }
    }

    // 2. Strict Account Linking: ONLY match by email if email_verified is explicitly true
    // Prevents unverified email takeover or role spoofing
    if (email && emailVerified === true) {
      const byEmail = memberCache.get(`email:${email.toLowerCase()}`);
      if (byEmail) {
        // Link membership to this verified UID
        const linked = { ...byEmail, userId };
        memberCache.set(`${byEmail.organizationId}:${userId}`, linked);
        return linked;
      }
    }

    // 3. Search in Firestore if Admin SDK is configured
    if (isFirebaseAdminReady()) {
      try {
        const firestore = getAdminFirestore();
        const querySnap = await firestore
          .collectionGroup('members')
          .where('userId', '==', userId)
          .limit(1)
          .get();

        if (!querySnap.empty) {
          const member = querySnap.docs[0].data() as OrganizationMember;
          memberCache.set(`${member.organizationId}:${userId}`, member);
          return member;
        }

        // Email lookup only permitted if email is cryptographically verified
        if (email && emailVerified === true) {
          const emailQuery = await firestore
            .collectionGroup('members')
            .where('email', '==', email.toLowerCase())
            .limit(1)
            .get();
          if (!emailQuery.empty) {
            const member = emailQuery.docs[0].data() as OrganizationMember;
            return member;
          }
        }
      } catch (err) {
        console.warn(`[OrganizationService] Firestore findMembership warning:`, err);
      }
    }

    return null;
  },

  /**
   * Register or assign a member into an organization
   */
  async assignMember(member: OrganizationMember): Promise<OrganizationMember> {
    const cacheKey = `${member.organizationId}:${member.userId}`;
    memberCache.set(cacheKey, member);
    memberCache.set(`email:${member.email.toLowerCase()}`, member);

    if (isFirebaseAdminReady()) {
      try {
        const firestore = getAdminFirestore();
        await firestore
          .collection('organizations')
          .doc(member.organizationId)
          .collection('members')
          .doc(member.userId)
          .set(member, { merge: true });
      } catch (err) {
        console.warn(`[OrganizationService] Firestore assignMember write warning:`, err);
      }
    }

    return member;
  },

  /**
   * List all members belonging to an organization
   */
  async listMembers(organizationId: string): Promise<OrganizationMember[]> {
    const list: OrganizationMember[] = [];
    for (const member of memberCache.values()) {
      if (member.organizationId === organizationId && !list.some(m => m.userId === member.userId)) {
        list.push(member);
      }
    }
    return list;
  },
};
