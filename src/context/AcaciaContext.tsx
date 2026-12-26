import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import {
  AcaciaDatabase,
  AdBanner,
  ContactInquiry,
  InvestmentOpportunity,
  InvestorInquiry,
  PageRoute,
  PartnerItem,
  ProjectItem,
  ServiceSector,
  SiteContent,
  SiteSettings,
  TemplatePhotos,
  VideoItem,
} from '../types/acacia';
import { SEED_DATABASE } from '../data/seedData';
import { generateId } from '../utils/security';
import { deleteVideoBlob } from '../utils/videoStore';
import {
  clearAndSaveDatabase,
  loadPersistedDatabase,
  mergeWithSeedDatabase,
  readLegacyLocalStorage,
  savePersistedDatabase,
} from '../utils/dbStore';
import {
  auth,
  clearCachedDriveAccessToken,
  connectAdditionalDriveAccount,
  signInWithGoogleWorkspace,
  signOutGoogleWorkspace,
} from '../firebase';
import { getDriveAccountProfile, revokeGoogleToken } from '../utils/googleDrive';
import {
  createContactInquiryCloud,
  createInvestorInquiryCloud,
  deleteAdCloud,
  deleteContactInquiryCloud,
  deleteInvestorInquiryCloud,
  deleteOpportunityCloud,
  deletePartnerCloud,
  deleteProjectCloud,
  deleteVideoCloud,
  incrementAdMetricCloud,
  loadAdminInquiriesCloud,
  loadPublicCloudData,
  saveAdCloud,
  saveContentCloud,
  saveOpportunityCloud,
  savePartnerCloud,
  saveProjectCloud,
  saveServiceCloud,
  saveSettingsCloud,
  saveTemplatePhotosCloud,
  saveVideoCloud,
  updateContactStatusCloud,
  updateInvestorStatusCloud,
  uploadFullDatabaseToCloud,
  verifyIsCloudAdmin,
} from '../utils/cloudSync';
import { trackSiteEvent } from '../utils/analytics';

export interface ConnectedDriveAccount {
  id: string;
  email: string;
  displayName: string;
  photoUrl: string;
  accessToken: string;
  connectedAt: string;
  quotaUsedBytes?: number;
  quotaLimitBytes?: number;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface AcaciaContextValue {
  db: AcaciaDatabase;
  ready: boolean;
  authReady: boolean;
  route: PageRoute;
  navigate: (to: PageRoute) => void;
  adminUser: User | null;
  isAdminAuthenticated: boolean;
  isCloudAdmin: boolean;
  adminPasswordSource: 'env' | 'setup' | 'none';
  refreshAdminPasswordStatus: () => Promise<void>;
  loginWithAdminPassword: (password: string) => Promise<{ ok: boolean; error?: string }>;
  setupAdminPassword: (password: string) => Promise<{ ok: boolean; error?: string }>;
  changeAdminPassword: (
    currentPassword: string,
    newPassword: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  driveAccessToken: string | null;
  driveAccounts: ConnectedDriveAccount[];
  activeDriveAccountId: string | null;
  selectDriveAccount: (id: string) => void;
  disconnectDriveAccount: (id: string) => void;
  disconnectAllDriveAccounts: () => void;
  cloudConnected: boolean;
  hasPendingLocalMigration: boolean;
  isSyncingCloud: boolean;
  loginWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  connectGoogleDrive: () => Promise<{ ok: boolean; error?: string }>;
  clearDriveToken: () => void;
  logoutAdmin: () => Promise<void>;
  syncLocalDataToCloud: () => Promise<{ ok: boolean; error?: string }>;
  toast: ToastMessage | null;
  showToast: (text: string, type?: ToastMessage['type']) => void;
  dismissToast: () => void;
  // Content, settings & template photos
  updateContent: (patch: Partial<SiteContent>) => void;
  updateSettings: (patch: Partial<SiteSettings>) => void;
  updateTemplatePhotos: (patch: Partial<TemplatePhotos>) => void;
  // Services
  updateService: (sectorId: ServiceSector['id'], patch: Partial<ServiceSector>) => void;
  // Projects
  addProject: (project: Omit<ProjectItem, 'id' | 'createdAt'>) => void;
  updateProject: (id: string, patch: Partial<ProjectItem>) => void;
  deleteProject: (id: string) => void;
  // Videos
  addVideo: (video: Omit<VideoItem, 'id' | 'createdAt'>) => void;
  updateVideo: (id: string, patch: Partial<VideoItem>) => void;
  deleteVideo: (id: string) => void;
  // Ads billboard
  addAd: (ad: Omit<AdBanner, 'id' | 'createdAt' | 'order' | 'views' | 'clicks'>) => void;
  updateAd: (id: string, patch: Partial<AdBanner>) => void;
  deleteAd: (id: string) => void;
  moveAd: (id: string, direction: 'up' | 'down') => void;
  recordAdView: (id: string) => void;
  recordAdClick: (id: string) => void;
  // Partners
  addPartner: (partner: Omit<PartnerItem, 'id'>) => void;
  updatePartner: (id: string, patch: Partial<PartnerItem>) => void;
  deletePartner: (id: string) => void;
  // Opportunities
  addOpportunity: (opp: Omit<InvestmentOpportunity, 'id'>) => void;
  updateOpportunity: (id: string, patch: Partial<InvestmentOpportunity>) => void;
  deleteOpportunity: (id: string) => void;
  // Inquiries
  submitContactInquiry: (data: Omit<ContactInquiry, 'id' | 'status' | 'createdAt'>) => void;
  updateContactStatus: (id: string, status: ContactInquiry['status']) => void;
  deleteContactInquiry: (id: string) => void;
  submitInvestorInquiry: (data: Omit<InvestorInquiry, 'id' | 'status' | 'createdAt'>) => void;
  updateInvestorStatus: (id: string, status: InvestorInquiry['status']) => void;
  deleteInvestorInquiry: (id: string) => void;
  // Backup / Reset
  exportDatabaseJson: () => void;
  importDatabaseJson: (raw: string) => { ok: boolean; error?: string };
  resetToSeedData: () => Promise<void>;
}

const VALID_ROUTES: PageRoute[] = [
  '/',
  '/a-propos',
  '/services',
  '/services/btp',
  '/services/mining',
  '/services/telecom',
  '/services/automobile',
  '/projets',
  '/partenaires',
  '/investisseurs',
  '/contact',
  '/admin',
];

function parseHashRoute(): PageRoute {
  if (typeof window === 'undefined') return '/';
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const normalized = raw.startsWith('/') ? raw : `/${raw}`;
  const clean = normalized.split('?')[0].replace(/\/+$/, '') || '/';
  return VALID_ROUTES.includes(clean as PageRoute) ? (clean as PageRoute) : '/';
}

const LOGO_CACHE_KEY = 'acacia_logo_cache_v1';

function readCachedLogoUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(LOGO_CACHE_KEY) || '';
  } catch {
    return '';
  }
}

function writeCachedLogoUrl(url: string): void {
  if (typeof window === 'undefined') return;
  try {
    const trimmed = (url || '').trim();
    if (trimmed) {
      window.localStorage.setItem(LOGO_CACHE_KEY, trimmed);
    } else {
      window.localStorage.removeItem(LOGO_CACHE_KEY);
    }
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

const AcaciaContext = createContext<AcaciaContextValue | null>(null);

export function AcaciaProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<AcaciaDatabase>(() => {
    const initial = readLegacyLocalStorage() || structuredClone(SEED_DATABASE);
    const cachedLogo = readCachedLogoUrl();
    if (cachedLogo && !initial.settings.customLogoUrl) {
      initial.settings.customLogoUrl = cachedLogo;
    }
    return initial;
  });
  const [ready, setReady] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [route, setRoute] = useState<PageRoute>(() => parseHashRoute());
  const [adminUser, setAdminUser] = useState<User | null>(null);
  const [adminSessionToken, setAdminSessionToken] = useState<string | null>(null);
  const [adminPasswordSource, setAdminPasswordSource] = useState<'env' | 'setup' | 'none'>('env');
  const [isCloudAdmin, setIsCloudAdmin] = useState(false);
  const [driveAccounts, setDriveAccounts] = useState<ConnectedDriveAccount[]>([]);
  const [activeDriveAccountId, setActiveDriveAccountId] = useState<string | null>(null);
  const [cloudConnected, setCloudConnected] = useState(false);
  const [hasPendingLocalMigration, setHasPendingLocalMigration] = useState(false);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const isAdminAuthenticated = Boolean(adminSessionToken);
  const activeDriveAccount =
    driveAccounts.find((a) => a.id === activeDriveAccountId) || driveAccounts[0] || null;
  const driveAccessToken = activeDriveAccount?.accessToken || null;

  const hydratedRef = useRef(false);
  const skipNextPersistRef = useRef(false);
  const pendingDebouncedSaveRef = useRef(false);
  const saveModeRef = useRef<'immediate' | 'debounced'>('immediate');
  const saveTimerRef = useRef<number | null>(null);
  const latestDbRef = useRef<AcaciaDatabase>(db);
  const isAdminRef = useRef(false);
  latestDbRef.current = db;
  isAdminRef.current = isCloudAdmin;

  const showToast = useCallback((text: string, type: ToastMessage['type'] = 'success') => {
    setToast({ id: generateId('toast'), type, text });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const handleCloudWriteError = useCallback(
    (err: unknown, fallbackText = 'Erreur de synchronisation avec la base cloud.') => {
      const message = err instanceof Error ? err.message : '';
      if (message.includes('Quota exceeded')) {
        showToast(
          'Quota quotidien de la base cloud atteint. Réessayez demain ou mettez à niveau votre forfait.',
          'error',
        );
        return;
      }
      if (message.includes('Missing or insufficient permissions') || message.includes('permission')) {
        showToast(
          'Accès cloud refusé. Reconnectez-vous avec votre compte administrateur autorisé.',
          'error',
        );
        return;
      }
      showToast(fallbackText, 'error');
    },
    [showToast],
  );

  const commitLocalCache = useCallback(
    async (snapshot: AcaciaDatabase) => {
      const result = await savePersistedDatabase(snapshot);
      if (!result.ok) {
        showToast(
          result.error ||
            'Impossible d’enregistrer la copie locale sur ce navigateur.',
          'error',
        );
      }
    },
    [showToast],
  );

  const flushPendingSave = useCallback(() => {
    if (!hydratedRef.current) return;
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (pendingDebouncedSaveRef.current) {
      pendingDebouncedSaveRef.current = false;
      void commitLocalCache(latestDbRef.current);
    }
  }, [commitLocalCache]);

  // 1. Hydrate local IndexedDB first, then merge Firestore public cloud data if available.
  // If Firestore is empty and local browser data exists, keep local data and flag pending cloud migration!
  useEffect(() => {
    let active = true;
    async function hydrate() {
      const [{ db: localDb, source }, cloud] = await Promise.all([
        loadPersistedDatabase(),
        loadPublicCloudData(),
      ]);
      if (!active) return;

      let nextDb: AcaciaDatabase;

      if (cloud.hasCloudData) {
        setCloudConnected(true);
        setHasPendingLocalMigration(false);
        const mergedServices =
          cloud.services && cloud.services.length > 0
            ? SEED_DATABASE.services.map(
                (seedSvc) => cloud.services?.find((c) => c.id === seedSvc.id) || seedSvc,
              )
            : localDb?.services || structuredClone(SEED_DATABASE.services);

        nextDb = mergeWithSeedDatabase({
          version: 1,
          content: {
            ...SEED_DATABASE.content,
            ...(localDb?.content || {}),
            ...(cloud.content || {}),
          },
          settings: {
            ...SEED_DATABASE.settings,
            ...(localDb?.settings || {}),
            ...(cloud.settings || {}),
          },
          templatePhotos: {
            ...SEED_DATABASE.templatePhotos,
            ...(localDb?.templatePhotos || {}),
            ...(cloud.templatePhotos || {}),
          },
          services: mergedServices,
          projects: cloud.projects ?? localDb?.projects ?? structuredClone(SEED_DATABASE.projects),
          videos: cloud.videos ?? localDb?.videos ?? [],
          ads: cloud.ads ?? localDb?.ads ?? [],
          partners: cloud.partners ?? localDb?.partners ?? structuredClone(SEED_DATABASE.partners),
          opportunities:
            cloud.opportunities ??
            localDb?.opportunities ??
            structuredClone(SEED_DATABASE.opportunities),
          contactInquiries: localDb?.contactInquiries || [],
          investorInquiries: localDb?.investorInquiries || [],
        });
      } else {
        setCloudConnected(false);
        nextDb = localDb || structuredClone(SEED_DATABASE);
        if (source !== 'none' && localDb) {
          setHasPendingLocalMigration(true);
        }
      }

      hydratedRef.current = true;
      skipNextPersistRef.current = !cloud.hasCloudData;
      saveModeRef.current = 'immediate';
      setDb(nextDb);
      if (cloud.hasCloudData || nextDb.settings.customLogoUrl) {
        writeCachedLogoUrl(nextDb.settings.customLogoUrl || '');
      }
      setReady(true);

      if (cloud.hasCloudData) {
        void commitLocalCache(nextDb);
      }
    }
    void hydrate();
    return () => {
      active = false;
    };
  }, [commitLocalCache]);

  // 2. Subscribe to Firebase Auth state (Google Login) and load private admin inquiries when authorized
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAdminUser(user);
      if (!user) {
        clearCachedDriveAccessToken();
        setIsCloudAdmin(false);
        setAuthReady(true);
        return;
      }
      const allowed = await verifyIsCloudAdmin(user);
      setIsCloudAdmin(allowed);
      setAuthReady(true);

      if (allowed) {
        try {
          const { contactInquiries, investorInquiries } = await loadAdminInquiriesCloud();
          setDb((prev) => {
            // Keep any unsynced local inquiries so nothing created offline is lost before migration
            const cloudContactIds = new Set(contactInquiries.map((c) => c.id));
            const cloudInvestorIds = new Set(investorInquiries.map((i) => i.id));
            const mergedContacts = [
              ...contactInquiries,
              ...prev.contactInquiries.filter((c) => !cloudContactIds.has(c.id)),
            ].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
            const mergedInvestors = [
              ...investorInquiries,
              ...prev.investorInquiries.filter((i) => !cloudInvestorIds.has(i.id)),
            ].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

            const localOnlyCount =
              mergedContacts.length -
              contactInquiries.length +
              (mergedInvestors.length - investorInquiries.length);
            if (localOnlyCount > 0) {
              setHasPendingLocalMigration(true);
            }

            return {
              ...prev,
              contactInquiries: mergedContacts,
              investorInquiries: mergedInvestors,
            };
          });
        } catch (err) {
          console.warn('Unable to load admin inquiries from cloud:', err);
        }
      }
    });
    return unsubscribe;
  }, []);

  // 3. Persist local cache to IndexedDB whenever state updates after hydration
  useEffect(() => {
    if (!ready || !hydratedRef.current) return;
    if (skipNextPersistRef.current) {
      skipNextPersistRef.current = false;
      return;
    }

    if (saveModeRef.current === 'debounced') {
      saveModeRef.current = 'immediate';
      pendingDebouncedSaveRef.current = true;
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = window.setTimeout(() => {
        saveTimerRef.current = null;
        if (pendingDebouncedSaveRef.current) {
          pendingDebouncedSaveRef.current = false;
          void commitLocalCache(latestDbRef.current);
        }
      }, 1200);
      return;
    }

    pendingDebouncedSaveRef.current = false;
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    void commitLocalCache(db);
  }, [db, ready, commitLocalCache]);

  // Flush any pending debounced write on tab close/background
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushPendingSave();
      }
    };
    window.addEventListener('pagehide', flushPendingSave);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', flushPendingSave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [flushPendingSave]);

  // Hash routing listener
  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Auto-dismiss toast (keep errors visible longer)
  useEffect(() => {
    if (!toast) return;
    const delay = toast.type === 'error' ? 8000 : 4200;
    const timer = window.setTimeout(() => setToast(null), delay);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const navigate = useCallback((to: PageRoute) => {
    if (window.location.hash !== `#${to}`) {
      window.location.hash = to;
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setRoute(to);
  }, []);

  const refreshAdminPasswordStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/status');
      const data = (await res.json().catch(() => ({}))) as {
        source?: 'env' | 'setup' | 'none';
      };
      if (res.ok && (data.source === 'env' || data.source === 'setup' || data.source === 'none')) {
        setAdminPasswordSource(data.source);
      }
    } catch {
      // Keep last known source when offline
    }
  }, []);

  const setupAdminPassword = useCallback(
    async (password: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await fetch('/api/admin/setup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          token?: string;
          source?: 'env' | 'setup';
          error?: string;
        };
        if (!res.ok || !data.token) {
          return {
            ok: false,
            error: data.error || 'Impossible de configurer le mot de passe.',
          };
        }
        setAdminPasswordSource(data.source || 'setup');
        setAdminSessionToken(data.token);
        showToast('Mot de passe administrateur enregistré. Bienvenue.');
        return { ok: true };
      } catch {
        return {
          ok: false,
          error: 'Serveur d’authentification inaccessible. Vérifiez votre connexion.',
        };
      }
    },
    [showToast],
  );

  const loginWithAdminPassword = useCallback(
    async (password: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await fetch('/api/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          token?: string;
          source?: 'env' | 'setup';
          needsSetup?: boolean;
          error?: string;
        };
        if (data.needsSetup) {
          setAdminPasswordSource('none');
          return {
            ok: false,
            error: data.error || 'Veuillez d’abord créer un mot de passe administrateur.',
          };
        }
        if (!res.ok || !data.token) {
          return {
            ok: false,
            error: data.error || 'Mot de passe administrateur incorrect.',
          };
        }
        if (data.source) setAdminPasswordSource(data.source);
        setAdminSessionToken(data.token);
        showToast('Connexion administrateur réussie.');
        return { ok: true };
      } catch {
        return {
          ok: false,
          error: 'Serveur d’authentification inaccessible. Vérifiez votre connexion.',
        };
      }
    },
    [showToast],
  );

  const changeAdminPassword = useCallback(
    async (
      currentPassword: string,
      newPassword: string,
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!adminSessionToken) {
        return { ok: false, error: 'Session administrateur expirée.' };
      }
      try {
        const res = await fetch('/api/admin/change-password', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminSessionToken}`,
          },
          body: JSON.stringify({ currentPassword, newPassword }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
        };
        if (!res.ok) {
          return {
            ok: false,
            error: data.error || 'Impossible de modifier le mot de passe.',
          };
        }
        showToast('Mot de passe administrateur mis à jour.');
        return { ok: true };
      } catch {
        return {
          ok: false,
          error: 'Serveur d’authentification inaccessible.',
        };
      }
    },
    [adminSessionToken, showToast],
  );

  const upsertDriveAccount = useCallback(
    async (
      accessToken: string,
      fallback: { email: string; displayName: string; photoUrl: string },
    ): Promise<ConnectedDriveAccount> => {
      let profile = fallback;
      let quotaUsedBytes: number | undefined;
      let quotaLimitBytes: number | undefined;
      try {
        const fetched = await getDriveAccountProfile(accessToken);
        profile = {
          email: fetched.email || fallback.email,
          displayName: fetched.displayName || fallback.displayName,
          photoUrl: fetched.photoUrl || fallback.photoUrl,
        };
        quotaUsedBytes = fetched.quotaUsedBytes;
        quotaLimitBytes = fetched.quotaLimitBytes;
      } catch {
        // Proceed with Firebase auth profile metadata if quota lookup fails
      }

      const id = (profile.email || `drive-${Date.now().toString(36)}`).toLowerCase();
      const account: ConnectedDriveAccount = {
        id,
        email: profile.email || fallback.email || 'Compte Google Drive',
        displayName: profile.displayName || profile.email || 'Compte Google Drive',
        photoUrl: profile.photoUrl || '',
        accessToken,
        connectedAt: new Date().toISOString(),
        quotaUsedBytes,
        quotaLimitBytes,
      };

      setDriveAccounts((prev) => {
        const idx = prev.findIndex((item) => item.id === account.id);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = account;
          return updated;
        }
        return [...prev, account];
      });
      setActiveDriveAccountId(account.id);
      return account;
    },
    [],
  );

  const selectDriveAccount = useCallback((id: string) => {
    setActiveDriveAccountId(id);
  }, []);

  const disconnectDriveAccount = useCallback(
    (id: string) => {
      setDriveAccounts((prev) => {
        const target = prev.find((a) => a.id === id);
        if (target) {
          void revokeGoogleToken(target.accessToken);
        }
        const remaining = prev.filter((a) => a.id !== id);
        setActiveDriveAccountId((currentActive) =>
          currentActive === id ? remaining[0]?.id || null : currentActive,
        );
        return remaining;
      });
      clearCachedDriveAccessToken();
      showToast('Compte Google Drive déconnecté.', 'info');
    },
    [showToast],
  );

  const disconnectAllDriveAccounts = useCallback(() => {
    setDriveAccounts((prev) => {
      for (const acc of prev) {
        void revokeGoogleToken(acc.accessToken);
      }
      return [];
    });
    setActiveDriveAccountId(null);
    clearCachedDriveAccessToken();
    showToast('Tous les comptes Google Drive ont été déconnectés.', 'info');
  }, [showToast]);

  const loginWithGoogle = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    try {
      const { user, accessToken } = await signInWithGoogleWorkspace();
      const allowed = await verifyIsCloudAdmin(user);
      if (!allowed) {
        clearCachedDriveAccessToken();
        setAdminUser(user);
        setIsCloudAdmin(false);
        return {
          ok: false,
          error: `Le compte ${user.email || ''} n’est pas autorisé pour la synchronisation cloud.`,
        };
      }
      setAdminUser(user);
      setIsCloudAdmin(true);
      if (accessToken) {
        void upsertDriveAccount(accessToken, {
          email: user.email || '',
          displayName: user.displayName || user.email || 'Compte Google Drive',
          photoUrl: user.photoURL || '',
        });
      }
      showToast('Synchronisation cloud connectée.');
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        return { ok: false, error: 'Fenêtre de connexion fermée avant la validation.' };
      }
      if (msg.includes('popup-blocked')) {
        return {
          ok: false,
          error: 'Le navigateur a bloqué la fenêtre Google. Autorisez les pop-ups puis réessayez.',
        };
      }
      return { ok: false, error: 'Impossible de connecter le cloud pour le moment.' };
    }
  }, [showToast, upsertDriveAccount]);

  const connectGoogleDrive = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    try {
      const result = await connectAdditionalDriveAccount();
      if (!result.accessToken) {
        return {
          ok: false,
          error: 'Autorisation Google Drive non obtenue. Réessayez et cochez l’accès demandé.',
        };
      }
      const account = await upsertDriveAccount(result.accessToken, {
        email: result.email,
        displayName: result.displayName,
        photoUrl: result.photoUrl,
      });
      showToast(`Google Drive connecté (${account.email}).`);
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        return { ok: false, error: 'Connexion annulée avant la validation.' };
      }
      if (msg.includes('popup-blocked')) {
        return {
          ok: false,
          error: 'Le navigateur a bloqué la fenêtre Google. Autorisez les pop-ups puis réessayez.',
        };
      }
      return { ok: false, error: 'Impossible de connecter ce compte Google Drive pour le moment.' };
    }
  }, [showToast, upsertDriveAccount]);

  const clearDriveToken = useCallback(() => {
    if (activeDriveAccountId) {
      disconnectDriveAccount(activeDriveAccountId);
    } else {
      clearCachedDriveAccessToken();
    }
  }, [activeDriveAccountId, disconnectDriveAccount]);

  const logoutAdmin = useCallback(async () => {
    const token = adminSessionToken;
    setAdminSessionToken(null);
    if (token) {
      void fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    setDriveAccounts((prev) => {
      for (const acc of prev) {
        void revokeGoogleToken(acc.accessToken);
      }
      return [];
    });
    setActiveDriveAccountId(null);
    try {
      await signOutGoogleWorkspace();
    } catch {
      clearCachedDriveAccessToken();
    }
    setIsCloudAdmin(false);
    setAdminUser(null);
    showToast('Vous êtes déconnecté de l’espace administrateur.', 'info');
  }, [adminSessionToken, showToast]);

  const syncLocalDataToCloud = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    if (!isAdminRef.current) {
      return { ok: false, error: 'Connectez-vous en tant qu’administrateur pour synchroniser.' };
    }
    setIsSyncingCloud(true);
    try {
      const summary = await uploadFullDatabaseToCloud(latestDbRef.current);
      setCloudConnected(true);
      setHasPendingLocalMigration(false);
      if (summary.skippedLocalVideos > 0) {
        showToast(
          `${summary.totalDocs} éléments enregistrés dans le cloud (${summary.skippedLocalVideos} vidéo(s) importée(s) localement restent sur cet appareil ; utilisez un lien YouTube/Vimeo pour les partager partout).`,
          'info',
        );
      } else {
        showToast(`Toutes vos données (${summary.totalDocs} éléments) sont sauvegardées dans le cloud.`);
      }
      return { ok: true };
    } catch (err) {
      handleCloudWriteError(err, 'Échec du transfert vers la base cloud.');
      return { ok: false, error: 'Échec de la synchronisation cloud.' };
    } finally {
      setIsSyncingCloud(false);
    }
  }, [handleCloudWriteError, showToast]);

  const runAdminCloudWrite = useCallback(
    (task: () => Promise<void>, errorMessage?: string) => {
      if (!isAdminRef.current) return;
      void task()
        .then(() => {
          setCloudConnected(true);
        })
        .catch((err) => {
          handleCloudWriteError(err, errorMessage);
        });
    },
    [handleCloudWriteError],
  );

  const updateContent = useCallback(
    (patch: Partial<SiteContent>) => {
      const next = { ...latestDbRef.current.content, ...patch };
      setDb((prev) => ({ ...prev, content: { ...prev.content, ...patch } }));
      runAdminCloudWrite(() => saveContentCloud(next), 'Textes enregistrés localement, échec cloud.');
      showToast('Contenus du site enregistrés.');
    },
    [runAdminCloudWrite, showToast],
  );

  const updateSettings = useCallback(
    (patch: Partial<SiteSettings>) => {
      const next = { ...latestDbRef.current.settings, ...patch };
      if ('customLogoUrl' in patch) {
        writeCachedLogoUrl(next.customLogoUrl || '');
      }
      setDb((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
      runAdminCloudWrite(
        () => saveSettingsCloud(next),
        'Paramètres enregistrés localement, échec cloud.',
      );
      showToast('Paramètres mis à jour.');
    },
    [runAdminCloudWrite, showToast],
  );

  const updateTemplatePhotos = useCallback(
    (patch: Partial<TemplatePhotos>) => {
      const next = { ...latestDbRef.current.templatePhotos, ...patch };
      setDb((prev) => ({
        ...prev,
        templatePhotos: { ...prev.templatePhotos, ...patch },
      }));
      runAdminCloudWrite(
        () => saveTemplatePhotosCloud(next),
        'Photos enregistrées localement, échec cloud.',
      );
      showToast('Photos du template mises à jour.');
    },
    [runAdminCloudWrite, showToast],
  );

  const updateService = useCallback(
    (sectorId: ServiceSector['id'], patch: Partial<ServiceSector>) => {
      const current = latestDbRef.current.services.find((s) => s.id === sectorId);
      setDb((prev) => ({
        ...prev,
        services: prev.services.map((s) => (s.id === sectorId ? { ...s, ...patch } : s)),
      }));
      if (current) {
        runAdminCloudWrite(
          () => saveServiceCloud({ ...current, ...patch }),
          'Service enregistré localement, échec cloud.',
        );
      }
      showToast('Service mis à jour.');
    },
    [runAdminCloudWrite, showToast],
  );

  const addProject = useCallback(
    (project: Omit<ProjectItem, 'id' | 'createdAt'>) => {
      const newItem: ProjectItem = {
        ...project,
        id: generateId('prj'),
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({ ...prev, projects: [newItem, ...prev.projects] }));
      runAdminCloudWrite(
        () => saveProjectCloud(newItem),
        'Projet ajouté localement, échec cloud.',
      );
      showToast('Projet ajouté avec succès.');
    },
    [runAdminCloudWrite, showToast],
  );

  const updateProject = useCallback(
    (id: string, patch: Partial<ProjectItem>) => {
      const current = latestDbRef.current.projects.find((p) => p.id === id);
      setDb((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      }));
      if (current) {
        runAdminCloudWrite(
          () => saveProjectCloud({ ...current, ...patch }),
          'Projet modifié localement, échec cloud.',
        );
      }
      showToast('Projet mis à jour.');
    },
    [runAdminCloudWrite, showToast],
  );

  const deleteProject = useCallback(
    (id: string) => {
      setDb((prev) => ({
        ...prev,
        projects: prev.projects.filter((p) => p.id !== id),
      }));
      runAdminCloudWrite(() => deleteProjectCloud(id), 'Suppression cloud impossible.');
      showToast('Projet supprimé.', 'info');
    },
    [runAdminCloudWrite, showToast],
  );

  const addVideo = useCallback(
    (video: Omit<VideoItem, 'id' | 'createdAt'>) => {
      const newItem: VideoItem = {
        ...video,
        id: generateId('vid'),
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({ ...prev, videos: [newItem, ...prev.videos] }));
      runAdminCloudWrite(() => saveVideoCloud(newItem), 'Vidéo enregistrée localement, échec cloud.');
      showToast(
        video.sourceType === 'upload'
          ? 'Vidéo enregistrée sur cet appareil. Pour qu’elle soit visible sur tous les appareils, utilisez un lien YouTube ou Vimeo.'
          : 'Vidéo ajoutée avec succès.',
        video.sourceType === 'upload' ? 'info' : 'success',
      );
    },
    [runAdminCloudWrite, showToast],
  );

  const updateVideo = useCallback(
    (id: string, patch: Partial<VideoItem>) => {
      const current = latestDbRef.current.videos.find((v) => v.id === id);
      setDb((prev) => ({
        ...prev,
        videos: prev.videos.map((v) => (v.id === id ? { ...v, ...patch } : v)),
      }));
      if (current) {
        runAdminCloudWrite(
          () => saveVideoCloud({ ...current, ...patch }),
          'Vidéo modifiée localement, échec cloud.',
        );
      }
      showToast('Vidéo mise à jour.');
    },
    [runAdminCloudWrite, showToast],
  );

  const deleteVideo = useCallback(
    (id: string) => {
      const target = latestDbRef.current.videos.find((v) => v.id === id);
      if (target?.sourceType === 'upload' && target.url.startsWith('idb:')) {
        void deleteVideoBlob(target.url);
      }
      setDb((prev) => ({
        ...prev,
        videos: prev.videos.filter((v) => v.id !== id),
      }));
      runAdminCloudWrite(() => deleteVideoCloud(id), 'Suppression cloud impossible.');
      showToast('Vidéo supprimée.', 'info');
    },
    [runAdminCloudWrite, showToast],
  );

  const addAd = useCallback(
    (ad: Omit<AdBanner, 'id' | 'createdAt' | 'order' | 'views' | 'clicks'>) => {
      const maxOrder = latestDbRef.current.ads.reduce((max, item) => Math.max(max, item.order), -1);
      const newItem: AdBanner = {
        ...ad,
        id: generateId('ad'),
        order: maxOrder + 1,
        views: 0,
        clicks: 0,
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({ ...prev, ads: [...prev.ads, newItem] }));
      runAdminCloudWrite(() => saveAdCloud(newItem), 'Publicité enregistrée localement, échec cloud.');
      showToast('Publicité ajoutée à la régie.');
    },
    [runAdminCloudWrite, showToast],
  );

  const updateAd = useCallback(
    (id: string, patch: Partial<AdBanner>) => {
      const current = latestDbRef.current.ads.find((a) => a.id === id);
      setDb((prev) => ({
        ...prev,
        ads: prev.ads.map((a) => (a.id === id ? { ...a, ...patch } : a)),
      }));
      if (current) {
        runAdminCloudWrite(
          () => saveAdCloud({ ...current, ...patch }),
          'Publicité modifiée localement, échec cloud.',
        );
      }
      showToast('Publicité mise à jour.');
    },
    [runAdminCloudWrite, showToast],
  );

  const deleteAd = useCallback(
    (id: string) => {
      const remaining = latestDbRef.current.ads
        .filter((a) => a.id !== id)
        .sort((a, b) => a.order - b.order)
        .map((a, idx) => ({ ...a, order: idx }));
      setDb((prev) => ({ ...prev, ads: remaining }));
      runAdminCloudWrite(async () => {
        await deleteAdCloud(id);
        await Promise.all(remaining.map((item) => saveAdCloud(item)));
      }, 'Suppression cloud impossible.');
      showToast('Publicité supprimée.', 'info');
    },
    [runAdminCloudWrite, showToast],
  );

  const moveAd = useCallback(
    (id: string, direction: 'up' | 'down') => {
      const sorted = [...latestDbRef.current.ads].sort((a, b) => a.order - b.order);
      const index = sorted.findIndex((a) => a.id === id);
      if (index === -1) return;
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= sorted.length) return;
      const temp = sorted[index];
      sorted[index] = sorted[targetIndex];
      sorted[targetIndex] = temp;
      const reordered = sorted.map((item, idx) => ({ ...item, order: idx }));
      setDb((prev) => ({ ...prev, ads: reordered }));
      runAdminCloudWrite(async () => {
        await Promise.all([
          saveAdCloud(reordered[index]),
          saveAdCloud(reordered[targetIndex]),
        ]);
      });
    },
    [runAdminCloudWrite],
  );

  const recordAdView = useCallback((id: string) => {
    saveModeRef.current = 'debounced';
    setDb((prev) => ({
      ...prev,
      ads: prev.ads.map((a) => (a.id === id ? { ...a, views: (a.views || 0) + 1 } : a)),
    }));
    void incrementAdMetricCloud(id, 'views');
  }, []);

  const recordAdClick = useCallback((id: string) => {
    const ad = latestDbRef.current.ads.find((a) => a.id === id);
    setDb((prev) => ({
      ...prev,
      ads: prev.ads.map((a) => (a.id === id ? { ...a, clicks: (a.clicks || 0) + 1 } : a)),
    }));
    void incrementAdMetricCloud(id, 'clicks');
    if (ad) {
      trackSiteEvent({
        type: 'ad_click',
        category: 'ad',
        page: '/',
        label: ad.companyName,
        target: ad.targetUrl,
      });
    }
  }, []);

  const addPartner = useCallback(
    (partner: Omit<PartnerItem, 'id'>) => {
      const newItem: PartnerItem = { ...partner, id: generateId('prt') };
      setDb((prev) => ({ ...prev, partners: [newItem, ...prev.partners] }));
      runAdminCloudWrite(() => savePartnerCloud(newItem), 'Partenaire enregistré localement.');
      showToast('Partenaire ajouté.');
    },
    [runAdminCloudWrite, showToast],
  );

  const updatePartner = useCallback(
    (id: string, patch: Partial<PartnerItem>) => {
      const current = latestDbRef.current.partners.find((p) => p.id === id);
      setDb((prev) => ({
        ...prev,
        partners: prev.partners.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      }));
      if (current) {
        runAdminCloudWrite(() => savePartnerCloud({ ...current, ...patch }));
      }
      showToast('Partenaire mis à jour.');
    },
    [runAdminCloudWrite, showToast],
  );

  const deletePartner = useCallback(
    (id: string) => {
      setDb((prev) => ({
        ...prev,
        partners: prev.partners.filter((p) => p.id !== id),
      }));
      runAdminCloudWrite(() => deletePartnerCloud(id));
      showToast('Partenaire supprimé.', 'info');
    },
    [runAdminCloudWrite, showToast],
  );

  const addOpportunity = useCallback(
    (opp: Omit<InvestmentOpportunity, 'id'>) => {
      const newItem: InvestmentOpportunity = { ...opp, id: generateId('opp') };
      setDb((prev) => ({ ...prev, opportunities: [newItem, ...prev.opportunities] }));
      runAdminCloudWrite(() => saveOpportunityCloud(newItem));
      showToast('Opportunité d’investissement ajoutée.');
    },
    [runAdminCloudWrite, showToast],
  );

  const updateOpportunity = useCallback(
    (id: string, patch: Partial<InvestmentOpportunity>) => {
      const current = latestDbRef.current.opportunities.find((o) => o.id === id);
      setDb((prev) => ({
        ...prev,
        opportunities: prev.opportunities.map((o) => (o.id === id ? { ...o, ...patch } : o)),
      }));
      if (current) {
        runAdminCloudWrite(() => saveOpportunityCloud({ ...current, ...patch }));
      }
      showToast('Opportunité mise à jour.');
    },
    [runAdminCloudWrite, showToast],
  );

  const deleteOpportunity = useCallback(
    (id: string) => {
      setDb((prev) => ({
        ...prev,
        opportunities: prev.opportunities.filter((o) => o.id !== id),
      }));
      runAdminCloudWrite(() => deleteOpportunityCloud(id));
      showToast('Opportunité supprimée.', 'info');
    },
    [runAdminCloudWrite, showToast],
  );

  const submitContactInquiry = useCallback(
    (data: Omit<ContactInquiry, 'id' | 'status' | 'createdAt'>) => {
      const item: ContactInquiry = {
        ...data,
        id: generateId('cnt'),
        status: 'nouveau',
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({ ...prev, contactInquiries: [item, ...prev.contactInquiries] }));
      void createContactInquiryCloud(item).catch((err) => {
        console.warn('Contact cloud write warning:', err);
      });
      trackSiteEvent({
        type: 'contact_submit',
        category: 'form',
        page: '/contact',
        label: `Contact : ${data.subject || data.sector}`,
      });
      showToast('Votre message a bien été enregistré. Notre équipe vous répondra rapidement.');
    },
    [showToast],
  );

  const updateContactStatus = useCallback(
    (id: string, status: ContactInquiry['status']) => {
      setDb((prev) => ({
        ...prev,
        contactInquiries: prev.contactInquiries.map((c) =>
          c.id === id ? { ...c, status } : c,
        ),
      }));
      runAdminCloudWrite(() => updateContactStatusCloud(id, status));
      showToast('Statut de la demande mis à jour.');
    },
    [runAdminCloudWrite, showToast],
  );

  const deleteContactInquiry = useCallback(
    (id: string) => {
      setDb((prev) => ({
        ...prev,
        contactInquiries: prev.contactInquiries.filter((c) => c.id !== id),
      }));
      runAdminCloudWrite(() => deleteContactInquiryCloud(id));
      showToast('Demande supprimée.', 'info');
    },
    [runAdminCloudWrite, showToast],
  );

  const submitInvestorInquiry = useCallback(
    (data: Omit<InvestorInquiry, 'id' | 'status' | 'createdAt'>) => {
      const item: InvestorInquiry = {
        ...data,
        id: generateId('inv'),
        status: 'nouveau',
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({ ...prev, investorInquiries: [item, ...prev.investorInquiries] }));
      void createInvestorInquiryCloud(item).catch((err) => {
        console.warn('Investor cloud write warning:', err);
      });
      trackSiteEvent({
        type: 'investor_submit',
        category: 'form',
        page: '/investisseurs',
        label: `Dossier ${data.formType === 'investisseur' ? 'investisseur' : 'partenariat'}`,
      });
      showToast('Votre demande a été transmise à la direction des investissements.');
    },
    [showToast],
  );

  const updateInvestorStatus = useCallback(
    (id: string, status: InvestorInquiry['status']) => {
      setDb((prev) => ({
        ...prev,
        investorInquiries: prev.investorInquiries.map((i) =>
          i.id === id ? { ...i, status } : i,
        ),
      }));
      runAdminCloudWrite(() => updateInvestorStatusCloud(id, status));
      showToast('Statut du dossier investisseur mis à jour.');
    },
    [runAdminCloudWrite, showToast],
  );

  const deleteInvestorInquiry = useCallback(
    (id: string) => {
      setDb((prev) => ({
        ...prev,
        investorInquiries: prev.investorInquiries.filter((i) => i.id !== id),
      }));
      runAdminCloudWrite(() => deleteInvestorInquiryCloud(id));
      showToast('Dossier investisseur supprimé.', 'info');
    },
    [runAdminCloudWrite, showToast],
  );

  const exportDatabaseJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `acacia-world-group-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Sauvegarde JSON exportée.');
  }, [db, showToast]);

  const importDatabaseJson = useCallback(
    (raw: string) => {
      try {
        const parsed = JSON.parse(raw) as Partial<AcaciaDatabase>;
        if (!parsed || typeof parsed !== 'object' || !parsed.content || !Array.isArray(parsed.projects)) {
          return { ok: false, error: 'Format de sauvegarde invalide.' };
        }
        const merged = mergeWithSeedDatabase(parsed);
        const next: AcaciaDatabase = {
          ...merged,
          videos: Array.isArray(parsed.videos) ? parsed.videos : latestDbRef.current.videos,
          ads: Array.isArray(parsed.ads) ? parsed.ads : latestDbRef.current.ads,
        };
        saveModeRef.current = 'immediate';
        setDb(next);
        if (isAdminRef.current) {
          void uploadFullDatabaseToCloud(next)
            .then(() => {
              setCloudConnected(true);
              setHasPendingLocalMigration(false);
              showToast('Données importées et enregistrées dans le cloud.');
            })
            .catch((err) => {
              handleCloudWriteError(err, 'Import local réussi, mais échec du transfert cloud.');
            });
        } else {
          showToast('Données importées avec succès.');
        }
        return { ok: true };
      } catch {
        return { ok: false, error: 'Impossible de lire le fichier JSON.' };
      }
    },
    [handleCloudWriteError, showToast],
  );

  const resetToSeedData = useCallback(async () => {
    const fresh: AcaciaDatabase = structuredClone(SEED_DATABASE);
    saveModeRef.current = 'immediate';
    skipNextPersistRef.current = true;
    setDb(fresh);
    const result = await clearAndSaveDatabase(fresh);
    if (isAdminRef.current) {
      try {
        await uploadFullDatabaseToCloud(fresh);
        setCloudConnected(true);
        setHasPendingLocalMigration(false);
      } catch (err) {
        handleCloudWriteError(err, 'Réinitialisation locale réussie, mais échec cloud.');
        return;
      }
    }
    if (!result.ok) {
      showToast(result.error || 'Erreur lors de la réinitialisation du stockage local.', 'error');
      return;
    }
    showToast('Données initiales restaurées.', 'info');
  }, [handleCloudWriteError, showToast]);

  return (
    <AcaciaContext.Provider
      value={{
        db,
        ready,
        authReady,
        route,
        navigate,
        adminUser,
        isAdminAuthenticated,
        isCloudAdmin,
        adminPasswordSource,
        refreshAdminPasswordStatus,
        loginWithAdminPassword,
        setupAdminPassword,
        changeAdminPassword,
        driveAccessToken,
        driveAccounts,
        activeDriveAccountId: activeDriveAccount?.id || null,
        selectDriveAccount,
        disconnectDriveAccount,
        disconnectAllDriveAccounts,
        cloudConnected,
        hasPendingLocalMigration,
        isSyncingCloud,
        loginWithGoogle,
        connectGoogleDrive,
        clearDriveToken,
        logoutAdmin,
        syncLocalDataToCloud,
        toast,
        showToast,
        dismissToast,
        updateContent,
        updateSettings,
        updateTemplatePhotos,
        updateService,
        addProject,
        updateProject,
        deleteProject,
        addVideo,
        updateVideo,
        deleteVideo,
        addAd,
        updateAd,
        deleteAd,
        moveAd,
        recordAdView,
        recordAdClick,
        addPartner,
        updatePartner,
        deletePartner,
        addOpportunity,
        updateOpportunity,
        deleteOpportunity,
        submitContactInquiry,
        updateContactStatus,
        deleteContactInquiry,
        submitInvestorInquiry,
        updateInvestorStatus,
        deleteInvestorInquiry,
        exportDatabaseJson,
        importDatabaseJson,
        resetToSeedData,
      }}
    >
      {children}
    </AcaciaContext.Provider>
  );
}

export function useAcacia() {
  const ctx = useContext(AcaciaContext);
  if (!ctx) throw new Error('useAcacia doit être utilisé dans AcaciaProvider');
  return ctx;
}
