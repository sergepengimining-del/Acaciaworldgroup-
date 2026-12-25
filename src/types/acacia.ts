export type SectorId = 'btp' | 'mining' | 'telecom' | 'automobile';

export type ProjectStatus = 'en_cours' | 'termine';

export type PartnerCategory = 'entreprise' | 'fournisseur' | 'investisseur';

export type InquiryStatus = 'nouveau' | 'en_cours' | 'traite';

export type InvestorFormType = 'partenariat' | 'investisseur';

export type VideoSourceType = 'url' | 'youtube' | 'vimeo' | 'upload';

export type AdTransition = 'fade' | 'slide' | 'zoom';

export type AdCtaLabel = 'Découvrir' | 'En savoir plus' | 'Contacter';

export type AdRuntimeStatus = 'active' | 'pending' | 'ended' | 'paused';

export type PageRoute =
  | '/'
  | '/a-propos'
  | '/services'
  | '/services/btp'
  | '/services/mining'
  | '/services/telecom'
  | '/services/automobile'
  | '/projets'
  | '/partenaires'
  | '/investisseurs'
  | '/contact'
  | '/admin';

export interface ServiceSector {
  id: SectorId;
  index: string;
  title: string;
  shortTitle: string;
  tagline: string;
  summary: string;
  description: string;
  imageUrl: string;
  highlights: string[];
  deliverables: string[];
  metrics: { label: string; value: string }[];
}

export interface ProjectItem {
  id: string;
  title: string;
  sector: SectorId;
  status: ProjectStatus;
  location: string;
  year: string;
  client: string;
  summary: string;
  description: string;
  scope: string[];
  metricLabel: string;
  metricValue: string;
  images: string[];
  featured: boolean;
  createdAt: string;
}

export interface VideoItem {
  id: string;
  title: string;
  sector: SectorId | 'general';
  description: string;
  sourceType: VideoSourceType;
  url: string;
  posterUrl?: string;
  fileName?: string;
  fileSize?: number;
  featured: boolean;
  published: boolean;
  createdAt: string;
}

export interface AdBanner {
  id: string;
  companyName: string;
  logoUrl?: string;
  slogan: string;
  description?: string;
  imageUrl: string;
  targetUrl?: string;
  ctaLabel: AdCtaLabel;
  durationSeconds: number;
  transition: AdTransition;
  startDate: string; // YYYY-MM-DD or ''
  endDate: string;   // YYYY-MM-DD or ''
  active: boolean;
  order: number;
  views: number;
  clicks: number;
  createdAt: string;
}

export interface PartnerItem {
  id: string;
  name: string;
  category: PartnerCategory;
  sector: SectorId | 'multi';
  country: string;
  description: string;
  website?: string;
  since: string;
}

export interface InvestmentOpportunity {
  id: string;
  title: string;
  sector: SectorId;
  location: string;
  targetAmount: string;
  horizon: string;
  stage: 'Ouvert' | 'En structuration' | 'Clôture prochaine';
  summary: string;
  highlights: string[];
}

export interface ContactInquiry {
  id: string;
  fullName: string;
  organization: string;
  email: string;
  phone: string;
  sector: SectorId | 'general';
  subject: string;
  message: string;
  status: InquiryStatus;
  createdAt: string;
}

export interface InvestorInquiry {
  id: string;
  formType: InvestorFormType;
  fullName: string;
  organization: string;
  role: string;
  email: string;
  phone: string;
  country: string;
  sectorInterest: SectorId | 'multi';
  opportunityId?: string;
  investmentRange: string;
  message: string;
  status: InquiryStatus;
  createdAt: string;
}

export interface SiteContent {
  companyName: string;
  slogan: string;
  heroTitle: string;
  heroSubtitle: string;
  introHeading: string;
  introBody: string;
  aboutLead: string;
  aboutHistory: string;
  visionTitle: string;
  visionBody: string;
  missionTitle: string;
  missionBody: string;
  values: { title: string; description: string }[];
  commitmentHeading: string;
  commitmentBody: string;
  commitmentPoints: string[];
  investorsLead: string;
  partnersLead: string;
  contactLead: string;
}

export interface SiteSettings {
  email: string;
  whatsappNumber: string;
  phoneDisplay: string;
  address: string;
  cityCountry: string;
  officeHours: string;
  linkedinUrl: string;
  facebookUrl: string;
  instagramUrl: string;
  xUrl: string;
  customLogoUrl: string;
  adminEmail: string;
  adminPasswordHash: string;
}

export type ImageFocalPoint = 'object-top' | 'object-center' | 'object-bottom';

export type HeroOverlayStrength = 'light' | 'medium' | 'strong';

export interface TemplatePhotos {
  heroImageUrl: string;
  heroFocalPoint: ImageFocalPoint;
  heroOverlay: HeroOverlayStrength;
  aboutFeatureImageUrl: string;
  aboutBannerUrl: string;
  servicesBannerUrl: string;
  projectsBannerUrl: string;
  partnersBannerUrl: string;
  investorsBannerUrl: string;
  contactBannerUrl: string;
}

export interface AcaciaDatabase {
  version: number;
  content: SiteContent;
  settings: SiteSettings;
  templatePhotos: TemplatePhotos;
  services: ServiceSector[];
  projects: ProjectItem[];
  videos: VideoItem[];
  ads: AdBanner[];
  partners: PartnerItem[];
  opportunities: InvestmentOpportunity[];
  contactInquiries: ContactInquiry[];
  investorInquiries: InvestorInquiry[];
}
