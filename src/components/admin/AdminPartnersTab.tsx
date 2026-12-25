import { FormEvent, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { useAcacia } from '../../context/AcaciaContext';
import { PartnerCategory, PartnerItem, SectorId } from '../../types/acacia';
import { PARTNER_CATEGORY_LABELS, SECTOR_LABELS } from '../../data/seedData';
import { ConfirmModal } from '../ConfirmModal';

type PartnerFormState = Omit<PartnerItem, 'id'>;

const EMPTY_PARTNER: PartnerFormState = {
  name: '',
  category: 'entreprise',
  sector: 'multi',
  country: '',
  description: '',
  website: '',
  since: String(new Date().getFullYear()),
};

export function AdminPartnersTab() {
  const { db, addPartner, updatePartner, deletePartner, showToast } = useAcacia();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PartnerFormState>(EMPTY_PARTNER);
  const [deleteTarget, setDeleteTarget] = useState<PartnerItem | null>(null);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_PARTNER);
    setShowForm(true);
  };

  const openEdit = (p: PartnerItem) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      category: p.category,
      sector: p.sector,
      country: p.country,
      description: p.description,
      website: p.website || '',
      since: p.since,
    });
    setShowForm(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showToast('Le nom du partenaire est requis.', 'error');
      return;
    }
    const payload: PartnerFormState = {
      ...form,
      name: form.name.trim(),
      country: form.country.trim() || 'International',
      description: form.description.trim(),
      website: form.website?.trim() || undefined,
      since: form.since.trim() || String(new Date().getFullYear()),
    };
    if (editingId) {
      updatePartner(editingId, payload);
    } else {
      addPartner(payload);
    }
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-navy-900">Gestion des partenaires</h2>
          <p className="text-sm text-slate-600">
            Administrez les entreprises partenaires, fournisseurs et investisseurs affichés sur le site.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 text-sm font-semibold text-white bg-royal-600 hover:bg-royal-700 rounded-md whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Ajouter un partenaire</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-navy-900">
              {editingId ? 'Modifier le partenaire' : 'Nouveau partenaire'}
            </h3>
            <button type="button" onClick={() => setShowForm(false)} className="text-slate-500">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Nom *</span>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Catégorie</span>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as PartnerCategory })
                }
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none"
              >
                <option value="entreprise">Entreprise partenaire</option>
                <option value="fournisseur">Fournisseur</option>
                <option value="investisseur">Investisseur</option>
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Secteur</span>
              <select
                value={form.sector}
                onChange={(e) =>
                  setForm({ ...form, sector: e.target.value as SectorId | 'multi' })
                }
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none"
              >
                <option value="multi">Multi-secteurs</option>
                <option value="btp">BTP</option>
                <option value="mining">Mining</option>
                <option value="telecom">Télécoms</option>
                <option value="automobile">Automobile</option>
              </select>
            </label>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Pays / Zone</span>
              <input
                type="text"
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Depuis</span>
              <input
                type="text"
                value={form.since}
                onChange={(e) => setForm({ ...form, since: e.target.value })}
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Site web (optionnel)</span>
              <input
                type="url"
                value={form.website || ''}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
                placeholder="https://..."
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none"
              />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Description</span>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md outline-none"
            />
          </label>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-sm text-slate-700 bg-white border border-slate-300 rounded-md"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-royal-600 hover:bg-royal-700 rounded-md"
            >
              {editingId ? 'Enregistrer' : 'Ajouter'}
            </button>
          </div>
        </form>
      )}

      <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="py-3 px-4 font-semibold">Organisation</th>
                <th className="py-3 px-4 font-semibold">Catégorie</th>
                <th className="py-3 px-4 font-semibold">Secteur</th>
                <th className="py-3 px-4 font-semibold">Zone</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {db.partners.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-semibold text-navy-900">{p.name}</td>
                  <td className="py-3 px-4 text-slate-600">
                    {PARTNER_CATEGORY_LABELS[p.category]}
                  </td>
                  <td className="py-3 px-4 text-slate-600">{SECTOR_LABELS[p.sector]}</td>
                  <td className="py-3 px-4 text-slate-600">{p.country}</td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="p-2 text-slate-600 hover:text-royal-700 hover:bg-royal-50 rounded-md"
                        aria-label={`Modifier ${p.name}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
                        className="p-2 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-md"
                        aria-label={`Supprimer ${p.name}`}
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
        title="Supprimer ce partenaire ?"
        description={`« ${deleteTarget?.name || ''} » sera retiré de l’annuaire des partenaires.`}
        confirmLabel="Supprimer"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deletePartner(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
