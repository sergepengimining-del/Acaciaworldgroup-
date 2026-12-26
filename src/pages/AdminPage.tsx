import { useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Briefcase,
  Building2,
  CloudUpload,
  FileText,
  FolderKanban,
  Handshake,
  HardDrive,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Mail,
  Megaphone,
  Settings,
  TrendingUp,
  Video,
} from 'lucide-react';
import { useAcacia } from '../context/AcaciaContext';
import { AdminLogin } from '../components/admin/AdminLogin';
import { AdminProjectsTab } from '../components/admin/AdminProjectsTab';
import { AdminServicesTab } from '../components/admin/AdminServicesTab';
import { AdminPartnersTab } from '../components/admin/AdminPartnersTab';
import { AdminOpportunitiesTab } from '../components/admin/AdminOpportunitiesTab';
import { AdminInquiriesTab } from '../components/admin/AdminInquiriesTab';
import { AdminContentTab } from '../components/admin/AdminContentTab';
import { AdminTemplatePhotosTab } from '../components/admin/AdminTemplatePhotosTab';
import { AdminSettingsTab } from '../components/admin/AdminSettingsTab';
import { AdminVideosTab } from '../components/admin/AdminVideosTab';
import { AdminAdsTab } from '../components/admin/AdminAdsTab';
import { AdminAnalyticsTab } from '../components/admin/AdminAnalyticsTab';
import { AdminGoogleDriveTab } from '../components/admin/AdminGoogleDriveTab';
import { AcaciaLogo } from '../components/AcaciaLogo';

type AdminTab =
  | 'overview'
  | 'analytics'
  | 'projects'
  | 'videos'
  | 'ads'
  | 'services'
  | 'partners'
  | 'opportunities'
  | 'contact-inquiries'
  | 'investor-inquiries'
  | 'content'
  | 'template-photos'
  | 'google-drive'
  | 'settings';

export function AdminPage() {
  const {
    db,
    adminUser,
    isAdminAuthenticated,
    isCloudAdmin,
    driveAccounts,
    hasPendingLocalMigration,
    isSyncingCloud,
    loginWithGoogle,
    syncLocalDataToCloud,
    logoutAdmin,
    navigate,
  } = useAcacia();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  if (!isAdminAuthenticated) {
    return <AdminLogin />;
  }

  const newContacts = db.contactInquiries.filter((c) => c.status === 'nouveau').length;
  const newInvestors = db.investorInquiries.filter((i) => i.status === 'nouveau').length;

  const navItems: {
    id: AdminTab;
    label: string;
    icon: typeof LayoutDashboard;
    count?: number;
  }[] = [
    { id: 'overview', label: 'Vue d’ensemble', icon: LayoutDashboard },
    { id: 'analytics', label: 'Analyse & clics', icon: BarChart3 },
    { id: 'projects', label: 'Projets & photos', icon: FolderKanban, count: db.projects.length },
    { id: 'videos', label: 'Vidéos', icon: Video, count: db.videos.length || undefined },
    { id: 'ads', label: 'Publicités', icon: Megaphone, count: db.ads.length || undefined },
    { id: 'services', label: 'Services', icon: Building2 },
    { id: 'partners', label: 'Partenaires', icon: Handshake, count: db.partners.length },
    { id: 'opportunities', label: 'Opportunités', icon: Briefcase, count: db.opportunities.length },
    { id: 'contact-inquiries', label: 'Contacts reçus', icon: Mail, count: newContacts || undefined },
    { id: 'investor-inquiries', label: 'Investisseurs reçus', icon: TrendingUp, count: newInvestors || undefined },
    { id: 'content', label: 'Textes du site', icon: FileText },
    { id: 'template-photos', label: 'Photos du template', icon: ImageIcon },
    {
      id: 'google-drive',
      label: 'Google Drive',
      icon: HardDrive,
      count: driveAccounts.length || undefined,
    },
    { id: 'settings', label: 'Paramètres & logo', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-72 bg-navy-900 text-white flex flex-col shrink-0">
        <div className="p-5 border-b border-navy-800 flex items-center justify-between lg:block space-y-0 lg:space-y-2.5">
          <AcaciaLogo variant="light" size="sm" />
          <div className="hidden lg:block space-y-0.5">
            <p className="text-xs text-slate-400">Administration privée</p>
            {adminUser?.email && (
              <p className="text-[11px] text-slate-300 truncate" title={adminUser.email}>
                {adminUser.email}
              </p>
            )}
          </div>
        </div>

        <nav className="flex-1 p-3 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center justify-between gap-2.5 min-h-[42px] px-3.5 rounded-md text-sm font-medium whitespace-nowrap shrink-0 transition-colors text-left ${
                  active
                    ? 'bg-royal-600 text-white'
                    : 'text-slate-300 hover:bg-navy-800 hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className="font-mono text-xs tabular-nums opacity-85">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-navy-800 flex lg:flex-col gap-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex-1 lg:flex-none inline-flex items-center justify-center lg:justify-start gap-2 min-h-[40px] px-3 text-xs font-medium text-slate-300 hover:text-white hover:bg-navy-800 rounded-md transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voir le site public</span>
          </button>
          <button
            type="button"
            onClick={logoutAdmin}
            className="flex-1 lg:flex-none inline-flex items-center justify-center lg:justify-start gap-2 min-h-[40px] px-3 text-xs font-medium text-red-300 hover:text-white hover:bg-red-600/20 rounded-md transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 lg:p-10 max-w-6xl w-full space-y-6">
        {!isCloudAdmin && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-0.5">
              <p className="text-sm font-bold text-amber-950">
                Mode local actif (synchronisation cloud non connectée)
              </p>
              <p className="text-xs text-amber-900/85 leading-relaxed">
                Vos modifications sont enregistrées sur cet appareil. Connectez la synchronisation cloud uniquement si vous souhaitez publier vers tous les visiteurs ou consulter les demandes reçues en ligne.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loginWithGoogle()}
              className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 text-xs font-semibold text-amber-950 bg-white border border-amber-300 hover:bg-amber-100 rounded-md whitespace-nowrap shrink-0 transition-colors"
            >
              <CloudUpload className="w-4 h-4" />
              <span>Activer le cloud</span>
            </button>
          </div>
        )}
        {isCloudAdmin && hasPendingLocalMigration && (
          <div className="bg-royal-50 border border-royal-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <CloudUpload className="w-5 h-5 text-royal-700 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-navy-900">
                  Données locales détectées sur ce navigateur
                </p>
                <p className="text-xs text-slate-700 leading-relaxed">
                  Transférez les informations déjà ajoutées sur cet appareil vers la base cloud pour les enregistrer définitivement et les rendre visibles partout.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={isSyncingCloud}
              onClick={() => void syncLocalDataToCloud()}
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 text-xs font-semibold text-white bg-royal-600 hover:bg-royal-700 disabled:opacity-60 rounded-md whitespace-nowrap shrink-0 transition-colors"
            >
              <CloudUpload className="w-4 h-4" />
              <span>
                {isSyncingCloud ? 'Transfert en cours...' : 'Transférer vers le cloud'}
              </span>
            </button>
          </div>
        )}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-navy-900">
                Tableau de bord administrateur
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Gérez l’ensemble du contenu d’ACACIA WORLD GROUP et suivez les demandes entrantes.
              </p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  label: 'Projets publiés',
                  value: db.projects.length,
                  detail: `${db.projects.filter((p) => p.status === 'en_cours').length} en cours`,
                  tab: 'projects' as AdminTab,
                },
                {
                  label: 'Partenaires',
                  value: db.partners.length,
                  detail: 'Annuaire actif',
                  tab: 'partners' as AdminTab,
                },
                {
                  label: 'Contacts reçus',
                  value: db.contactInquiries.length,
                  detail: `${newContacts} nouveau(x)`,
                  tab: 'contact-inquiries' as AdminTab,
                },
                {
                  label: 'Demandes investisseurs',
                  value: db.investorInquiries.length,
                  detail: `${newInvestors} nouveau(x)`,
                  tab: 'investor-inquiries' as AdminTab,
                },
              ].map((stat) => (
                <button
                  key={stat.label}
                  type="button"
                  onClick={() => setActiveTab(stat.tab)}
                  className="bg-white border border-slate-200 hover:border-royal-500 rounded-xl p-5 text-left transition-colors"
                >
                  <p className="text-xs font-medium text-slate-500">{stat.label}</p>
                  <p className="mt-2 font-mono text-3xl font-medium text-navy-900 tabular-nums">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{stat.detail}</p>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-bold text-navy-900">Actions rapides</h2>
                <div className="flex flex-col gap-2">
                  {[
                    { label: 'Analyser les visites et clics des visiteurs', tab: 'analytics' as AdminTab },
                    { label: 'Sauvegarder ou importer des fichiers sur Google Drive', tab: 'google-drive' as AdminTab },
                    { label: 'Gérer le panneau publicitaire (affiches, durée, stats)', tab: 'ads' as AdminTab },
                    { label: 'Ajouter une vidéo (lien ou fichier local)', tab: 'videos' as AdminTab },
                    { label: 'Modifier les photos du template et bannières', tab: 'template-photos' as AdminTab },
                    { label: 'Ajouter ou modifier un projet / photos', tab: 'projects' as AdminTab },
                    { label: 'Importer le logo officiel ACACIA WORLD GROUP', tab: 'settings' as AdminTab },
                  ].map((action) => (
                    <button
                      key={action.label}
                      type="button"
                      onClick={() => setActiveTab(action.tab)}
                      className="text-left px-4 py-3 text-sm font-medium text-navy-900 bg-slate-50 hover:bg-royal-50 hover:text-royal-700 rounded-md transition-colors"
                    >
                      {action.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-bold text-navy-900">Dernières demandes</h2>
                {db.contactInquiries.length === 0 && db.investorInquiries.length === 0 ? (
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Aucune demande reçue pour le moment. Les messages envoyés depuis les pages Contact et Investisseurs apparaîtront ici.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {db.contactInquiries.slice(0, 3).map((c) => (
                      <div key={c.id} className="pb-3 border-b border-slate-100 last:border-b-0">
                        <p className="text-sm font-semibold text-navy-900">{c.subject}</p>
                        <p className="text-xs text-slate-500">
                          Contact · {c.fullName} · {c.email}
                        </p>
                      </div>
                    ))}
                    {db.investorInquiries.slice(0, 3).map((i) => (
                      <div key={i.id} className="pb-3 border-b border-slate-100 last:border-b-0">
                        <p className="text-sm font-semibold text-navy-900">
                          {i.organization} — {i.fullName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {i.formType === 'investisseur' ? 'Investisseur' : 'Partenariat'} · {i.email}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'analytics' && <AdminAnalyticsTab />}
        {activeTab === 'projects' && <AdminProjectsTab />}
        {activeTab === 'videos' && <AdminVideosTab />}
        {activeTab === 'ads' && <AdminAdsTab />}
        {activeTab === 'services' && <AdminServicesTab />}
        {activeTab === 'partners' && <AdminPartnersTab />}
        {activeTab === 'opportunities' && <AdminOpportunitiesTab />}
        {activeTab === 'contact-inquiries' && <AdminInquiriesTab mode="contact" />}
        {activeTab === 'investor-inquiries' && <AdminInquiriesTab mode="investor" />}
        {activeTab === 'content' && <AdminContentTab />}
        {activeTab === 'template-photos' && <AdminTemplatePhotosTab />}
        {activeTab === 'google-drive' && <AdminGoogleDriveTab />}
        {activeTab === 'settings' && <AdminSettingsTab />}
      </main>
    </div>
  );
}
