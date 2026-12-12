import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { UserProfile, UserRole } from '../types';
import { auth, googleProvider } from '../lib/firebase';
import { API_BASE_URL } from '../lib/apiConfig';
import {
  onAuthStateChanged,
  onIdTokenChanged,
  signInWithPopup,
  signOut as fbSignOut,
  User as FirebaseUser,
} from 'firebase/auth';

interface AuthContextType {
  user: UserProfile | null;
  firebaseUser: FirebaseUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isDemoMode: boolean;
  currentRole: UserRole | null;
  currentOrganizationId: string | null;
  switchRolePersona: (role: UserRole) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  logout: () => Promise<void>;
  getIdToken: (forceRefresh?: boolean) => Promise<string | null>;
}

const AuthContext = createContext<AuthContextType | null>(null);

const DEMO_EMAILS: Record<UserRole, string> = {
  SUPER_ADMIN: 'admin@proppilot.ae',
  PROPERTY_MANAGER: 'manager@proppilot.ae',
  TECHNICIAN: 'tech@proppilot.ae',
  TENANT: 'tenant@proppilot.ae',
  VENDOR: 'manager@proppilot.ae',
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('proppilot_active_user');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return null;
      }
    }
    return null;
  });

  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(() => {
    return localStorage.getItem('proppilot_demo_mode') === 'true';
  });

  // Safe Token Accessor
  const getIdToken = useCallback(async (forceRefresh = false): Promise<string | null> => {
    if (auth.currentUser) {
      try {
        return await auth.currentUser.getIdToken(forceRefresh);
      } catch (err) {
        console.warn('[Auth] Error getting Firebase ID token:', err);
      }
    }
    return localStorage.getItem('proppilot_auth_token') || null;
  }, []);

  // Sync session on startup
  useEffect(() => {
    let isMounted = true;

    // Listen to Firebase ID token changes and auth state
    const unsubscribe = onIdTokenChanged(auth, async fbUser => {
      setFirebaseUser(fbUser);

      if (fbUser && !fbUser.isAnonymous) {
        try {
          const idToken = await fbUser.getIdToken();
          localStorage.setItem('proppilot_auth_token', idToken);
          setIsDemoMode(false);
          localStorage.setItem('proppilot_demo_mode', 'false');

          // Verify with backend and fetch trusted organization membership
          const res = await fetch(`${API_BASE_URL}/auth/me`, {
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
          });

          if (res.ok) {
            const data = await res.json();
            if (isMounted) {
              setUser(data.user);
              localStorage.setItem('proppilot_active_user', JSON.stringify(data.user));
            }
          } else {
            const errData = await res.json().catch(() => ({}));
            console.warn('[Auth] Server authorization check returned:', res.status, errData);
            // Do NOT grant SUPER_ADMIN to unknown Google accounts!
            if (isMounted) {
              setUser(null);
              localStorage.removeItem('proppilot_active_user');
              localStorage.removeItem('proppilot_auth_token');
            }
          }
        } catch (err) {
          console.error('[Auth] Token synchronization error:', err);
        } finally {
          if (isMounted) setIsLoading(false);
        }
      } else {
        // If no Firebase user, check if valid demo session exists
        const storedToken = localStorage.getItem('proppilot_auth_token');
        if (storedToken) {
          try {
            const res = await fetch(`${API_BASE_URL}/auth/me`, {
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${storedToken}`,
              },
            });

            if (res.ok) {
              const data = await res.json();
              if (isMounted) {
                setUser(data.user);
                localStorage.setItem('proppilot_active_user', JSON.stringify(data.user));
              }
            } else {
              if (isMounted) {
                setUser(null);
                localStorage.removeItem('proppilot_active_user');
                localStorage.removeItem('proppilot_auth_token');
              }
            }
          } catch {
            // Keep existing cached user if offline
          }
        } else {
          // Initialize default demo persona for zero-friction review if completely fresh
          if (!localStorage.getItem('proppilot_logged_out')) {
            loginWithEmail('admin@proppilot.ae', 'password123').catch(() => {});
          }
        }

        if (isMounted) setIsLoading(false);
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const switchRolePersona = async (role: UserRole) => {
    setIsLoading(true);
    try {
      const email = DEMO_EMAILS[role] || 'admin@proppilot.ae';
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'password123' }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to switch demo persona');
      }

      const { token, user: authedUser } = await res.json();
      setUser({ ...authedUser, isDemoUser: true });
      setIsDemoMode(true);
      localStorage.setItem('proppilot_active_user', JSON.stringify({ ...authedUser, isDemoUser: true }));
      localStorage.setItem('proppilot_auth_token', token);
      localStorage.setItem('proppilot_demo_mode', 'true');
      localStorage.removeItem('proppilot_logged_out');
    } finally {
      setIsLoading(false);
    }
  };

  const signInWithGoogle = async () => {
    setIsLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const idToken = await result.user.getIdToken();
      localStorage.setItem('proppilot_auth_token', idToken);
      setIsDemoMode(false);
      localStorage.setItem('proppilot_demo_mode', 'false');
      localStorage.removeItem('proppilot_logged_out');

      const res = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        await fbSignOut(auth);
        setUser(null);
        localStorage.removeItem('proppilot_active_user');
        localStorage.removeItem('proppilot_auth_token');
        throw new Error(errorData.error || 'Your Google account is not assigned to an active organization workspace.');
      }

      const data = await res.json();
      setUser(data.user);
      localStorage.setItem('proppilot_active_user', JSON.stringify(data.user));
    } catch (err: any) {
      console.error('Google Sign-In Error:', err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithEmail = async (email: string, pass: string) => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: pass }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Invalid email or password');
      }

      const { token, user: authedUser } = await res.json();
      setUser(authedUser);
      setIsDemoMode(authedUser.isDemoUser ?? true);
      localStorage.setItem('proppilot_active_user', JSON.stringify(authedUser));
      localStorage.setItem('proppilot_auth_token', token);
      localStorage.setItem('proppilot_demo_mode', String(authedUser.isDemoUser ?? true));
      localStorage.removeItem('proppilot_logged_out');
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem('proppilot_auth_token');
      if (token) {
        await fetch(`${API_BASE_URL}/auth/logout`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        }).catch(() => {});
      }
      await fbSignOut(auth).catch(() => {});
    } finally {
      setUser(null);
      setFirebaseUser(null);
      setIsDemoMode(false);
      localStorage.removeItem('proppilot_active_user');
      localStorage.removeItem('proppilot_auth_token');
      localStorage.removeItem('proppilot_demo_mode');
      localStorage.setItem('proppilot_logged_out', 'true');
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        firebaseUser,
        isAuthenticated: !!user,
        isLoading,
        isDemoMode,
        currentRole: user?.role || null,
        currentOrganizationId: user?.organizationId || null,
        switchRolePersona,
        signInWithGoogle,
        loginWithEmail,
        logout,
        getIdToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
