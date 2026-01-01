
export type Language = 'es' | 'en' | 'fr' | 'pt';
export type ToneType = 'aggressive' | 'emotional' | 'luxury';

export interface PropertyMetadata {
  type: string;
  operation: 'Venta' | 'Alquiler';
  price: string;
  currency: 'ARS' | 'USD';
  totalSurface: string;
  coveredSurface: string;
  rooms: string;
  bedrooms: string;
  bathrooms: string;
  garages: string;
  city: string;
  neighborhood: string;
  address: string;
  targetAudience: string;
  lat?: number;
  lng?: number;
}

export interface FichaTecnicaIA {
  ubicacion_contextual: string;
  metros_cubiertos_estimados: string;
  dormitorios_conteo: number;
  banos_conteo: number;
  cochera_detalle: string;
  calidad_materiales: string;
  ambientes_detectados: string;
}

export interface PropertyListingVersion {
  titulo: string;
  descripcion_larga: string;
  beneficios: string[];
  copy_redes: string;
  guion_reel: string;
  tags: string[];
  observaciones: string;
  ficha_tecnica_ia: FichaTecnicaIA;
}

export interface PropertyListing {
  versions: {
    es: PropertyListingVersion;
    en: PropertyListingVersion;
    fr: PropertyListingVersion;
    pt: PropertyListingVersion;
  };
  detectedFeatures?: string[];
  groundingUrls?: { title: string; uri: string }[];
}

export interface ManagedListing {
  id: string;
  createdAt: string;
  status: 'published' | 'paused' | 'draft';
  url: string;
  sslEnabled: boolean;
  listing: PropertyListing;
  metadata: PropertyMetadata;
  title: string;
  images: ImageFile[];
}

export type AppMode = 'listing' | 'management' | 'objections' | 'crm' | 'social_express' | 'social_comments' | 'pricing' | 'legal' | 'campaign';

export interface ImageFile {
  file: File;
  preview: string;
  base64: string;
  altText: string;
}

export interface VideoFile {
  file: File;
  preview: string;
  base64: string;
}

export interface ObjectionResponse {
  responses: {
    title: string;
    text: string;
  }[];
}

export interface Interaction {
  id: string;
  date: string;
  type: 'WhatsApp' | 'Llamada' | 'Email' | 'Visita';
  content: string;
  sentiment: 'Positivo' | 'Neutral' | 'Negativo';
}

export interface Lead {
  id: string;
  name: string;
  status: 'Nuevo' | 'Caliente' | 'Tibio' | 'Frío' | 'Cerrado';
  budget: string;
  requirements: string;
  closingProbability: number;
  interactions: Interaction[];
}

export interface CoachingAdvice {
  strategy: string;
  nextStep: string;
  psychologyTip: string;
  recommendedTone: string;
}

export interface CommentResponse {
  originalComment: string;
  suggestedReply: string;
  intent: string;
}

export type CampaignTemplate = 'whatsapp_status' | 'instagram_post' | 'web_banner' | 'luxury_card';
