import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getAdminFirestore, isFirebaseAdminReady, PROJECT_ID, DATABASE_ID } from '../server/src/lib/firebaseAdmin';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_DIR = path.resolve(__dirname, '../data/db');
const BACKUP_ROOT = path.resolve(__dirname, '../data/backups');

interface MigrationResult {
  collection: string;
  totalFound: number;
  validRecords: number;
  duplicatesSkipped: number;
  invalidSkipped: number;
  written: number;
  errors: string[];
}

const COLLECTIONS_MAP: Record<string, { file: string; targetCollection: string; requiredKeys: string[] }> = {
  organizations: {
    file: 'organizations.json',
    targetCollection: 'organizations',
    requiredKeys: ['id', 'name', 'country', 'defaultCurrency'],
  },
  properties: {
    file: 'properties.json',
    targetCollection: 'properties',
    requiredKeys: ['id', 'organizationId', 'name', 'type'],
  },
  units: {
    file: 'units.json',
    targetCollection: 'units',
    requiredKeys: ['id', 'organizationId', 'propertyId', 'unitNumber', 'occupancyStatus'],
  },
  tenants: {
    file: 'tenants.json',
    targetCollection: 'tenants',
    requiredKeys: ['id', 'organizationId', 'fullName', 'email'],
  },
  leases: {
    file: 'leases.json',
    targetCollection: 'leases',
    requiredKeys: ['id', 'organizationId', 'unitId', 'tenantId', 'startDate', 'endDate', 'status'],
  },
  technicians: {
    file: 'technicians.json',
    targetCollection: 'technicians',
    requiredKeys: ['id', 'organizationId', 'fullName', 'skills'],
  },
  vendors: {
    file: 'vendors.json',
    targetCollection: 'vendors',
    requiredKeys: ['id', 'organizationId', 'companyName', 'contactPerson'],
  },
  tickets: {
    file: 'tickets.json',
    targetCollection: 'maintenanceTickets',
    requiredKeys: ['id', 'organizationId', 'title', 'category', 'priority', 'status'],
  },
  expenses: {
    file: 'expenses.json',
    targetCollection: 'expenses',
    requiredKeys: ['id', 'organizationId', 'propertyId', 'amount', 'category'],
  },
  invoices: {
    file: 'invoices.json',
    targetCollection: 'invoices',
    requiredKeys: ['id', 'organizationId', 'invoiceNumber', 'subtotal', 'totalAmount', 'paymentStatus'],
  },
  audit_logs: {
    file: 'audit_logs.json',
    targetCollection: 'auditLogs',
    requiredKeys: ['id', 'organizationId', 'userId', 'action', 'timestamp'],
  },
  notifications: {
    file: 'notifications.json',
    targetCollection: 'notifications',
    requiredKeys: ['id', 'organizationId', 'title', 'message', 'createdAt'],
  },
};

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function cleanRecord(data: Record<string, any>): Record<string, any> {
  const cleaned: Record<string, any> = {};
  for (const [k, v] of Object.entries(data)) {
    if (v !== undefined) {
      if (v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date)) {
        cleaned[k] = cleanRecord(v);
      } else {
        cleaned[k] = v;
      }
    }
  }
  return cleaned;
}

export async function runMigration(options: { dryRun?: boolean; skipBackup?: boolean } = {}) {
  const isDryRun = options.dryRun ?? process.argv.includes('--dry-run');
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');

  console.log('===============================================================');
  console.log('PROPPILOT ENTERPRISE — FIRESTORE DATA MIGRATION ENGINE');
  console.log(`Mode: ${isDryRun ? 'DRY-RUN (Validation Only)' : 'LIVE MIGRATION (Writing to Firestore)'}`);
  console.log(`Target Firebase Project: ${PROJECT_ID}`);
  console.log(`Target Firestore DB: ${DATABASE_ID}`);
  console.log('===============================================================\n');

  // Step 1: Create Backup
  if (!options.skipBackup && fs.existsSync(DB_DIR)) {
    const backupDir = path.join(BACKUP_ROOT, `backup-${timestamp}`);
    ensureDir(backupDir);
    console.log(`📦 [BACKUP] Backing up existing database JSON files to:`);
    console.log(`   ${backupDir}`);

    const files = fs.readdirSync(DB_DIR);
    for (const f of files) {
      if (f.endsWith('.json')) {
        fs.copyFileSync(path.join(DB_DIR, f), path.join(backupDir, f));
      }
    }
    console.log(`   Backed up ${files.filter(f => f.endsWith('.json')).length} files successfully.\n`);
  }

  // Step 2: Validate Admin Firestore
  let firestore: any = null;
  let firestoreLive = false;
  if (!isDryRun) {
    if (isFirebaseAdminReady()) {
      try {
        firestore = getAdminFirestore();
        // Test write to check permissions
        const testRef = firestore.collection('test').doc(`migration_check_${Date.now()}`);
        await testRef.set({ test: true, timestamp });
        await testRef.delete();
        firestoreLive = true;
        console.log('✅ [FIRESTORE] Connection verified. Admin SDK write access confirmed.\n');
      } catch (err: any) {
        console.warn('⚠️ [FIRESTORE] Live Firestore connection failed with error:');
        console.warn(`   ${err.message}`);
        console.warn('   Note: FIREBASE_SERVICE_ACCOUNT_KEY or GOOGLE_APPLICATION_CREDENTIALS must be configured for live cloud write.\n');
      }
    }
  }

  // Step 3: Process Each Collection
  const summary: MigrationResult[] = [];

  for (const [name, meta] of Object.entries(COLLECTIONS_MAP)) {
    const filePath = path.join(DB_DIR, meta.file);
    const result: MigrationResult = {
      collection: meta.targetCollection,
      totalFound: 0,
      validRecords: 0,
      duplicatesSkipped: 0,
      invalidSkipped: 0,
      written: 0,
      errors: [],
    };

    if (!fs.existsSync(filePath)) {
      console.log(`⏩ [SKIP] ${name}: File not found at ${meta.file}`);
      summary.push(result);
      continue;
    }

    let records: any[] = [];
    try {
      const raw = fs.readFileSync(filePath, 'utf-8');
      records = JSON.parse(raw);
      if (!Array.isArray(records)) {
        result.errors.push(`Expected array in ${meta.file}, got ${typeof records}`);
        summary.push(result);
        continue;
      }
    } catch (e: any) {
      result.errors.push(`Failed to parse JSON: ${e.message}`);
      summary.push(result);
      continue;
    }

    result.totalFound = records.length;
    const seenIds = new Set<string>();
    const validRecordsToWrite: any[] = [];

    for (const record of records) {
      if (!record || typeof record !== 'object') {
        result.invalidSkipped++;
        continue;
      }

      const id = record.id;
      if (!id || typeof id !== 'string') {
        result.invalidSkipped++;
        result.errors.push(`Record missing string id: ${JSON.stringify(record).substring(0, 60)}...`);
        continue;
      }

      // Check duplicates
      if (seenIds.has(id)) {
        result.duplicatesSkipped++;
        continue;
      }
      seenIds.add(id);

      // Validate required keys
      const missingKeys = meta.requiredKeys.filter(k => record[k] === undefined || record[k] === null);
      if (missingKeys.length > 0) {
        result.invalidSkipped++;
        result.errors.push(`Record ${id} missing required keys: [${missingKeys.join(', ')}]`);
        continue;
      }

      result.validRecords++;
      validRecordsToWrite.push(cleanRecord(record));
    }

    // Write to Firestore if live and not dry-run
    if (!isDryRun && firestoreLive && validRecordsToWrite.length > 0) {
      try {
        const batchSize = 400;
        for (let i = 0; i < validRecordsToWrite.length; i += batchSize) {
          const chunk = validRecordsToWrite.slice(i, i + batchSize);
          const batch = firestore.batch();
          for (const doc of chunk) {
            const docRef = firestore.collection(meta.targetCollection).doc(doc.id);
            batch.set(docRef, { ...doc, migratedAt: timestamp }, { merge: true });
          }
          await batch.commit();
          result.written += chunk.length;
        }
      } catch (err: any) {
        result.errors.push(`Firestore batch write failed: ${err.message}`);
      }
    }

    console.log(
      `✓ [PROCESSED] ${meta.targetCollection.padEnd(20)} | Total: ${String(result.totalFound).padStart(4)} | Valid: ${String(result.validRecords).padStart(4)} | Dupes: ${String(result.duplicatesSkipped).padStart(3)} | Invalid: ${String(result.invalidSkipped).padStart(3)} | Written: ${String(result.written).padStart(4)}`
    );

    summary.push(result);
  }

  // Step 4: Output Final Summary
  console.log('\n===============================================================');
  console.log('MIGRATION SUMMARY & VALIDATION AUDIT');
  console.log('===============================================================');
  let totalValid = 0;
  let totalErrors = 0;
  for (const s of summary) {
    totalValid += s.validRecords;
    totalErrors += s.errors.length;
    if (s.errors.length > 0) {
      console.warn(`⚠️ Errors in ${s.collection}:`);
      s.errors.slice(0, 3).forEach(e => console.warn(`   - ${e}`));
      if (s.errors.length > 3) console.warn(`   ... and ${s.errors.length - 3} more`);
    }
  }

  console.log(`\nTotal Collections: ${summary.length}`);
  console.log(`Total Valid Records: ${totalValid}`);
  console.log(`Total Validation Errors: ${totalErrors}`);
  console.log(`Dry-Run Status: ${isDryRun ? 'DRY RUN COMPLETE (No writes executed)' : firestoreLive ? 'MIGRATION COMPLETE (Records written to Firestore)' : 'VALIDATION COMPLETE (Firestore credentials required for live write)'}`);
  console.log('===============================================================\n');

  return summary;
}

if (process.argv[1] && process.argv[1].endsWith('migrate_to_firestore.ts')) {
  runMigration().catch(err => {
    console.error('Fatal migration error:', err);
    process.exit(1);
  });
}
