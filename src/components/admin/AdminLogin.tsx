import { useState } from 'react';
import { ArrowLeft, LogOut, ShieldCheck } from 'lucide-react';
import { useAcacia } from '../../context/AcaciaContext';
import { AcaciaLogo } from '../AcaciaLogo';

export function AdminLogin() {
  const { loginWithGoogle, logoutAdmin, adminUser, authReady, navigate } = useAcacia();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await loginWithGoogle();
      if (!res.ok) {
        setError(res.error || 'Connexion refusée.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-72px)] bg-slate-50 flex flex-col items-center justify-center px-5 py-16">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8 sm:p-10 shadow-sm space-y-6">
        <div className="space-y-4">
          <AcaciaLogo size="md" />
          <div>
            <h1 className="text-2xl font-bold text-navy-900">Espace administrateur</h1>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              Connectez-vous avec votre compte Google autorisé pour gérer les projets, photos, publicités, services, partenaires et demandes enregistrées dans le cloud.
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

        {adminUser && !error && (
          <div className="px-4 py-3 text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-md space-y-2">
            <p>
              Le compte <strong className="font-semibold">{adminUser.email}</strong> n’est pas autorisé à accéder à cet espace privé.
            </p>
            <button
              type="button"
              onClick={() => void logoutAdmin()}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-900 underline"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Changer de compte Google</span>
            </button>
          </div>
        )}

        <div className="space-y-3">
          <button
            type="button"
            disabled={loading || !authReady}
            onClick={handleGoogleSignIn}
            className="w-full inline-flex items-center justify-center gap-2.5 min-h-[46px] px-5 text-sm font-semibold text-white bg-navy-900 hover:bg-royal-700 disabled:opacity-60 rounded-md transition-colors"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>
              {!authReady
                ? 'Vérification de session...'
                : loading
                  ? 'Connexion en cours...'
                  : 'Se connecter avec Google'}
            </span>
          </button>

          {adminUser && error && (
            <button
              type="button"
              onClick={() => void logoutAdmin()}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[40px] px-4 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Déconnecter {adminUser.email}</span>
            </button>
          )}
        </div>

        <div className="pt-4 border-t border-slate-100 text-xs text-slate-500 space-y-2 leading-relaxed">
          <p>
            Authentification sécurisée via Google. Seuls les comptes administrateurs autorisés peuvent modifier le contenu public ou lire les demandes clients.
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
