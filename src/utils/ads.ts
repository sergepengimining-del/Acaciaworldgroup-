import { AdBanner, AdRuntimeStatus, AdTransition } from '../types/acacia';

export const AD_TRANSITION_LABELS: Record<AdTransition, string> = {
  slide: 'Glissement horizontal',
  fade: 'Fondu fluide',
  zoom: 'Zoom progressif',
};

export const AD_STATUS_LABELS: Record<AdRuntimeStatus, string> = {
  active: 'Active',
  pending: 'En attente',
  ended: 'Terminée',
  paused: 'Désactivée',
};

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getAdStatus(ad: AdBanner, today = todayIsoDate()): AdRuntimeStatus {
  if (!ad.active) return 'paused';
  if (ad.endDate && ad.endDate < today) return 'ended';
  if (ad.startDate && ad.startDate > today) return 'pending';
  return 'active';
}

export function getLiveAds(ads: AdBanner[]): AdBanner[] {
  const today = todayIsoDate();
  return [...ads]
    .filter((ad) => getAdStatus(ad, today) === 'active')
    .sort((a, b) => a.order - b.order);
}

export function formatCtr(views: number, clicks: number): string {
  if (!views || views <= 0) return '0,0%';
  const pct = (clicks / views) * 100;
  return `${pct.toFixed(1).replace('.', ',')}%`;
}

export function normalizeAdDuration(seconds: number): number {
  if (!Number.isFinite(seconds)) return 6;
  return Math.max(3, Math.min(30, Math.round(seconds)));
}
