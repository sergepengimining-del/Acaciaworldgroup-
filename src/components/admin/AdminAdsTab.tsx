import { ChangeEvent, FormEvent, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Megaphone,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useAcacia } from '../../context/AcaciaContext';
import {
  AdBanner,
  AdCtaLabel,
  AdRuntimeStatus,
  AdTransition,
} from '../../types/acacia';
import {
  AD_STATUS_LABELS,
  AD_TRANSITION_LABELS,
  formatCtr,
  getAdStatus,
  normalizeAdDuration,
} from '../../utils/ads';
import { compressImageToDataUrl, sanitizeUrl } from '../../utils/security';
import { SafeImage } from '../SafeImage';
import { ConfirmModal } from '../ConfirmModal';

interface AdFormState {
  companyName: string;
  logoUrl: string;
  slogan: string;
  description: string;
  imageUrl: string;
  targetUrl: string;
  ctaLabel: AdCtaLabel;
  durationSeconds: number;
  transition: AdTransition;
  startDate: string;
  endDate: string;
  active: boolean;
}

const EMPTY_FORM: AdFormState = {
  companyName: '',
  logoUrl: '',
  slogan: '',
  description: '',
  imageUrl: '',
  targetUrl: '',
  ctaLabel: 'Découvrir',
  durationSeconds: 6,
  transition: 'slide',
  startDate: '',
  endDate: '',
  active: true,
};

export function AdminAdsTab() {
  const { db, addAd, updateAd, deleteAd, moveAd, showToast } = useAcacia();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AdFormState>(EMPTY_FORM);
  const [statusFilter, setStatusFilter] = useState<'all' | AdRuntimeStatus>('all');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [logoUrlInput, setLogoUrlInput] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<AdBanner | null>(null);

  const sortedAds = useMemo(
    () => [...db.ads].sort((a, b) => a.order - b.order),
    [db.ads],
  );

  const stats = useMemo(() => {
    let active = 0;
    let pending = 0;
    let ended = 0;
    let paused = 0;
    let totalViews = 0;
    let totalClicks = 0;

    for (const ad of sortedAds) {
      const st = getAdStatus(ad);
      if (st === 'active') active += 1;
      else if (st === 'pending') pending += 1;
      else if (st === 'ended') ended += 1;
      else paused += 1;
      totalViews += ad.views || 0;
      totalClicks += ad.clicks || 0;
    }

    return { active, pending, ended, paused, totalViews, totalClicks };
  }, [sortedAds]);

  const filteredAds = useMemo(() => {
    if (statusFilter === 'all') return sortedAds;
    return sortedAds.filter((ad) => getAdStatus(ad) === statusFilter);
  }, [sortedAds, statusFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setImageUrlInput('');
    setLogoUrlInput('');
    setShowForm(true);
  };

  const openEdit = (ad: AdBanner) => {
    setEditingId(ad.id);
    setForm({
      companyName: ad.companyName,
      logoUrl: ad.logoUrl || '',
      slogan: ad.slogan,
      description: ad.description || '',
      imageUrl: ad.imageUrl,
      targetUrl: ad.targetUrl || '',
      ctaLabel: ad.ctaLabel,
      durationSeconds: normalizeAdDuration(ad.durationSeconds),
      transition: ad.transition,
      startDate: ad.startDate || '',
      endDate: ad.endDate || '',
      active: ad.active,
    });
    setImageUrlInput('');
    setLogoUrlInput('');
    setShowForm(true);
  };

  const handlePosterUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 1400, 0.8);
      setForm((prev) => ({ ...prev, imageUrl: dataUrl }));
      showToast('Affiche publicitaire importée.');
    } catch {
      showToast('Erreur lors du chargement de l’affiche.', 'error');
    }
  };

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 360, 0.9);
      setForm((prev) => ({ ...prev, logoUrl: dataUrl }));
      showToast('Logo partenaire importé.');
    } catch {
      showToast('Erreur lors du chargement du logo.', 'error');
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.companyName.trim()) {
      showToast('Le nom de l’entreprise est requis.', 'error');
      return;
    }
    if (!form.slogan.trim()) {
      showToast('Le slogan ou titre publicitaire est requis.', 'error');
      return;
    }
    if (!form.imageUrl.trim()) {
      showToast('Veuillez importer ou renseigner une affiche publicitaire.', 'error');
      return;
    }
    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      showToast('La date de fin doit être postérieure à la date de début.', 'error');
      return;
    }

    const safeTarget = form.targetUrl.trim() ? sanitizeUrl(form.targetUrl) : '';
    if (form.targetUrl.trim() && !safeTarget) {
      showToast('Le lien du site doit commencer par https:// ou http://.', 'error');
      return;
    }

    const payload = {
      companyName: form.companyName.trim(),
      logoUrl: form.logoUrl.trim() || undefined,
      slogan: form.slogan.trim(),
      description: form.description.trim() || undefined,
      imageUrl: form.imageUrl.trim(),
      targetUrl: safeTarget || undefined,
      ctaLabel: form.ctaLabel,
      durationSeconds: normalizeAdDuration(form.durationSeconds),
      transition: form.transition,
      startDate: form.startDate,
      endDate: form.endDate,
      active: form.active,
    };

    if (editingId) {
      updateAd(editingId, payload);
    } else {
      addAd(payload);
    }

    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-navy-900">Régie publicitaire</h2>
          <p className="text-sm text-slate-600">
            Programmez vos affiches partenaires, définissez leur durée, leur ordre de diffusion et suivez les vues et clics.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="btn-shine inline-flex items-center justify-center gap-2 min-h-[42px] px-4 text-sm font-semibold text-white bg-royal-600 hover:bg-royal-700 rounded-md whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Nouvelle publicité</span>
        </button>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Actives</p>
          <p className="mt-1 font-mono text-2xl font-medium text-acacia-700 tabular-nums">
            {stats.active}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {stats.pending} en attente · {stats.ended} terminée(s)
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Total des vues</p>
          <p className="mt-1 font-mono text-2xl font-medium text-navy-900 tabular-nums">
            {stats.totalViews}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Affichages enregistrés</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Total des clics</p>
          <p className="mt-1 font-mono text-2xl font-medium text-royal-700 tabular-nums">
            {stats.totalClicks}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Redirections visiteurs</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Taux de clic moyen</p>
          <p className="mt-1 font-mono text-2xl font-medium text-navy-900 tabular-nums">
            {formatCtr(stats.totalViews, stats.totalClicks)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Clics / vues</p>
        </div>
      </div>

      {/* Add / Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-5 animate-fade-up"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-navy-900">
              {editingId ? 'Modifier la publicité' : 'Ajouter une publicité'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              aria-label="Fermer le formulaire"
              className="text-slate-500 hover:text-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Nom de l’entreprise *</span>
              <input
                type="text"
                required
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                placeholder="Ex. Nom du partenaire"
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none focus:border-royal-600"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Slogan / message principal *</span>
              <input
                type="text"
                required
                value={form.slogan}
                onChange={(e) => setForm({ ...form, slogan: e.target.value })}
                placeholder="Ex. Solutions innovantes pour vos projets"
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none focus:border-royal-600"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Description courte (optionnel)</span>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Texte complémentaire affiché sous le slogan..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md outline-none focus:border-royal-600"
            />
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Lien du site ou produit (https://...)</span>
              <input
                type="url"
                value={form.targetUrl}
                onChange={(e) => setForm({ ...form, targetUrl: e.target.value })}
                placeholder="https://exemple.com"
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none focus:border-royal-600"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Bouton d’action</span>
              <select
                value={form.ctaLabel}
                onChange={(e) => setForm({ ...form, ctaLabel: e.target.value as AdCtaLabel })}
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none"
              >
                <option value="Découvrir">Découvrir</option>
                <option value="En savoir plus">En savoir plus</option>
                <option value="Contacter">Contacter</option>
              </select>
            </label>
          </div>

          {/* Scheduling & transition */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Durée d’affichage (sec.)</span>
              <input
                type="number"
                min={3}
                max={30}
                value={form.durationSeconds}
                onChange={(e) =>
                  setForm({ ...form, durationSeconds: Number(e.target.value) || 6 })
                }
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none font-mono tabular-nums"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Animation de transition</span>
              <select
                value={form.transition}
                onChange={(e) =>
                  setForm({ ...form, transition: e.target.value as AdTransition })
                }
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none"
              >
                <option value="slide">{AD_TRANSITION_LABELS.slide}</option>
                <option value="fade">{AD_TRANSITION_LABELS.fade}</option>
                <option value="zoom">{AD_TRANSITION_LABELS.zoom}</option>
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Date de début</span>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Date de fin</span>
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none"
              />
            </label>
          </div>

          {/* Poster image */}
          <div className="space-y-3 pt-2 border-t border-slate-200">
            <span className="text-xs font-semibold text-slate-700 block">
              Affiche / image publicitaire *
            </span>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <label className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 text-xs font-semibold text-navy-900 bg-white border border-slate-300 hover:bg-slate-100 rounded-md cursor-pointer whitespace-nowrap shrink-0">
                <Upload className="w-4 h-4" />
                <span>Importer depuis l’appareil</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePosterUpload}
                  className="hidden"
                />
              </label>
              <div className="flex-1 flex gap-2">
                <input
                  type="url"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  placeholder="Ou coller une URL d’image (https://...)"
                  className="flex-1 min-h-[40px] px-3 text-xs bg-white border border-slate-300 rounded-md outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    const clean = sanitizeUrl(imageUrlInput);
                    if (!clean) {
                      showToast('URL d’image invalide.', 'error');
                      return;
                    }
                    setForm((prev) => ({ ...prev, imageUrl: clean }));
                    setImageUrlInput('');
                  }}
                  className="px-3 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-md"
                >
                  Appliquer
                </button>
              </div>
            </div>
            {form.imageUrl && (
              <div className="relative aspect-[21/9] max-w-2xl rounded-xl overflow-hidden border border-slate-200 bg-navy-950">
                <SafeImage
                  src={form.imageUrl}
                  alt="Aperçu de l’affiche"
                  className="w-full h-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-r from-navy-950/85 via-navy-950/45 to-transparent flex items-center px-6 text-white"
                >
                  <div className="space-y-1 max-w-md">
                    <p className="text-xs text-acacia-400 font-medium">
                      {form.companyName || 'Nom de l’entreprise'}
                    </p>
                    <p className="text-lg font-bold leading-snug">
                      {form.slogan || 'Votre slogan publicitaire'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Partner logo */}
          <div className="space-y-3 pt-2 border-t border-slate-200">
            <span className="text-xs font-semibold text-slate-700 block">
              Logo de l’entreprise (optionnel)
            </span>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <label className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 text-xs font-semibold text-navy-900 bg-white border border-slate-300 hover:bg-slate-100 rounded-md cursor-pointer whitespace-nowrap shrink-0">
                <Upload className="w-4 h-4" />
                <span>Importer un logo</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </label>
              <div className="flex-1 flex gap-2">
                <input
                  type="url"
                  value={logoUrlInput}
                  onChange={(e) => setLogoUrlInput(e.target.value)}
                  placeholder="Ou coller une URL de logo (https://...)"
                  className="flex-1 min-h-[40px] px-3 text-xs bg-white border border-slate-300 rounded-md outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    const clean = sanitizeUrl(logoUrlInput);
                    if (!clean) {
                      showToast('URL de logo invalide.', 'error');
                      return;
                    }
                    setForm((prev) => ({ ...prev, logoUrl: clean }));
                    setLogoUrlInput('');
                  }}
                  className="px-3 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-md"
                >
                  Appliquer
                </button>
              </div>
            </div>
            {form.logoUrl && (
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-lg bg-white border border-slate-200 p-1.5">
                  <SafeImage
                    src={form.logoUrl}
                    alt="Logo partenaire"
                    className="w-full h-full object-contain"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, logoUrl: '' }))}
                  className="text-xs font-medium text-red-600 hover:underline"
                >
                  Retirer le logo
                </button>
              </div>
            )}
          </div>

          <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
              className="w-4 h-4 rounded border-slate-300 text-royal-600"
            />
            <span>Diffusion activée (selon les dates programmées)</span>
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="btn-shine px-5 py-2 text-sm font-semibold text-white bg-royal-600 hover:bg-royal-700 rounded-md"
            >
              {editingId ? 'Enregistrer' : 'Publier la publicité'}
            </button>
          </div>
        </form>
      )}

      {/* Filter tabs */}
      {sortedAds.length > 0 && (
        <div
          role="tablist"
          aria-label="Filtrer les publicités"
          className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto max-w-full"
        >
          {(
            [
              { id: 'all', label: `Toutes (${sortedAds.length})` },
              { id: 'active', label: `Actives (${stats.active})` },
              { id: 'pending', label: `En attente (${stats.pending})` },
              { id: 'ended', label: `Terminées (${stats.ended})` },
              { id: 'paused', label: `Désactivées (${stats.paused})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 transition-colors ${
                statusFilter === tab.id
                  ? 'bg-white text-navy-900 shadow-xs'
                  : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Ads Table */}
      {sortedAds.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <Megaphone className="w-9 h-9 text-slate-400 mx-auto" />
          <h3 className="text-base font-bold text-navy-900">
            Aucune publicité programmée
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Ajoutez vos affiches et campagnes partenaires pour alimenter automatiquement le grand panneau publicitaire de la page d’accueil.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-2 inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-royal-600 hover:bg-royal-700 rounded-md"
          >
            <Plus className="w-4 h-4" />
            <span>Ajouter une première publicité</span>
          </button>
        </div>
      ) : filteredAds.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
          Aucune publicité dans cette catégorie.
        </div>
      ) : (
        <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-4 font-semibold">Ordre</th>
                  <th className="py-3 px-4 font-semibold">Publicité</th>
                  <th className="py-3 px-4 font-semibold">Statut</th>
                  <th className="py-3 px-4 font-semibold">Diffusion</th>
                  <th className="py-3 px-4 font-semibold text-right">Vues</th>
                  <th className="py-3 px-4 font-semibold text-right">Clics</th>
                  <th className="py-3 px-4 font-semibold text-right">CTR</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAds.map((ad) => {
                  const status = getAdStatus(ad);
                  const globalIdx = sortedAds.findIndex((item) => item.id === ad.id);
                  const isFirst = globalIdx === 0;
                  const isLast = globalIdx === sortedAds.length - 1;
                  const statusColor =
                    status === 'active'
                      ? 'text-acacia-700 font-semibold'
                      : status === 'pending'
                        ? 'text-royal-700 font-semibold'
                        : status === 'ended'
                          ? 'text-amber-700 font-medium'
                          : 'text-slate-500 font-medium';

                  return (
                    <tr key={ad.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <span className="font-mono text-xs text-slate-500 tabular-nums w-5">
                            {globalIdx + 1}
                          </span>
                          <button
                            type="button"
                            disabled={isFirst}
                            onClick={() => moveAd(ad.id, 'up')}
                            aria-label="Monter dans l’ordre de diffusion"
                            className="p-1 text-slate-500 hover:text-navy-900 disabled:opacity-30 rounded"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isLast}
                            onClick={() => moveAd(ad.id, 'down')}
                            aria-label="Descendre dans l’ordre de diffusion"
                            className="p-1 text-slate-500 hover:text-navy-900 disabled:opacity-30 rounded"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-20 h-11 rounded overflow-hidden border border-slate-200 shrink-0 bg-navy-900">
                            <SafeImage
                              src={ad.imageUrl}
                              alt={ad.companyName}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-navy-900 truncate max-w-[200px]">
                              {ad.companyName}
                            </p>
                            <p className="text-xs text-slate-500 truncate max-w-[220px]">
                              {ad.slogan}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className={`py-3 px-4 whitespace-nowrap text-xs ${statusColor}`}>
                        {AD_STATUS_LABELS[status]}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        <p className="tabular-nums">{ad.durationSeconds}s · {AD_TRANSITION_LABELS[ad.transition]}</p>
                        <p className="text-slate-400 tabular-nums">
                          {ad.startDate || 'Immédiat'} → {ad.endDate || 'Illimité'}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-navy-900 tabular-nums">
                        {ad.views || 0}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-royal-700 tabular-nums">
                        {ad.clicks || 0}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-slate-600 tabular-nums">
                        {formatCtr(ad.views || 0, ad.clicks || 0)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => updateAd(ad.id, { active: !ad.active })}
                            aria-label={ad.active ? 'Désactiver la publicité' : 'Activer la publicité'}
                            className="p-2 text-slate-600 hover:text-navy-900 hover:bg-slate-100 rounded-md"
                          >
                            {ad.active ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(ad)}
                            aria-label={`Modifier ${ad.companyName}`}
                            className="p-2 text-slate-600 hover:text-royal-700 hover:bg-royal-50 rounded-md"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(ad)}
                            aria-label={`Supprimer ${ad.companyName}`}
                            className="p-2 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-md"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Supprimer cette publicité ?"
        description={`La publicité de « ${deleteTarget?.companyName || ''} » et ses statistiques de vues/clics seront supprimées.`}
        confirmLabel="Supprimer"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteAd(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
