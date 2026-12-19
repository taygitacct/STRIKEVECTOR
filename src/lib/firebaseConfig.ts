import firebaseConfig from '../../firebase-applet-config.json';

export const FIREBASE_CONFIG = firebaseConfig;

export const FIREBASE_DATABASE_ID =
  typeof (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId === 'string'
    ? (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId!.trim()
    : '';

/** Zero-SDK check so callers avoid loading the 1.35 MB Firebase bundle when unconfigured. */
export function isFirestoreConfigured(): boolean {
  return (
    Boolean(FIREBASE_DATABASE_ID) &&
    Boolean(firebaseConfig.projectId) &&
    firebaseConfig.projectId !== 'remixed-project-id'
  );
}
