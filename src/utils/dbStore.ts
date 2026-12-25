import { AcaciaDatabase } from '../types/acacia';
import { SEED_DATABASE } from '../data/seedData';

export const LEGACY_LOCAL_STORAGE_KEY = 'acacia_world_group_db_v1';
const DB_NAME = 'acacia_world_group_db_idb_v1';
const STORE_NAME = 'state';
const RECORD_KEY = 'main_db';
const DB_VERSION = 1;
// Only mirror to localStorage when compact so we never trigger quota errors
const LOCAL_MIRROR_MAX_CHARS = 2_000_000;

export function mergeWithSeedDatabase(parsed: Partial<AcaciaDatabase> | null | undefined): AcaciaDatabase {
  if (!parsed || typeof parsed !== 'object') {
    return structuredClone(SEED_DATABASE);
  }
  return {
    version: 1,
    content: { ...SEED_DATABASE.content, ...(parsed.content || {}) },
    settings: { ...SEED_DATABASE.settings, ...(parsed.settings || {}) },
    templatePhotos: {
      ...SEED_DATABASE.templatePhotos,
      ...(parsed.templatePhotos || {}),
    },
    services:
      Array.isArray(parsed.services) && parsed.services.length > 0
        ? parsed.services
        : structuredClone(SEED_DATABASE.services),
    projects: Array.isArray(parsed.projects)
      ? parsed.projects
      : structuredClone(SEED_DATABASE.projects),
    videos: Array.isArray(parsed.videos) ? parsed.videos : [],
    ads: Array.isArray(parsed.ads) ? parsed.ads : [],
    partners: Array.isArray(parsed.partners)
      ? parsed.partners
      : structuredClone(SEED_DATABASE.partners),
    opportunities: Array.isArray(parsed.opportunities)
      ? parsed.opportunities
      : structuredClone(SEED_DATABASE.opportunities),
    contactInquiries: Array.isArray(parsed.contactInquiries) ? parsed.contactInquiries : [],
    investorInquiries: Array.isArray(parsed.investorInquiries) ? parsed.investorInquiries : [],
  };
}

export function readLegacyLocalStorage(): AcaciaDatabase | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LEGACY_LOCAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AcaciaDatabase>;
    if (!parsed || typeof parsed !== 'object') return null;
    return mergeWithSeedDatabase(parsed);
  } catch {
    return null;
  }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB indisponible'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Impossible d’ouvrir la base locale'));
  });
}

async function readFromIdb(): Promise<Partial<AcaciaDatabase> | null> {
  const idb = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = idb.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(RECORD_KEY);
    req.onsuccess = () => {
      idb.close();
      const val = req.result;
      resolve(val && typeof val === 'object' ? (val as Partial<AcaciaDatabase>) : null);
    };
    req.onerror = () => {
      idb.close();
      reject(req.error || new Error('Lecture impossible'));
    };
  });
}

async function writeToIdb(data: AcaciaDatabase): Promise<void> {
  const idb = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = idb.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(data, RECORD_KEY);
    tx.oncomplete = () => {
      idb.close();
      resolve();
    };
    tx.onerror = () => {
      idb.close();
      reject(tx.error || new Error('Écriture impossible'));
    };
    tx.onabort = () => {
      idb.close();
      reject(tx.error || new Error('Transaction interrompue'));
    };
  });
}

function tryMirrorToLocalStorage(data: AcaciaDatabase): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const serialized = JSON.stringify(data);
    if (serialized.length <= LOCAL_MIRROR_MAX_CHARS) {
      window.localStorage.setItem(LEGACY_LOCAL_STORAGE_KEY, serialized);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export interface LoadPersistedResult {
  db: AcaciaDatabase | null;
  source: 'idb' | 'localStorage' | 'none';
}

export async function loadPersistedDatabase(): Promise<LoadPersistedResult> {
  try {
    const idbRecord = await readFromIdb();
    if (idbRecord) {
      return { db: mergeWithSeedDatabase(idbRecord), source: 'idb' };
    }
  } catch {
    // Fall back to localStorage below if IndexedDB cannot be opened
  }

  const legacy = readLegacyLocalStorage();
  if (legacy) {
    // One-time transparent migration from localStorage to IndexedDB
    try {
      await writeToIdb(legacy);
    } catch {
      // Keep running with legacy copy if IDB write fails
    }
    return { db: legacy, source: 'localStorage' };
  }

  return { db: null, source: 'none' };
}

export interface SavePersistedResult {
  ok: boolean;
  backend: 'idb' | 'localStorage' | 'none';
  error?: string;
}

export async function savePersistedDatabase(data: AcaciaDatabase): Promise<SavePersistedResult> {
  // Primary: high-capacity IndexedDB (supports large images, ads, projects, etc.)
  try {
    await writeToIdb(data);
    // Optional lightweight mirror for instant first-paint reads when data is compact
    tryMirrorToLocalStorage(data);
    return { ok: true, backend: 'idb' };
  } catch (idbError) {
    // Fallback: localStorage only if IndexedDB is blocked or fails
    try {
      const serialized = JSON.stringify(data);
      window.localStorage.setItem(LEGACY_LOCAL_STORAGE_KEY, serialized);
      return { ok: true, backend: 'localStorage' };
    } catch {
      const isQuota =
        idbError instanceof DOMException && idbError.name === 'QuotaExceededError';
      return {
        ok: false,
        backend: 'none',
        error: isQuota
          ? 'Espace de stockage du navigateur saturé. Réduisez ou supprimez certains médias.'
          : 'Impossible d’enregistrer vos modifications sur ce navigateur (mode privé ou stockage bloqué).',
      };
    }
  }
}

export async function clearAndSaveDatabase(data: AcaciaDatabase): Promise<SavePersistedResult> {
  try {
    window.localStorage.removeItem(LEGACY_LOCAL_STORAGE_KEY);
  } catch {
    // ignore
  }
  return savePersistedDatabase(data);
}
