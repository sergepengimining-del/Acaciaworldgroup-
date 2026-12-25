import { FormEvent, useState } from 'react';
import { Save } from 'lucide-react';
import { useAcacia } from '../../context/AcaciaContext';

export function AdminContentTab() {
  const { db, updateContent } = useAcacia();
  const [form, setForm] = useState({ ...db.content });
  const [values, setValues] = useState(db.content.values.map((v) => ({ ...v })));
  const [commitPointsText, setCommitPointsText] = useState(
    db.content.commitmentPoints.join('\n'),
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    updateContent({
      ...form,
      values,
      commitmentPoints: commitPointsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-navy-900">Textes &amp; contenus du site</h2>
          <p className="text-sm text-slate-600">
            Modifiez directement les titres, slogans, présentations, vision, mission et valeurs.
          </p>
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 text-sm font-semibold text-white bg-royal-600 hover:bg-royal-700 rounded-md whitespace-nowrap shrink-0"
        >
          <Save className="w-4 h-4" />
          <span>Enregistrer tout</span>
        </button>
      </div>

      {/* Accueil */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-navy-900">Page Accueil</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Nom de l’entreprise</span>
            <input
              type="text"
              value={form.companyName}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
              className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-md"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Slogan</span>
            <input
              type="text"
              value={form.slogan}
              onChange={(e) => setForm({ ...form, slogan: e.target.value })}
              className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-md"
            />
          </label>
        </div>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-700">Titre principal (Hero)</span>
          <input
            type="text"
            value={form.heroTitle}
            onChange={(e) => setForm({ ...form, heroTitle: e.target.value })}
            className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-md"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-700">Sous-titre (Hero)</span>
          <textarea
            rows={2}
            value={form.heroSubtitle}
            onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-700">Titre d’introduction</span>
          <input
            type="text"
            value={form.introHeading}
            onChange={(e) => setForm({ ...form, introHeading: e.target.value })}
            className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-md"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-700">Texte d’introduction</span>
          <textarea
            rows={3}
            value={form.introBody}
            onChange={(e) => setForm({ ...form, introBody: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
          />
        </label>
      </div>

      {/* À propos */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-navy-900">Page À propos</h3>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-700">Chapô de présentation</span>
          <textarea
            rows={2}
            value={form.aboutLead}
            onChange={(e) => setForm({ ...form, aboutLead: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-700">Histoire &amp; organisation</span>
          <textarea
            rows={3}
            value={form.aboutHistory}
            onChange={(e) => setForm({ ...form, aboutHistory: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
          />
        </label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Notre vision</span>
            <textarea
              rows={3}
              value={form.visionBody}
              onChange={(e) => setForm({ ...form, visionBody: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Notre mission</span>
            <textarea
              rows={3}
              value={form.missionBody}
              onChange={(e) => setForm({ ...form, missionBody: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </label>
        </div>

        <div className="pt-2 space-y-3">
          <p className="text-xs font-semibold text-slate-700">Valeurs fondamentales</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {values.map((val, i) => (
              <div key={i} className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                <input
                  type="text"
                  value={val.title}
                  onChange={(e) => {
                    const next = [...values];
                    next[i] = { ...next[i], title: e.target.value };
                    setValues(next);
                  }}
                  className="w-full min-h-[38px] px-2.5 text-sm font-semibold bg-white border border-slate-300 rounded"
                />
                <textarea
                  rows={2}
                  value={val.description}
                  onChange={(e) => {
                    const next = [...values];
                    next[i] = { ...next[i], description: e.target.value };
                    setValues(next);
                  }}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
                />
              </div>
            ))}
          </div>
        </div>

        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-700">
            Engagements clients &amp; partenaires (une ligne par engagement)
          </span>
          <textarea
            rows={4}
            value={commitPointsText}
            onChange={(e) => setCommitPointsText(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
          />
        </label>
      </div>

      {/* Introductions des autres pages */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-navy-900">Pages Partenaires, Investisseurs &amp; Contact</h3>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-700">Introduction Partenaires</span>
          <textarea
            rows={2}
            value={form.partnersLead}
            onChange={(e) => setForm({ ...form, partnersLead: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-700">Introduction Investisseurs</span>
          <textarea
            rows={2}
            value={form.investorsLead}
            onChange={(e) => setForm({ ...form, investorsLead: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-700">Introduction Contact</span>
          <textarea
            rows={2}
            value={form.contactLead}
            onChange={(e) => setForm({ ...form, contactLead: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
          />
        </label>
      </div>
    </form>
  );
}
