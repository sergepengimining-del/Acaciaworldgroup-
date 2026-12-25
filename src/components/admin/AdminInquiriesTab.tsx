import { useState } from 'react';
import { Download, Search, Trash2 } from 'lucide-react';
import { useAcacia } from '../../context/AcaciaContext';
import { InquiryStatus } from '../../types/acacia';
import { SECTOR_LABELS } from '../../data/seedData';
import { exportToCsv } from '../../utils/security';
import { ConfirmModal } from '../ConfirmModal';

interface AdminInquiriesTabProps {
  mode: 'contact' | 'investor';
}

const STATUS_OPTIONS: { value: InquiryStatus; label: string }[] = [
  { value: 'nouveau', label: 'Nouveau' },
  { value: 'en_cours', label: 'En cours' },
  { value: 'traite', label: 'Traité' },
];

export function AdminInquiriesTab({ mode }: AdminInquiriesTabProps) {
  const {
    db,
    updateContactStatus,
    deleteContactInquiry,
    updateInvestorStatus,
    deleteInvestorInquiry,
  } = useAcacia();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | InquiryStatus>('all');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const isContact = mode === 'contact';
  const q = query.trim().toLowerCase();

  const filteredContacts = db.contactInquiries.filter((c) => {
    const matchStatus = statusFilter === 'all' || c.status === statusFilter;
    const matchQuery =
      !q ||
      c.fullName.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.subject.toLowerCase().includes(q) ||
      c.organization.toLowerCase().includes(q);
    return matchStatus && matchQuery;
  });

  const filteredInvestors = db.investorInquiries.filter((i) => {
    const matchStatus = statusFilter === 'all' || i.status === statusFilter;
    const matchQuery =
      !q ||
      i.fullName.toLowerCase().includes(q) ||
      i.email.toLowerCase().includes(q) ||
      i.organization.toLowerCase().includes(q) ||
      i.country.toLowerCase().includes(q);
    return matchStatus && matchQuery;
  });

  const handleExport = () => {
    if (isContact) {
      exportToCsv(
        'acacia-demandes-contact.csv',
        ['Date', 'Nom', 'Organisation', 'Email', 'Téléphone', 'Secteur', 'Objet', 'Statut', 'Message'],
        db.contactInquiries.map((c) => [
          new Date(c.createdAt).toLocaleString('fr-FR'),
          c.fullName,
          c.organization,
          c.email,
          c.phone,
          SECTOR_LABELS[c.sector] || c.sector,
          c.subject,
          c.status,
          c.message,
        ]),
      );
    } else {
      exportToCsv(
        'acacia-demandes-investisseurs.csv',
        ['Date', 'Type', 'Nom', 'Organisation', 'Fonction', 'Pays', 'Email', 'Téléphone', 'Secteur', 'Fourchette', 'Statut', 'Message'],
        db.investorInquiries.map((i) => [
          new Date(i.createdAt).toLocaleString('fr-FR'),
          i.formType === 'investisseur' ? 'Investisseur' : 'Partenariat',
          i.fullName,
          i.organization,
          i.role,
          i.country,
          i.email,
          i.phone,
          SECTOR_LABELS[i.sectorInterest] || i.sectorInterest,
          i.investmentRange,
          i.status,
          i.message,
        ]),
      );
    }
  };

  const countTotal = isContact ? db.contactInquiries.length : db.investorInquiries.length;
  const countShown = isContact ? filteredContacts.length : filteredInvestors.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-navy-900">
            {isContact ? 'Demandes de contact' : 'Demandes d’investissement & partenariats'}
          </h2>
          <p className="text-sm text-slate-600">
            Consultez, qualifiez et exportez les demandes soumises depuis les formulaires publics.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          disabled={countTotal === 0}
          className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 text-xs font-semibold text-navy-900 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-md whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>Exporter CSV</span>
        </button>
      </div>

      {/* Search & Status filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher par nom, société, email..."
            className="w-full min-h-[40px] pl-9 pr-3 text-sm bg-white border border-slate-300 rounded-md outline-none focus:border-royal-600"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | InquiryStatus)}
          className="min-h-[40px] px-3 text-sm bg-white border border-slate-300 rounded-md outline-none"
        >
          <option value="all">Tous les statuts</option>
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {countShown === 0 ? (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-12 text-center space-y-2">
          <p className="text-sm font-semibold text-navy-900">
            {countTotal === 0
              ? 'Aucune demande reçue pour le moment.'
              : 'Aucun résultat ne correspond à votre recherche.'}
          </p>
          <p className="text-xs text-slate-500">
            {isContact
              ? 'Les messages envoyés depuis la page Contact apparaîtront automatiquement ici.'
              : 'Les demandes de partenariat et d’investissement apparaîtront automatiquement ici.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {isContact
            ? filteredContacts.map((c) => (
                <article
                  key={c.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500">
                        {SECTOR_LABELS[c.sector] || c.sector} ·{' '}
                        <span className="tabular-nums">
                          {new Date(c.createdAt).toLocaleString('fr-FR')}
                        </span>
                      </p>
                      <h3 className="text-base font-bold text-navy-900 mt-0.5">{c.subject}</h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {c.fullName}
                        {c.organization ? ` · ${c.organization}` : ''} ·{' '}
                        <a href={`mailto:${c.email}`} className="text-royal-700 hover:underline">
                          {c.email}
                        </a>
                        {c.phone ? ` · ${c.phone}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={c.status}
                        onChange={(e) =>
                          updateContactStatus(c.id, e.target.value as InquiryStatus)
                        }
                        className="min-h-[36px] px-2.5 text-xs font-medium bg-slate-50 border border-slate-300 rounded-md"
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => setDeleteId(c.id)}
                        aria-label="Supprimer cette demande"
                        className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line pt-2 border-t border-slate-100">
                    {c.message}
                  </p>
                </article>
              ))
            : filteredInvestors.map((i) => (
                <article
                  key={i.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500">
                        <span className="font-semibold text-royal-700">
                          {i.formType === 'investisseur' ? 'Investisseur' : 'Partenariat'}
                        </span>{' '}
                        · {SECTOR_LABELS[i.sectorInterest] || i.sectorInterest} ·{' '}
                        <span className="tabular-nums">
                          {new Date(i.createdAt).toLocaleString('fr-FR')}
                        </span>
                      </p>
                      <h3 className="text-base font-bold text-navy-900 mt-0.5">
                        {i.organization} — {i.fullName}
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {[i.role, i.country, i.investmentRange].filter(Boolean).join(' · ')}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        <a href={`mailto:${i.email}`} className="text-royal-700 hover:underline">
                          {i.email}
                        </a>
                        {i.phone ? ` · ${i.phone}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={i.status}
                        onChange={(e) =>
                          updateInvestorStatus(i.id, e.target.value as InquiryStatus)
                        }
                        className="min-h-[36px] px-2.5 text-xs font-medium bg-slate-50 border border-slate-300 rounded-md"
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => setDeleteId(i.id)}
                        aria-label="Supprimer ce dossier"
                        className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line pt-2 border-t border-slate-100">
                    {i.message}
                  </p>
                </article>
              ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteId)}
        title="Supprimer cette demande ?"
        description="Cette action est définitive. Exportez un CSV avant si vous souhaitez archiver l’échange."
        confirmLabel="Supprimer"
        danger
        onCancel={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) {
            if (isContact) deleteContactInquiry(deleteId);
            else deleteInvestorInquiry(deleteId);
          }
          setDeleteId(null);
        }}
      />
    </div>
  );
}
