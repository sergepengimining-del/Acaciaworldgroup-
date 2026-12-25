import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useAcacia } from '../context/AcaciaContext';

export function Toast() {
  const { toast, dismissToast } = useAcacia();
  if (!toast) return null;

  const config = {
    success: {
      icon: CheckCircle2,
      bg: 'bg-navy-900 border-acacia-600/60',
      iconColor: 'text-acacia-500',
    },
    error: {
      icon: AlertCircle,
      bg: 'bg-navy-900 border-red-500/60',
      iconColor: 'text-red-400',
    },
    info: {
      icon: Info,
      bg: 'bg-navy-900 border-royal-500/60',
      iconColor: 'text-royal-100',
    },
  }[toast.type];

  const Icon = config.icon;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-22 right-5 z-50 max-w-sm w-[calc(100vw-2.5rem)] animate-fade-up"
    >
      <div
        className={`flex items-start gap-3 px-4 py-3.5 rounded-lg border text-white shadow-xl ${config.bg}`}
      >
        <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${config.iconColor}`} />
        <p className="text-sm leading-snug flex-1">{toast.text}</p>
        <button
          type="button"
          onClick={dismissToast}
          aria-label="Fermer la notification"
          className="text-slate-400 hover:text-white transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
