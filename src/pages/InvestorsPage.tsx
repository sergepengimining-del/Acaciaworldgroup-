import { FormEvent, useState } from 'react';
import { ArrowRight, Check, CheckCircle2, Send } from 'lucide-react';
import { useAcacia } from '../context/AcaciaContext';
import { InvestorFormType, SectorId } from '../types/acacia';
import { SECTOR_LABELS } from '../data/seedData';
import { isValidEmail } from '../utils/security';
import { PageBannerBackdrop } from '../components/PageBannerBackdrop';
import { Reveal } from '../components/motion/Reveal';
import { AnimatedCounter } from '../components/motion/AnimatedCounter';

export function InvestorsPage() {
  const { db, submitInvestorInquiry } = useAcacia();
  const [formType, setFormType] = useState<InvestorFormType>('partenariat');
  const [selectedOppId, setSelectedOppId] = useState<string>('');
  const [fullName, setFullName] = useState('');
  const [organization, setOrganization] = useState('');
  const [role, setRole] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('');
  const [sectorInterest, setSectorInterest] = useState<SectorId | 'multi'>('multi');
  const [investmentRange, setInvestmentRange] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSelectOpportunity = (oppId: string, sector: SectorId) => {
    setFormType('investisseur');
    setSelectedOppId(oppId);
    setSectorInterest(sector);
    setSubmitted(false);
    document.getElementById('investor-form-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (fullName.trim().length < 2) {
      setError('Veuillez indiquer votre nom complet.');
      return;
    }
    if (organization.trim().length < 2) {
      setError('Veuillez préciser votre société ou fonds.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Veuillez saisir une adresse email professionnelle valide.');
      return;
    }
    if (message.trim().length < 15) {
      setError('Veuillez détailler votre proposition ou demande (15 caractères min.).');
      return;
    }

    submitInvestorInquiry({
      formType,
      fullName: fullName.trim(),
      organization: organization.trim(),
      role: role.trim(),
      email: email.trim(),
      phone: phone.trim(),
      country: country.trim(),
      sectorInterest,
      opportunityId: selectedOppId || undefined,
      investmentRange: investmentRange.trim(),
      message: message.trim(),
    });

    setSubmitted(true);
    setFullName('');
    setOrganization('');
    setRole('');
    setEmail('');
    setPhone('');
    setCountry('');
    setInvestmentRange('');
    setMessage('');
    setSelectedOppId('');
  };

  return (
    <div className="bg-white">
      {/* Header */}
      <section className="relative bg-navy-900 text-white py-16 sm:py-24 overflow-hidden">
        <PageBannerBackdrop
          src={db.templatePhotos.investorsBannerUrl}
          alt="Investisseurs ACACIA WORLD GROUP"
        />
        <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-5 animate-fade-up">
            <p className="text-xs font-semibold tracking-wider text-acacia-400">
              Relations investisseurs &amp; développement
            </p>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight text-gradient-brand">
              Investir et bâtir avec ACACIA WORLD GROUP
            </h1>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed">
              {db.content.investorsLead}
            </p>
          </div>

          <div className="mt-12 pt-8 border-t border-white/15 grid grid-cols-1 sm:grid-cols-3 gap-8">
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-medium text-white tabular-nums">
                <AnimatedCounter value={db.opportunities.length} suffix=" programmes" duration={1000} />
              </p>
              <p className="text-xs text-slate-300 mt-1">Ouverts au co-investissement</p>
            </div>
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-medium text-acacia-400 tabular-nums">
                <AnimatedCounter value={db.services.length} suffix=" secteurs" duration={900} />
              </p>
              <p className="text-xs text-slate-300 mt-1">Diversification sur actifs réels</p>
            </div>
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-medium text-white tabular-nums">
                Direct
              </p>
              <p className="text-xs text-slate-300 mt-1">Accès à la direction générale</p>
            </div>
          </div>
        </div>
      </section>

      {/* Open Investment Opportunities */}
      <section className="py-16 sm:py-24 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold tracking-wider text-royal-600 mb-2">
              Projets ouverts aux investissements
            </p>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-navy-900">
              Opportunités stratégiques en cours de structuration
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {db.opportunities.map((opp, idx) => (
              <Reveal key={opp.id} direction="up" delay={Math.min(idx * 80, 280)}>
                <article
                  className="card-interactive h-full bg-white border border-slate-200 rounded-xl p-7 sm:p-8 flex flex-col justify-between gap-6 hover:border-royal-500/50"
                >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      {SECTOR_LABELS[opp.sector]} · {opp.location}
                    </span>
                    <span
                      className={
                        opp.stage === 'Ouvert'
                          ? 'text-acacia-700 font-semibold'
                          : 'text-royal-700 font-semibold'
                      }
                    >
                      {opp.stage}
                    </span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold text-navy-900">
                    {opp.title}
                  </h3>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    {opp.summary}
                  </p>
                  <ul className="space-y-2 pt-1">
                    {opp.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-2.5 text-sm text-slate-700">
                        <Check className="w-4 h-4 text-acacia-600 shrink-0 mt-0.5" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-6">
                    <div>
                      <p className="text-[11px] text-slate-500">Ticket cible</p>
                      <p className="font-mono text-base font-medium text-navy-900 tabular-nums">
                        {opp.targetAmount}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500">Horizon</p>
                      <p className="font-mono text-base font-medium text-navy-900 tabular-nums">
                        {opp.horizon}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectOpportunity(opp.id, opp.sector)}
                    className="btn-shine group inline-flex items-center justify-center gap-2 min-h-[42px] px-4 text-sm font-semibold text-white bg-gradient-to-r from-navy-900 to-royal-600 rounded-md whitespace-nowrap shrink-0"
                  >
                    <span>Manifester un intérêt</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </button>
                </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Dual Forms: Partnership Request / Investor Contact */}
      <section id="investor-form-section" className="py-16 sm:py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5 space-y-6">
            <p className="text-xs font-semibold tracking-wider text-acacia-700">
              Dossiers &amp; Prise de contact
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-navy-900">
              Soumettre une demande de partenariat ou d’investissement
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Sélectionnez le type de démarche ci-contre. Toutes les demandes sont enregistrées de façon confidentielle et consultables uniquement dans l’espace administrateur.
            </p>
            <div className="pt-4 border-t border-slate-200 space-y-4 text-sm text-slate-700">
              <div>
                <p className="font-semibold text-navy-900">Partenariat commercial &amp; technique</p>
                <p className="text-slate-600 mt-0.5">
                  Joint-ventures, contrats cadres, distribution d’équipements, sous-traitance qualifiée.
                </p>
              </div>
              <div>
                <p className="font-semibold text-navy-900">Relations investisseurs</p>
                <p className="text-slate-600 mt-0.5">
                  Présentation confidentielle des dossiers, financements de flotte et co-développement d’infrastructures.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
              {/* Segmented switch between the 2 requested forms */}
              <div
                role="tablist"
                aria-label="Type de demande"
                className="grid grid-cols-1 sm:grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={formType === 'partenariat'}
                  onClick={() => {
                    setFormType('partenariat');
                    setSubmitted(false);
                  }}
                  className={`py-2.5 px-4 text-sm font-semibold rounded-md transition-colors ${
                    formType === 'partenariat'
                      ? 'bg-white text-navy-900 shadow-xs'
                      : 'text-slate-600 hover:text-navy-900'
                  }`}
                >
                  Demande de partenariat
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={formType === 'investisseur'}
                  onClick={() => {
                    setFormType('investisseur');
                    setSubmitted(false);
                  }}
                  className={`py-2.5 px-4 text-sm font-semibold rounded-md transition-colors ${
                    formType === 'investisseur'
                      ? 'bg-white text-navy-900 shadow-xs'
                      : 'text-slate-600 hover:text-navy-900'
                  }`}
                >
                  Contact investisseur
                </button>
              </div>

              {submitted ? (
                <div className="py-10 text-center space-y-3">
                  <CheckCircle2 className="w-10 h-10 text-acacia-600 mx-auto" />
                  <h3 className="text-xl font-bold text-navy-900">
                    Dossier transmis avec succès
                  </h3>
                  <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                    Notre direction des investissements et partenariats a bien enregistré votre demande et vous contactera dans les meilleurs délais.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="mt-4 px-5 py-2.5 text-sm font-semibold text-navy-900 border border-slate-300 rounded-md hover:bg-slate-50"
                  >
                    Nouvelle demande
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  {error && (
                    <div
                      role="alert"
                      className="px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-md"
                    >
                      {error}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-slate-700">Nom complet *</span>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 text-sm border border-slate-300 rounded-md focus:border-royal-600 focus:ring-1 focus:ring-royal-600 outline-none"
                      />
                    </label>
                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-slate-700">
                        Société / Fonds / Institution *
                      </span>
                      <input
                        type="text"
                        required
                        value={organization}
                        onChange={(e) => setOrganization(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 text-sm border border-slate-300 rounded-md focus:border-royal-600 focus:ring-1 focus:ring-royal-600 outline-none"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-slate-700">Fonction</span>
                      <input
                        type="text"
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        placeholder="Directeur, Investisseur, Associé..."
                        className="w-full min-h-[44px] px-3.5 text-sm border border-slate-300 rounded-md focus:border-royal-600 focus:ring-1 focus:ring-royal-600 outline-none"
                      />
                    </label>
                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-slate-700">Pays</span>
                      <input
                        type="text"
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        placeholder="Ex. RDC, France, Émirats..."
                        className="w-full min-h-[44px] px-3.5 text-sm border border-slate-300 rounded-md focus:border-royal-600 focus:ring-1 focus:ring-royal-600 outline-none"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-slate-700">Email professionnel *</span>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 text-sm border border-slate-300 rounded-md focus:border-royal-600 focus:ring-1 focus:ring-royal-600 outline-none"
                      />
                    </label>
                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-slate-700">Téléphone</span>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 text-sm border border-slate-300 rounded-md focus:border-royal-600 focus:ring-1 focus:ring-royal-600 outline-none"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-slate-700">Secteur d’intérêt</span>
                      <select
                        value={sectorInterest}
                        onChange={(e) => setSectorInterest(e.target.value as SectorId | 'multi')}
                        className="w-full min-h-[44px] px-3.5 text-sm bg-white border border-slate-300 rounded-md focus:border-royal-600 focus:ring-1 focus:ring-royal-600 outline-none"
                      >
                        <option value="multi">Multi-secteurs</option>
                        <option value="btp">Construction &amp; BTP</option>
                        <option value="mining">Mining</option>
                        <option value="telecom">Télécommunications</option>
                        <option value="automobile">Automobile</option>
                      </select>
                    </label>

                    {formType === 'investisseur' ? (
                      <label className="block space-y-1.5">
                        <span className="text-xs font-semibold text-slate-700">
                          Fourchette d’investissement
                        </span>
                        <input
                          type="text"
                          value={investmentRange}
                          onChange={(e) => setInvestmentRange(e.target.value)}
                          placeholder="Ex. 500 k – 2 M USD"
                          className="w-full min-h-[44px] px-3.5 text-sm border border-slate-300 rounded-md focus:border-royal-600 focus:ring-1 focus:ring-royal-600 outline-none"
                        />
                      </label>
                    ) : (
                      <label className="block space-y-1.5">
                        <span className="text-xs font-semibold text-slate-700">
                          Type de partenariat
                        </span>
                        <input
                          type="text"
                          value={investmentRange}
                          onChange={(e) => setInvestmentRange(e.target.value)}
                          placeholder="Fournisseur, JV, sous-traitance..."
                          className="w-full min-h-[44px] px-3.5 text-sm border border-slate-300 rounded-md focus:border-royal-600 focus:ring-1 focus:ring-royal-600 outline-none"
                        />
                      </label>
                    )}
                  </div>

                  {formType === 'investisseur' && db.opportunities.length > 0 && (
                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-slate-700">
                        Programme ciblé (optionnel)
                      </span>
                      <select
                        value={selectedOppId}
                        onChange={(e) => setSelectedOppId(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 text-sm bg-white border border-slate-300 rounded-md focus:border-royal-600 focus:ring-1 focus:ring-royal-600 outline-none"
                      >
                        <option value="">Demande générale d’investissement</option>
                        {db.opportunities.map((opp) => (
                          <option key={opp.id} value={opp.id}>
                            {opp.title} ({opp.targetAmount})
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-slate-700">
                      Présentation de votre demande *
                    </span>
                    <textarea
                      required
                      rows={5}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Décrivez vos objectifs, votre mandat d’investissement ou les synergies envisagées..."
                      className="w-full px-3.5 py-3 text-sm border border-slate-300 rounded-md focus:border-royal-600 focus:ring-1 focus:ring-royal-600 outline-none resize-y"
                    />
                  </label>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="submit"
                      className="btn-shine inline-flex items-center justify-center gap-2 min-h-[44px] px-6 text-sm font-semibold text-white bg-gradient-to-r from-navy-900 via-royal-700 to-royal-600 rounded-md"
                    >
                      <Send className="w-4 h-4" />
                      <span>
                        {formType === 'partenariat'
                          ? 'Soumettre le partenariat'
                          : 'Envoyer la demande investisseur'}
                      </span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
