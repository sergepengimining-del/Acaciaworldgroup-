import { AcaciaDatabase } from '../types/acacia';
import { INITIAL_ADMIN_EMAIL } from '../utils/security';

const ASSET_BASE = import.meta.env.BASE_URL || '/';

export const ASSET_IMAGES = {
  heroSectors: `${ASSET_BASE}src/assets/images/hero_acacia_sectors_1797871895269.jpg`,
  btp: `${ASSET_BASE}src/assets/images/sector_btp_construction_1797871893977.jpg`,
  mining: `${ASSET_BASE}src/assets/images/sector_mining_operations_1797871894960.jpg`,
  telecom: `${ASSET_BASE}src/assets/images/sector_telecom_network_1797871894819.jpg`,
  automobile: `${ASSET_BASE}src/assets/images/sector_automotive_fleet_1797871894165.jpg`,
  infrastructure: `${ASSET_BASE}src/assets/images/project_infrastructure_aerial_1797871894583.jpg`,
} as const;

export const SEED_DATABASE: AcaciaDatabase = {
  version: 1,
  content: {
    companyName: 'ACACIA WORLD GROUP',
    slogan: 'Nous construisons, connectons et propulsons votre avenir.',
    heroTitle: 'Bâtir les infrastructures, les ressources et la mobilité de demain.',
    heroSubtitle:
      'Groupe multiservices international structuré autour de quatre pôles stratégiques : Construction & BTP, Mining, Télécommunications et Automobile.',
    introHeading: 'Un partenaire industriel et stratégique intégré sur quatre secteurs clés',
    introBody:
      'ACACIA WORLD GROUP accompagne les États, les institutions, les entreprises et les investisseurs dans l’exécution de projets à fort impact économique. Notre modèle intégré réunit ingénierie, approvisionnement, logistique et excellence opérationnelle pour livrer des réalisations durables aux standards internationaux.',
    aboutLead:
      'Fondé avec l’ambition de fédérer des savoir-faire industriels complémentaires, ACACIA WORLD GROUP s’impose comme un acteur de référence pour le développement des infrastructures, la valorisation responsable des ressources et la modernisation des réseaux.',
    aboutHistory:
      'Face aux besoins croissants de modernisation urbaine, d’accès aux ressources minières, de connectivité numérique et de renouvellement des flottes de transport, notre groupe a structuré quatre divisions autonomes mais synergiques. Cette organisation nous permet d’intervenir sur des contrats complexes clé en main, avec une gouvernance transparente et un haut niveau d’exigence qualité.',
    visionTitle: 'Notre vision',
    visionBody:
      'Devenir un groupe multiservices international de premier plan, reconnu pour la solidité de ses infrastructures, la rigueur de sa gouvernance et sa contribution mesurable à une croissance durable et inclusive.',
    missionTitle: 'Notre mission',
    missionBody:
      'Concevoir, financer, réaliser et opérer des solutions intégrées en BTP, Mining, Télécommunications et Automobile, en associant expertise technique de pointe, partenaires fiables et respect strict des délais et des normes internationales.',
    values: [
      {
        title: 'Excellence d’exécution',
        description:
          'Chaque chantier, opération minière, déploiement réseau ou livraison de flotte répond à des protocoles stricts de qualité, de sécurité et de conformité.',
      },
      {
        title: 'Intégrité & Gouvernance',
        description:
          'Nous bâtissons des relations de long terme avec nos clients et investisseurs sur la base de la transparence contractuelle, financière et opérationnelle.',
      },
      {
        title: 'Synergie multisectorielle',
        description:
          'L’union de nos quatre métiers réduit les coûts de coordination, sécurise les chaînes d’approvisionnement et accélère la mise en service des projets.',
      },
      {
        title: 'Développement durable',
        description:
          'Nous intégrons la gestion responsable des ressources, la sécurité des équipes et l’impact positif sur les territoires au cœur de nos décisions.',
      },
    ],
    commitmentHeading: 'Notre engagement envers nos clients et partenaires',
    commitmentBody:
      'Au-delà de la livraison technique, nous nous engageons sur la fiabilité de chaque étape : études préalables rigoureuses, transparence budgétaire, reporting régulier et accompagnement après mise en service. Chaque partenariat est piloté comme un investissement commun dans la durée.',
    commitmentPoints: [
      'Pilotage de projet certifié avec suivi d’avancement documenté et indicateurs clairs.',
      'Sélection rigoureuse des fournisseurs, équipements et sous-traitants de rang international.',
      'Standards exigeants en matière d’hygiène, de sécurité et d’environnement sur tous nos sites.',
      'Réactivité commerciale et accompagnement dédié aux investisseurs et maîtres d’ouvrage.',
    ],
    investorsLead:
      'ACACIA WORLD GROUP structure des opportunités d’investissement et de co-développement adossées à des actifs réels dans la construction, les mines, les télécommunications et la mobilité professionnelle.',
    partnersLead:
      'Nous collaborons avec des institutions, industriels, équipementiers et investisseurs internationaux pour conjuguer capacités techniques, solidité financière et ancrage opérationnel.',
    contactLead:
      'Notre direction commerciale et nos responsables de pôles répondent à vos demandes de devis, d’appels d’offres, de partenariats ou de rencontres institutionnelles.',
  },
  settings: {
    email: 'acaciasworld627@gmail.com',
    whatsappNumber: '',
    phoneDisplay: 'À configurer dans l’espace administrateur',
    address: 'Localisation du siège à compléter',
    cityCountry: 'Configuration requise dans l’espace administrateur',
    officeHours: 'Lundi – Vendredi : 08h30 – 18h00',
    linkedinUrl: '',
    facebookUrl: '',
    instagramUrl: '',
    xUrl: '',
    customLogoUrl: '',
    adminEmail: INITIAL_ADMIN_EMAIL,
    // Set dynamically on first load in storage.ts via Web Crypto SHA-256
    adminPasswordHash: '',
  },
  templatePhotos: {
    heroImageUrl: ASSET_IMAGES.heroSectors,
    heroFocalPoint: 'object-center',
    heroOverlay: 'medium',
    aboutFeatureImageUrl: ASSET_IMAGES.infrastructure,
    aboutBannerUrl: '',
    servicesBannerUrl: '',
    projectsBannerUrl: '',
    partnersBannerUrl: '',
    investorsBannerUrl: '',
    contactBannerUrl: '',
  },
  services: [
    {
      id: 'btp',
      index: '01',
      title: 'Construction & BTP',
      shortTitle: 'BTP',
      tagline: 'Infrastructures durables, bâtiments et ouvrages de génie civil.',
      summary:
        'Construction de bâtiments, travaux publics, génie civil, immobilier, réhabilitation et grands projets d’infrastructures.',
      description:
        'Notre pôle Construction & BTP pilote des opérations complexes de la conception technique jusqu’à la réception définitive. Nous intervenons aussi bien sur des ensembles immobiliers commerciaux et résidentiels que sur des voiries, ouvrages d’art et programmes de réhabilitation lourde, en garantissant la maîtrise des délais, des coûts et des normes de sécurité.',
      imageUrl: ASSET_IMAGES.btp,
      highlights: [
        'Construction de bâtiments institutionnels, commerciaux et industriels',
        'Travaux publics, voiries, terrassements et réseaux divers',
        'Ouvrages de génie civil et structures en béton armé',
        'Promotion et construction immobilière clé en main',
        'Réhabilitation, rénovation énergétique et mise aux normes',
        'Développement de projets d’infrastructures urbaines et routières',
      ],
      deliverables: [
        'Études d’ingénierie, plans d’exécution et planification BIM',
        'Gestion complète de chantier et coordination des corps d’état',
        'Contrôle qualité des matériaux et conformité HSE',
        'Livraison clé en main et garanties contractuelles',
      ],
      metrics: [
        { label: 'Chantiers livrés', value: '42+' },
        { label: 'Taux de conformité sécurité', value: '99,4%' },
        { label: 'Surface construite', value: '185 000 m²' },
      ],
    },
    {
      id: 'mining',
      index: '02',
      title: 'Mining & Ressources Minières',
      shortTitle: 'Mining',
      tagline: 'Services miniers, exploitation responsable et équipements industriels.',
      summary:
        'Services miniers, exploitation, fourniture d’équipements lourds, partenariats stratégiques et accompagnement technique de projets miniers.',
      description:
        'Le pôle Mining accompagne les opérateurs et titulaires de permis à chaque phase du cycle minier. Nous mobilisons des équipements de production performants, des équipes expérimentées et un réseau de fournisseurs internationaux pour sécuriser les opérations d’extraction, de logistique minière et de structuration de partenariats.',
      imageUrl: ASSET_IMAGES.mining,
      highlights: [
        'Services miniers spécialisés et sous-traitance d’exploitation',
        'Exploitation minière à ciel ouvert et préparation des sites',
        'Fourniture et maintenance d’équipements et pièces minières',
        'Structuration de partenariats techniques et co-investissements',
        'Accompagnement opérationnel, logistique et réglementaire de projets',
        'Aménagement de routes minières, bases-vie et infrastructures associées',
      ],
      deliverables: [
        'Mobilisation de flottes lourdes et opérateurs qualifiés',
        'Approvisionnement sécurisé en engins, consommables et pièces d’usure',
        'Assistance à la gestion de production et optimisation de rendement',
        'Dossiers techniques et montage de partenariats industriels',
      ],
      metrics: [
        { label: 'Sites accompagnés', value: '18' },
        { label: 'Disponibilité flotte', value: '94%' },
        { label: 'Fournisseurs certifiés', value: '35+' },
      ],
    },
    {
      id: 'telecom',
      index: '03',
      title: 'Télécommunications & Numérique',
      shortTitle: 'Télécoms',
      tagline: 'Pylônes, réseaux de communication et infrastructures numériques.',
      summary:
        'Infrastructures télécoms, installation de pylônes, réseaux de communication, équipements technologiques et déploiement numérique.',
      description:
        'Nous concevons et déployons les artères physiques et technologiques qui connectent les entreprises, les zones industrielles et les populations. De la construction de pylônes haute résistance au tirage de fibre optique et à l’intégration d’équipements réseaux, notre division Télécommunications garantit des infrastructures évolutives et résilientes.',
      imageUrl: ASSET_IMAGES.telecom,
      highlights: [
        'Déploiement d’infrastructures télécoms passives et actives',
        'Génie civil, fabrication et installation de pylônes et mâts',
        'Déploiement de réseaux de communication et fibre optique',
        'Fourniture d’équipements réseaux et solutions technologiques',
        'Développement de centres techniques et infrastructures numériques',
        'Maintenance préventive, curative et optimisation énergétique des sites',
      ],
      deliverables: [
        'Études radio, relevés topographiques et ingénierie de site',
        'Montage mécanique de pylônes et alimentation hybride / solaire',
        'Raccordement, tests de performance et mise en exploitation',
        'Contrats de maintenance SLA et supervision multi-sites',
      ],
      metrics: [
        { label: 'Sites télécoms déployés', value: '120+' },
        { label: 'Fibre déployée', value: '640 km' },
        { label: 'Disponibilité SLA', value: '99,8%' },
      ],
    },
    {
      id: 'automobile',
      index: '04',
      title: 'Automobile & Mobilité',
      shortTitle: 'Automobile',
      tagline: 'Vente, importation de véhicules, maintenance et solutions de transport.',
      summary:
        'Vente de véhicules neufs et d’occasion, achat et importation internationale, services automobiles complets et solutions de transport corporate.',
      description:
        'La division Automobile d’ACACIA WORLD GROUP répond aux besoins de mobilité des dirigeants, entreprises, chantiers et particuliers exigeants. Nous assurons le sourcing et l’importation de véhicules sélectionnés, la vente clé en main, le suivi après-vente ainsi que la mise à disposition de solutions de transport adaptées aux opérations professionnelles.',
      imageUrl: ASSET_IMAGES.automobile,
      highlights: [
        'Vente de véhicules de direction, utilitaires et flottes professionnelles',
        'Achat sur commande et importation internationale sécurisée',
        'Services automobiles : entretien, diagnostic et pièces d’origine',
        'Solutions de transport dédiées aux entreprises et chantiers',
        'Gestion de flotte, préparation technique et conformité documentaire',
        'Accompagnement logistique jusqu’à la livraison finale',
      ],
      deliverables: [
        'Sourcing certifié auprès de constructeurs et distributeurs partenaires',
        'Dédouanement, transit maritime/terrestre et immatriculation',
        'Contrôle qualité multipoints avant remise des clés',
        'Contrats d’entretien et fourniture rapide de pièces détachées',
      ],
      metrics: [
        { label: 'Véhicules livrés', value: '310+' },
        { label: 'Délai moyen d’import', value: '28 j' },
        { label: 'Taux de satisfaction flotte', value: '98%' },
      ],
    },
  ],
  projects: [
    {
      id: 'prj-complexe-azur',
      title: 'Centre d’Affaires Horizon & Voiries Associées',
      sector: 'btp',
      status: 'termine',
      location: 'Zone Économique Internationale',
      year: '2025',
      client: 'Consortium Immobilier Privé',
      summary:
        'Construction clé en main d’un immeuble de bureaux de 9 niveaux et aménagement de 2,4 km d’accès routiers.',
      description:
        'Réalisation complète comprenant terrassements généraux, fondations profondes, structure béton armé, façades vitrées à contrôle solaire, aménagements techniques et voiries périphériques avec drainage pluvial dimensionné.',
      scope: ['Gros œuvre & façades', 'Lots techniques CVC/Élec', 'VRD et éclairage public'],
      metricLabel: 'Surface livrée',
      metricValue: '18 400 m²',
      images: [ASSET_IMAGES.btp, ASSET_IMAGES.heroSectors],
      featured: true,
      createdAt: '2025-11-12T10:00:00.000Z',
    },
    {
      id: 'prj-corridor-routier',
      title: 'Échangeur & Corridor Logistique Est',
      sector: 'btp',
      status: 'en_cours',
      location: 'Axe Industriel Régional',
      year: '2026',
      client: 'Partenariat Public-Privé',
      summary:
        'Travaux de génie civil, ouvrages de franchissement et réhabilitation lourde d’un corridor stratégique de transport.',
      description:
        'Programme d’infrastructure visant à fluidifier le fret industriel et commercial entre les zones de production minière et les plateformes logistiques. Le chantier inclut un viaduc de franchissement, deux bretelles d’accès et une signalisation modernisée.',
      scope: ['Ouvrages d’art', 'Chaussées renforcées', 'Assainissement & signalisation'],
      metricLabel: 'Avancement physique',
      metricValue: '72%',
      images: [ASSET_IMAGES.infrastructure, ASSET_IMAGES.btp],
      featured: true,
      createdAt: '2026-03-04T09:30:00.000Z',
    },
    {
      id: 'prj-programme-minier',
      title: 'Assistance & Équipements pour Site d’Extraction',
      sector: 'mining',
      status: 'en_cours',
      location: 'District Minier Sud',
      year: '2026',
      client: 'Opérateur Minier International',
      summary:
        'Mobilisation d’engins de terrassement minier, maintenance préventive et aménagement des pistes de roulage.',
      description:
        'Déploiement d’une flotte dédiée de tombereaux, pelles hydrauliques et niveleuses avec atelier de maintenance sur site, approvisionnement continu en pièces d’usure et suivi quotidien des rendements de production.',
      scope: ['Flotte lourde & opérateurs', 'Pistes de roulage', 'Atelier & pièces détachées'],
      metricLabel: 'Disponibilité engins',
      metricValue: '94,2%',
      images: [ASSET_IMAGES.mining],
      featured: true,
      createdAt: '2026-01-20T08:15:00.000Z',
    },
    {
      id: 'prj-reseau-pylones',
      title: 'Déploiement de 38 Pylônes & Liaison Fibre',
      sector: 'telecom',
      status: 'termine',
      location: 'Corridor Urbain & Périurbain',
      year: '2025',
      client: 'Opérateur de Télécommunications',
      summary:
        'Construction de 38 sites pylônes multi-opérateurs avec alimentation hybride et interconnexion fibre optique.',
      description:
        'Exécution clé en main des fondations béton, montage des structures métalliques treillis, installation de solutions d’énergie hybride solaire/batterie et tirage de 115 km de fibre optique interurbaine.',
      scope: ['Génie civil pylônes', 'Énergie hybride solaire', 'Fibre optique 115 km'],
      metricLabel: 'Sites mis en service',
      metricValue: '38 sites',
      images: [ASSET_IMAGES.telecom, ASSET_IMAGES.heroSectors],
      featured: true,
      createdAt: '2025-09-18T14:20:00.000Z',
    },
    {
      id: 'prj-flotte-corporate',
      title: 'Fourniture de Flotte SUV & Utilitaires 4x4',
      sector: 'automobile',
      status: 'termine',
      location: 'Importation Internationale',
      year: '2026',
      client: 'Entreprise d’Ingénierie & Énergie',
      summary:
        'Importation, préparation technique et livraison de 24 véhicules neufs tout-terrain et de direction avec contrat de maintenance.',
      description:
        'Sourcing direct auprès de partenaires certifiés, gestion complète du fret et du dédouanement, mise aux standards de sécurité chantier et planification d’entretien sur 36 mois.',
      scope: ['Sourcing & importation', 'Préparation flotte chantier', 'Maintenance 36 mois'],
      metricLabel: 'Véhicules livrés',
      metricValue: '24 unités',
      images: [ASSET_IMAGES.automobile],
      featured: false,
      createdAt: '2026-02-11T11:45:00.000Z',
    },
    {
      id: 'prj-backbone-num',
      title: 'Extension Réseau Numérique de Zones Industrielles',
      sector: 'telecom',
      status: 'en_cours',
      location: 'Pôles Industriels Nord',
      year: '2026',
      client: 'Groupement d’Entreprises Industrielles',
      summary:
        'Interconnexion très haut débit de 3 parcs industriels incluant shelters techniques et supervision réseau.',
      description:
        'Création d’une boucle optique redondée avec déploiement de nœuds d’agrégation sécurisés pour soutenir les opérations industrielles, la télémétrie énergétique et les communications d’entreprise.',
      scope: ['Boucle optique redondée', 'Shelters climatisés', 'Tests & recette SLA'],
      metricLabel: 'Avancement projet',
      metricValue: '58%',
      images: [ASSET_IMAGES.telecom],
      featured: false,
      createdAt: '2026-04-02T16:00:00.000Z',
    },
  ],
  partners: [
    {
      id: 'prt-1',
      name: 'Meridian Civil Engineering',
      category: 'entreprise',
      sector: 'btp',
      country: 'Europe & Afrique',
      description: 'Partenaire en ingénierie structurelle, ouvrages d’art et contrôle technique pour projets d’envergure.',
      since: '2022',
    },
    {
      id: 'prt-2',
      name: 'TerraCore Mining Supply',
      category: 'fournisseur',
      sector: 'mining',
      country: 'International',
      description: 'Fournisseur certifié d’engins miniers, pièces d’usure haute résistance et solutions de maintenance.',
      since: '2023',
    },
    {
      id: 'prt-3',
      name: 'Helios Telecom Systems',
      category: 'fournisseur',
      sector: 'telecom',
      country: 'Europe',
      description: 'Fabricant de pylônes treillis, systèmes d’énergie hybride solaire et équipements de transmission.',
      since: '2023',
    },
    {
      id: 'prt-4',
      name: 'Atlas Fleet & Mobility',
      category: 'entreprise',
      sector: 'automobile',
      country: 'Moyen-Orient & Afrique',
      description: 'Plateforme d’approvisionnement, d’exportation et de logistique maritime pour flottes corporate.',
      since: '2024',
    },
    {
      id: 'prt-5',
      name: 'Horizon Infrastructure Capital',
      category: 'investisseur',
      sector: 'multi',
      country: 'International',
      description: 'Fonds dédié au co-investissement dans les infrastructures routières, numériques et industrielles.',
      since: '2024',
    },
    {
      id: 'prt-6',
      name: 'Vanguard Strategic Equity',
      category: 'investisseur',
      sector: 'mining',
      country: 'Europe & Golfe',
      description: 'Investisseur institutionnel accompagnant le financement d’équipements miniers et contrats long terme.',
      since: '2025',
    },
  ],
  opportunities: [
    {
      id: 'opp-btp-log',
      title: 'Parc Immobilier & Plateforme Logistique Modulaire',
      sector: 'btp',
      location: 'Zone Économique Stratégique',
      targetAmount: '4,5 M USD',
      horizon: '36 – 48 mois',
      stage: 'Ouvert',
      summary:
        'Co-développement d’entrepôts modernes et bureaux d’exploitation destinés aux opérateurs industriels et distributeurs internationaux.',
      highlights: [
        'Actif foncier sécurisé et études architecturales finalisées',
        'Modèle mixte location longue durée et cession par lots',
        'Gouvernance transparente avec comité de suivi trimestriel',
      ],
    },
    {
      id: 'opp-mining-fleet',
      title: 'Extension de Flotte d’Équipements Miniers',
      sector: 'mining',
      location: 'Districts Miniers Actifs',
      targetAmount: '3,2 M USD',
      horizon: '24 – 36 mois',
      stage: 'Ouvert',
      summary:
        'Financement d’engins de production supplémentaires pour répondre aux contrats pluriannuels de sous-traitance minière.',
      highlights: [
        'Actifs matériels identifiés et assurés avec traçabilité complète',
        'Revenus adossés à des contrats d’exploitation récurrents',
        'Programme de maintenance préventive assuré en interne',
      ],
    },
    {
      id: 'opp-telecom-towers',
      title: 'Programme d’Expansion de Pylônes & Fibre',
      sector: 'telecom',
      location: 'Corridors Régionaux',
      targetAmount: '2,8 M USD',
      horizon: '48 mois',
      stage: 'En structuration',
      summary:
        'Construction et mutualisation de 50 nouveaux sites télécoms alimentés à l’énergie hybride pour opérateurs et FAI.',
      highlights: [
        'Modèle TowerCo mutualisable multi-opérateurs',
        'Réduction des coûts énergétiques grâce au solaire hybride',
        'Demande structurelle portée par la croissance du haut débit',
      ],
    },
    {
      id: 'opp-auto-hub',
      title: 'Showroom Corporate & Hub d’Importation Auto',
      sector: 'automobile',
      location: 'Axe Commercial Principal',
      targetAmount: '1,6 M USD',
      horizon: '24 mois',
      stage: 'Clôture prochaine',
      summary:
        'Déploiement d’un centre intégré associant showroom de véhicules, atelier technique rapide et logistique de commande flotte.',
      highlights: [
        'Rotation rapide sur les segments SUV, pick-up 4x4 et utilitaires',
        'Double source de revenus : vente directe et contrats d’entretien',
        'Partenariats d’approvisionnement déjà actifs',
      ],
    },
  ],
  contactInquiries: [],
  investorInquiries: [],
  videos: [],
  ads: [],
};

export const SECTOR_LABELS: Record<string, string> = {
  btp: 'Construction & BTP',
  mining: 'Mining',
  telecom: 'Télécommunications',
  automobile: 'Automobile',
  multi: 'Multi-secteurs',
  general: 'Demande générale',
};

export const PARTNER_CATEGORY_LABELS: Record<string, string> = {
  entreprise: 'Entreprises partenaires',
  fournisseur: 'Fournisseurs',
  investisseur: 'Investisseurs',
};
