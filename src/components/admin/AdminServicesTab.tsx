import { ChangeEvent, FormEvent, useState } from 'react';
import { Save, Upload } from 'lucide-react';
import { useAcacia } from '../../context/AcaciaContext';
import { SectorId } from '../../types/acacia';
import { compressImageToDataUrl } from '../../utils/security';
import { SafeImage } from '../SafeImage';

export function AdminServicesTab() {
  const { db, updateService, showToast } = useAcacia();
  const [selectedId, setSelectedId] = useState<SectorId>('btp');
  const service = db.services.find((s) => s.id === selectedId) || db.services[0];

  const [title, setTitle] = useState(service.title);
  const [tagline, setTagline] = useState(service.tagline);
  const [summary, setSummary] = useState(service.summary);
  const [description, setDescription] = useState(service.description);
  const [imageUrl, setImageUrl] = useState(service.imageUrl);
  const [highlightsText, setHighlightsText] = useState(service.highlights.join('\n'));
  const [deliverablesText, setDeliverablesText] = useState(service.deliverables.join('\n'));

  const selectSector = (id: SectorId) => {
    const next = db.services.find((s) => s.id === id);
    if (!next) return;
    setSelectedId(id);
    setTitle(next.title);
    setTagline(next.tagline);
    setSummary(next.summary);
    setDescription(next.description);
    setImageUrl(next.imageUrl);
    setHighlightsText(next.highlights.join('\n'));
    setDeliverablesText(next.deliverables.join('\n'));
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 1200, 0.8);
      setImageUrl(dataUrl);
      showToast('Image chargée. Cliquez sur Enregistrer pour publier.');
    } catch {
      showToast('Erreur lors de la lecture de l’image.', 'error');
    }
    e.target.value = '';
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    updateService(selectedId, {
      title: title.trim(),
      tagline: tagline.trim(),
      summary: summary.trim(),
      description: description.trim(),
      imageUrl: imageUrl.trim(),
      highlights: highlightsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      deliverables: deliverablesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-navy-900">Gestion des services</h2>
        <p className="text-sm text-slate-600">
          Personnalisez la présentation, les visuels et les prestations de chacun des quatre secteurs.
        </p>
      </div>

      <div className="inline-flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg">
        {db.services.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => selectSector(s.id)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors ${
              selectedId === s.id
                ? 'bg-white text-navy-900 shadow-xs'
                : 'text-slate-600 hover:text-navy-900'
            }`}
          >
            {s.index}. {s.shortTitle}
          </button>
        ))}
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 space-y-3">
            <div className="aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 bg-navy-900">
              <SafeImage src={imageUrl} alt={title} className="w-full h-full object-cover" />
            </div>
            <label className="w-full inline-flex items-center justify-center gap-2 min-h-[40px] px-3 text-xs font-semibold text-navy-900 bg-slate-50 border border-slate-300 hover:bg-slate-100 rounded-md cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>Remplacer la photo</span>
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>
            <input
              type="text"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="URL de l’image"
              className="w-full min-h-[38px] px-3 text-xs border border-slate-300 rounded-md outline-none"
            />
          </div>

          <div className="lg:col-span-8 space-y-4">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Titre du pôle</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-md outline-none focus:border-royal-600"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Accroche principale</span>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-md outline-none focus:border-royal-600"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Résumé (cartes d’accueil)</span>
              <textarea
                rows={2}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md outline-none focus:border-royal-600"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Description complète</span>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md outline-none focus:border-royal-600"
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">
              Domaines d’intervention (une ligne par point)
            </span>
            <textarea
              rows={5}
              value={highlightsText}
              onChange={(e) => setHighlightsText(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md outline-none"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">
              Livrables &amp; standards (une ligne par point)
            </span>
            <textarea
              rows={5}
              value={deliverablesText}
              onChange={(e) => setDeliverablesText(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md outline-none"
            />
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 min-h-[42px] px-5 text-sm font-semibold text-white bg-royal-600 hover:bg-royal-700 rounded-md transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>Enregistrer le service</span>
          </button>
        </div>
      </form>
    </div>
  );
}
