import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

export const WORKSPACE_SCOPES = ['https://www.googleapis.com/auth/drive.file'] as const;

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
for (const scope of WORKSPACE_SCOPES) {
  googleProvider.addScope(scope);
}

// Strict in-memory caching for Google Workspace access token (never localStorage/sessionStorage)
let cachedDriveAccessToken: string | null = null;
let isSigningInWithGoogle = false;

onAuthStateChanged(auth, (user: User | null) => {
  if (!user && !isSigningInWithGoogle) {
    cachedDriveAccessToken = null;
  }
});

export function getCachedDriveAccessToken(): string | null {
  return cachedDriveAccessToken;
}

export function clearCachedDriveAccessToken(): void {
  cachedDriveAccessToken = null;
}

export async function signInWithGoogleWorkspace(): Promise<{
  user: User;
  accessToken: string | null;
}> {
  isSigningInWithGoogle = true;
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    cachedDriveAccessToken = credential?.accessToken || null;
    return {
      user: result.user,
      accessToken: cachedDriveAccessToken,
    };
  } finally {
    isSigningInWithGoogle = false;
  }
}

export interface AdditionalDriveAuthResult {
  accessToken: string | null;
  email: string;
  displayName: string;
  photoUrl: string;
}

const DRIVE_CONNECTOR_APP_NAME = 'acacia-drive-connector';

/**
 * Authenticates an additional Google Drive account via an isolated secondary
 * Firebase Auth instance so connecting/disconnecting extra Drive accounts
 * never replaces or signs out the primary Cloud Admin account.
 */
export async function connectAdditionalDriveAccount(): Promise<AdditionalDriveAuthResult> {
  const connectorApp = getApps().some((a) => a.name === DRIVE_CONNECTOR_APP_NAME)
    ? getApp(DRIVE_CONNECTOR_APP_NAME)
    : initializeApp(firebaseConfig, DRIVE_CONNECTOR_APP_NAME);
  const connectorAuth = getAuth(connectorApp);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  for (const scope of WORKSPACE_SCOPES) {
    provider.addScope(scope);
  }

  try {
    const result = await signInWithPopup(connectorAuth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    return {
      accessToken: credential?.accessToken || null,
      email: result.user.email || '',
      displayName: result.user.displayName || result.user.email || 'Compte Google Drive',
      photoUrl: result.user.photoURL || '',
    };
  } finally {
    // Always clear the helper auth session so only in-memory tokens remain active
    await signOut(connectorAuth).catch(() => {});
  }
}

export async function signOutGoogleWorkspace(): Promise<void> {
  cachedDriveAccessToken = null;
  await signOut(auth);
}

export const BOOTSTRAPPED_ADMIN_EMAILS = [
  'sergepengimining@gmail.com',
  'acaciasworld627@gmail.com',
];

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
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
