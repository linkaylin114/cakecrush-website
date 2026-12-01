import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  initializeAuth,
  inMemoryPersistence,
  signOut,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

/**
 * Staff sign in with a username + password. Firebase Auth needs an email, so a
 * username such as "admin" is stored as "admin@cakecrush.local". Nobody ever
 * receives mail at this domain; it only namespaces internal staff logins.
 */
export const STAFF_LOGIN_DOMAIN = 'cakecrush.local';
export const BOOTSTRAP_ADMIN_USERNAME = 'admin';
export const BOOTSTRAP_ADMIN_EMAIL = `${BOOTSTRAP_ADMIN_USERNAME}@${STAFF_LOGIN_DOMAIN}`;
/** Root Central Admin when signing in with Google (verified Gmail). */
export const BOOTSTRAP_GOOGLE_ADMIN_EMAIL = 'linkaylin411@gmail.com';

export function normalizeStaffUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidStaffUsername(username: string): boolean {
  return /^[a-z0-9][a-z0-9._-]{1,39}$/.test(username);
}

export function staffUsernameToEmail(raw: string): string {
  const username = normalizeStaffUsername(raw);
  return username.includes('@') ? username : `${username}@${STAFF_LOGIN_DOMAIN}`;
}

export function staffEmailToUsername(email: string): string {
  const lower = (email || '').toLowerCase();
  const suffix = `@${STAFF_LOGIN_DOMAIN}`;
  return lower.endsWith(suffix) ? lower.slice(0, -suffix.length) : lower;
}

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// A second, in-memory Auth instance lets a Central Admin create staff logins
// without replacing their own signed-in session.
const provisioningApp = initializeApp(firebaseConfig, 'staff-provisioning');
const provisioningAuth = initializeAuth(provisioningApp, { persistence: inMemoryPersistence });

export async function createStaffLogin(username: string, password: string): Promise<string> {
  const credential = await createUserWithEmailAndPassword(
    provisioningAuth,
    staffUsernameToEmail(username),
    password
  );
  const uid = credential.user.uid;
  await signOut(provisioningAuth);
  return uid;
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
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  };
}

export function formatFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  return {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo = formatFirestoreError(error, operationType, path);
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration — Firestore client is offline.');
    }
  }
}

void testConnection();
