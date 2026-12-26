import { ChangeEvent, useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  CloudUpload,
  ExternalLink,
  FileJson,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  LogOut,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import { ConnectedDriveAccount, useAcacia } from '../../context/AcaciaContext';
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

function AccountAvatar({ account }: { account: ConnectedDriveAccount }) {
  const safePhoto = sanitizeUrl(account.photoUrl);
  const initials = (account.displayName || account.email || 'G')
    .trim()
    .slice(0, 2)
    .toUpperCase();

  if (safePhoto) {
    return (
      <img
        src={safePhoto}
        alt={account.displayName}
        referrerPolicy="no-referrer"
        className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
      />
    );
  }
  return (
    <div className="w-10 h-10 rounded-full bg-royal-100 text-royal-800 border border-royal-200 flex items-center justify-center text-xs font-bold shrink-0">
      {initials}
    </div>
  );
}

export function AdminGoogleDriveTab() {
  const {
    db,
    driveAccounts,
    activeDriveAccountId,
    selectDriveAccount,
    connectGoogleDrive,
    disconnectDriveAccount,
    disconnectAllDriveAccounts,
    importDatabaseJson,
    showToast,
  } = useAcacia();

  const activeAccount =
    driveAccounts.find((a) => a.id === activeDriveAccountId) || driveAccounts[0] || null;
  const activeToken = activeAccount?.accessToken || null;

  const [folder, setFolder] = useState<DriveFolderInfo | null>(null);
  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [backingUp, setBackingUp] = useState(false);
  const [backingUpAll, setBackingUpAll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileToDelete, setFileToDelete] = useState<DriveFileItem | null>(null);
  const [fileToRestore, setFileToRestore] = useState<DriveFileItem | null>(null);
  const [accountToDisconnect, setAccountToDisconnect] = useState<ConnectedDriveAccount | null>(null);
  const [confirmDisconnectAll, setConfirmDisconnectAll] = useState(false);

  const loadDriveWorkspace = useCallback(
    async (account: ConnectedDriveAccount) => {
      setLoading(true);
      setError(null);
      try {
        const acaciaFolder = await getOrCreateAcaciaFolder(account.accessToken);
        setFolder(acaciaFolder);
        const list = await listDriveFiles(account.accessToken, acaciaFolder.id);
        setFiles(list);
      } catch (err) {
        if (err instanceof DriveAuthError) {
          disconnectDriveAccount(account.id);
          setError(`La session de ${account.email} a expiré. Reconnectez ce compte.`);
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
    [disconnectDriveAccount],
  );

  useEffect(() => {
    if (!activeAccount) {
      setFolder(null);
      setFiles([]);
      return;
    }
    void loadDriveWorkspace(activeAccount);
  }, [activeAccount?.id, activeAccount?.accessToken]);

  const handleConnect = async () => {
    setConnecting(true);
    setError(null);
    try {
      const res = await connectGoogleDrive();
      if (!res.ok) {
        setError(res.error || 'Connexion Google Drive impossible.');
      }
    } finally {
      setConnecting(false);
    }
  };

  const handleBackupNow = async () => {
    if (!activeAccount) return;
    setBackingUp(true);
    setError(null);
    try {
      const targetFolder = folder || (await getOrCreateAcaciaFolder(activeAccount.accessToken));
      if (!folder) setFolder(targetFolder);
      const jsonString = JSON.stringify(db, null, 2);
      await backupSiteJsonToDrive(activeAccount.accessToken, jsonString, targetFolder.id);
      showToast(`Sauvegarde enregistrée sur ${activeAccount.email}.`);
      await loadDriveWorkspace(activeAccount);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        disconnectDriveAccount(activeAccount.id);
        setError(`La session de ${activeAccount.email} a expiré.`);
      } else {
        setError(err instanceof Error ? err.message : 'Échec de la sauvegarde sur Google Drive.');
      }
    } finally {
      setBackingUp(false);
    }
  };

  const handleBackupAllAccounts = async () => {
    if (driveAccounts.length === 0) return;
    setBackingUpAll(true);
    setError(null);
    const jsonString = JSON.stringify(db, null, 2);
    let successCount = 0;
    const failedEmails: string[] = [];

    await Promise.all(
      driveAccounts.map(async (account) => {
        try {
          const targetFolder = await getOrCreateAcaciaFolder(account.accessToken);
          await backupSiteJsonToDrive(account.accessToken, jsonString, targetFolder.id);
          successCount += 1;
        } catch (err) {
          if (err instanceof DriveAuthError) {
            disconnectDriveAccount(account.id);
          }
          failedEmails.push(account.email);
        }
      }),
    );

    if (successCount > 0 && failedEmails.length === 0) {
      showToast(`Sauvegarde enregistrée sur ${successCount} compte(s) Google Drive.`);
    } else if (successCount > 0) {
      showToast(
        `${successCount} sauvegarde(s) réussie(s), échec sur : ${failedEmails.join(', ')}.`,
        'info',
      );
    } else {
      setError(`Échec de la sauvegarde sur : ${failedEmails.join(', ')}.`);
    }

    if (activeAccount && !failedEmails.includes(activeAccount.email)) {
      await loadDriveWorkspace(activeAccount);
    }
    setBackingUpAll(false);
  };

  const handleUploadFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeAccount) return;

    setUploading(true);
    setError(null);
    try {
      const targetFolder = folder || (await getOrCreateAcaciaFolder(activeAccount.accessToken));
      if (!folder) setFolder(targetFolder);
      await uploadFileToDrive(
        activeAccount.accessToken,
        file,
        file.name,
        file.type || 'application/octet-stream',
        targetFolder.id,
      );
      showToast(`« ${file.name} » envoyé sur ${activeAccount.email}.`);
      await loadDriveWorkspace(activeAccount);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        disconnectDriveAccount(activeAccount.id);
        setError(`La session de ${activeAccount.email} a expiré.`);
      } else {
        setError(err instanceof Error ? err.message : 'Échec de l’envoi sur Google Drive.');
      }
    } finally {
      setUploading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!fileToDelete || !activeAccount) return;
    const target = fileToDelete;
    setFileToDelete(null);
    try {
      await deleteDriveFile(activeAccount.accessToken, target.id);
      setFiles((prev) => prev.filter((item) => item.id !== target.id));
      showToast(`« ${target.name} » supprimé de Google Drive.`, 'info');
    } catch (err) {
      if (err instanceof DriveAuthError) {
        disconnectDriveAccount(activeAccount.id);
        setError(`La session de ${activeAccount.email} a expiré.`);
      } else {
        showToast(
          err instanceof Error ? err.message : 'Échec de la suppression sur Google Drive.',
          'error',
        );
      }
    }
  };

  const handleConfirmRestore = async () => {
    if (!fileToRestore || !activeAccount) return;
    const target = fileToRestore;
    setFileToRestore(null);
    try {
      const rawJson = await downloadDriveFileText(activeAccount.accessToken, target.id);
      const res = importDatabaseJson(rawJson);
      if (!res.ok) {
        showToast(res.error || 'Fichier de sauvegarde invalide.', 'error');
      }
    } catch (err) {
      if (err instanceof DriveAuthError) {
        disconnectDriveAccount(activeAccount.id);
        setError(`La session de ${activeAccount.email} a expiré.`);
      } else {
        showToast(
          err instanceof Error ? err.message : 'Impossible de télécharger cette sauvegarde.',
          'error',
        );
      }
    }
  };

  const safeFolderUrl = sanitizeUrl(folder?.webViewLink);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-navy-900">
            Comptes Google Drive
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Connectez ou déconnectez un ou plusieurs comptes Google Drive pour sauvegarder vos données et gérer vos fichiers.
          </p>
        </div>

        <button
          type="button"
          disabled={connecting}
          onClick={() => void handleConnect()}
          className="inline-flex items-center justify-center gap-2.5 min-h-[42px] px-4 text-sm font-medium text-[#1f1f1f] bg-white hover:bg-slate-50 border border-[#747775] rounded-full shadow-xs disabled:opacity-60 shrink-0 transition-colors"
        >
          <GoogleIcon />
          <span>
            {connecting
              ? 'Connexion...'
              : driveAccounts.length === 0
                ? 'Connecter Google Drive'
                : 'Ajouter un compte'}
          </span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <span>{error}</span>
          {activeAccount && (
            <button
              type="button"
              onClick={() => void loadDriveWorkspace(activeAccount)}
              className="text-xs font-semibold underline shrink-0 text-left"
            >
              Réessayer
            </button>
          )}
        </div>
      )}

      {/* Multi-account manager card */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-navy-900">
              Comptes connectés ({driveAccounts.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Chaque compte connecté dispose de son propre dossier dédié <strong>ACACIA WORLD GROUP</strong>.
            </p>
          </div>

          {driveAccounts.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={backingUpAll}
                onClick={() => void handleBackupAllAccounts()}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 text-xs font-semibold text-white bg-acacia-600 hover:bg-acacia-700 disabled:opacity-60 rounded-md transition-colors"
              >
                <CloudUpload className="w-3.5 h-3.5" />
                <span>
                  {backingUpAll ? 'Sauvegarde...' : 'Sauvegarder sur tous'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmDisconnectAll(true)}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded-md transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Tout déconnecter</span>
              </button>
            </div>
          )}
        </div>

        {driveAccounts.length === 0 ? (
          <div className="border border-dashed border-slate-300 rounded-xl p-8 text-center space-y-4 bg-slate-50/60">
            <div className="w-12 h-12 rounded-xl bg-royal-50 border border-royal-100 flex items-center justify-center mx-auto">
              <FolderOpen className="w-6 h-6 text-royal-700" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-navy-900">
                Aucun compte Google Drive connecté
              </p>
              <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                Connectez un ou plusieurs comptes Google Drive pour sauvegarder automatiquement votre site, archiver vos fichiers et restaurer une version à tout moment.
              </p>
            </div>
            <button
              type="button"
              disabled={connecting}
              onClick={() => void handleConnect()}
              className="inline-flex items-center justify-center gap-3 min-h-[44px] px-6 text-sm font-medium text-[#1f1f1f] bg-white hover:bg-slate-50 border border-[#747775] rounded-full shadow-xs disabled:opacity-60 transition-colors"
            >
              <GoogleIcon />
              <span>
                {connecting ? 'Connexion en cours...' : 'Se connecter avec Google'}
              </span>
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {driveAccounts.map((acc) => {
              const isActive = acc.id === activeAccount?.id;
              const quotaPercent =
                acc.quotaLimitBytes && acc.quotaLimitBytes > 0 && typeof acc.quotaUsedBytes === 'number'
                  ? Math.min(100, Math.round((acc.quotaUsedBytes / acc.quotaLimitBytes) * 100))
                  : null;

              return (
                <div
                  key={acc.id}
                  className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                    isActive
                      ? 'border-royal-500 bg-royal-50/40'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <AccountAvatar account={acc} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <p className="text-sm font-bold text-navy-900 truncate">
                          {acc.displayName}
                        </p>
                        {isActive && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-acacia-700 shrink-0">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Actif</span>
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 truncate">{acc.email}</p>
                      {quotaPercent !== null && (
                        <div className="mt-2 space-y-1">
                          <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                quotaPercent > 85 ? 'bg-red-500' : 'bg-royal-600'
                              }`}
                              style={{ width: `${quotaPercent}%` }}
                            />
                          </div>
                          <p className="text-[11px] text-slate-500">
                            {formatDriveBytes(String(acc.quotaUsedBytes))} /{' '}
                            {formatDriveBytes(String(acc.quotaLimitBytes))} utilisés
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                    {!isActive && (
                      <button
                        type="button"
                        onClick={() => selectDriveAccount(acc.id)}
                        className="inline-flex items-center gap-1.5 min-h-[34px] px-3 text-xs font-semibold text-royal-800 bg-white border border-royal-300 hover:bg-royal-50 rounded-md"
                      >
                        <span>Utiliser ce compte</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setAccountToDisconnect(acc)}
                      className="inline-flex items-center gap-1.5 min-h-[34px] px-3 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded-md"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Déconnecter</span>
                    </button>
                  </div>
                </div>
              );
            })}

            <button
              type="button"
              disabled={connecting}
              onClick={() => void handleConnect()}
              className="rounded-xl border border-dashed border-slate-300 hover:border-royal-500 bg-slate-50/70 hover:bg-royal-50/40 p-4 min-h-[112px] flex flex-col items-center justify-center gap-2 text-slate-600 hover:text-royal-800 transition-colors disabled:opacity-60"
            >
              <Plus className="w-5 h-5" />
              <span className="text-xs font-semibold">
                {connecting ? 'Connexion...' : 'Connecter un autre compte Google Drive'}
              </span>
            </button>
          </div>
        )}

        <p className="text-[11px] text-slate-500 leading-relaxed">
          Par sécurité, les autorisations Google Drive restent uniquement en mémoire vive (jamais enregistrées dans le stockage du navigateur) et sont révoquées dès que vous déconnectez un compte ou fermez l’administration.
        </p>
      </div>

      {/* Active account workspace */}
      {activeAccount && activeToken && (
        <>
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">Compte actif</p>
              <p className="text-sm font-bold text-navy-900 truncate">
                {activeAccount.email}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={backingUp}
                onClick={() => void handleBackupNow()}
                className="inline-flex items-center gap-2 min-h-[40px] px-4 text-xs font-semibold text-white bg-royal-600 hover:bg-royal-700 disabled:opacity-60 rounded-md transition-colors"
              >
                <CloudUpload className="w-4 h-4" />
                <span>
                  {backingUp ? 'Sauvegarde...' : 'Sauvegarder sur ce Drive'}
                </span>
              </button>

              <label className="inline-flex items-center gap-2 min-h-[40px] px-4 text-xs font-semibold text-navy-900 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer transition-colors">
                <Upload className="w-4 h-4" />
                <span>{uploading ? 'Envoi...' : 'Importer un fichier'}</span>
                <input
                  type="file"
                  disabled={uploading}
                  onChange={(e) => void handleUploadFile(e)}
                  className="hidden"
                />
              </label>

              {safeFolderUrl && (
                <a
                  href={safeFolderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 text-xs font-semibold text-navy-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-md"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  <span>Ouvrir</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}

              <button
                type="button"
                disabled={loading}
                onClick={() => void loadDriveWorkspace(activeAccount)}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 text-xs font-semibold text-navy-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-md disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Actualiser</span>
              </button>
            </div>
          </div>

          {/* File list */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-navy-900">
                Fichiers de {activeAccount.email} ({files.length})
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
                  Cliquez sur « Sauvegarder sur ce Drive » pour archiver une copie complète du site ou importez vos premiers documents.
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
        </>
      )}

      {/* Confirm disconnect single account */}
      <ConfirmModal
        open={Boolean(accountToDisconnect)}
        title="Déconnecter ce compte Google Drive ?"
        description={
          accountToDisconnect
            ? `Le compte « ${accountToDisconnect.email} » sera déconnecté du site et son accès révoqué. Vos fichiers restent conservés sur Google Drive.`
            : ''
        }
        confirmLabel="Déconnecter"
        danger
        onCancel={() => setAccountToDisconnect(null)}
        onConfirm={() => {
          if (accountToDisconnect) disconnectDriveAccount(accountToDisconnect.id);
          setAccountToDisconnect(null);
        }}
      />

      {/* Confirm disconnect all accounts */}
      <ConfirmModal
        open={confirmDisconnectAll}
        title="Déconnecter tous les comptes Google Drive ?"
        description="Tous les comptes connectés seront retirés de la session active et leurs autorisations révoquées. Vos fichiers restent intactes sur Google Drive."
        confirmLabel="Tout déconnecter"
        danger
        onCancel={() => setConfirmDisconnectAll(false)}
        onConfirm={() => {
          disconnectAllDriveAccounts();
          setConfirmDisconnectAll(false);
        }}
      />

      {/* Confirm delete Drive file */}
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

      {/* Confirm restore backup */}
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
