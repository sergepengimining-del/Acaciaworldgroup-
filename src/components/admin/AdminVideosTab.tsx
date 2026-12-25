import { ChangeEvent, FormEvent, useState } from 'react';
import {
  Eye,
  EyeOff,
  Film,
  Link2,
  Pencil,
  Play,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useAcacia } from '../../context/AcaciaContext';
import { SectorId, VideoItem, VideoSourceType } from '../../types/acacia';
import { SECTOR_LABELS } from '../../data/seedData';
import { compressImageToDataUrl, generateId, sanitizeUrl } from '../../utils/security';
import {
  formatFileSize,
  MAX_VIDEO_UPLOAD_BYTES,
  parseExternalVideoUrl,
  saveVideoBlob,
  VIDEO_SOURCE_LABELS,
} from '../../utils/videoStore';
import { SafeImage } from '../SafeImage';
import { VideoPlayer } from '../VideoPlayer';
import { ConfirmModal } from '../ConfirmModal';

type SourceMode = 'link' | 'upload';

interface VideoFormState {
  title: string;
  sector: SectorId | 'general';
  description: string;
  sourceMode: SourceMode;
  externalUrl: string;
  uploadedStorageUrl: string;
  uploadedFileName: string;
  uploadedFileSize: number;
  posterUrl: string;
  featured: boolean;
  published: boolean;
}

const EMPTY_FORM: VideoFormState = {
  title: '',
  sector: 'general',
  description: '',
  sourceMode: 'link',
  externalUrl: '',
  uploadedStorageUrl: '',
  uploadedFileName: '',
  uploadedFileSize: 0,
  posterUrl: '',
  featured: true,
  published: true,
};

export function AdminVideosTab() {
  const { db, addVideo, updateVideo, deleteVideo, showToast } = useAcacia();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<VideoFormState>(EMPTY_FORM);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [posterUrlInput, setPosterUrlInput] = useState('');
  const [previewVideo, setPreviewVideo] = useState<VideoItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VideoItem | null>(null);

  const parsedExternal =
    form.sourceMode === 'link' ? parseExternalVideoUrl(form.externalUrl) : null;

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setPosterUrlInput('');
    setShowForm(true);
  };

  const openEdit = (video: VideoItem) => {
    setEditingId(video.id);
    setForm({
      title: video.title,
      sector: video.sector,
      description: video.description,
      sourceMode: video.sourceType === 'upload' ? 'upload' : 'link',
      externalUrl: video.sourceType === 'upload' ? '' : video.url,
      uploadedStorageUrl: video.sourceType === 'upload' ? video.url : '',
      uploadedFileName: video.fileName || '',
      uploadedFileSize: video.fileSize || 0,
      posterUrl: video.posterUrl || '',
      featured: video.featured,
      published: video.published,
    });
    setPosterUrlInput('');
    setShowForm(true);
  };

  const handleVideoFileSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('video/')) {
      showToast('Veuillez sélectionner un fichier vidéo valide (MP4, WebM ou MOV).', 'error');
      return;
    }

    if (file.size > MAX_VIDEO_UPLOAD_BYTES) {
      showToast('La vidéo dépasse la taille maximale autorisée (60 Mo).', 'error');
      return;
    }

    setUploadingVideo(true);
    try {
      const storageKey = generateId('vidfile');
      const storageUrl = await saveVideoBlob(storageKey, file);
      setForm((prev) => ({
        ...prev,
        sourceMode: 'upload',
        uploadedStorageUrl: storageUrl,
        uploadedFileName: file.name,
        uploadedFileSize: file.size,
        title: prev.title.trim() ? prev.title : file.name.replace(/\.[^.]+$/, ''),
      }));
      showToast(`Vidéo « ${file.name} » prête à être publiée.`);
    } catch {
      showToast('Impossible d’enregistrer cette vidéo sur le navigateur.', 'error');
    } finally {
      setUploadingVideo(false);
    }
  };

  const handlePosterUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, 960, 0.8);
      setForm((prev) => ({ ...prev, posterUrl: compressed }));
      showToast('Image de couverture ajoutée.');
    } catch {
      showToast('Erreur lors du chargement de la miniature.', 'error');
    }
  };

  const applyPosterUrl = () => {
    const clean = sanitizeUrl(posterUrlInput);
    if (!clean) {
      showToast('Veuillez saisir une URL d’image valide (https://...).', 'error');
      return;
    }
    setForm((prev) => ({ ...prev, posterUrl: clean }));
    setPosterUrlInput('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      showToast('Le titre de la vidéo est requis.', 'error');
      return;
    }

    let sourceType: VideoSourceType;
    let url = '';
    let autoPoster = '';
    let fileName: string | undefined;
    let fileSize: number | undefined;

    if (form.sourceMode === 'link') {
      const parsed = parseExternalVideoUrl(form.externalUrl);
      if (!parsed) {
        showToast(
          'Veuillez saisir un lien vidéo valide (YouTube, Vimeo ou lien direct https://...mp4).',
          'error',
        );
        return;
      }
      sourceType = parsed.sourceType;
      url = parsed.embedUrl;
      autoPoster = parsed.thumbnailUrl;
    } else {
      if (!form.uploadedStorageUrl) {
        showToast('Veuillez importer un fichier vidéo avant d’enregistrer.', 'error');
        return;
      }
      sourceType = 'upload';
      url = form.uploadedStorageUrl;
      fileName = form.uploadedFileName || 'video.mp4';
      fileSize = form.uploadedFileSize || undefined;
    }

    const payload = {
      title: form.title.trim(),
      sector: form.sector,
      description: form.description.trim(),
      sourceType,
      url,
      posterUrl: form.posterUrl.trim() || autoPoster || undefined,
      fileName,
      fileSize,
      featured: form.featured,
      published: form.published,
    };

    if (editingId) {
      updateVideo(editingId, payload);
    } else {
      addVideo(payload);
    }

    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const publishedCount = db.videos.filter((v) => v.published).length;
  const featuredCount = db.videos.filter((v) => v.published && v.featured).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-navy-900">Gestion des vidéos</h2>
          <p className="text-sm text-slate-600">
            Ajoutez des vidéos depuis YouTube, Vimeo, un lien MP4 ou directement depuis votre appareil.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="btn-shine inline-flex items-center justify-center gap-2 min-h-[42px] px-4 text-sm font-semibold text-white bg-royal-600 hover:bg-royal-700 rounded-md whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Ajouter une vidéo</span>
        </button>
      </div>

      {/* Quick summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Total vidéos</p>
          <p className="mt-1 font-mono text-2xl font-medium text-navy-900 tabular-nums">
            {db.videos.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Publiées</p>
          <p className="mt-1 font-mono text-2xl font-medium text-acacia-700 tabular-nums">
            {publishedCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">À la une (accueil)</p>
          <p className="mt-1 font-mono text-2xl font-medium text-royal-700 tabular-nums">
            {featuredCount}
          </p>
        </div>
      </div>

      {/* Add / Edit Video Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-5 animate-fade-up"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-navy-900">
              {editingId ? 'Modifier la vidéo' : 'Nouvelle vidéo'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-slate-500 hover:text-slate-800"
              aria-label="Fermer le formulaire vidéo"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="block space-y-1 md:col-span-2">
              <span className="text-xs font-semibold text-slate-700">Titre de la vidéo *</span>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Ex. Présentation de nos chantiers BTP"
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none focus:border-royal-600"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Secteur associé</span>
              <select
                value={form.sector}
                onChange={(e) =>
                  setForm({ ...form, sector: e.target.value as SectorId | 'general' })
                }
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none"
              >
                <option value="general">Présentation générale</option>
                <option value="btp">Construction &amp; BTP</option>
                <option value="mining">Mining</option>
                <option value="telecom">Télécommunications</option>
                <option value="automobile">Automobile</option>
              </select>
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Description</span>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Décrivez brièvement le contenu de cette vidéo..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md outline-none focus:border-royal-600"
            />
          </label>

          {/* Source selector */}
          <div className="space-y-3 pt-2 border-t border-slate-200">
            <span className="text-xs font-semibold text-slate-700 block">
              Source de la vidéo *
            </span>
            <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, sourceMode: 'link' }))}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  form.sourceMode === 'link'
                    ? 'bg-white text-navy-900 shadow-xs'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>Lien (YouTube, Vimeo, MP4)</span>
              </button>
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, sourceMode: 'upload' }))}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  form.sourceMode === 'upload'
                    ? 'bg-white text-navy-900 shadow-xs'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Importer un fichier</span>
              </button>
            </div>

            {form.sourceMode === 'link' ? (
              <div className="space-y-3">
                <input
                  type="url"
                  value={form.externalUrl}
                  onChange={(e) => setForm({ ...form, externalUrl: e.target.value })}
                  placeholder="https://www.youtube.com/watch?v=... ou https://vimeo.com/... ou https://.../video.mp4"
                  className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none focus:border-royal-600"
                />
                {form.externalUrl.trim() && !parsedExternal && (
                  <p className="text-xs text-red-700">
                    Lien non reconnu. Utilisez une adresse commençant par https:// (YouTube, Vimeo ou fichier MP4/WebM).
                  </p>
                )}
                {parsedExternal && (
                  <div className="space-y-2">
                    <p className="text-xs text-acacia-700 font-medium">
                      Source détectée : {VIDEO_SOURCE_LABELS[parsedExternal.sourceType]}
                    </p>
                    <div className="aspect-video max-w-lg rounded-lg overflow-hidden border border-slate-200 bg-black">
                      <VideoPlayer
                        video={{
                          title: form.title || 'Aperçu vidéo',
                          sourceType: parsedExternal.sourceType,
                          url: parsedExternal.embedUrl,
                          posterUrl: form.posterUrl || parsedExternal.thumbnailUrl,
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-slate-300 hover:border-royal-500 rounded-xl bg-white px-6 py-7 text-center cursor-pointer transition-colors">
                  <Upload className="w-6 h-6 text-royal-600" />
                  <span className="text-sm font-semibold text-navy-900">
                    {uploadingVideo
                      ? 'Enregistrement en cours...'
                      : 'Cliquez pour choisir une vidéo (MP4, WebM, MOV)'}
                  </span>
                  <span className="text-xs text-slate-500">
                    Stockée localement dans votre navigateur · taille maximale 60 Mo
                  </span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime,video/*"
                    onChange={handleVideoFileSelect}
                    disabled={uploadingVideo}
                    className="hidden"
                  />
                </label>

                {form.uploadedStorageUrl && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-3 text-xs text-slate-600 bg-white border border-slate-200 rounded-md px-3 py-2">
                      <span className="font-medium text-navy-900 truncate">
                        {form.uploadedFileName || 'Vidéo importée'}
                      </span>
                      <div className="flex items-center gap-3 shrink-0">
                        {form.uploadedFileSize > 0 && (
                          <span className="font-mono tabular-nums">
                            {formatFileSize(form.uploadedFileSize)}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              uploadedStorageUrl: '',
                              uploadedFileName: '',
                              uploadedFileSize: 0,
                            }))
                          }
                          className="text-red-600 hover:underline font-medium"
                        >
                          Retirer
                        </button>
                      </div>
                    </div>
                    <div className="aspect-video max-w-lg rounded-lg overflow-hidden border border-slate-200 bg-black">
                      <VideoPlayer
                        video={{
                          title: form.title || 'Aperçu vidéo',
                          sourceType: 'upload',
                          url: form.uploadedStorageUrl,
                          posterUrl: form.posterUrl,
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Optional poster / thumbnail */}
          <div className="space-y-3 pt-2 border-t border-slate-200">
            <span className="text-xs font-semibold text-slate-700 block">
              Image de couverture (miniature optionnelle)
            </span>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <label className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 text-xs font-semibold text-navy-900 bg-white border border-slate-300 hover:bg-slate-100 rounded-md cursor-pointer whitespace-nowrap shrink-0">
                <Upload className="w-4 h-4" />
                <span>Importer une miniature</span>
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
                  value={posterUrlInput}
                  onChange={(e) => setPosterUrlInput(e.target.value)}
                  placeholder="Ou coller une URL d’image (https://...)"
                  className="flex-1 min-h-[40px] px-3 text-xs bg-white border border-slate-300 rounded-md outline-none"
                />
                <button
                  type="button"
                  onClick={applyPosterUrl}
                  className="px-3 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-md"
                >
                  Appliquer
                </button>
              </div>
            </div>
            {(form.posterUrl || parsedExternal?.thumbnailUrl) && (
              <div className="flex items-center gap-3">
                <div className="w-32 aspect-video rounded overflow-hidden border border-slate-200 bg-navy-900">
                  <SafeImage
                    src={form.posterUrl || parsedExternal?.thumbnailUrl}
                    alt="Miniature de la vidéo"
                    className="w-full h-full object-cover"
                  />
                </div>
                {form.posterUrl && (
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, posterUrl: '' }))}
                    className="text-xs font-medium text-red-600 hover:underline"
                  >
                    Supprimer la miniature
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Publication options */}
          <div className="flex flex-wrap gap-6 pt-1">
            <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm({ ...form, published: e.target.checked })}
                className="w-4 h-4 rounded border-slate-300 text-royal-600"
              />
              <span>Publier sur le site public</span>
            </label>
            <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                className="w-4 h-4 rounded border-slate-300 text-royal-600"
              />
              <span>Afficher sur la page d’accueil</span>
            </label>
          </div>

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
              disabled={uploadingVideo}
              className="btn-shine px-5 py-2 text-sm font-semibold text-white bg-royal-600 hover:bg-royal-700 disabled:opacity-60 rounded-md"
            >
              {editingId ? 'Enregistrer les modifications' : 'Ajouter la vidéo'}
            </button>
          </div>
        </form>
      )}

      {/* Videos List */}
      {db.videos.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <Film className="w-9 h-9 text-slate-400 mx-auto" />
          <h3 className="text-base font-bold text-navy-900">
            Aucune vidéo enregistrée pour le moment
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Ajoutez vos vidéos de présentation, de chantiers ou de services via un lien YouTube, Vimeo, MP4 ou en important un fichier vidéo depuis votre appareil.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-2 inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-royal-600 hover:bg-royal-700 rounded-md"
          >
            <Plus className="w-4 h-4" />
            <span>Ajouter ma première vidéo</span>
          </button>
        </div>
      ) : (
        <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-4 font-semibold">Vidéo</th>
                  <th className="py-3 px-4 font-semibold">Secteur</th>
                  <th className="py-3 px-4 font-semibold">Source</th>
                  <th className="py-3 px-4 font-semibold">Statut</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {db.videos.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setPreviewVideo(v)}
                          className="group relative w-20 h-12 rounded overflow-hidden border border-slate-200 shrink-0 bg-navy-900"
                          aria-label={`Lire ${v.title}`}
                        >
                          <SafeImage
                            src={v.posterUrl}
                            alt={v.title}
                            className="w-full h-full object-cover"
                            fallbackLabel="Vidéo"
                          />
                          <span className="absolute inset-0 bg-navy-950/40 flex items-center justify-center group-hover:bg-navy-950/25 transition-colors">
                            <Play className="w-4 h-4 text-white fill-white" />
                          </span>
                        </button>
                        <div className="min-w-0">
                          <p className="font-semibold text-navy-900 truncate max-w-xs">
                            {v.title}
                          </p>
                          <p className="text-xs text-slate-500">
                            {v.featured ? 'Accueil & galerie' : 'Galerie uniquement'}
                            {v.fileSize ? ` · ${formatFileSize(v.fileSize)}` : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {SECTOR_LABELS[v.sector] || 'Présentation générale'}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {VIDEO_SOURCE_LABELS[v.sourceType]}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={
                          v.published
                            ? 'text-acacia-700 font-medium'
                            : 'text-slate-500 font-medium'
                        }
                      >
                        {v.published ? 'Publiée' : 'Masquée'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setPreviewVideo(v)}
                          aria-label={`Prévisualiser ${v.title}`}
                          className="p-2 text-slate-600 hover:text-royal-700 hover:bg-royal-50 rounded-md"
                        >
                          <Play className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateVideo(v.id, { published: !v.published })}
                          aria-label={v.published ? 'Masquer la vidéo' : 'Publier la vidéo'}
                          className="p-2 text-slate-600 hover:text-navy-900 hover:bg-slate-100 rounded-md"
                        >
                          {v.published ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(v)}
                          aria-label={`Modifier ${v.title}`}
                          className="p-2 text-slate-600 hover:text-royal-700 hover:bg-royal-50 rounded-md"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(v)}
                          aria-label={`Supprimer ${v.title}`}
                          className="p-2 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-md"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewVideo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-video-preview-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-navy-950/80 backdrop-blur-xs"
            onClick={() => setPreviewVideo(null)}
            aria-hidden="true"
          />
          <div className="relative bg-white rounded-xl border border-slate-200 shadow-2xl max-w-4xl w-full overflow-hidden animate-fade-up">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-4">
              <h3
                id="admin-video-preview-title"
                className="text-sm sm:text-base font-bold text-navy-900 truncate"
              >
                {previewVideo.title}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewVideo(null)}
                aria-label="Fermer l’aperçu vidéo"
                className="w-9 h-9 rounded-md inline-flex items-center justify-center text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="aspect-video bg-black">
              <VideoPlayer video={previewVideo} autoPlay />
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Supprimer cette vidéo ?"
        description={`La vidéo « ${deleteTarget?.title || ''} » sera définitivement retirée du site.`}
        confirmLabel="Supprimer"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteVideo(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
