import { ChangeEvent, useCallback, useEffect, useState } from 'react';
import {
  CloudUpload,
  ExternalLink,
  FileJson,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import { useAcacia } from '../../context/AcaciaContext';
import {
  DriveAuthError,
  DriveFileItem,
  DriveFolderInfo,
  backupSiteJsonToDrive,
  deleteDriveFile,
  downloadDriveFileText,
  formatDriveBytes,
  getOrCreateAcaciaFolder,
  listDriveFiles,
  uploadFileToDrive,
} from '../../utils/googleDrive';
import { sanitizeUrl } from '../../utils/security';
import { ConfirmModal } from '../ConfirmModal';

function formatModifiedDate(iso?: string): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function FileTypeIcon({ mimeType }: { mimeType: string }) {
  if (mimeType.startsWith('image/')) return <ImageIcon className="w-4 h-4 text-royal-600 shrink-0" />;
  if (mimeType.startsWith('video/')) return <Video className="w-4 h-4 text-acacia-600 shrink-0" />;
  if (mimeType === 'application/json') return <FileJson className="w-4 h-4 text-amber-600 shrink-0" />;
  return <FileText className="w-4 h-4 text-slate-500 shrink-0" />;
}

function GoogleIcon() {
  return (
    <svg
      version="1.1"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      className="w-5 h-5 shrink-0"
      aria-hidden="true"
    >
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

export function AdminGoogleDriveTab() {
  const {
    db,
    driveAccessToken,
    connectGoogleDrive,
    clearDriveToken,
    importDatabaseJson,
    showToast,
  } = useAcacia();

  const [folder, setFolder] = useState<DriveFolderInfo | null>(null);
  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [backingUp, setBackingUp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileToDelete, setFileToDelete] = useState<DriveFileItem | null>(null);
  const [fileToRestore, setFileToRestore] = useState<DriveFileItem | null>(null);

  const loadDriveWorkspace = useCallback(
    async (token: string) => {
      setLoading(true);
      setError(null);
      try {
        const acaciaFolder = await getOrCreateAcaciaFolder(token);
        setFolder(acaciaFolder);
        const list = await listDriveFiles(token, acaciaFolder.id);
        setFiles(list);
      } catch (err) {
        if (err instanceof DriveAuthError) {
          clearDriveToken();
          setError(err.message);
        } else {
          setError(
            err instanceof Error
              ? err.message
              : 'Impossible de charger les fichiers Google Drive.',
          );
        }
      } finally {
        setLoading(false);
      }
    },
    [clearDriveToken],
  );

  useEffect(() => {
    if (driveAccessToken) {
      void loadDriveWorkspace(driveAccessToken);
    }
  }, [driveAccessToken, loadDriveWorkspace]);

  const handleConnect = async () => {
    setConnecting(true);
    setError(null);
    try {
      const res = await connectGoogleDrive();
      if (!res.ok) {
        setError(res.error || 'Connexion Google Drive annulée.');
      }
    } finally {
      setConnecting(false);
    }
  };

  const handleBackupNow = async () => {
    if (!driveAccessToken) return;
    setBackingUp(true);
    setError(null);
    try {
      const activeFolder = folder || (await getOrCreateAcaciaFolder(driveAccessToken));
      if (!folder) setFolder(activeFolder);
      await backupSiteJsonToDrive(
        driveAccessToken,
        JSON.stringify(db, null, 2),
        activeFolder.id,
      );
      showToast('Sauvegarde complète envoyée sur Google Drive.');
      await loadDriveWorkspace(driveAccessToken);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        clearDriveToken();
        setError(err.message);
      } else {
        showToast(
          err instanceof Error ? err.message : 'Échec de la sauvegarde sur Google Drive.',
          'error',
        );
      }
    } finally {
      setBackingUp(false);
    }
  };

  const handleUploadFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !driveAccessToken) return;
    setUploading(true);
    setError(null);
    try {
      const activeFolder = folder || (await getOrCreateAcaciaFolder(driveAccessToken));
      if (!folder) setFolder(activeFolder);
      await uploadFileToDrive(
        driveAccessToken,
        file,
        file.name,
        file.type || 'application/octet-stream',
        activeFolder.id,
      );
      showToast(`« ${file.name} » importé dans Google Drive.`);
      await loadDriveWorkspace(driveAccessToken);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        clearDriveToken();
        setError(err.message);
      } else {
        showToast(
          err instanceof Error ? err.message : 'Impossible d’importer ce fichier sur Google Drive.',
          'error',
        );
      }
    } finally {
      setUploading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!fileToDelete || !driveAccessToken) return;
    const target = fileToDelete;
    setFileToDelete(null);
    try {
      await deleteDriveFile(driveAccessToken, target.id);
      setFiles((prev) => prev.filter((f) => f.id !== target.id));
      showToast(`« ${target.name} » supprimé de Google Drive.`, 'info');
    } catch (err) {
      if (err instanceof DriveAuthError) {
        clearDriveToken();
        setError(err.message);
      } else {
        showToast(
          err instanceof Error ? err.message : 'Échec de la suppression sur Google Drive.',
          'error',
        );
      }
    }
  };

  const handleConfirmRestore = async () => {
    if (!fileToRestore || !driveAccessToken) return;
    const target = fileToRestore;
    setFileToRestore(null);
    try {
      const rawJson = await downloadDriveFileText(driveAccessToken, target.id);
      const res = importDatabaseJson(rawJson);
      if (!res.ok) {
        showToast(res.error || 'Fichier de sauvegarde invalide.', 'error');
      }
    } catch (err) {
      if (err instanceof DriveAuthError) {
        clearDriveToken();
        setError(err.message);
      } else {
        showToast(
          err instanceof Error ? err.message : 'Impossible de télécharger cette sauvegarde.',
          'error',
        );
      }
    }
  };

  // Signed-out / token expired connect gate (no fake files ever shown)
  if (!driveAccessToken) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-navy-900">Google Drive</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Connectez votre compte Google Drive pour archiver les sauvegardes et documents d’ACACIA WORLD GROUP.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10 max-w-xl space-y-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-royal-50 border border-royal-100 flex items-center justify-center shrink-0">
              <FolderOpen className="w-6 h-6 text-royal-700" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-navy-900">
                Connecter Google Drive
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Crée automatiquement un dossier dédié <strong>ACACIA WORLD GROUP</strong> dans votre Google Drive pour enregistrer vos sauvegardes du site, importer vos fichiers (photos, PDF, vidéos) et restaurer une version précédente à tout moment.
              </p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-md"
            >
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={connecting}
            onClick={() => void handleConnect()}
            className="inline-flex items-center justify-center gap-3 min-h-[46px] px-6 text-sm font-medium text-[#1f1f1f] bg-white hover:bg-slate-50 border border-[#747775] rounded-full shadow-xs disabled:opacity-60 transition-colors"
          >
            <GoogleIcon />
            <span>
              {connecting ? 'Connexion en cours...' : 'Se connecter avec Google'}
            </span>
          </button>

          <p className="text-xs text-slate-500 leading-relaxed">
            Par sécurité, l’accès est limité uniquement aux fichiers créés ou utilisés par ce site et n’est jamais conservé dans le navigateur après fermeture de la page.
          </p>
        </div>
      </div>
    );
  }

  const safeFolderUrl = sanitizeUrl(folder?.webViewLink);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-navy-900">Google Drive</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Dossier dédié <strong className="font-semibold text-navy-900">ACACIA WORLD GROUP</strong> — sauvegardes et fichiers partagés.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {safeFolderUrl && (
            <a
              href={safeFolderUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 text-xs font-semibold text-navy-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-md"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Ouvrir le dossier</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadDriveWorkspace(driveAccessToken)}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 text-xs font-semibold text-navy-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-md disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualiser</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadDriveWorkspace(driveAccessToken)}
            className="text-xs font-semibold underline shrink-0 text-left"
          >
            Réessayer
          </button>
        </div>
      )}

      {/* Primary actions */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={backingUp}
          onClick={() => void handleBackupNow()}
          className="inline-flex items-center gap-2 min-h-[42px] px-5 text-xs font-semibold text-white bg-royal-600 hover:bg-royal-700 disabled:opacity-60 rounded-md transition-colors"
        >
          <CloudUpload className="w-4 h-4" />
          <span>
            {backingUp ? 'Sauvegarde en cours...' : 'Sauvegarder le site sur Drive'}
          </span>
        </button>

        <label className="inline-flex items-center gap-2 min-h-[42px] px-5 text-xs font-semibold text-navy-900 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer transition-colors">
          <Upload className="w-4 h-4" />
          <span>{uploading ? 'Import en cours...' : 'Importer un fichier sur Drive'}</span>
          <input
            type="file"
            disabled={uploading}
            onChange={(e) => void handleUploadFile(e)}
            className="hidden"
          />
        </label>
      </div>

      {/* File list */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-navy-900">
            Fichiers enregistrés ({files.length})
          </h3>
        </div>

        {loading ? (
          <div className="p-6 space-y-3" aria-busy="true">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="h-12 bg-slate-100 rounded-md animate-pulse" />
            ))}
          </div>
        ) : files.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <FolderOpen className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-navy-900">
              Aucun fichier dans le dossier ACACIA WORLD GROUP
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              Cliquez sur « Sauvegarder le site sur Drive » pour archiver une copie complète du site ou importez vos premiers documents.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {files.map((item) => {
              const safeViewUrl = sanitizeUrl(item.webViewLink);
              const isBackupJson =
                item.mimeType === 'application/json' || item.name.toLowerCase().endsWith('.json');
              return (
                <div
                  key={item.id}
                  className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FileTypeIcon mimeType={item.mimeType} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-navy-900 truncate">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {formatDriveBytes(item.size)} · Modifié le {formatModifiedDate(item.modifiedTime)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {safeViewUrl && (
                      <a
                        href={safeViewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 min-h-[34px] px-3 text-xs font-medium text-navy-900 bg-white border border-slate-300 hover:bg-slate-100 rounded-md"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Ouvrir</span>
                      </a>
                    )}
                    {isBackupJson && (
                      <button
                        type="button"
                        onClick={() => setFileToRestore(item)}
                        className="inline-flex items-center gap-1.5 min-h-[34px] px-3 text-xs font-semibold text-royal-800 bg-royal-50 border border-royal-200 hover:bg-royal-100 rounded-md"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Restaurer</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setFileToDelete(item)}
                      className="inline-flex items-center gap-1.5 min-h-[34px] px-3 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded-md"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Supprimer</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Explicit user confirmation before deleting Drive files */}
      <ConfirmModal
        open={Boolean(fileToDelete)}
        title="Supprimer ce fichier de Google Drive ?"
        description={
          fileToDelete
            ? `Le fichier « ${fileToDelete.name} » sera définitivement supprimé de votre Google Drive. Cette action est irréversible.`
            : ''
        }
        confirmLabel="Supprimer"
        danger
        onCancel={() => setFileToDelete(null)}
        onConfirm={() => void handleConfirmDelete()}
      />

      {/* Explicit user confirmation before restoring a backup */}
      <ConfirmModal
        open={Boolean(fileToRestore)}
        title="Restaurer cette sauvegarde ?"
        description={
          fileToRestore
            ? `Les contenus actuels du site seront remplacés par la sauvegarde « ${fileToRestore.name} » puis synchronisés dans le cloud.`
            : ''
        }
        confirmLabel="Restaurer"
        onCancel={() => setFileToRestore(null)}
        onConfirm={() => void handleConfirmRestore()}
      />
    </div>
  );
}
