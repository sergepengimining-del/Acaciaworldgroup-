import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAILS,
  OperationType,
  db as firestoreDb,
  handleFirestoreError,
} from '../firebase';
import {
  AcaciaDatabase,
  AdBanner,
  ContactInquiry,
  InvestmentOpportunity,
  InvestorInquiry,
  PartnerItem,
  ProjectItem,
  ServiceSector,
  SiteContent,
  SiteSettings,
  TemplatePhotos,
  VideoItem,
} from '../types/acacia';
import { SEED_DATABASE } from '../data/seedData';
import { isValidEmail } from './security';

const MAX_IMAGE_CHARS = 380_000;
const MAX_LOGO_CHARS = 240_000;
const MAX_PROJECT_IMAGE_CHARS = 185_000; // Ensures up to 4-5 photos stay well below Firestore 1 MB doc limit

function clip(value: string | undefined, maxLen: number): string {
  const s = typeof value === 'string' ? value : '';
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

function safeId(id: string): string {
  const cleaned = id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned || `item-${Date.now().toString(36)}`;
}

function compactImageViaCanvas(dataUrl: string, maxChars: number): Promise<string> {
  if (!dataUrl || !dataUrl.startsWith('data:image/') || dataUrl.length <= maxChars) {
    return Promise.resolve(dataUrl);
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => resolve('');
    img.onload = () => {
      const attempts = [
        { maxDim: 1200, q: 0.78 },
        { maxDim: 980, q: 0.68 },
        { maxDim: 780, q: 0.58 },
        { maxDim: 620, q: 0.5 },
        { maxDim: 480, q: 0.45 },
      ];
      let best = '';
      for (const { maxDim, q } of attempts) {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        const ctx = canvas.getContext('2d');
        if (!ctx) break;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const webp = canvas.toDataURL('image/webp', q);
        const candidate = webp.startsWith('data:image/webp')
          ? webp
          : canvas.toDataURL('image/jpeg', q);
        best = candidate;
        if (candidate.length <= maxChars) {
          resolve(candidate);
          return;
        }
      }
      resolve(best.length <= maxChars ? best : '');
    };
    img.src = dataUrl;
  });
}

async function normalizeImageForCloud(url: string | undefined, maxChars = MAX_IMAGE_CHARS): Promise<string> {
  if (!url) return '';
  if (url.startsWith('data:image/')) {
    return compactImageViaCanvas(url, maxChars);
  }
  return clip(url, maxChars);
}

function toContentPayload(content: SiteContent): SiteContent {
  return {
    companyName: clip(content.companyName || SEED_DATABASE.content.companyName, 160),
    slogan: clip(content.slogan || SEED_DATABASE.content.slogan, 300),
    heroTitle: clip(content.heroTitle || SEED_DATABASE.content.heroTitle, 300),
    heroSubtitle: clip(content.heroSubtitle || SEED_DATABASE.content.heroSubtitle, 800),
    introHeading: clip(content.introHeading, 300),
    introBody: clip(content.introBody, 2500),
    aboutLead: clip(content.aboutLead, 1500),
    aboutHistory: clip(content.aboutHistory, 3000),
    visionTitle: clip(content.visionTitle, 200),
    visionBody: clip(content.visionBody, 2000),
    missionTitle: clip(content.missionTitle, 200),
    missionBody: clip(content.missionBody, 2000),
    values: Array.isArray(content.values)
      ? content.values.slice(0, 12).map((v) => ({
          title: clip(v.title, 200),
          description: clip(v.description, 1000),
        }))
      : [],
    commitmentHeading: clip(content.commitmentHeading, 300),
    commitmentBody: clip(content.commitmentBody, 2500),
    commitmentPoints: Array.isArray(content.commitmentPoints)
      ? content.commitmentPoints.slice(0, 20).map((p) => clip(String(p), 500))
      : [],
    investorsLead: clip(content.investorsLead, 1500),
    partnersLead: clip(content.partnersLead, 1500),
    contactLead: clip(content.contactLead, 1500),
  };
}

async function toPublicSettingsPayload(settings: SiteSettings) {
  const email = clip(settings.email.trim(), 200);
  return {
    email: email && isValidEmail(email) ? email : '',
    whatsappNumber: clip(settings.whatsappNumber, 40),
    phoneDisplay: clip(settings.phoneDisplay, 80),
    address: clip(settings.address, 250),
    cityCountry: clip(settings.cityCountry, 150),
    officeHours: clip(settings.officeHours, 150),
    linkedinUrl: clip(settings.linkedinUrl, 500),
    facebookUrl: clip(settings.facebookUrl, 500),
    instagramUrl: clip(settings.instagramUrl, 500),
    xUrl: clip(settings.xUrl, 500),
    customLogoUrl: await normalizeImageForCloud(settings.customLogoUrl, MAX_LOGO_CHARS),
  };
}

async function toTemplatePhotosPayload(photos: TemplatePhotos): Promise<TemplatePhotos> {
  const [
    heroImageUrl,
    aboutFeatureImageUrl,
    aboutBannerUrl,
    servicesBannerUrl,
    projectsBannerUrl,
    partnersBannerUrl,
    investorsBannerUrl,
    contactBannerUrl,
  ] = await Promise.all([
    normalizeImageForCloud(photos.heroImageUrl, MAX_IMAGE_CHARS),
    normalizeImageForCloud(photos.aboutFeatureImageUrl, MAX_IMAGE_CHARS),
    normalizeImageForCloud(photos.aboutBannerUrl, MAX_IMAGE_CHARS),
    normalizeImageForCloud(photos.servicesBannerUrl, MAX_IMAGE_CHARS),
    normalizeImageForCloud(photos.projectsBannerUrl, MAX_IMAGE_CHARS),
    normalizeImageForCloud(photos.partnersBannerUrl, MAX_IMAGE_CHARS),
    normalizeImageForCloud(photos.investorsBannerUrl, MAX_IMAGE_CHARS),
    normalizeImageForCloud(photos.contactBannerUrl, MAX_IMAGE_CHARS),
  ]);
  return {
    heroImageUrl,
    heroFocalPoint: photos.heroFocalPoint || 'object-center',
    heroOverlay: photos.heroOverlay || 'medium',
    aboutFeatureImageUrl,
    aboutBannerUrl,
    servicesBannerUrl,
    projectsBannerUrl,
    partnersBannerUrl,
    investorsBannerUrl,
    contactBannerUrl,
  };
}

async function toServicePayload(service: ServiceSector): Promise<ServiceSector> {
  return {
    id: service.id,
    index: clip(service.index, 10),
    title: clip(service.title || service.shortTitle, 160),
    shortTitle: clip(service.shortTitle || service.title, 60),
    tagline: clip(service.tagline, 300),
    summary: clip(service.summary || service.title, 1000),
    description: clip(service.description || service.summary || service.title, 4000),
    imageUrl: await normalizeImageForCloud(service.imageUrl, MAX_IMAGE_CHARS),
    highlights: Array.isArray(service.highlights)
      ? service.highlights.slice(0, 20).map((h) => clip(String(h), 400))
      : [],
    deliverables: Array.isArray(service.deliverables)
      ? service.deliverables.slice(0, 20).map((d) => clip(String(d), 400))
      : [],
    metrics: Array.isArray(service.metrics)
      ? service.metrics.slice(0, 10).map((m) => ({
          label: clip(m.label, 120),
          value: clip(m.value, 80),
        }))
      : [],
  };
}

async function toProjectPayload(project: ProjectItem): Promise<ProjectItem> {
  const rawImages = Array.isArray(project.images) ? project.images.slice(0, 5) : [];
  const compactImages = (
    await Promise.all(rawImages.map((img) => normalizeImageForCloud(img, MAX_PROJECT_IMAGE_CHARS)))
  ).filter(Boolean);

  return {
    id: safeId(project.id),
    title: clip(project.title || 'Projet', 200),
    sector: project.sector,
    status: project.status,
    location: clip(project.location, 200),
    year: clip(project.year, 16),
    client: clip(project.client, 200),
    summary: clip(project.summary || project.title || 'Projet ACACIA WORLD GROUP', 1000),
    description: clip(project.description, 5000),
    scope: Array.isArray(project.scope)
      ? project.scope.slice(0, 20).map((s) => clip(String(s), 200))
      : [],
    metricLabel: clip(project.metricLabel, 120),
    metricValue: clip(project.metricValue, 120),
    images: compactImages,
    featured: Boolean(project.featured),
    createdAt: clip(project.createdAt || new Date().toISOString(), 64),
  };
}

async function toVideoPayload(video: VideoItem): Promise<VideoItem> {
  const posterUrl = video.posterUrl
    ? await normalizeImageForCloud(video.posterUrl, MAX_IMAGE_CHARS)
    : '';
  const payload: VideoItem = {
    id: safeId(video.id),
    title: clip(video.title || 'Vidéo', 200),
    sector: video.sector,
    description: clip(video.description, 2000),
    sourceType: video.sourceType,
    url: clip(video.url, 1000),
    posterUrl,
    featured: Boolean(video.featured),
    published: video.published !== false,
    createdAt: clip(video.createdAt || new Date().toISOString(), 64),
  };
  if (video.fileName) payload.fileName = clip(video.fileName, 255);
  if (typeof video.fileSize === 'number' && video.fileSize >= 0) {
    payload.fileSize = Math.round(video.fileSize);
  }
  return payload;
}

async function toAdPayload(ad: AdBanner): Promise<AdBanner> {
  const [imageUrl, logoUrl] = await Promise.all([
    normalizeImageForCloud(ad.imageUrl, MAX_IMAGE_CHARS),
    ad.logoUrl ? normalizeImageForCloud(ad.logoUrl, MAX_LOGO_CHARS) : Promise.resolve(''),
  ]);
  return {
    id: safeId(ad.id),
    companyName: clip(ad.companyName || 'Partenaire', 160),
    logoUrl,
    slogan: clip(ad.slogan || ad.companyName || 'Découvrez notre offre', 300),
    description: clip(ad.description, 1000),
    imageUrl: imageUrl || ad.imageUrl.slice(0, MAX_IMAGE_CHARS),
    targetUrl: clip(ad.targetUrl, 1000),
    ctaLabel: ad.ctaLabel,
    durationSeconds: Math.min(60, Math.max(2, Number(ad.durationSeconds) || 6)),
    transition: ad.transition,
    startDate: clip(ad.startDate, 20),
    endDate: clip(ad.endDate, 20),
    active: Boolean(ad.active),
    order: Math.max(0, Math.min(10000, Math.round(Number(ad.order) || 0))),
    views: Math.max(0, Math.round(Number(ad.views) || 0)),
    clicks: Math.max(0, Math.round(Number(ad.clicks) || 0)),
    createdAt: clip(ad.createdAt || new Date().toISOString(), 64),
  };
}

function toPartnerPayload(partner: PartnerItem): PartnerItem {
  return {
    id: safeId(partner.id),
    name: clip(partner.name || 'Partenaire', 200),
    category: partner.category,
    sector: partner.sector,
    country: clip(partner.country, 160),
    description: clip(partner.description || partner.name, 1500),
    website: clip(partner.website, 500),
    since: clip(partner.since, 20),
  };
}

function toOpportunityPayload(opp: InvestmentOpportunity): InvestmentOpportunity {
  return {
    id: safeId(opp.id),
    title: clip(opp.title || 'Opportunité', 200),
    sector: opp.sector,
    location: clip(opp.location, 200),
    targetAmount: clip(opp.targetAmount, 100),
    horizon: clip(opp.horizon, 100),
    stage: opp.stage,
    summary: clip(opp.summary || opp.title, 1500),
    highlights: Array.isArray(opp.highlights)
      ? opp.highlights.slice(0, 20).map((h) => clip(String(h), 400))
      : [],
  };
}

function toContactInquiryPayload(inquiry: ContactInquiry): ContactInquiry {
  return {
    id: safeId(inquiry.id),
    fullName: clip(inquiry.fullName, 160),
    organization: clip(inquiry.organization, 200),
    email: clip(inquiry.email.trim(), 200),
    phone: clip(inquiry.phone, 60),
    sector: inquiry.sector,
    subject: clip(inquiry.subject, 250),
    message: clip(inquiry.message, 4000),
    status: inquiry.status,
    createdAt: clip(inquiry.createdAt || new Date().toISOString(), 64),
  };
}

function toInvestorInquiryPayload(inquiry: InvestorInquiry): InvestorInquiry {
  const payload: InvestorInquiry = {
    id: safeId(inquiry.id),
    formType: inquiry.formType,
    fullName: clip(inquiry.fullName, 160),
    organization: clip(inquiry.organization, 200),
    role: clip(inquiry.role, 160),
    email: clip(inquiry.email.trim(), 200),
    phone: clip(inquiry.phone, 60),
    country: clip(inquiry.country, 120),
    sectorInterest: inquiry.sectorInterest,
    investmentRange: clip(inquiry.investmentRange, 120),
    message: clip(inquiry.message, 4000),
    status: inquiry.status,
    createdAt: clip(inquiry.createdAt || new Date().toISOString(), 64),
  };
  if (inquiry.opportunityId) {
    payload.opportunityId = safeId(inquiry.opportunityId);
  }
  return payload;
}

export async function verifyIsCloudAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  const email = (user.email || '').trim().toLowerCase();
  if (BOOTSTRAPPED_ADMIN_EMAILS.includes(email)) {
    return true;
  }
  try {
    const snap = await getDoc(doc(firestoreDb, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export interface PublicCloudSnapshot {
  hasCloudData: boolean;
  content?: Partial<SiteContent>;
  settings?: Partial<SiteSettings>;
  templatePhotos?: Partial<TemplatePhotos>;
  services?: ServiceSector[];
  projects?: ProjectItem[];
  videos?: VideoItem[];
  ads?: AdBanner[];
  partners?: PartnerItem[];
  opportunities?: InvestmentOpportunity[];
}

export async function loadPublicCloudData(): Promise<PublicCloudSnapshot> {
  try {
    const [
      contentSnap,
      settingsSnap,
      photosSnap,
      servicesSnap,
      projectsSnap,
      videosSnap,
      adsSnap,
      partnersSnap,
      oppsSnap,
    ] = await Promise.all([
      getDoc(doc(firestoreDb, 'site_config', 'content')),
      getDoc(doc(firestoreDb, 'site_config', 'settings')),
      getDoc(doc(firestoreDb, 'site_config', 'template_photos')),
      getDocs(query(collection(firestoreDb, 'services'), limit(20))),
      getDocs(query(collection(firestoreDb, 'projects'), limit(150))),
      getDocs(query(collection(firestoreDb, 'videos'), limit(100))),
      getDocs(query(collection(firestoreDb, 'ads'), limit(60))),
      getDocs(query(collection(firestoreDb, 'partners'), limit(100))),
      getDocs(query(collection(firestoreDb, 'opportunities'), limit(100))),
    ]);

    const services = servicesSnap.docs.map((d) => d.data() as ServiceSector);
    const projects = projectsSnap.docs
      .map((d) => d.data() as ProjectItem)
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    const videos = videosSnap.docs
      .map((d) => d.data() as VideoItem)
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    const ads = adsSnap.docs
      .map((d) => d.data() as AdBanner)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const partners = partnersSnap.docs.map((d) => d.data() as PartnerItem);
    const opportunities = oppsSnap.docs.map((d) => d.data() as InvestmentOpportunity);

    const hasCloudData =
      contentSnap.exists() ||
      settingsSnap.exists() ||
      photosSnap.exists() ||
      services.length > 0 ||
      projects.length > 0 ||
      videos.length > 0 ||
      ads.length > 0 ||
      partners.length > 0 ||
      opportunities.length > 0;

    return {
      hasCloudData,
      content: contentSnap.exists() ? (contentSnap.data() as Partial<SiteContent>) : undefined,
      settings: settingsSnap.exists() ? (settingsSnap.data() as Partial<SiteSettings>) : undefined,
      templatePhotos: photosSnap.exists()
        ? (photosSnap.data() as Partial<TemplatePhotos>)
        : undefined,
      services: services.length > 0 ? services : undefined,
      projects: projectsSnap.size > 0 || hasCloudData ? projects : undefined,
      videos: videosSnap.size > 0 || hasCloudData ? videos : undefined,
      ads: adsSnap.size > 0 || hasCloudData ? ads : undefined,
      partners: partnersSnap.size > 0 || hasCloudData ? partners : undefined,
      opportunities: oppsSnap.size > 0 || hasCloudData ? opportunities : undefined,
    };
  } catch (error) {
    console.warn('Cloud load fallback to local cache:', error);
    return { hasCloudData: false };
  }
}

export async function loadAdminInquiriesCloud(): Promise<{
  contactInquiries: ContactInquiry[];
  investorInquiries: InvestorInquiry[];
}> {
  const [contactsSnap, investorsSnap] = await Promise.all([
    getDocs(query(collection(firestoreDb, 'contact_inquiries'), limit(200))),
    getDocs(query(collection(firestoreDb, 'investor_inquiries'), limit(200))),
  ]).catch((error) => {
    handleFirestoreError(error, OperationType.LIST, 'contact_inquiries/investor_inquiries');
  });

  const contactInquiries = contactsSnap.docs
    .map((d) => d.data() as ContactInquiry)
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  const investorInquiries = investorsSnap.docs
    .map((d) => d.data() as InvestorInquiry)
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

  return { contactInquiries, investorInquiries };
}

export async function saveContentCloud(content: SiteContent): Promise<void> {
  const path = 'site_config/content';
  try {
    await setDoc(doc(firestoreDb, 'site_config', 'content'), toContentPayload(content));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveSettingsCloud(settings: SiteSettings): Promise<void> {
  const path = 'site_config/settings';
  try {
    const payload = await toPublicSettingsPayload(settings);
    await setDoc(doc(firestoreDb, 'site_config', 'settings'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveTemplatePhotosCloud(photos: TemplatePhotos): Promise<void> {
  const path = 'site_config/template_photos';
  try {
    const payload = await toTemplatePhotosPayload(photos);
    await setDoc(doc(firestoreDb, 'site_config', 'template_photos'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveServiceCloud(service: ServiceSector): Promise<void> {
  const id = safeId(service.id);
  const path = `services/${id}`;
  try {
    const payload = await toServicePayload(service);
    await setDoc(doc(firestoreDb, 'services', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveProjectCloud(project: ProjectItem): Promise<void> {
  const id = safeId(project.id);
  const path = `projects/${id}`;
  try {
    const payload = await toProjectPayload(project);
    await setDoc(doc(firestoreDb, 'projects', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProjectCloud(id: string): Promise<void> {
  const clean = safeId(id);
  try {
    await deleteDoc(doc(firestoreDb, 'projects', clean));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `projects/${clean}`);
  }
}

export async function saveVideoCloud(video: VideoItem): Promise<void> {
  const id = safeId(video.id);
  const path = `videos/${id}`;
  try {
    const payload = await toVideoPayload(video);
    await setDoc(doc(firestoreDb, 'videos', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteVideoCloud(id: string): Promise<void> {
  const clean = safeId(id);
  try {
    await deleteDoc(doc(firestoreDb, 'videos', clean));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `videos/${clean}`);
  }
}

export async function saveAdCloud(ad: AdBanner): Promise<void> {
  const id = safeId(ad.id);
  const path = `ads/${id}`;
  try {
    const payload = await toAdPayload(ad);
    await setDoc(doc(firestoreDb, 'ads', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteAdCloud(id: string): Promise<void> {
  const clean = safeId(id);
  try {
    await deleteDoc(doc(firestoreDb, 'ads', clean));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `ads/${clean}`);
  }
}

export async function incrementAdMetricCloud(id: string, field: 'views' | 'clicks'): Promise<void> {
  const clean = safeId(id);
  try {
    await updateDoc(doc(firestoreDb, 'ads', clean), {
      [field]: increment(1),
    });
  } catch {
    // Non-blocking for public visitors (e.g. if offline or ad not yet synced to cloud)
  }
}

export async function savePartnerCloud(partner: PartnerItem): Promise<void> {
  const id = safeId(partner.id);
  const path = `partners/${id}`;
  try {
    await setDoc(doc(firestoreDb, 'partners', id), toPartnerPayload(partner));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePartnerCloud(id: string): Promise<void> {
  const clean = safeId(id);
  try {
    await deleteDoc(doc(firestoreDb, 'partners', clean));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `partners/${clean}`);
  }
}

export async function saveOpportunityCloud(opp: InvestmentOpportunity): Promise<void> {
  const id = safeId(opp.id);
  const path = `opportunities/${id}`;
  try {
    await setDoc(doc(firestoreDb, 'opportunities', id), toOpportunityPayload(opp));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteOpportunityCloud(id: string): Promise<void> {
  const clean = safeId(id);
  try {
    await deleteDoc(doc(firestoreDb, 'opportunities', clean));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `opportunities/${clean}`);
  }
}

export async function createContactInquiryCloud(inquiry: ContactInquiry): Promise<void> {
  const id = safeId(inquiry.id);
  try {
    await setDoc(
      doc(firestoreDb, 'contact_inquiries', id),
      toContactInquiryPayload({ ...inquiry, status: 'nouveau' }),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `contact_inquiries/${id}`);
  }
}

export async function updateContactStatusCloud(
  id: string,
  status: ContactInquiry['status'],
): Promise<void> {
  const clean = safeId(id);
  try {
    await updateDoc(doc(firestoreDb, 'contact_inquiries', clean), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `contact_inquiries/${clean}`);
  }
}

export async function deleteContactInquiryCloud(id: string): Promise<void> {
  const clean = safeId(id);
  try {
    await deleteDoc(doc(firestoreDb, 'contact_inquiries', clean));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `contact_inquiries/${clean}`);
  }
}

export async function createInvestorInquiryCloud(inquiry: InvestorInquiry): Promise<void> {
  const id = safeId(inquiry.id);
  try {
    await setDoc(
      doc(firestoreDb, 'investor_inquiries', id),
      toInvestorInquiryPayload({ ...inquiry, status: 'nouveau' }),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `investor_inquiries/${id}`);
  }
}

export async function updateInvestorStatusCloud(
  id: string,
  status: InvestorInquiry['status'],
): Promise<void> {
  const clean = safeId(id);
  try {
    await updateDoc(doc(firestoreDb, 'investor_inquiries', clean), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `investor_inquiries/${clean}`);
  }
}

export async function deleteInvestorInquiryCloud(id: string): Promise<void> {
  const clean = safeId(id);
  try {
    await deleteDoc(doc(firestoreDb, 'investor_inquiries', clean));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `investor_inquiries/${clean}`);
  }
}

export interface FullUploadSummary {
  totalDocs: number;
  skippedLocalVideos: number;
}

export async function uploadFullDatabaseToCloud(
  snapshot: AcaciaDatabase,
): Promise<FullUploadSummary> {
  const operations: { path: [string, string]; data: object }[] = [];

  operations.push({
    path: ['site_config', 'content'],
    data: toContentPayload(snapshot.content),
  });
  operations.push({
    path: ['site_config', 'settings'],
    data: await toPublicSettingsPayload(snapshot.settings),
  });
  operations.push({
    path: ['site_config', 'template_photos'],
    data: await toTemplatePhotosPayload(snapshot.templatePhotos),
  });

  for (const service of snapshot.services) {
    operations.push({
      path: ['services', safeId(service.id)],
      data: await toServicePayload(service),
    });
  }

  for (const project of snapshot.projects) {
    const p = await toProjectPayload(project);
    operations.push({ path: ['projects', p.id], data: p });
  }

  let skippedLocalVideos = 0;
  for (const video of snapshot.videos) {
    if (video.sourceType === 'upload' && video.url.startsWith('idb:')) {
      skippedLocalVideos += 1;
    }
    const v = await toVideoPayload(video);
    operations.push({ path: ['videos', v.id], data: v });
  }

  for (const ad of snapshot.ads) {
    const a = await toAdPayload(ad);
    operations.push({ path: ['ads', a.id], data: a });
  }

  for (const partner of snapshot.partners) {
    const p = toPartnerPayload(partner);
    operations.push({ path: ['partners', p.id], data: p });
  }

  for (const opp of snapshot.opportunities) {
    const o = toOpportunityPayload(opp);
    operations.push({ path: ['opportunities', o.id], data: o });
  }

  for (const inquiry of snapshot.contactInquiries) {
    const c = toContactInquiryPayload(inquiry);
    operations.push({ path: ['contact_inquiries', c.id], data: c });
  }

  for (const inquiry of snapshot.investorInquiries) {
    const inv = toInvestorInquiryPayload(inquiry);
    operations.push({ path: ['investor_inquiries', inv.id], data: inv });
  }

  // Commit in safe batches (keep batch payloads compact)
  const chunkSize = 10;
  try {
    for (let i = 0; i < operations.length; i += chunkSize) {
      const batch = writeBatch(firestoreDb);
      const chunk = operations.slice(i, i + chunkSize);
      for (const op of chunk) {
        batch.set(doc(firestoreDb, op.path[0], op.path[1]), op.data);
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch_sync');
  }

  return { totalDocs: operations.length, skippedLocalVideos };
}
