import 'dotenv/config';
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const MODEL_ID = 'gemini-3.5-flash-lite';
const REQUEST_TIMEOUT_MS = 20000;

const app = express();
app.set('trust proxy', true);
app.use(express.json({ limit: '1mb' }));

// ------------------------------------------------------------------
// Server-side Admin Password Authentication (scrypt + Bearer tokens)
// ------------------------------------------------------------------
interface PasswordHashRecord {
  salt: string;
  hash: string;
}

interface AdminSession {
  createdAt: number;
  expiresAt: number;
}

interface LoginAttemptRecord {
  count: number;
  resetAt: number;
}

const ADMIN_SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const LOGIN_RATE_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_FAILURES = 5;

let claimedAdminPasswordHash: PasswordHashRecord | null = null;
const adminSessions = new Map<string, AdminSession>();
const loginFailuresByIp = new Map<string, LoginAttemptRecord>();

function hashAdminPassword(password: string): PasswordHashRecord {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPasswordAgainstRecord(password: string, record: PasswordHashRecord): boolean {
  const derived = crypto.scryptSync(password, record.salt, 64);
  const expected = Buffer.from(record.hash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function verifyPlainAgainstEnv(password: string, envPassword: string): boolean {
  const a = crypto.createHash('sha256').update(password).digest();
  const b = crypto.createHash('sha256').update(envPassword).digest();
  return crypto.timingSafeEqual(a, b);
}

function getAdminAuthSource(): 'env' | 'setup' | 'none' {
  if ((process.env.ADMIN_PASSWORD || '').trim().length > 0) return 'env';
  if (claimedAdminPasswordHash) return 'setup';
  return 'none';
}

function getClientIp(req: express.Request): string {
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return forwarded || req.ip || req.socket.remoteAddress || 'unknown';
}

function isRateLimited(ip: string): boolean {
  const entry = loginFailuresByIp.get(ip);
  if (!entry) return false;
  if (Date.now() > entry.resetAt) {
    loginFailuresByIp.delete(ip);
    return false;
  }
  return entry.count >= LOGIN_MAX_FAILURES;
}

function recordLoginFailure(ip: string): void {
  const now = Date.now();
  const entry = loginFailuresByIp.get(ip);
  if (!entry || now > entry.resetAt) {
    loginFailuresByIp.set(ip, { count: 1, resetAt: now + LOGIN_RATE_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearLoginFailures(ip: string): void {
  loginFailuresByIp.delete(ip);
}

function issueAdminSession(): string {
  const now = Date.now();
  for (const [tok, sess] of adminSessions.entries()) {
    if (now > sess.expiresAt) adminSessions.delete(tok);
  }
  const token = crypto.randomBytes(32).toString('hex');
  adminSessions.set(token, {
    createdAt: now,
    expiresAt: now + ADMIN_SESSION_TTL_MS,
  });
  return token;
}

function extractBearerToken(req: express.Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

function isValidAdminSession(req: express.Request): boolean {
  const token = extractBearerToken(req);
  if (!token) return false;
  const session = adminSessions.get(token);
  if (!session) return false;
  if (Date.now() > session.expiresAt) {
    adminSessions.delete(token);
    return false;
  }
  return true;
}

app.get('/api/admin/status', (_req, res) => {
  const source = getAdminAuthSource();
  res.json({
    configured: source !== 'none',
    source,
  });
});

app.post('/api/admin/setup', (req, res) => {
  const source = getAdminAuthSource();
  if (source !== 'none') {
    res.status(409).json({
      error: 'Le mot de passe administrateur est déjà configuré.',
    });
    return;
  }
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (password.length < 8 || password.length > 128) {
    res.status(400).json({
      error: 'Choisissez un mot de passe d’au moins 8 caractères.',
    });
    return;
  }
  claimedAdminPasswordHash = hashAdminPassword(password);
  const token = issueAdminSession();
  res.status(201).json({ token, source: 'setup' });
});

app.post('/api/admin/login', (req, res) => {
  const ip = getClientIp(req);
  if (isRateLimited(ip)) {
    res.status(429).json({
      error: 'Trop de tentatives échouées. Réessayez dans 15 minutes.',
    });
    return;
  }

  const source = getAdminAuthSource();
  if (source === 'none') {
    res.status(409).json({
      error: 'Aucun mot de passe administrateur n’est encore configuré.',
      needsSetup: true,
    });
    return;
  }

  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!password) {
    res.status(400).json({ error: 'Veuillez saisir le mot de passe administrateur.' });
    return;
  }

  let ok = false;
  if (source === 'env') {
    const envPassword = (process.env.ADMIN_PASSWORD || '').trim();
    ok = verifyPlainAgainstEnv(password, envPassword);
  } else if (claimedAdminPasswordHash) {
    ok = verifyPasswordAgainstRecord(password, claimedAdminPasswordHash);
  }

  if (!ok) {
    recordLoginFailure(ip);
    res.status(401).json({ error: 'Mot de passe administrateur incorrect.' });
    return;
  }

  clearLoginFailures(ip);
  const token = issueAdminSession();
  res.json({ token, source });
});

app.get('/api/admin/session', (req, res) => {
  if (!isValidAdminSession(req)) {
    res.status(401).json({ valid: false });
    return;
  }
  res.json({ valid: true, source: getAdminAuthSource() });
});

app.post('/api/admin/change-password', (req, res) => {
  if (!isValidAdminSession(req)) {
    res.status(401).json({ error: 'Session administrateur expirée.' });
    return;
  }
  const source = getAdminAuthSource();
  if (source === 'env') {
    res.status(403).json({
      error:
        'Le mot de passe est défini via la variable ADMIN_PASSWORD sur le serveur. Modifiez-la dans Render ou Settings > Secrets.',
    });
    return;
  }
  const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
  if (!claimedAdminPasswordHash || !verifyPasswordAgainstRecord(currentPassword, claimedAdminPasswordHash)) {
    res.status(401).json({ error: 'Mot de passe actuel incorrect.' });
    return;
  }
  if (newPassword.length < 8 || newPassword.length > 128) {
    res.status(400).json({ error: 'Le nouveau mot de passe doit contenir au moins 8 caractères.' });
    return;
  }
  claimedAdminPasswordHash = hashAdminPassword(newPassword);
  const activeToken = extractBearerToken(req);
  for (const tok of adminSessions.keys()) {
    if (tok !== activeToken) adminSessions.delete(tok);
  }
  res.json({ ok: true });
});

app.post('/api/admin/logout', (req, res) => {
  const token = extractBearerToken(req);
  if (token) adminSessions.delete(token);
  res.json({ ok: true });
});

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

interface CompanyContext {
  companyName?: string;
  slogan?: string;
  email?: string;
  phone?: string;
  whatsapp?: string;
  address?: string;
  cityCountry?: string;
  officeHours?: string;
  servicesSummary?: string;
  projectsSummary?: string;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function safeStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function cleanPlainReply(text: string): string {
  return text
    .replace(/\*\*/g, '')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .trim();
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('ASSISTANT_TIMEOUT'));
    }, timeoutMs);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

function buildSystemInstruction(ctx: CompanyContext): string {
  const companyName = safeStr(ctx.companyName, 120) || 'ACACIA WORLD GROUP';
  const slogan =
    safeStr(ctx.slogan, 240) ||
    'Nous construisons, connectons et propulsons votre avenir.';
  const email = safeStr(ctx.email, 160) || 'acaciasworld627@gmail.com';
  const phone = safeStr(ctx.phone, 80);
  const whatsapp = safeStr(ctx.whatsapp, 40);
  const address = safeStr(ctx.address, 200);
  const cityCountry = safeStr(ctx.cityCountry, 120);
  const officeHours = safeStr(ctx.officeHours, 120);
  const servicesSummary = safeStr(ctx.servicesSummary, 1600);
  const projectsSummary = safeStr(ctx.projectsSummary, 1200);

  return [
    `Tu es l'assistant virtuel officiel de ${companyName}.`,
    `Slogan : « ${slogan} ».`,
    `Rôle : répondre automatiquement, poliment, clairement et en français aux visiteurs du site web (clients potentiels, partenaires, investisseurs).`,
    `Consignes strictes :`,
    `- Réponds de façon concise (2 à 5 phrases en général), professionnelle, rassurante et structurée.`,
    `- Écris en texte simple sans formatage Markdown (pas de ** ni de #).`,
    `- N'invente jamais de tarifs exacts, de certifications, de contrats non confirmés ou de délais fermes.`,
    `- Si le visiteur demande un devis, un prix, un rendez-vous ou un projet précis, invite-le à utiliser la page Contact / Demande de devis du site (ou WhatsApp / email si disponibles).`,
    `- Si la question concerne l'espace administrateur ou des données privées, réponds poliment que tu ne peux pas y accéder et redirige vers les canaux officiels.`,
    `- Si le visiteur écrit dans une autre langue (ex. anglais), réponds dans la même langue.`,
    ``,
    `Informations officielles connues du site :`,
    `- Email : ${email}`,
    phone && !phone.toLowerCase().includes('configurer') ? `- Téléphone : ${phone}` : '',
    whatsapp ? `- WhatsApp : ${whatsapp}` : '',
    address && !address.toLowerCase().includes('compléter') ? `- Adresse : ${address}` : '',
    cityCountry && !cityCountry.toLowerCase().includes('configuration') ? `- Ville / Pays : ${cityCountry}` : '',
    officeHours ? `- Horaires : ${officeHours}` : '',
    servicesSummary ? `- Nos 4 pôles et services : ${servicesSummary}` : '',
    projectsSummary ? `- Exemples de réalisations publiées : ${projectsSummary}` : '',
    `- Pages utiles : Accueil (/), À propos (/a-propos), Services (/services : BTP, Mining, Télécoms, Automobile), Projets (/projets), Partenaires (/partenaires), Investisseurs (/investisseurs), Contact (/contact).`,
  ]
    .filter(Boolean)
    .join('\n');
}

app.post('/api/assistant/chat', async (req, res) => {
  try {
    const body = req.body as { messages?: unknown; context?: unknown } | undefined;
    const rawMessages = Array.isArray(body?.messages) ? body.messages : [];

    const messages: ChatTurn[] = rawMessages
      .slice(-12)
      .map((item): ChatTurn | null => {
        if (!item || typeof item !== 'object') return null;
        const role = (item as { role?: unknown }).role;
        const text = safeStr((item as { text?: unknown }).text, 1200);
        if ((role !== 'user' && role !== 'assistant') || !text) return null;
        return { role, text };
      })
      .filter((item): item is ChatTurn => item !== null);

    if (messages.length === 0 || messages[messages.length - 1].role !== 'user') {
      res.status(400).json({ error: 'Veuillez saisir un message valide.' });
      return;
    }

    const context: CompanyContext =
      body?.context && typeof body.context === 'object' ? (body.context as CompanyContext) : {};

    const ai = getGeminiClient();
    const systemInstruction = buildSystemInstruction(context);

    // Build stateless multi-turn input steps (no server-side prompt retention)
    const inputSteps = messages.map((msg) => ({
      type: msg.role === 'user' ? ('user_input' as const) : ('model_output' as const),
      content: [{ type: 'text' as const, text: msg.text }],
    }));

    const interaction = await withTimeout(
      ai.interactions.create({
        model: MODEL_ID,
        input: inputSteps,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'minimal' },
        store: false,
      }),
      REQUEST_TIMEOUT_MS,
    );

    const reply = cleanPlainReply(interaction.output_text || '');
    if (!reply) {
      res.status(502).json({
        error: "L'assistant n'a pas pu formuler de réponse pour le moment. Veuillez réessayer.",
      });
      return;
    }

    res.json({ reply });
  } catch (error) {
    const rawMsg = error instanceof Error ? error.message : String(error);
    console.error('Assistant API Error:', rawMsg);

    if (rawMsg === 'ASSISTANT_TIMEOUT') {
      res.status(504).json({
        error: "La réponse de l'assistant a pris trop de temps. Merci de réessayer.",
      });
      return;
    }
    if (rawMsg === 'MISSING_API_KEY' || rawMsg.includes('API_KEY_INVALID') || rawMsg.includes('403')) {
      res.status(503).json({
        error:
          "Le service d'assistant IA n'est pas encore configuré. Vérifiez la clé API dans Settings > Secrets.",
      });
      return;
    }
    if (rawMsg.includes('429') || rawMsg.includes('RESOURCE_EXHAUSTED')) {
      res.status(429).json({
        error: "L'assistant est temporairement très sollicité. Merci de réessayer dans quelques instants.",
      });
      return;
    }
    res.status(500).json({
      error: "Impossible de joindre l'assistant IA pour le moment. Merci de réessayer ou de nous contacter directement.",
    });
  }
});

function getBaseUrl(req: express.Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '')
    .split(',')[0]
    .trim();
  const proto = forwardedProto === 'https' || forwardedProto === 'http' ? forwardedProto : req.protocol || 'https';
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000')
    .split(',')[0]
    .trim();
  return `${proto}://${host}`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

app.get('/robots.txt', (req, res) => {
  const baseUrl = getBaseUrl(req);
  res.type('text/plain; charset=utf-8').send(
    `User-agent: *\nAllow: /\n\nSitemap: ${baseUrl}/sitemap.xml\n`,
  );
});

app.get('/sitemap.xml', (req, res) => {
  const baseUrl = getBaseUrl(req);
  const lastMod = new Date().toISOString().slice(0, 10);
  const safeBase = escapeXml(`${baseUrl}/`);
  const safeImage = escapeXml(`${baseUrl}/og-image.jpg`);
  res.type('application/xml; charset=utf-8').send(
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n` +
      `  <url>\n` +
      `    <loc>${safeBase}</loc>\n` +
      `    <lastmod>${lastMod}</lastmod>\n` +
      `    <changefreq>weekly</changefreq>\n` +
      `    <priority>1.0</priority>\n` +
      `    <image:image>\n` +
      `      <image:loc>${safeImage}</image:loc>\n` +
      `      <image:title>ACACIA WORLD GROUP – BTP, Mining, Télécoms et Automobile</image:title>\n` +
      `    </image:image>\n` +
      `  </url>\n` +
      `</urlset>\n`,
  );
});

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const indexHtmlPath = path.join(distPath, 'index.html');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath, { index: false }));
      app.get('*', (req, res) => {
        if (!fs.existsSync(indexHtmlPath)) {
          res.status(404).end();
          return;
        }
        const baseUrl = getBaseUrl(req);
        const safeCanonical = escapeXml(`${baseUrl}/`);
        const safeImage = escapeXml(`${baseUrl}/og-image.jpg`);
        let html = fs.readFileSync(indexHtmlPath, 'utf-8');
        html = html
          .replace(/content="\/og-image\.jpg"/g, `content="${safeImage}"`)
          .replace(
            '</head>',
            `    <link rel="canonical" href="${safeCanonical}" />\n    <meta property="og:url" content="${safeCanonical}" />\n  </head>`,
          );
        res.type('html').send(html);
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ACACIA WORLD GROUP server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
