import { FormEvent, useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { useAcacia } from '../context/AcaciaContext';
import { SectorId } from '../types/acacia';
import { isValidEmail } from '../utils/security';

interface ContactFormCardProps {
  defaultSector?: SectorId | 'general';
  heading?: string;
  subheading?: string;
}

export function ContactFormCard({
  defaultSector = 'general',
  heading = 'Envoyer un message',
  subheading = 'Remplissez le formulaire ci-dessous. Votre demande est enregistrée directement dans notre système.',
}: ContactFormCardProps) {
  const { submitContactInquiry } = useAcacia();
  const [fullName, setFullName] = useState('');
  const [organization, setOrganization] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [sector, setSector] = useState<SectorId | 'general'>(defaultSector);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (fullName.trim().length < 2) {
      setError('Veuillez indiquer votre nom complet.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Veuillez saisir une adresse email valide.');
      return;
    }
    if (subject.trim().length < 3) {
      setError('Veuillez préciser l’objet de votre demande.');
      return;
    }
    if (message.trim().length < 15) {
      setError('Veuillez décrire votre besoin (15 caractères minimum).');
      return;
    }

    submitContactInquiry({
      fullName: fullName.trim(),
      organization: organization.trim(),
      email: email.trim(),
      phone: phone.trim(),
      sector,
      subject: subject.trim(),
      message: message.trim(),
    });

    setSubmitted(true);
    setFullName('');
    setOrganization('');
    setEmail('');
    setPhone('');
    setSubject('');
    setMessage('');
  };

  if (submitted) {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-8 text-center">
        <CheckCircle2 className="w-10 h-10 text-acacia-600 mx-auto mb-3" />
        <h3 className="text-xl font-bold text-navy-900">Message envoyé avec succès</h3>
        <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
          Merci d’avoir contacté ACACIA WORLD GROUP. Votre demande a été enregistrée et sera traitée par l’équipe concernée.
        </p>
        <button
          type="button"
          onClick={() => setSubmitted(false)}
          className="mt-6 inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-navy-900 bg-white border border-slate-300 hover:bg-slate-100 rounded-md transition-colors"
        >
          Envoyer une autre demande
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5"
    >
      <div>
        <h3 className="text-xl font-bold text-navy-900">{heading}</h3>
        <p className="mt-1.5 text-sm text-slate-600">{subheading}</p>
      </div>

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
            placeholder="Ex. Jean-Marc Kabila"
            className="w-full min-h-[44px] px-3.5 text-sm bg-white border border-slate-300 rounded-md focus:border-royal-600 focus:ring-1 focus:ring-royal-600 outline-none"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-slate-700">Entreprise / Institution</span>
          <input
            type="text"
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            placeholder="Nom de votre organisation"
            className="w-full min-h-[44px] px-3.5 text-sm bg-white border border-slate-300 rounded-md focus:border-royal-600 focus:ring-1 focus:ring-royal-600 outline-none"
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
            placeholder="nom@entreprise.com"
            className="w-full min-h-[44px] px-3.5 text-sm bg-white border border-slate-300 rounded-md focus:border-royal-600 focus:ring-1 focus:ring-royal-600 outline-none"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-slate-700">Téléphone / WhatsApp</span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+243 ..."
            className="w-full min-h-[44px] px-3.5 text-sm bg-white border border-slate-300 rounded-md focus:border-royal-600 focus:ring-1 focus:ring-royal-600 outline-none"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-slate-700">Secteur concerné</span>
          <select
            value={sector}
            onChange={(e) => setSector(e.target.value as SectorId | 'general')}
            className="w-full min-h-[44px] px-3.5 text-sm bg-white border border-slate-300 rounded-md focus:border-royal-600 focus:ring-1 focus:ring-royal-600 outline-none"
          >
            <option value="general">Demande générale</option>
            <option value="btp">Construction &amp; BTP</option>
            <option value="mining">Mining &amp; Ressources minières</option>
            <option value="telecom">Télécommunications</option>
            <option value="automobile">Automobile</option>
          </select>
        </label>
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-slate-700">Objet *</span>
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Devis, appel d’offres, renseignement..."
            className="w-full min-h-[44px] px-3.5 text-sm bg-white border border-slate-300 rounded-md focus:border-royal-600 focus:ring-1 focus:ring-royal-600 outline-none"
          />
        </label>
      </div>

      <label className="block space-y-1.5">
        <span className="text-xs font-semibold text-slate-700">Message *</span>
        <textarea
          required
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Présentez votre projet, vos délais souhaités ou votre demande..."
          className="w-full px-3.5 py-3 text-sm bg-white border border-slate-300 rounded-md focus:border-royal-600 focus:ring-1 focus:ring-royal-600 outline-none resize-y"
        />
      </label>

      <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <span className="text-xs text-slate-500">
          Les champs marqués * sont obligatoires.
        </span>
        <button
          type="submit"
          className="btn-shine inline-flex items-center justify-center gap-2 min-h-[44px] px-6 text-sm font-semibold text-white bg-gradient-to-r from-navy-900 via-royal-700 to-royal-600 rounded-md whitespace-nowrap shrink-0"
        >
          <Send className="w-4 h-4" />
          <span>Envoyer la demande</span>
        </button>
      </div>
    </form>
  );
}
