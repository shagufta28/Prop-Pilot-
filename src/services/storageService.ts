import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getStorage } from 'firebase-admin/storage';
import { getAdminFirestore, isFirebaseAdminReady, initializeFirebaseAdmin } from '../../server/src/lib/firebaseAdmin';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOCAL_STORAGE_ROOT = path.resolve(__dirname, '../../data/storage');
const LOCAL_INDEX_FILE = path.join(LOCAL_STORAGE_ROOT, 'file_index.json');

export interface StoredFileMetadata {
  id: string;
  organizationId: string;
  fileName: string;
  sanitizedName: string;
  fileType: string;
  size: number;
  category: string;
  diskPath?: string;
  storagePath: string; // Firebase Storage format: organizations/:orgId/:category/:id_:name
  downloadUrl?: string;
  uploadedBy: string;
  uploadedByRole: string;
  createdAt: string;
  isPublic: boolean;
  cloudSyncStatus: 'synced_firebase_storage' | 'pending_bucket' | 'local_fallback';
}

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
]);

const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15MB

let memoryIndex: Map<string, StoredFileMetadata> = new Map();

function ensureDirectories(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export const storageService = {
  init() {
    ensureDirectories(LOCAL_STORAGE_ROOT);
    if (fs.existsSync(LOCAL_INDEX_FILE)) {
      try {
        const raw = fs.readFileSync(LOCAL_INDEX_FILE, 'utf-8');
        const parsed: StoredFileMetadata[] = JSON.parse(raw);
        memoryIndex = new Map(parsed.map(f => [f.id, f]));
      } catch (err) {
        memoryIndex = new Map();
      }
    } else {
      fs.writeFileSync(LOCAL_INDEX_FILE, JSON.stringify([]), 'utf-8');
    }
  },

  saveIndex() {
    ensureDirectories(LOCAL_STORAGE_ROOT);
    const arr = Array.from(memoryIndex.values());
    fs.writeFileSync(LOCAL_INDEX_FILE, JSON.stringify(arr, null, 2), 'utf-8');
  },

  /**
   * Primary Production Upload: Firebase Cloud Storage with Metadata in Firestore
   */
  async uploadFile(params: {
    fileName: string;
    fileType: string;
    buffer: Buffer;
    organizationId: string;
    uploadedBy: string;
    uploadedByRole: string;
    category?: string;
    ticketId?: string;
    isPublic?: boolean;
  }): Promise<StoredFileMetadata> {
    this.init();

    const { fileName, fileType, buffer, organizationId, uploadedBy, uploadedByRole, category, ticketId, isPublic } = params;

    // 1. Validation: Size
    if (buffer.length > MAX_FILE_SIZE) {
      throw new Error(`File size (${(buffer.length / (1024 * 1024)).toFixed(1)} MB) exceeds maximum allowed limit of 15MB.`);
    }

    // 2. Validation: MIME Type
    const normalizedMime = fileType.toLowerCase().trim();
    if (!ALLOWED_MIME_TYPES.has(normalizedMime)) {
      throw new Error(`Unsupported file type '${fileType}'. Allowed types: JPG, PNG, WEBP, PDF, DOCX, TXT.`);
    }

    // 3. Sanitization & Unique ID
    const sanitizedName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const fileId = `file-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
    const docCategory = category || (ticketId ? 'maintenance-photos' : 'compliance');

    // 4. Organization-Scoped Storage Path
    // Path structure: organizations/{organizationId}/{category}/{fileId}_{sanitizedName}
    const storagePath = `organizations/${organizationId}/${docCategory}/${fileId}_${sanitizedName}`;

    let cloudStatus: 'synced_firebase_storage' | 'pending_bucket' | 'local_fallback' = 'local_fallback';

    // 5. Attempt Firebase Cloud Storage upload
    if (isFirebaseAdminReady()) {
      try {
        const app = initializeFirebaseAdmin();
        if (app) {
          const bucketName = process.env.FIREBASE_STORAGE_BUCKET || 'elite-dreamlet-0fx4d.firebasestorage.app';
          const bucket = getStorage(app).bucket(bucketName);
          const cloudFile = bucket.file(storagePath);

          await cloudFile.save(buffer, {
            contentType: normalizedMime,
            metadata: {
              organizationId,
              uploadedBy,
              uploadedByRole,
              category: docCategory,
            },
          });

          cloudStatus = 'synced_firebase_storage';
        }
      } catch (err: any) {
        if (process.env.NODE_ENV === 'production' && process.env.ENABLE_LOCAL_STORAGE !== 'true') {
          throw new Error(`FIREBASE_STORAGE_UPLOAD_ERROR: ${err.message}`);
        }
        cloudStatus = 'local_fallback';
      }
    }

    // 6. Ensure persistent local copy for sandbox environment
    const orgFolder = path.join(LOCAL_STORAGE_ROOT, 'organizations', organizationId, docCategory);
    ensureDirectories(orgFolder);
    const targetDiskPath = path.join(orgFolder, `${fileId}_${sanitizedName}`);
    fs.writeFileSync(targetDiskPath, buffer);

    // 7. Metadata Record
    const metadata: StoredFileMetadata = {
      id: fileId,
      organizationId,
      fileName,
      sanitizedName,
      fileType: normalizedMime,
      size: buffer.length,
      category: docCategory,
      diskPath: targetDiskPath,
      storagePath,
      uploadedBy,
      uploadedByRole,
      createdAt: new Date().toISOString(),
      isPublic: isPublic ?? false,
      cloudSyncStatus: cloudStatus,
    };

    memoryIndex.set(fileId, metadata);
    this.saveIndex();

    // 8. Persist metadata in Firestore
    if (isFirebaseAdminReady()) {
      try {
        const db = getAdminFirestore();
        await db.collection('storageFiles').doc(fileId).set({
          ...metadata,
          diskPath: undefined, // Never leak local paths into cloud DB
        }, { merge: true });
      } catch {}
    }

    return metadata;
  },

  /**
   * Retrieve file metadata with strict organization scoping
   */
  async getFileMetadata(fileId: string, callerOrgId: string, callerRole?: string): Promise<StoredFileMetadata | null> {
    this.init();
    let meta = memoryIndex.get(fileId);

    // Try reading from Firestore if not in local cache
    if (!meta && isFirebaseAdminReady()) {
      try {
        const db = getAdminFirestore();
        const docSnap = await db.collection('storageFiles').doc(fileId).get();
        if (docSnap.exists) {
          meta = docSnap.data() as StoredFileMetadata;
          memoryIndex.set(fileId, meta);
        }
      } catch {}
    }

    if (!meta) return null;

    // Strict Cross-Organization Protection
    if (meta.organizationId !== callerOrgId && callerRole !== 'SUPER_ADMIN') {
      throw new Error('ACCESS_DENIED_CROSS_ORGANIZATION: You cannot access documents belonging to another organization.');
    }

    return meta;
  },

  /**
   * Read file binary buffer with authorization verification
   */
  async readFileBuffer(fileId: string, callerOrgId: string, callerRole?: string): Promise<{ buffer: Buffer; metadata: StoredFileMetadata }> {
    const meta = await this.getFileMetadata(fileId, callerOrgId, callerRole);
    if (!meta) {
      throw new Error('FILE_NOT_FOUND: The requested document could not be found.');
    }

    // 1. Try Firebase Cloud Storage if synced
    if (meta.cloudSyncStatus === 'synced_firebase_storage' && isFirebaseAdminReady()) {
      try {
        const app = initializeFirebaseAdmin();
        if (app) {
          const bucketName = process.env.FIREBASE_STORAGE_BUCKET || 'elite-dreamlet-0fx4d.firebasestorage.app';
          const bucket = getStorage(app).bucket(bucketName);
          const [fileBuffer] = await bucket.file(meta.storagePath).download();
          return { buffer: fileBuffer, metadata: meta };
        }
      } catch (e) {
        // Fall back to local disk
      }
    }

    // 2. Read from disk storage
    if (meta.diskPath && fs.existsSync(meta.diskPath)) {
      const buffer = fs.readFileSync(meta.diskPath);
      return { buffer, metadata: meta };
    }

    throw new Error('FILE_CORRUPTED_OR_UNAVAILABLE: File binary data is not available.');
  },

  /**
   * Delete file with authorization check
   */
  async deleteFile(fileId: string, callerOrgId: string, callerRole?: string): Promise<boolean> {
    this.init();
    const meta = await this.getFileMetadata(fileId, callerOrgId, callerRole);
    if (!meta) return false;

    // 1. Delete from Firebase Cloud Storage
    if (isFirebaseAdminReady()) {
      try {
        const app = initializeFirebaseAdmin();
        if (app) {
          const bucketName = process.env.FIREBASE_STORAGE_BUCKET || 'elite-dreamlet-0fx4d.firebasestorage.app';
          const bucket = getStorage(app).bucket(bucketName);
          await bucket.file(meta.storagePath).delete().catch(() => {});
        }
      } catch {}

      try {
        const db = getAdminFirestore();
        await db.collection('storageFiles').doc(fileId).delete().catch(() => {});
      } catch {}
    }

    // 2. Delete local copy
    if (meta.diskPath && fs.existsSync(meta.diskPath)) {
      try {
        fs.unlinkSync(meta.diskPath);
      } catch {}
    }

    memoryIndex.delete(fileId);
    this.saveIndex();
    return true;
  },

  /**
   * List files scoped strictly to organization
   */
  async listOrganizationFiles(organizationId: string): Promise<StoredFileMetadata[]> {
    this.init();
    return Array.from(memoryIndex.values()).filter(f => f.organizationId === organizationId);
  },
};
