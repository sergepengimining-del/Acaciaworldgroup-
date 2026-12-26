const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';
const APP_FOLDER_NAME = 'ACACIA WORLD GROUP';
const FOLDER_MIME = 'application/vnd.google-apps.folder';

export class DriveAuthError extends Error {
  constructor(message = 'Session Google Drive expirée. Veuillez vous reconnecter.') {
    super(message);
    this.name = 'DriveAuthError';
  }
}

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export interface DriveFolderInfo {
  id: string;
  name: string;
  webViewLink?: string;
}

async function driveFetch(url: string, token: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(url, { ...init, headers });
  if (response.status === 401 || response.status === 403) {
    if (response.status === 401) {
      throw new DriveAuthError();
    }
    let detail = '';
    try {
      const json = (await response.json()) as { error?: { message?: string } };
      detail = json?.error?.message || '';
    } catch {
      // ignore parse failure
    }
    throw new Error(detail || 'Accès Google Drive refusé pour cette action.');
  }
  if (!response.ok) {
    let detail = '';
    try {
      const json = (await response.json()) as { error?: { message?: string } };
      detail = json?.error?.message || '';
    } catch {
      // ignore parse failure
    }
    throw new Error(detail || `Erreur Google Drive (${response.status}).`);
  }
  return response;
}

export async function getOrCreateAcaciaFolder(token: string): Promise<DriveFolderInfo> {
  const q = encodeURIComponent(
    `name = '${APP_FOLDER_NAME}' and mimeType = '${FOLDER_MIME}' and trashed = false`,
  );
  const searchRes = await driveFetch(
    `${DRIVE_API_BASE}/files?q=${q}&fields=files(id,name,webViewLink)&pageSize=10`,
    token,
  );
  const searchData = (await searchRes.json()) as { files?: DriveFolderInfo[] };
  if (searchData.files && searchData.files.length > 0) {
    return searchData.files[0];
  }

  const createRes = await driveFetch(
    `${DRIVE_API_BASE}/files?fields=id,name,webViewLink`,
    token,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: APP_FOLDER_NAME,
        mimeType: FOLDER_MIME,
      }),
    },
  );
  return (await createRes.json()) as DriveFolderInfo;
}

export async function listDriveFiles(token: string, folderId?: string): Promise<DriveFileItem[]> {
  const queryParts = ['trashed = false', `mimeType != '${FOLDER_MIME}'`];
  if (folderId) {
    queryParts.push(`'${folderId}' in parents`);
  }
  const q = encodeURIComponent(queryParts.join(' and '));
  const res = await driveFetch(
    `${DRIVE_API_BASE}/files?q=${q}&fields=files(id,name,mimeType,size,modifiedTime,webViewLink)&orderBy=modifiedTime desc&pageSize=100`,
    token,
  );
  const data = (await res.json()) as { files?: DriveFileItem[] };
  return Array.isArray(data.files) ? data.files : [];
}

export async function uploadFileToDrive(
  token: string,
  file: Blob,
  fileName: string,
  mimeType: string,
  folderId?: string,
): Promise<DriveFileItem> {
  const metadata: { name: string; parents?: string[] } = { name: fileName };
  if (folderId) metadata.parents = [folderId];

  const form = new FormData();
  form.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json; charset=UTF-8' }),
  );
  form.append('file', new Blob([file], { type: mimeType || 'application/octet-stream' }), fileName);

  const res = await driveFetch(
    `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,mimeType,size,modifiedTime,webViewLink`,
    token,
    {
      method: 'POST',
      body: form,
    },
  );
  return (await res.json()) as DriveFileItem;
}

export async function backupSiteJsonToDrive(
  token: string,
  jsonString: string,
  folderId?: string,
): Promise<DriveFileItem> {
  const stamp = new Date().toISOString().replace('T', '-').slice(0, 16).replace(':', 'h');
  const fileName = `acacia-world-group-sauvegarde-${stamp}.json`;
  const blob = new Blob([jsonString], { type: 'application/json' });
  return uploadFileToDrive(token, blob, fileName, 'application/json', folderId);
}

export async function downloadDriveFileText(token: string, fileId: string): Promise<string> {
  const res = await driveFetch(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?alt=media`,
    token,
  );
  return res.text();
}

export async function deleteDriveFile(token: string, fileId: string): Promise<void> {
  await driveFetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}`, token, {
    method: 'DELETE',
  });
}

export function formatDriveBytes(sizeStr?: string): string {
  const bytes = Number(sizeStr);
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} Go`;
}

export interface DriveAccountProfile {
  email: string;
  displayName: string;
  photoUrl: string;
  quotaUsedBytes?: number;
  quotaLimitBytes?: number;
}

export async function getDriveAccountProfile(token: string): Promise<DriveAccountProfile> {
  const res = await driveFetch(
    `${DRIVE_API_BASE}/about?fields=user(displayName,emailAddress,photoLink),storageQuota(limit,usage)`,
    token,
  );
  const data = (await res.json()) as {
    user?: {
      displayName?: string;
      emailAddress?: string;
      photoLink?: string;
    };
    storageQuota?: {
      limit?: string;
      usage?: string;
    };
  };
  const used = data.storageQuota?.usage ? Number(data.storageQuota.usage) : undefined;
  const limit = data.storageQuota?.limit ? Number(data.storageQuota.limit) : undefined;
  return {
    email: data.user?.emailAddress || '',
    displayName: data.user?.displayName || data.user?.emailAddress || 'Compte Google Drive',
    photoUrl: data.user?.photoLink || '',
    quotaUsedBytes: Number.isFinite(used) ? used : undefined,
    quotaLimitBytes: Number.isFinite(limit) ? limit : undefined,
  };
}

export async function revokeGoogleToken(token: string): Promise<void> {
  if (!token) return;
  try {
    await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
  } catch {
    // Best-effort revocation; local in-memory token is always cleared
  }
}
