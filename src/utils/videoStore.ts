import { VideoSourceType } from '../types/acacia';

const DB_NAME = 'acacia_world_group_media_v1';
const STORE_NAME = 'videos';
const DB_VERSION = 1;

export const MAX_VIDEO_UPLOAD_BYTES = 60 * 1024 * 1024; // 60 MB

function openVideoDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('Stockage local vidéo non disponible sur ce navigateur.'));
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
    req.onerror = () => reject(req.error || new Error('Impossible d’ouvrir le stockage vidéo.'));
  });
}

export async function saveVideoBlob(id: string, file: Blob): Promise<string> {
  const db = await openVideoDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(file, id);
    tx.oncomplete = () => {
      db.close();
      resolve(`idb:${id}`);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('Échec de l’enregistrement de la vidéo.'));
    };
  });
}

export async function getVideoBlob(storageUrl: string): Promise<Blob | null> {
  if (!storageUrl.startsWith('idb:')) return null;
  const key = storageUrl.slice(4);
  try {
    const db = await openVideoDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        db.close();
        resolve(req.result instanceof Blob ? req.result : null);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    return null;
  }
}

export async function deleteVideoBlob(storageUrl: string): Promise<void> {
  if (!storageUrl.startsWith('idb:')) return;
  const key = storageUrl.slice(4);
  try {
    const db = await openVideoDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(key);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // ignore cleanup failure
  }
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

export interface ParsedVideoUrl {
  sourceType: Exclude<VideoSourceType, 'upload'>;
  embedUrl: string;
  thumbnailUrl: string;
}

export function parseExternalVideoUrl(rawUrl: string): ParsedVideoUrl | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();

  // YouTube
  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
    let videoId = parsed.searchParams.get('v') || '';
    if (!videoId) {
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live') {
        videoId = parts[1] || '';
      }
    }
    if (/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      return {
        sourceType: 'youtube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`,
        thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
      };
    }
    return null;
  }

  if (host === 'youtu.be') {
    const videoId = parsed.pathname.split('/').filter(Boolean)[0] || '';
    if (/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      return {
        sourceType: 'youtube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`,
        thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
      };
    }
    return null;
  }

  // Vimeo
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const parts = parsed.pathname.split('/').filter(Boolean);
    const candidate = host === 'player.vimeo.com' && parts[0] === 'video' ? parts[1] : parts[0];
    if (candidate && /^\d{5,15}$/.test(candidate)) {
      return {
        sourceType: 'vimeo',
        embedUrl: `https://player.vimeo.com/video/${candidate}`,
        thumbnailUrl: '',
      };
    }
    return null;
  }

  // Direct http(s) video stream (.mp4, .webm, .mov, etc.)
  return {
    sourceType: 'url',
    embedUrl: parsed.toString(),
    thumbnailUrl: '',
  };
}

export const VIDEO_SOURCE_LABELS: Record<VideoSourceType, string> = {
  youtube: 'YouTube',
  vimeo: 'Vimeo',
  url: 'Lien direct',
  upload: 'Fichier importé',
};
