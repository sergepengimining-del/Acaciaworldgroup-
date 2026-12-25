import { ChangeEvent, FormEvent, useState } from 'react';
import { Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { useAcacia } from '../../context/AcaciaContext';
import { ProjectItem, ProjectStatus, SectorId } from '../../types/acacia';
import { ASSET_IMAGES, SECTOR_LABELS } from '../../data/seedData';
import { compressImageToDataUrl } from '../../utils/security';
import { SafeImage } from '../SafeImage';
import { ConfirmModal } from '../ConfirmModal';

type ProjectFormState = {
  title: string;
  sector: SectorId;
  status: ProjectStatus;
  location: string;
  year: string;
  client: string;
  summary: string;
  description: string;
  scopeText: string;
  metricLabel: string;
  metricValue: string;
  images: string[];
  featured: boolean;
};

const EMPTY_FORM: ProjectFormState = {
  title: '',
  sector: 'btp',
  status: 'en_cours',
  location: '',
  year: String(new Date().getFullYear()),
  client: '',
  summary: '',
  description: '',
  scopeText: '',
  metricLabel: 'Avancement',
  metricValue: '0%',
  images: [],
  featured: false,
};

export function AdminProjectsTab() {
  const { db, addProject, updateProject, deleteProject, showToast } = useAcacia();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<ProjectFormState>(EMPTY_FORM);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<ProjectItem | null>(null);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setImageUrlInput('');
    setShowForm(true);
  };

  const openEdit = (p: ProjectItem) => {
    setEditingId(p.id);
    setForm({
      title: p.title,
      sector: p.sector,
      status: p.status,
      location: p.location,
      year: p.year,
      client: p.client,
      summary: p.summary,
      description: p.description,
      scopeText: p.scope.join('\n'),
      metricLabel: p.metricLabel,
      metricValue: p.metricValue,
      images: [...p.images],
      featured: p.featured,
    });
    setImageUrlInput('');
    setShowForm(true);
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    try {
      const compressed = await Promise.all(
        files.slice(0, 4).map((f) => compressImageToDataUrl(f, 1100, 0.78)),
      );
      setForm((prev) => ({ ...prev, images: [...prev.images, ...compressed] }));
      showToast(`${compressed.length} photo(s) ajoutée(s) au projet.`);
    } catch {
      showToast('Erreur lors du chargement de la photo.', 'error');
    }
    e.target.value = '';
  };

  const addImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    setForm((prev) => ({ ...prev, images: [...prev.images, trimmed] }));
    setImageUrlInput('');
  };

  const removeImage = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== idx),
    }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      showToast('Le titre du projet est requis.', 'error');
      return;
    }
    const fallbackImg = ASSET_IMAGES[form.sector];
    const payload = {
      title: form.title.trim(),
      sector: form.sector,
      status: form.status,
      location: form.location.trim() || 'À préciser',
      year: form.year.trim() || String(new Date().getFullYear()),
      client: form.client.trim() || 'Client confidentiel',
      summary: form.summary.trim(),
      description: form.description.trim() || form.summary.trim(),
      scope: form.scopeText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      metricLabel: form.metricLabel.trim() || 'Statut',
      metricValue: form.metricValue.trim() || (form.status === 'termine' ? '100%' : 'En cours'),
      images: form.images.length > 0 ? form.images : [fallbackImg],
      featured: form.featured,
    };

    if (editingId) {
      updateProject(editingId, payload);
    } else {
      addProject(payload);
    }
    setShowForm(false);
    setEditingId(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-navy-900">Gestion des projets &amp; photos</h2>
          <p className="text-sm text-slate-600">
            Ajoutez de nouveaux projets, gérez leurs photos et mettez à jour leur statut.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 text-sm font-semibold text-white bg-royal-600 hover:bg-royal-700 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Nouveau projet</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-navy-900">
              {editingId ? 'Modifier le projet' : 'Ajouter un nouveau projet'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-slate-500 hover:text-slate-800"
              aria-label="Fermer le formulaire"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Titre du projet *</span>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none focus:border-royal-600"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">Secteur</span>
                <select
                  value={form.sector}
                  onChange={(e) => setForm({ ...form, sector: e.target.value as SectorId })}
                  className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none"
                >
                  <option value="btp">BTP</option>
                  <option value="mining">Mining</option>
                  <option value="telecom">Télécoms</option>
                  <option value="automobile">Automobile</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">Statut</span>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as ProjectStatus })}
                  className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none"
                >
                  <option value="en_cours">En cours</option>
                  <option value="termine">Terminé</option>
                </select>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Localisation</span>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Année</span>
              <input
                type="text"
                value={form.year}
                onChange={(e) => setForm({ ...form, year: e.target.value })}
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Client / Maître d’ouvrage</span>
              <input
                type="text"
                value={form.client}
                onChange={(e) => setForm({ ...form, client: e.target.value })}
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Libellé de l’indicateur</span>
              <input
                type="text"
                value={form.metricLabel}
                onChange={(e) => setForm({ ...form, metricLabel: e.target.value })}
                placeholder="Ex. Surface livrée, Avancement..."
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Valeur</span>
              <input
                type="text"
                value={form.metricValue}
                onChange={(e) => setForm({ ...form, metricValue: e.target.value })}
                placeholder="Ex. 12 000 m² ou 80%"
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Résumé court</span>
            <textarea
              rows={2}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md outline-none"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Description détaillée</span>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md outline-none"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">
              Périmètre d’exécution (une ligne par élément)
            </span>
            <textarea
              rows={3}
              value={form.scopeText}
              onChange={(e) => setForm({ ...form, scopeText: e.target.value })}
              placeholder={'Gros œuvre\nLots techniques\nVRD'}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md outline-none"
            />
          </label>

          {/* Photos manager */}
          <div className="space-y-3 pt-2 border-t border-slate-200">
            <span className="text-xs font-semibold text-slate-700 block">
              Galerie photos du projet
            </span>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <label className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 text-xs font-semibold text-navy-900 bg-white border border-slate-300 hover:bg-slate-100 rounded-md cursor-pointer whitespace-nowrap shrink-0">
                <Upload className="w-4 h-4" />
                <span>Importer des photos</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileUpload}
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
                  onClick={addImageUrl}
                  className="px-3 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-md"
                >
                  Ajouter
                </button>
              </div>
            </div>
            {form.images.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                {form.images.map((img, i) => (
                  <div
                    key={`${img.slice(0, 24)}-${i}`}
                    className="relative aspect-[4/3] rounded-md overflow-hidden border border-slate-200 bg-slate-200"
                  >
                    <SafeImage
                      src={img}
                      alt={`Photo ${i + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(i)}
                      aria-label="Supprimer cette photo"
                      className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-red-600 text-white flex items-center justify-center hover:bg-red-700"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => setForm({ ...form, featured: e.target.checked })}
              className="w-4 h-4 rounded border-slate-300 text-royal-600"
            />
            <span>Mettre en avant sur la page d’accueil</span>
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
              className="px-5 py-2 text-sm font-semibold text-white bg-royal-600 hover:bg-royal-700 rounded-md"
            >
              {editingId ? 'Enregistrer' : 'Créer le projet'}
            </button>
          </div>
        </form>
      )}

      {/* Projects List */}
      <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="py-3 px-4 font-semibold">Projet</th>
                <th className="py-3 px-4 font-semibold">Secteur</th>
                <th className="py-3 px-4 font-semibold">Statut</th>
                <th className="py-3 px-4 font-semibold">Photos</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {db.projects.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-14 h-10 rounded overflow-hidden border border-slate-200 shrink-0 bg-navy-900">
                        <SafeImage
                          src={p.images[0]}
                          alt={p.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div>
                        <p className="font-semibold text-navy-900">{p.title}</p>
                        <p className="text-xs text-slate-500">
                          {p.location} · <span className="tabular-nums">{p.year}</span>
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                    {SECTOR_LABELS[p.sector]}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span
                      className={
                        p.status === 'termine'
                          ? 'text-acacia-700 font-medium'
                          : 'text-royal-700 font-medium'
                      }
                    >
                      {p.status === 'termine' ? 'Terminé' : 'En cours'}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">
                    {p.images.length}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        aria-label={`Modifier ${p.title}`}
                        className="p-2 text-slate-600 hover:text-royal-700 hover:bg-royal-50 rounded-md"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
                        aria-label={`Supprimer ${p.title}`}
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

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Supprimer ce projet ?"
        description={`Le projet « ${deleteTarget?.title || ''} » et ses photos associées seront retirés du site.`}
        confirmLabel="Supprimer"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteProject(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
