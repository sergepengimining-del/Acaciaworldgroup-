import { useState } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useAcacia } from '../context/AcaciaContext';
import { PartnerCategory } from '../types/acacia';
import { PARTNER_CATEGORY_LABELS, SECTOR_LABELS } from '../data/seedData';
import { sanitizeUrl } from '../utils/security';
import { PageBannerBackdrop } from '../components/PageBannerBackdrop';
import { Reveal } from '../components/motion/Reveal';

export function PartnersPage() {
  const { db, navigate } = useAcacia();
  const [filter, setFilter] = useState<'all' | PartnerCategory>('all');

  const filtered = db.partners.filter(
    (p) => filter === 'all' || p.category === filter,
  );

  const countBy = (cat: PartnerCategory) =>
    db.partners.filter((p) => p.category === cat).length;

  return (
    <div className="bg-white">
      <section className="relative bg-navy-900 text-white py-16 sm:py-24 overflow-hidden">
        <PageBannerBackdrop
          src={db.templatePhotos.partnersBannerUrl}
          alt="Partenaires ACACIA WORLD GROUP"
        />
        <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-5 animate-fade-up">
            <p className="text-xs font-semibold tracking-wider text-acacia-400">
              Écosystème &amp; Alliances
            </p>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight text-gradient-brand">
              Nos partenaires internationaux
            </h1>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed">
              {db.content.partnersLead}
            </p>
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="py-6 border-b border-slate-200 bg-slate-50">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 flex items-center justify-between flex-wrap gap-4">
          <div
            role="tablist"
            aria-label="Filtrer les partenaires"
            className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto max-w-full"
          >
            {[
              { id: 'all', label: `Tous (${db.partners.length})` },
              { id: 'entreprise', label: `Entreprises (${countBy('entreprise')})` },
              { id: 'fournisseur', label: `Fournisseurs (${countBy('fournisseur')})` },
              { id: 'investisseur', label: `Investisseurs (${countBy('investisseur')})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filter === tab.id}
                onClick={() => setFilter(tab.id as 'all' | PartnerCategory)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 transition-colors ${
                  filter === tab.id
                    ? 'bg-white text-navy-900 shadow-xs'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Directory */}
      <section className="py-16 sm:py-20 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((partner, idx) => {
              const site = sanitizeUrl(partner.website);
              return (
                <Reveal key={partner.id} direction="up" delay={Math.min(idx * 65, 300)}>
                  <article
                    className="card-interactive h-full bg-white border border-slate-200 rounded-xl p-7 flex flex-col justify-between gap-5 hover:border-royal-500/50"
                  >
                  <div className="space-y-3">
                    <p className="text-xs text-slate-500">
                      {PARTNER_CATEGORY_LABELS[partner.category]} ·{' '}
                      {SECTOR_LABELS[partner.sector]}
                    </p>
                    <h2 className="text-xl font-bold text-navy-900">{partner.name}</h2>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {partner.description}
                    </p>
                  </div>
                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span>
                      {partner.country} · Depuis <span className="tabular-nums">{partner.since}</span>
                    </span>
                    {site && (
                      <a
                        href={site}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-royal-700 hover:text-navy-900"
                      >
                        <span>Site</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Collaboration opportunities */}
      <section className="py-16 sm:py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold tracking-wider text-royal-600 mb-2">
              Opportunités de collaboration
            </p>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-navy-900">
              Comment collaborer avec ACACIA WORLD GROUP
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                index: '01',
                title: 'Partenariats techniques & BTP',
                body: 'Co-traitance, groupements d’entreprises (JV), bureaux d’études et sous-traitants qualifiés pour des marchés d’infrastructures.',
              },
              {
                index: '02',
                title: 'Chaîne d’approvisionnement',
                body: 'Fabricants et distributeurs d’équipements miniers, matériels télécoms, matériaux de construction et flottes automobiles.',
              },
              {
                index: '03',
                title: 'Co-investissement & financement',
                body: 'Fonds privés, banques de développement et partenaires stratégiques souhaitant s’associer à des actifs réels porteurs.',
              },
            ].map((item) => (
              <div key={item.index} className="pt-6 border-t border-slate-300 space-y-2.5">
                <p className="font-mono text-xs text-slate-500 tabular-nums">{item.index}</p>
                <h3 className="text-lg font-bold text-navy-900">{item.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
          <div className="mt-12 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate('/investisseurs')}
              className="btn-shine group inline-flex items-center justify-center gap-2 min-h-[44px] px-6 text-sm font-semibold text-white bg-gradient-to-r from-navy-900 to-royal-600 rounded-md"
            >
              <span>Proposer un partenariat</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className="inline-flex items-center justify-center min-h-[44px] px-6 text-sm font-semibold text-navy-900 bg-white border border-slate-300 hover:bg-slate-100 rounded-md transition-colors"
            >
              Contacter la direction
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
