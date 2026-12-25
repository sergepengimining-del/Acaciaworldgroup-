import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bot,
  MessageSquare,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useAcacia } from '../context/AcaciaContext';
import { formatWhatsAppLink } from '../utils/security';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  error?: boolean;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: 'Bonjour et bienvenue chez ACACIA WORLD GROUP. Je suis votre assistant automatique : posez-moi vos questions sur nos pôles (BTP, Mining, Télécommunications, Automobile), nos réalisations ou comment demander un devis.',
};

const QUICK_PROMPTS = [
  'Quels sont vos 4 pôles d’activité ?',
  'Comment demander un devis ?',
  'Opportunités d’investissement',
  'Vos coordonnées & WhatsApp',
];

export function AiAssistantWidget() {
  const { db, navigate } = useAcacia();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const whatsappUrl = useMemo(
    () =>
      formatWhatsAppLink(
        db.settings.whatsappNumber,
        `Bonjour ${db.content.companyName}, je souhaite obtenir des renseignements.`,
      ),
    [db.settings.whatsappNumber, db.content.companyName],
  );

  const companyContext = useMemo(() => {
    const servicesSummary = db.services
      .map((s) => `${s.title}: ${s.summary}`)
      .join(' | ');
    const projectsSummary = db.projects
      .slice(0, 6)
      .map((p) => `${p.title} (${p.sector}, ${p.status === 'termine' ? 'terminé' : 'en cours'})`)
      .join(' | ');

    return {
      companyName: db.content.companyName,
      slogan: db.content.slogan,
      email: db.settings.email,
      phone: db.settings.phoneDisplay,
      whatsapp: db.settings.whatsappNumber,
      address: db.settings.address,
      cityCountry: db.settings.cityCountry,
      officeHours: db.settings.officeHours,
      servicesSummary,
      projectsSummary,
    };
  }, [db.content, db.settings, db.services, db.projects]);

  useEffect(() => {
    if (!open) return;
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 120);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [open]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const sendMessage = async (textToSend: string, options?: { isRetry?: boolean }) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const isRetry = Boolean(options?.isRetry);
    let nextHistory = messages;

    if (!isRetry) {
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: trimmed,
      };
      nextHistory = [...messages, userMsg];
      setMessages(nextHistory);
      setInput('');
    }

    setErrorBanner(null);
    setLastFailedPrompt(null);
    setLoading(true);

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 22000);

    try {
      const apiMessages = nextHistory
        .filter((m) => !m.error && m.id !== 'welcome')
        .slice(-12)
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiMessages,
          context: companyContext,
        }),
        signal: controller.signal,
      });

      const data = (await res.json().catch(() => ({}))) as { reply?: string; error?: string };

      if (controller.signal.aborted) return;

      if (!res.ok || !data.reply) {
        const errText =
          data.error ||
          "L'assistant ne parvient pas à répondre pour le moment. Veuillez réessayer.";
        setErrorBanner(errText);
        setLastFailedPrompt(trimmed);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply || '',
        },
      ]);
    } catch (err) {
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      if (isAbort && !timedOut) {
        return;
      }
      setErrorBanner(
        timedOut
          ? "La réponse de l'assistant a pris trop de temps. Cliquez sur Réessayer."
          : 'Connexion impossible avec le serveur de l’assistant. Vérifiez votre réseau et réessayez.',
      );
      setLastFailedPrompt(trimmed);
    } finally {
      window.clearTimeout(timeoutId);
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        setLoading(false);
      }
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleReset = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setLoading(false);
    setMessages([WELCOME_MESSAGE]);
    setErrorBanner(null);
    setLastFailedPrompt(null);
    setInput('');
  };

  return (
    <>
      {/* Floating launcher button */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Ouvrir l’assistant IA"
          data-track="Ouvrir assistant IA"
          className="fixed bottom-5 right-5 z-40 group inline-flex items-center gap-2.5 min-h-[54px] pl-4 pr-5 rounded-full bg-gradient-to-r from-navy-900 via-royal-700 to-acacia-600 text-white shadow-xl hover:shadow-2xl transition-all duration-200 hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-royal-400 focus:ring-offset-2"
        >
          <span className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-acacia-300" />
          </span>
          <span className="text-sm font-semibold whitespace-nowrap">Assistant IA</span>
        </button>
      )}

      {/* Responsive Chat Panel */}
      {open && (
        <div
          role="dialog"
          aria-label="Assistant IA ACACIA WORLD GROUP"
          className="fixed inset-x-3 bottom-3 sm:inset-x-auto sm:right-5 sm:bottom-5 z-50 sm:w-[390px] h-[min(580px,calc(100vh-2rem))] bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-fade-up"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-navy-950 via-navy-900 to-royal-800 text-white px-4 py-3.5 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-acacia-500/20 border border-acacia-400/40 flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5 text-acacia-300" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold leading-tight truncate">
                  Assistant ACACIA IA
                </p>
                <p className="text-[11px] text-slate-300 truncate">
                  Réponse automatique instantanée
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleReset}
                title="Nouvelle conversation"
                aria-label="Nouvelle conversation"
                data-no-track="true"
                className="w-8 h-8 rounded-full inline-flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fermer l’assistant IA"
                data-no-track="true"
                className="w-8 h-8 rounded-full inline-flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-slate-50/70">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-royal-700 text-white rounded-br-sm'
                      : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm shadow-2xs'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {messages.length === 1 && !loading && (
              <div className="pt-1 flex flex-wrap gap-2">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    data-track={`Suggestion IA : ${prompt}`}
                    className="text-left text-xs font-medium text-royal-800 bg-white border border-royal-200 hover:bg-royal-50 rounded-full px-3 py-1.5 transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-sm px-4 py-3 inline-flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-royal-500 animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-royal-500 animate-bounce [animation-delay:120ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-royal-500 animate-bounce [animation-delay:240ms]" />
                </div>
              </div>
            )}

            {errorBanner && (
              <div
                role="alert"
                className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5 leading-relaxed flex flex-col gap-2"
              >
                <span>{errorBanner}</span>
                {lastFailedPrompt && !loading && (
                  <button
                    type="button"
                    onClick={() => void sendMessage(lastFailedPrompt, { isRetry: true })}
                    data-no-track="true"
                    className="self-start inline-flex items-center gap-1.5 text-[11px] font-semibold text-red-900 bg-white border border-red-300 hover:bg-red-100 rounded-full px-3 py-1 transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Réessayer</span>
                  </button>
                )}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick action shortcuts */}
          <div className="px-3.5 py-2 bg-white border-t border-slate-100 flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate('/contact');
              }}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-royal-700 hover:text-navy-900"
            >
              <span>Demander un devis</span>
              <ArrowRight className="w-3 h-3" />
            </button>
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-acacia-700 hover:text-acacia-800"
              >
                <MessageSquare className="w-3 h-3" />
                <span>WhatsApp</span>
              </a>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              maxLength={600}
              placeholder="Posez votre question..."
              className="flex-1 min-h-[42px] px-3.5 text-sm border border-slate-300 rounded-full focus:border-royal-600 focus:ring-1 focus:ring-royal-600 outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Envoyer le message"
              data-no-track="true"
              className="w-[42px] h-[42px] rounded-full bg-navy-900 hover:bg-royal-700 disabled:opacity-45 text-white inline-flex items-center justify-center shrink-0 transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
