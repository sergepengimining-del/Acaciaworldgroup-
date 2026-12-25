import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { OperationType, db as firestoreDb, handleFirestoreError } from '../firebase';
import { generateId } from './security';

export type AnalyticsEventType =
  | 'page_view'
  | 'click'
  | 'contact_submit'
  | 'investor_submit'
  | 'ad_click';

export type AnalyticsCategory =
  | 'navigation'
  | 'whatsapp'
  | 'phone'
  | 'email'
  | 'social'
  | 'external'
  | 'button'
  | 'ad'
  | 'form';

export type DeviceType = 'mobile' | 'tablet' | 'desktop';

export interface AnalyticsEvent {
  id: string;
  type: AnalyticsEventType;
  category: AnalyticsCategory;
  page: string;
  label: string;
  target?: string;
  visitorId: string;
  device: DeviceType;
  referrer?: string;
  createdAt: string;
}

const VISITOR_ID_KEY = 'acacia_anon_visitor_id_v1';
const COLLECTION_NAME = 'analytics_events';

export const PAGE_LABELS: Record<string, string> = {
  '/': 'Accueil',
  '/a-propos': 'À propos',
  '/services': 'Nos services',
  '/services/btp': 'Construction & BTP',
  '/services/mining': 'Mining',
  '/services/telecom': 'Télécommunications',
  '/services/automobile': 'Automobile',
  '/projets': 'Projets',
  '/partenaires': 'Partenaires',
  '/investisseurs': 'Investisseurs',
  '/contact': 'Contact',
};

export const CATEGORY_LABELS: Record<AnalyticsCategory, string> = {
  navigation: 'Navigation',
  whatsapp: 'WhatsApp',
  phone: 'Téléphone',
  email: 'Email',
  social: 'Réseaux sociaux',
  external: 'Lien externe',
  button: 'Bouton',
  ad: 'Publicité',
  form: 'Formulaire',
};

export const DEVICE_LABELS: Record<DeviceType, string> = {
  mobile: 'Mobile',
  tablet: 'Tablette',
  desktop: 'Ordinateur',
};

export const EVENT_TYPE_LABELS: Record<AnalyticsEventType, string> = {
  page_view: 'Page vue',
  click: 'Clic',
  contact_submit: 'Formulaire contact',
  investor_submit: 'Formulaire investisseur',
  ad_click: 'Clic publicité',
};

function clip(value: string | undefined, maxLen: number): string {
  const clean = (value || '').replace(/\s+/g, ' ').trim();
  return clean.length > maxLen ? clean.slice(0, maxLen) : clean;
}

function getAnonymousVisitorId(): string {
  if (typeof window === 'undefined') return 'anon-server';
  try {
    const existing = window.localStorage.getItem(VISITOR_ID_KEY);
    if (existing && /^[a-zA-Z0-9_-]{6,64}$/.test(existing)) {
      return existing;
    }
    const created = `vis-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    window.localStorage.setItem(VISITOR_ID_KEY, created);
    return created;
  } catch {
    return `vis-${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function detectDeviceType(): DeviceType {
  if (typeof window === 'undefined') return 'desktop';
  const width = window.innerWidth;
  if (width < 768) return 'mobile';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

function getReferrerSource(): string {
  if (typeof document === 'undefined' || !document.referrer) return 'Accès direct';
  try {
    const refUrl = new URL(document.referrer);
    if (refUrl.hostname === window.location.hostname) return 'Navigation interne';
    return clip(refUrl.hostname.replace(/^www\./, ''), 120) || 'Accès direct';
  } catch {
    return 'Accès direct';
  }
}

let lastPageView = { page: '', at: 0 };

export interface TrackEventInput {
  type: AnalyticsEventType;
  category: AnalyticsCategory;
  page: string;
  label: string;
  target?: string;
}

export function trackSiteEvent(input: TrackEventInput): void {
  if (typeof window === 'undefined') return;
  // Never track private admin pages
  if (input.page === '/admin' || window.location.hash.includes('/admin')) return;

  const now = Date.now();
  if (input.type === 'page_view') {
    if (lastPageView.page === input.page && now - lastPageView.at < 3000) {
      return;
    }
    lastPageView = { page: input.page, at: now };
  }

  const id = generateId('evt');
  const label = clip(input.label, 120) || 'Interaction';
  const page = clip(input.page || '/', 120) || '/';
  const payload: AnalyticsEvent = {
    id,
    type: input.type,
    category: input.category,
    page,
    label,
    visitorId: getAnonymousVisitorId(),
    device: detectDeviceType(),
    referrer: getReferrerSource(),
    createdAt: new Date(now).toISOString(),
  };

  if (input.target) {
    payload.target = clip(input.target, 300);
  }

  // Non-blocking fire-and-forget write so visitor UX is never delayed
  void setDoc(doc(firestoreDb, COLLECTION_NAME, id), payload).catch(() => {
    // Ignore transient offline or blocked-network failures for public analytics
  });
}

export async function fetchAnalyticsEvents(maxItems = 500): Promise<AnalyticsEvent[]> {
  try {
    const q = query(
      collection(firestoreDb, COLLECTION_NAME),
      orderBy('createdAt', 'desc'),
      limit(Math.min(500, Math.max(50, maxItems))),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as AnalyticsEvent);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
  }
}

export async function deleteAnalyticsEvent(id: string): Promise<void> {
  try {
    await deleteDoc(doc(firestoreDb, COLLECTION_NAME, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COLLECTION_NAME}/${id}`);
  }
}

export async function clearAnalyticsEvents(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  try {
    const chunkSize = 200;
    for (let i = 0; i < ids.length; i += chunkSize) {
      const batch = writeBatch(firestoreDb);
      for (const id of ids.slice(i, i + chunkSize)) {
        batch.delete(doc(firestoreDb, COLLECTION_NAME, id));
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, COLLECTION_NAME);
  }
}

export function classifyClickedElement(el: Element): {
  category: AnalyticsCategory;
  label: string;
  target?: string;
  type: AnalyticsEventType;
} | null {
  const interactive = el.closest('a[href], button, [data-track]');
  if (!interactive) return null;

  // Skip explicit opt-outs or inputs
  if (interactive.hasAttribute('data-no-track')) return null;

  // Never track form fields or admin controls
  const tag = interactive.tagName.toLowerCase();
  const href = tag === 'a' ? (interactive.getAttribute('href') || '').trim() : '';

  const customLabel = interactive.getAttribute('data-track')?.trim();
  const ariaLabel = interactive.getAttribute('aria-label')?.trim();
  const rawText = (interactive.textContent || '').replace(/\s+/g, ' ').trim();
  const label = clip(customLabel || ariaLabel || rawText, 120);

  if (!label) return null;

  if (href) {
    if (href.startsWith('https://wa.me') || href.includes('whatsapp')) {
      return { type: 'click', category: 'whatsapp', label: label || 'WhatsApp', target: clip(href, 300) };
    }
    if (href.startsWith('tel:')) {
      return { type: 'click', category: 'phone', label: label || 'Appel téléphonique', target: clip(href, 120) };
    }
    if (href.startsWith('mailto:')) {
      return { type: 'click', category: 'email', label: label || 'Email', target: clip(href, 160) };
    }
    if (/linkedin\.com|facebook\.com|instagram\.com|x\.com|twitter\.com/i.test(href)) {
      return { type: 'click', category: 'social', label, target: clip(href, 300) };
    }
    if (href.startsWith('http://') || href.startsWith('https://')) {
      if (interactive.closest('[data-ad-billboard]')) {
        return { type: 'ad_click', category: 'ad', label, target: clip(href, 300) };
      }
      return { type: 'click', category: 'external', label, target: clip(href, 300) };
    }
  }

  if (interactive.closest('header nav, footer nav')) {
    return { type: 'click', category: 'navigation', label };
  }

  return { type: 'click', category: 'button', label };
}
