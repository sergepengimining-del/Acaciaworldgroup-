import { ChangeEvent, FormEvent, useState } from 'react';
import { CloudUpload, Download, RotateCcw, Save, Upload } from 'lucide-react';
import { useAcacia } from '../../context/AcaciaContext';
import { compressImageToDataUrl } from '../../utils/security';
import { AcaciaLogo } from '../AcaciaLogo';
import { ConfirmModal } from '../ConfirmModal';

export function AdminSettingsTab() {
  const {
    db,
    adminUser,
    isCloudAdmin,
    adminPasswordSource,
    changeAdminPassword,
    loginWithGoogle,
    isSyncingCloud,
    syncLocalDataToCloud,
    updateSettings,
    exportDatabaseJson,
    importDatabaseJson,
    resetToSeedData,
    showToast,
  } = useAcacia();

  const [form, setForm] = useState({ ...db.settings });
  const [confirmReset, setConfirmReset] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  const handleSaveGeneral = (e: FormEvent) => {
    e.preventDefault();
    updateSettings({
      email: form.email.trim(),
      whatsappNumber: form.whatsappNumber.trim(),
      phoneDisplay: form.phoneDisplay.trim(),
      address: form.address.trim(),
      cityCountry: form.cityCountry.trim(),
      officeHours: form.officeHours.trim(),
      linkedinUrl: form.linkedinUrl.trim(),
      facebookUrl: form.facebookUrl.trim(),
      instagramUrl: form.instagramUrl.trim(),
      xUrl: form.xUrl.trim(),
      customLogoUrl: form.customLogoUrl.trim(),
    });
  };

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 480, 0.9);
      setForm((prev) => ({ ...prev, customLogoUrl: dataUrl }));
      updateSettings({ customLogoUrl: dataUrl });
    } catch {
      showToast('Erreur lors du chargement du logo.', 'error');
    }
    e.target.value = '';
  };


  const handleImportJson = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const raw = typeof reader.result === 'string' ? reader.result : '';
      const res = importDatabaseJson(raw);
      if (!res.ok) showToast(res.error || 'Import impossible.', 'error');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-navy-900">Paramètres, logo &amp; sécurité</h2>
        <p className="text-sm text-slate-600">
          Importez le logo officiel, configurez WhatsApp, l’adresse, les réseaux sociaux et vos accès.
        </p>
      </div>

      {/* Logo uploader */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-navy-900">Logo ACACIA WORLD GROUP</h3>
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg inline-flex">
            <AcaciaLogo size="lg" />
          </div>
          <div className="space-y-2.5">
            <p className="text-xs text-slate-600 max-w-md leading-relaxed">
              Importez la photo officielle de votre logo pour remplacer l’emblème vectoriel sur tout le site (en-tête, accueil, pied de page).
            </p>
            <div className="flex flex-wrap gap-2.5">
              <label className="inline-flex items-center gap-2 min-h-[40px] px-4 text-xs font-semibold text-white bg-royal-600 hover:bg-royal-700 rounded-md cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>Importer mon logo</span>
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              </label>
              {form.customLogoUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setForm((prev) => ({ ...prev, customLogoUrl: '' }));
                    updateSettings({ customLogoUrl: '' });
                  }}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                >
                  Revenir au logo vectoriel
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Contact & Social settings */}
      <form
        onSubmit={handleSaveGeneral}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <h3 className="text-sm font-bold text-navy-900">Coordonnées &amp; réseaux sociaux</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Email officiel</span>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-md"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">
              Numéro WhatsApp (format international)
            </span>
            <input
              type="tel"
              value={form.whatsappNumber}
              onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
              placeholder="Ex. +243810000000"
              className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-md"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Téléphone affiché</span>
            <input
              type="text"
              value={form.phoneDisplay}
              onChange={(e) => setForm({ ...form, phoneDisplay: e.target.value })}
              placeholder="Ex. +243 81 000 0000"
              className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-md"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Horaires d’ouverture</span>
            <input
              type="text"
              value={form.officeHours}
              onChange={(e) => setForm({ ...form, officeHours: e.target.value })}
              className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-md"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Adresse du siège</span>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-md"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Ville &amp; Pays</span>
            <input
              type="text"
              value={form.cityCountry}
              onChange={(e) => setForm({ ...form, cityCountry: e.target.value })}
              className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-md"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">LinkedIn (URL)</span>
            <input
              type="url"
              value={form.linkedinUrl}
              onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
              placeholder="https://linkedin.com/company/..."
              className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-md"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Facebook (URL)</span>
            <input
              type="url"
              value={form.facebookUrl}
              onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
              placeholder="https://facebook.com/..."
              className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-md"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Instagram (URL)</span>
            <input
              type="url"
              value={form.instagramUrl}
              onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
              placeholder="https://instagram.com/..."
              className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-md"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">X / Twitter (URL)</span>
            <input
              type="url"
              value={form.xUrl}
              onChange={(e) => setForm({ ...form, xUrl: e.target.value })}
              placeholder="https://x.com/..."
              className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-md"
            />
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 min-h-[42px] px-5 text-sm font-semibold text-white bg-royal-600 hover:bg-royal-700 rounded-md"
          >
            <Save className="w-4 h-4" />
            <span>Enregistrer les coordonnées</span>
          </button>
        </div>
      </form>

      {/* Admin password access */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-navy-900">Mot de passe administrateur</h3>
        {adminPasswordSource === 'env' ? (
          <p className="text-xs text-slate-600 leading-relaxed">
            L’accès à l’administration est protégé par le mot de passe défini sur le serveur (<code className="font-mono text-[11px]">ADMIN_PASSWORD</code>). Pour le modifier, mettez à jour cette variable dans Render ou dans <strong>Settings &gt; Secrets</strong>.
          </p>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (newPassword.length < 8) {
                showToast('Le nouveau mot de passe doit contenir au moins 8 caractères.', 'error');
                return;
              }
              if (newPassword !== confirmPassword) {
                showToast('La confirmation ne correspond pas.', 'error');
                return;
              }
              setChangingPassword(true);
              try {
                const res = await changeAdminPassword(currentPassword, newPassword);
                if (res.ok) {
                  setCurrentPassword('');
                  setNewPassword('');
                  setConfirmPassword('');
                } else {
                  showToast(res.error || 'Modification impossible.', 'error');
                }
              } finally {
                setChangingPassword(false);
              }
            }}
            className="grid sm:grid-cols-3 gap-3"
          >
            <input
              type="password"
              required
              autoComplete="current-password"
              placeholder="Mot de passe actuel"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="min-h-[40px] px-3 text-sm border border-slate-300 rounded-md focus:border-royal-600 outline-none"
            />
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="Nouveau (min. 8 car.)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="min-h-[40px] px-3 text-sm border border-slate-300 rounded-md focus:border-royal-600 outline-none"
            />
            <div className="flex gap-2">
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="Confirmer"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="flex-1 min-w-0 min-h-[40px] px-3 text-sm border border-slate-300 rounded-md focus:border-royal-600 outline-none"
              />
              <button
                type="submit"
                disabled={changingPassword}
                className="min-h-[40px] px-3.5 text-xs font-semibold text-white bg-navy-900 hover:bg-royal-700 disabled:opacity-60 rounded-md shrink-0"
              >
                {changingPassword ? '...' : 'Changer'}
              </button>
            </div>
          </form>
        )}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-600">
            Synchronisation cloud :{' '}
            {isCloudAdmin ? (
              <strong className="font-semibold text-acacia-700">
                connectée ({adminUser?.email})
              </strong>
            ) : (
              <strong className="font-semibold text-amber-700">non connectée (mode local)</strong>
            )}
          </p>
          {!isCloudAdmin && (
            <button
              type="button"
              onClick={() => void loginWithGoogle()}
              className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 text-xs font-semibold text-royal-800 bg-royal-50 border border-royal-200 hover:bg-royal-100 rounded-md"
            >
              <CloudUpload className="w-3.5 h-3.5" />
              <span>Activer le cloud</span>
            </button>
          )}
        </div>
      </div>

      {/* Backup / Restore / Cloud sync */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-navy-900">Synchronisation cloud &amp; sauvegarde</h3>
        <p className="text-xs text-slate-600 leading-relaxed">
          Enregistrez l’ensemble de vos textes, projets, photos, publicités, partenaires et demandes dans la base cloud pour les conserver durablement sur tous les appareils, ou exportez une copie JSON.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={isSyncingCloud}
            onClick={() => void syncLocalDataToCloud()}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 text-xs font-semibold text-white bg-royal-600 hover:bg-royal-700 disabled:opacity-60 rounded-md"
          >
            <CloudUpload className="w-4 h-4" />
            <span>
              {isSyncingCloud ? 'Synchronisation...' : 'Synchroniser vers le cloud'}
            </span>
          </button>
          <button
            type="button"
            onClick={exportDatabaseJson}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 text-xs font-semibold text-navy-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-md"
          >
            <Download className="w-4 h-4" />
            <span>Exporter JSON</span>
          </button>
          <label className="inline-flex items-center gap-2 min-h-[40px] px-4 text-xs font-semibold text-navy-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>Importer JSON</span>
            <input type="file" accept="application/json" onChange={handleImportJson} className="hidden" />
          </label>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded-md"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Réinitialiser le site</span>
          </button>
        </div>
      </div>

      <ConfirmModal
        open={confirmReset}
        title="Restaurer les données initiales ?"
        description="Toutes vos modifications locales et demandes enregistrées seront remplacées par le jeu de données initial."
        confirmLabel="Réinitialiser"
        danger
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          resetToSeedData();
          setConfirmReset(false);
        }}
      />
    </div>
  );
}
