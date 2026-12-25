import { FormEvent, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { useAcacia } from '../../context/AcaciaContext';
import { InvestmentOpportunity, SectorId } from '../../types/acacia';
import { SECTOR_LABELS } from '../../data/seedData';
import { ConfirmModal } from '../ConfirmModal';

type OppForm = {
  title: string;
  sector: SectorId;
  location: string;
  targetAmount: string;
  horizon: string;
  stage: InvestmentOpportunity['stage'];
  summary: string;
  highlightsText: string;
};

const EMPTY_OPP: OppForm = {
  title: '',
  sector: 'btp',
  location: '',
  targetAmount: '',
  horizon: '36 mois',
  stage: 'Ouvert',
  summary: '',
  highlightsText: '',
};

export function AdminOpportunitiesTab() {
  const { db, addOpportunity, updateOpportunity, deleteOpportunity, showToast } = useAcacia();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<OppForm>(EMPTY_OPP);
  const [deleteTarget, setDeleteTarget] = useState<InvestmentOpportunity | null>(null);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_OPP);
    setShowForm(true);
  };

  const openEdit = (o: InvestmentOpportunity) => {
    setEditingId(o.id);
    setForm({
      title: o.title,
      sector: o.sector,
      location: o.location,
      targetAmount: o.targetAmount,
      horizon: o.horizon,
      stage: o.stage,
      summary: o.summary,
      highlightsText: o.highlights.join('\n'),
    });
    setShowForm(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      showToast('Le titre du programme est requis.', 'error');
      return;
    }
    const payload = {
      title: form.title.trim(),
      sector: form.sector,
      location: form.location.trim() || 'À préciser',
      targetAmount: form.targetAmount.trim() || 'Sur demande',
      horizon: form.horizon.trim() || 'À définir',
      stage: form.stage,
      summary: form.summary.trim(),
      highlights: form.highlightsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    };
    if (editingId) {
      updateOpportunity(editingId, payload);
    } else {
      addOpportunity(payload);
    }
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-navy-900">Opportunités d’investissement</h2>
          <p className="text-sm text-slate-600">
            Gérez les programmes ouverts affichés sur la page Investisseurs.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 text-sm font-semibold text-white bg-royal-600 hover:bg-royal-700 rounded-md whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Nouveau programme</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-navy-900">
              {editingId ? 'Modifier le programme' : 'Nouvelle opportunité'}
            </h3>
            <button type="button" onClick={() => setShowForm(false)} className="text-slate-500">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Titre *</span>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none"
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
                <span className="text-xs font-semibold text-slate-700">Phase</span>
                <select
                  value={form.stage}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      stage: e.target.value as InvestmentOpportunity['stage'],
                    })
                  }
                  className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none"
                >
                  <option value="Ouvert">Ouvert</option>
                  <option value="En structuration">En structuration</option>
                  <option value="Clôture prochaine">Clôture prochaine</option>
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
              <span className="text-xs font-semibold text-slate-700">Montant cible</span>
              <input
                type="text"
                value={form.targetAmount}
                onChange={(e) => setForm({ ...form, targetAmount: e.target.value })}
                placeholder="Ex. 2,5 M USD"
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Horizon</span>
              <input
                type="text"
                value={form.horizon}
                onChange={(e) => setForm({ ...form, horizon: e.target.value })}
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none"
              />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Présentation</span>
            <textarea
              rows={2}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md outline-none"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">
              Points clés (une ligne par argument)
            </span>
            <textarea
              rows={3}
              value={form.highlightsText}
              onChange={(e) => setForm({ ...form, highlightsText: e.target.value })}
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
              {editingId ? 'Enregistrer' : 'Publier'}
            </button>
          </div>
        </form>
      )}

      <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="py-3 px-4 font-semibold">Programme</th>
                <th className="py-3 px-4 font-semibold">Secteur</th>
                <th className="py-3 px-4 font-semibold">Ticket cible</th>
                <th className="py-3 px-4 font-semibold">Phase</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {db.opportunities.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-semibold text-navy-900">{o.title}</td>
                  <td className="py-3 px-4 text-slate-600">{SECTOR_LABELS[o.sector]}</td>
                  <td className="py-3 px-4 font-mono text-xs text-navy-900 tabular-nums">
                    {o.targetAmount}
                  </td>
                  <td className="py-3 px-4 text-slate-600">{o.stage}</td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(o)}
                        className="p-2 text-slate-600 hover:text-royal-700 hover:bg-royal-50 rounded-md"
                        aria-label={`Modifier ${o.title}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(o)}
                        className="p-2 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-md"
                        aria-label={`Supprimer ${o.title}`}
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
        title="Supprimer cette opportunité ?"
        description={`Le programme « ${deleteTarget?.title || ''} » sera retiré de la page Investisseurs.`}
        confirmLabel="Supprimer"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteOpportunity(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
