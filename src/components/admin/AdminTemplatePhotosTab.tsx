import { ChangeEvent, useState } from 'react';
import { RotateCcw, Save, Trash2, Upload } from 'lucide-react';
import { useAcacia } from '../../context/AcaciaContext';
import {
  HeroOverlayStrength,
  ImageFocalPoint,
  SectorId,
  TemplatePhotos,
} from '../../types/acacia';
import { ASSET_IMAGES, SEED_DATABASE } from '../../data/seedData';
import { compressImageToDataUrl } from '../../utils/security';
import { SafeImage } from '../SafeImage';

type BannerKey =
  | 'heroImageUrl'
  | 'aboutFeatureImageUrl'
  | 'aboutBannerUrl'
  | 'servicesBannerUrl'
  | 'projectsBannerUrl'
  | 'partnersBannerUrl'
  | 'investorsBannerUrl'
  | 'contactBannerUrl';

const LIBRARY_PRESETS: { label: string; url: string }[] = [
  { label: 'Vue panoramique', url: ASSET_IMAGES.heroSectors },
  { label: 'Construction BTP', url: ASSET_IMAGES.btp },
  { label: 'Mining', url: ASSET_IMAGES.mining },
  { label: 'Télécoms', url: ASSET_IMAGES.telecom },
  { label: 'Automobile', url: ASSET_IMAGES.automobile },
  { label: 'Infrastructures', url: ASSET_IMAGES.infrastructure },
];

const BANNER_SLOTS: {
  key: BannerKey;
  title: string;
  description: string;
  defaultUrl: string;
  removable?: boolean;
}[] = [
  {
    key: 'heroImageUrl',
    title: 'Bannière principale — Accueil (Hero)',
    description: 'Grande image d’arrière-plan affichée en haut de la page d’accueil.',
    defaultUrl: SEED_DATABASE.templatePhotos.heroImageUrl,
  },
  {
    key: 'aboutFeatureImageUrl',
    title: 'Photo de présentation — Page À propos',
    description: 'Visuel éditorial affiché à côté de l’histoire du groupe.',
    defaultUrl: SEED_DATABASE.templatePhotos.aboutFeatureImageUrl,
  },
  {
    key: 'aboutBannerUrl',
    title: 'En-tête — Page À propos (optionnel)',
    description: 'Photo subtile derrière le bandeau bleu foncé en haut de la page À propos.',
    defaultUrl: '',
    removable: true,
  },
  {
    key: 'servicesBannerUrl',
    title: 'En-tête — Page Nos services (optionnel)',
    description: 'Photo derrière le bandeau principal de la page Nos services.',
    defaultUrl: '',
    removable: true,
  },
  {
    key: 'projectsBannerUrl',
    title: 'En-tête — Page Nos projets (optionnel)',
    description: 'Photo derrière le bandeau principal de la galerie de projets.',
    defaultUrl: '',
    removable: true,
  },
  {
    key: 'partnersBannerUrl',
    title: 'En-tête — Page Partenaires (optionnel)',
    description: 'Photo derrière le bandeau principal de la page Partenaires.',
    defaultUrl: '',
    removable: true,
  },
  {
    key: 'investorsBannerUrl',
    title: 'En-tête — Page Investisseurs (optionnel)',
    description: 'Photo derrière le bandeau principal de l’espace Investisseurs.',
    defaultUrl: '',
    removable: true,
  },
  {
    key: 'contactBannerUrl',
    title: 'En-tête — Page Contact (optionnel)',
    description: 'Photo derrière le bandeau principal de la page Contact.',
    defaultUrl: '',
    removable: true,
  },
];

export function AdminTemplatePhotosTab() {
  const { db, updateTemplatePhotos, updateService, showToast } = useAcacia();
  const [urlDrafts, setUrlDrafts] = useState<Partial<Record<string, string>>>({});
  const [pickerSlot, setPickerSlot] = useState<string | null>(null);

  const handleUploadSlot = async (
    e: ChangeEvent<HTMLInputElement>,
    onApply: (dataUrl: string) => void,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 1400, 0.82);
      onApply(dataUrl);
    } catch {
      showToast('Impossible de charger cette image.', 'error');
    }
    e.target.value = '';
  };

  const applyBannerUrl = (key: BannerKey) => {
    const draft = (urlDrafts[key] || '').trim();
    if (!draft) return;
    updateTemplatePhotos({ [key]: draft } as Partial<TemplatePhotos>);
    setUrlDrafts((prev) => ({ ...prev, [key]: '' }));
  };

  const applySectorUrl = (sectorId: SectorId) => {
    const draft = (urlDrafts[`sector-${sectorId}`] || '').trim();
    if (!draft) return;
    updateService(sectorId, { imageUrl: draft });
    setUrlDrafts((prev) => ({ ...prev, [`sector-${sectorId}`]: '' }));
  };

  const overlayPreviewClass: Record<HeroOverlayStrength, string> = {
    light: 'bg-gradient-to-r from-navy-950/75 via-navy-900/50 to-navy-900/15',
    medium: 'bg-gradient-to-r from-navy-950/95 via-navy-900/80 to-navy-900/35',
    strong: 'bg-gradient-to-r from-navy-950/98 via-navy-900/90 to-navy-900/65',
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-navy-900">Modification des photos du template</h2>
          <p className="text-sm text-slate-600">
            Remplacez les bannières, la photo d’accueil, les visuels des pages et les quatre photos secteurs en un clic.
          </p>
        </div>
        <button
          type="button"
          onClick={() => updateTemplatePhotos({ ...SEED_DATABASE.templatePhotos })}
          className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 text-xs font-semibold text-navy-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Restaurer les visuels initiaux</span>
        </button>
      </div>

      {/* Live Hero framing & overlay controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-navy-900">
              Aperçu &amp; réglages de la bannière d’accueil
            </h3>
            <p className="text-xs text-slate-500">
              Ajustez le cadrage et l’intensité du voile bleu foncé pour garder le texte parfaitement lisible.
            </p>
          </div>
        </div>

        <div className="relative aspect-[16/6] min-h-[180px] rounded-lg overflow-hidden bg-navy-950 border border-slate-200">
          <SafeImage
            src={db.templatePhotos.heroImageUrl}
            alt="Aperçu bannière d'accueil"
            className={`w-full h-full object-cover opacity-55 ${db.templatePhotos.heroFocalPoint}`}
          />
          <div
            aria-hidden="true"
            className={`absolute inset-0 ${overlayPreviewClass[db.templatePhotos.heroOverlay]}`}
          />
          <div className="relative h-full flex flex-col justify-center p-6 sm:p-8 max-w-lg text-white">
            <p className="text-[11px] font-medium text-acacia-500 mb-1">
              « {db.content.slogan} »
            </p>
            <p className="text-lg sm:text-xl font-bold leading-snug line-clamp-2">
              {db.content.heroTitle}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700">Cadrage de la photo Hero</p>
            <div className="inline-flex p-1 bg-slate-100 rounded-lg gap-1">
              {(
                [
                  { id: 'object-top', label: 'Haut' },
                  { id: 'object-center', label: 'Centre' },
                  { id: 'object-bottom', label: 'Bas' },
                ] as { id: ImageFocalPoint; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateTemplatePhotos({ heroFocalPoint: opt.id })}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    db.templatePhotos.heroFocalPoint === opt.id
                      ? 'bg-white text-navy-900 shadow-xs'
                      : 'text-slate-600 hover:text-navy-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700">Contraste du voile sombre</p>
            <div className="inline-flex p-1 bg-slate-100 rounded-lg gap-1">
              {(
                [
                  { id: 'light', label: 'Léger' },
                  { id: 'medium', label: 'Équilibré' },
                  { id: 'strong', label: 'Intense' },
                ] as { id: HeroOverlayStrength; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateTemplatePhotos({ heroOverlay: opt.id })}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    db.templatePhotos.heroOverlay === opt.id
                      ? 'bg-white text-navy-900 shadow-xs'
                      : 'text-slate-600 hover:text-navy-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Page banners & main feature slots */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-navy-900">Bannières &amp; visuels des pages</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {BANNER_SLOTS.map((slot) => {
            const currentUrl = db.templatePhotos[slot.key];
            const isPickerOpen = pickerSlot === slot.key;

            return (
              <div
                key={slot.key}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-bold text-navy-900">{slot.title}</h4>
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                      {slot.description}
                    </p>
                  </div>
                </div>

                <div className="relative aspect-[16/8] rounded-lg overflow-hidden border border-slate-200 bg-navy-900">
                  {currentUrl ? (
                    <SafeImage
                      src={currentUrl}
                      alt={slot.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-300 text-xs px-4 text-center">
                      <span className="font-medium text-white">Fond bleu foncé par défaut</span>
                      <span className="mt-1 opacity-75">
                        Importez ou choisissez une photo pour habiller cet en-tête.
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex items-center gap-1.5 min-h-[36px] px-3 text-xs font-semibold text-white bg-royal-600 hover:bg-royal-700 rounded-md cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Importer</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) =>
                        handleUploadSlot(e, (dataUrl) =>
                          updateTemplatePhotos({ [slot.key]: dataUrl } as Partial<TemplatePhotos>),
                        )
                      }
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setPickerSlot(isPickerOpen ? null : slot.key)}
                    className="inline-flex items-center min-h-[36px] px-3 text-xs font-medium text-navy-900 bg-slate-100 hover:bg-slate-200 rounded-md"
                  >
                    Galerie rapide
                  </button>
                  {slot.removable && currentUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        updateTemplatePhotos({ [slot.key]: '' } as Partial<TemplatePhotos>)
                      }
                      className="inline-flex items-center gap-1 min-h-[36px] px-3 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-md"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Retirer</span>
                    </button>
                  )}
                  {!slot.removable && currentUrl !== slot.defaultUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        updateTemplatePhotos({
                          [slot.key]: slot.defaultUrl,
                        } as Partial<TemplatePhotos>)
                      }
                      className="inline-flex items-center gap-1 min-h-[36px] px-3 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Défaut</span>
                    </button>
                  )}
                </div>

                {isPickerOpen && (
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                    {LIBRARY_PRESETS.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => {
                          updateTemplatePhotos({
                            [slot.key]: preset.url,
                          } as Partial<TemplatePhotos>);
                          setPickerSlot(null);
                        }}
                        className="group relative aspect-[16/10] rounded overflow-hidden border border-slate-200 hover:border-royal-600"
                      >
                        <SafeImage
                          src={preset.url}
                          alt={preset.label}
                          className="w-full h-full object-cover"
                        />
                        <span className="sr-only">{preset.label}</span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex gap-2">
                  <input
                    type="url"
                    value={urlDrafts[slot.key] || ''}
                    onChange={(e) =>
                      setUrlDrafts((prev) => ({ ...prev, [slot.key]: e.target.value }))
                    }
                    placeholder="Ou coller une URL (https://...)"
                    className="flex-1 min-h-[36px] px-2.5 text-xs bg-slate-50 border border-slate-300 rounded-md outline-none focus:border-royal-600 focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => applyBannerUrl(slot.key)}
                    className="inline-flex items-center gap-1 px-3 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-md shrink-0"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>OK</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4 Sector cover photos synced directly with Services */}
      <div className="space-y-4 pt-4 border-t border-slate-200">
        <div>
          <h3 className="text-sm font-bold text-navy-900">Photos principales des 4 secteurs</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Ces visuels s’appliquent simultanément sur l’Accueil, la page Services et la page dédiée de chaque pôle.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {db.services.map((sector) => {
            const slotKey = `sector-${sector.id}`;
            const isPickerOpen = pickerSlot === slotKey;

            return (
              <div
                key={sector.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4"
              >
                <div>
                  <p className="text-xs text-slate-500">
                    {sector.index} · {sector.shortTitle}
                  </p>
                  <h4 className="text-sm font-bold text-navy-900">{sector.title}</h4>
                </div>
                <div className="aspect-[16/9] rounded-lg overflow-hidden border border-slate-200 bg-navy-900">
                  <SafeImage
                    src={sector.imageUrl}
                    alt={sector.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex items-center gap-1.5 min-h-[36px] px-3 text-xs font-semibold text-white bg-royal-600 hover:bg-royal-700 rounded-md cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Importer</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) =>
                        handleUploadSlot(e, (dataUrl) =>
                          updateService(sector.id, { imageUrl: dataUrl }),
                        )
                      }
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setPickerSlot(isPickerOpen ? null : slotKey)}
                    className="inline-flex items-center min-h-[36px] px-3 text-xs font-medium text-navy-900 bg-slate-100 hover:bg-slate-200 rounded-md"
                  >
                    Galerie rapide
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateService(sector.id, { imageUrl: ASSET_IMAGES[sector.id] })
                    }
                    className="inline-flex items-center gap-1 min-h-[36px] px-3 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Défaut</span>
                  </button>
                </div>

                {isPickerOpen && (
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                    {LIBRARY_PRESETS.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => {
                          updateService(sector.id, { imageUrl: preset.url });
                          setPickerSlot(null);
                        }}
                        className="aspect-[16/10] rounded overflow-hidden border border-slate-200 hover:border-royal-600"
                      >
                        <SafeImage
                          src={preset.url}
                          alt={preset.label}
                          className="w-full h-full object-cover"
                        />
                        <span className="sr-only">{preset.label}</span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex gap-2">
                  <input
                    type="url"
                    value={urlDrafts[slotKey] || ''}
                    onChange={(e) =>
                      setUrlDrafts((prev) => ({ ...prev, [slotKey]: e.target.value }))
                    }
                    placeholder="Ou coller une URL (https://...)"
                    className="flex-1 min-h-[36px] px-2.5 text-xs bg-slate-50 border border-slate-300 rounded-md outline-none focus:border-royal-600 focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => applySectorUrl(sector.id)}
                    className="inline-flex items-center gap-1 px-3 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-md shrink-0"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>OK</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
