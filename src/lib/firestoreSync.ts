import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  query,
  where,
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from './firebase';

function cleanForFirestore(data: Record<string, any>): Record<string, any> {
  const result: Record<string, any> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined) {
      if (value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
        result[key] = cleanForFirestore(value);
      } else {
        result[key] = value;
      }
    }
  }
  return result;
}

export async function saveRecordToFirestore(
  collectionName: string,
  id: string,
  data: Record<string, any>
): Promise<boolean> {
  try {
    const docRef = doc(db, collectionName, id);
    const cleaned = cleanForFirestore({ ...data, updatedAt: new Date().toISOString() });
    await setDoc(docRef, cleaned, { merge: true });
    return true;
  } catch (error) {
    console.warn(`Firestore save error on ${collectionName}/${id}:`, error);
    // Don't crash UI if Firestore is in offline mode or restricted rules
    return false;
  }
}

export async function deleteRecordFromFirestore(
  collectionName: string,
  id: string
): Promise<boolean> {
  try {
    const docRef = doc(db, collectionName, id);
    await deleteDoc(docRef);
    return true;
  } catch (error) {
    console.warn(`Firestore delete error on ${collectionName}/${id}:`, error);
    return false;
  }
}

export async function loadRecordsFromFirestore<T = any>(
  collectionName: string,
  organizationId?: string
): Promise<T[]> {
  try {
    const colRef = collection(db, collectionName);
    const q = organizationId
      ? query(colRef, where('organizationId', '==', organizationId))
      : colRef;
    const snap = await getDocs(q);
    const results: T[] = [];
    snap.forEach(docSnap => {
      results.push({ id: docSnap.id, ...docSnap.data() } as unknown as T);
    });
    return results;
  } catch (error) {
    console.warn(`Firestore query warning on ${collectionName}:`, error);
    return [];
  }
}
