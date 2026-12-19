import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  collection,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  serverTimestamp,
  type Firestore,
} from 'firebase/firestore';

/**
 * Reuses the two existing DJPS Firebase web configs from the attached HTML files:
 * 1) `djpschool` (primary): Auth + MandatoryDisclosure (chunked PDFs) + Site CMS & Multi-Role Dashboard data
 * 2) `djps-website-3a826` (notices): Official Notice Board (`Notices` collection)
 */
export const MAIN_FIREBASE_CONFIG = {
  apiKey: import.meta.env.VITE_DJPS_MAIN_API_KEY || 'AIzaSyBmFWO5Afxul-toUvjHIbqA9CV6RQ8ONCQ',
  authDomain: import.meta.env.VITE_DJPS_MAIN_AUTH_DOMAIN || 'djpschool.firebaseapp.com',
  projectId: import.meta.env.VITE_DJPS_MAIN_PROJECT_ID || 'djpschool',
  storageBucket: import.meta.env.VITE_DJPS_MAIN_STORAGE_BUCKET || 'djpschool.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_DJPS_MAIN_MESSAGING_SENDER_ID || '775315245351',
  appId: import.meta.env.VITE_DJPS_MAIN_APP_ID || '1:775315245351:web:0fa0a27d7bf3beec660102',
};

export const NOTICES_FIREBASE_CONFIG = {
  apiKey: import.meta.env.VITE_DJPS_NOTICES_API_KEY || 'AIzaSyDWixU7YycVXE7T6mo51Ym6OO_yMfZ8SM0',
  authDomain: import.meta.env.VITE_DJPS_NOTICES_AUTH_DOMAIN || 'djps-website-3a826.firebaseapp.com',
  projectId: import.meta.env.VITE_DJPS_NOTICES_PROJECT_ID || 'djps-website-3a826',
};

const existingApps = getApps();
export const mainApp = existingApps.some((a) => a.name === '[DEFAULT]')
  ? getApp('[DEFAULT]')
  : initializeApp(MAIN_FIREBASE_CONFIG);

export const noticesApp = existingApps.some((a) => a.name === 'djps-notices')
  ? getApp('djps-notices')
  : initializeApp(NOTICES_FIREBASE_CONFIG, 'djps-notices');

// Secondary Auth instance so Admin/Owner stays logged in when creating ERP ID logins
export const erpProvisionApp = existingApps.some((a) => a.name === 'djps-erp-provision')
  ? getApp('djps-erp-provision')
  : initializeApp(MAIN_FIREBASE_CONFIG, 'djps-erp-provision');

export const auth = getAuth(mainApp);
export const erpProvisionAuth = getAuth(erpProvisionApp);
export const db: Firestore = getFirestore(mainApp);
export const noticesDb: Firestore = getFirestore(noticesApp);

/** Converts a user-friendly ERP ID (e.g. "260101" or "26T001") into its Firebase Auth email identifier. */
export function erpIdToEmail(erpIdOrEmail: string): string {
  const cleaned = erpIdOrEmail.trim().toLowerCase();
  if (!cleaned) return '';
  if (cleaned.includes('@')) return cleaned;
  const slug = cleaned.replace(/[^a-z0-9._-]/g, '');
  return `${slug}@erp.djps.in`;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
  rethrow = false
): FirestoreErrorInfo {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  if (rethrow) {
    throw new Error(JSON.stringify(errInfo));
  }
  return errInfo;
}

export function humanizeFirestoreError(err: unknown): string {
  const raw = err && typeof err === 'object' ? (err as { code?: string; message?: string }) : {};
  const code = raw.code || raw.message || '';
  if (code.includes('permission-denied')) {
    return 'Firestore security rules denied this action. Check your role or publish the recommended rules from README.md.';
  }
  if (code.includes('resource-exhausted')) {
    return 'Firestore daily free quota reached. It resets automatically at midnight Pacific time.';
  }
  if (code.includes('timeout')) {
    return 'Connection timed out. Check your internet connection or verify the Firestore database exists.';
  }
  if (code.includes('unavailable') || code.includes('offline')) {
    return 'Unable to reach Firebase right now. Please check your internet connection.';
  }
  if (code.includes('invalid-argument')) {
    return 'One or more fields exceeded Firestore limits.';
  }
  return code ? `Operation failed: ${code}` : 'Unable to complete this request. Please try again.';
}

export function withTimeout<T>(promise: Promise<T>, ms = 18000): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      window.setTimeout(() => reject({ code: 'timeout', message: 'timeout' }), ms)
    ),
  ]);
}

let connectionChecked = false;
export async function testFirebaseConnection(): Promise<void> {
  if (connectionChecked) return;
  connectionChecked = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('offline')) {
      console.warn('Firebase client appears offline. Falling back to built-in DJPS content.');
    }
  }
}

export const CHUNK_SIZE = 900_000;
export const MAX_DISCLOSURE_FILE_MB = 10;
export const chunkDocId = (index: number) => String(index).padStart(4, '0');

export function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      resolve(result.includes(',') ? result.split(',')[1] || '' : result);
    };
    reader.onerror = () => reject(reader.error || new Error('File read failed'));
    reader.readAsDataURL(file);
  });
}

export function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    arr[i] = bin.charCodeAt(i);
  }
  return arr;
}

export {
  doc,
  collection,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  serverTimestamp,
};
