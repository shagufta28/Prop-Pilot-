import { initializeApp, getApps, getApp, cert, applicationDefault, App } from 'firebase-admin/app';
import { getAuth, Auth } from 'firebase-admin/auth';
import { getFirestore, Firestore } from 'firebase-admin/firestore';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read project config
let firebaseConfig: { projectId?: string; firestoreDatabaseId?: string } = {};
try {
  const configPath = path.resolve(__dirname, '../../../firebase-applet-config.json');
  if (fs.existsSync(configPath)) {
    firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
  }
} catch (e) {
  console.warn('[FirebaseAdmin] Could not read firebase-applet-config.json:', e);
}

export const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || firebaseConfig.projectId || 'elite-dreamlet-0fx4d';
export const DATABASE_ID = process.env.FIRESTORE_DATABASE_ID || process.env.FIREBASE_DATABASE_ID || firebaseConfig.firestoreDatabaseId || 'ai-studio-proppilotaiprope-e142c207-86aa-4ce0-8232-174b42791aa8';

let adminApp: App | null = null;
let initError: string | null = null;

export function initializeFirebaseAdmin(): App | null {
  if (adminApp) return adminApp;
  const existingApps = getApps();
  if (existingApps.length > 0) {
    adminApp = existingApps[0];
    return adminApp;
  }

  try {
    // 1. Check for service account JSON in env
    if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
      try {
        const cred = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY);
        adminApp = initializeApp({
          credential: cert(cred),
          projectId: PROJECT_ID,
        });
        console.log('[FirebaseAdmin] Initialized with FIREBASE_SERVICE_ACCOUNT_KEY credential');
        return adminApp;
      } catch (err: any) {
        console.warn('[FirebaseAdmin] Failed to parse FIREBASE_SERVICE_ACCOUNT_KEY JSON:', err.message);
      }
    }

    // 2. Check for service account file path (credentials must be available locally)
    if (process.env.GOOGLE_APPLICATION_CREDENTIALS && fs.existsSync(process.env.GOOGLE_APPLICATION_CREDENTIALS)) {
      try {
        const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
        const cred = JSON.parse(fs.readFileSync(credPath, 'utf-8'));
        adminApp = initializeApp({
          credential: cert(cred),
          projectId: PROJECT_ID,
        });
        console.log('[FirebaseAdmin] Initialized with GOOGLE_APPLICATION_CREDENTIALS file');
        return adminApp;
      } catch (err: any) {
        console.warn('[FirebaseAdmin] Failed to read service account JSON:', err.message);
      }
    }

    // 3. Use the attached service account on managed Google Cloud runtimes.
    if (process.env.K_SERVICE || process.env.GAE_ENV) {
      adminApp = initializeApp({
        credential: applicationDefault(),
        projectId: PROJECT_ID,
      });
      console.log('[FirebaseAdmin] Initialized with Application Default Credentials');
      return adminApp;
    }

    // No credentials available - use local storage mode.
    return null;
  } catch (err: any) {
    initError = err.message || 'Failed to initialize Firebase Admin SDK';
    console.warn('[FirebaseAdmin] Initialization warning:', initError);
    return null;
  }
}

export function isFirebaseAdminReady(): boolean {
  if (!adminApp) {
    initializeFirebaseAdmin();
  }
  return adminApp !== null;
}

export function getAdminAuth(): Auth {
  initializeFirebaseAdmin();
  const app = adminApp || getApp();
  return getAuth(app);
}

export function getAdminFirestore(): Firestore {
  initializeFirebaseAdmin();
  const app = adminApp || getApp();
  return getFirestore(app, DATABASE_ID);
}

export { initError };
