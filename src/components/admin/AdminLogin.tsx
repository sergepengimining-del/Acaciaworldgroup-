import { FormEvent, useEffect, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock } from 'lucide-react';
import { useAcacia } from '../../context/AcaciaContext';
import { AcaciaLogo } from '../AcaciaLogo';

export function AdminLogin() {
  const {
    adminPasswordSource,
    refreshAdminPasswordStatus,
    loginWithAdminPassword,
    setupAdminPassword,
    navigate,
  } = useAcacia();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(true);

  useEffect(() => {
    let active = true;
    setCheckingStatus(true);
    void refreshAdminPasswordStatus().finally(() => {
      if (active) setCheckingStatus(false);
    });
    return () => {
      active = false;
    };
  }, [refreshAdminPasswordStatus]);

  const needsSetup = !checkingStatus && adminPasswordSource === 'none';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (needsSetup) {
      if (password.length < 8) {
        setError('Le mot de passe doit contenir au moins 8 caractères.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Les deux mots de passe ne correspondent pas.');
        return;
      }
      setLoading(true);
      try {
        const res = await setupAdminPassword(password);
        if (!res.ok) {
          setError(res.error || 'Configuration impossible.');
        }
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!password) {
      setError('Veuillez saisir votre mot de passe administrateur.');
      return;
    }

    setLoading(true);
    try {
      const res = await loginWithAdminPassword(password);
      if (!res.ok) {
        setError(res.error || 'Mot de passe incorrect.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center px-5 py-16">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8 sm:p-10 shadow-sm space-y-6">
        <div className="space-y-4">
          <AcaciaLogo size="md" />
          <div>
            <h1 className="text-2xl font-bold text-navy-900">Espace administrateur</h1>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              {needsSetup
                ? 'Créez votre mot de passe administrateur pour sécuriser l’accès privé au tableau de bord.'
                : 'Saisissez le mot de passe administrateur pour accéder à la gestion du site.'}
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-md"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="admin-password-input"
              className="block text-xs font-semibold text-navy-900"
            >
              {needsSetup ? 'Nouveau mot de passe administrateur' : 'Mot de passe administrateur'}
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
                <Lock className="w-4 h-4" />
              </span>
              <input
                id="admin-password-input"
                type={showPassword ? 'text' : 'password'}
                autoComplete={needsSetup ? 'new-password' : 'current-password'}
                autoFocus
                required
                minLength={needsSetup ? 8 : 1}
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading || checkingStatus}
                placeholder={needsSetup ? 'Minimum 8 caractères' : '••••••••'}
                className="w-full min-h-[46px] pl-10 pr-11 text-sm border border-slate-300 rounded-md focus:border-royal-600 focus:ring-1 focus:ring-royal-600 outline-none disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                className="absolute inset-y-0 right-2.5 flex items-center justify-center px-1.5 text-slate-400 hover:text-navy-900"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {needsSetup && (
            <div className="space-y-1.5">
              <label
                htmlFor="admin-password-confirm"
                className="block text-xs font-semibold text-navy-900"
              >
                Confirmer le mot de passe
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
                  <KeyRound className="w-4 h-4" />
                </span>
                <input
                  id="admin-password-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  maxLength={128}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={loading}
                  placeholder="Répétez le mot de passe"
                  className="w-full min-h-[46px] pl-10 pr-4 text-sm border border-slate-300 rounded-md focus:border-royal-600 focus:ring-1 focus:ring-royal-600 outline-none disabled:opacity-60"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || checkingStatus}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-5 text-sm font-semibold text-white bg-navy-900 hover:bg-royal-700 disabled:opacity-60 rounded-md transition-colors"
          >
            <KeyRound className="w-4 h-4" />
            <span>
              {checkingStatus
                ? 'Vérification...'
                : loading
                  ? 'Connexion en cours...'
                  : needsSetup
                    ? 'Enregistrer et accéder'
                    : 'Accéder à l’administration'}
            </span>
          </button>
        </form>

        <div className="pt-4 border-t border-slate-100 text-xs text-slate-500 space-y-2 leading-relaxed">
          <p>
            Accès protégé par mot de passe administrateur vérifié côté serveur.
          </p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 font-semibold text-royal-700 hover:text-navy-900 pt-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Retour au site public</span>
          </button>
        </div>
      </div>
    </div>
  );
}
