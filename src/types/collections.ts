import { CakeCrushStickerVariant } from '../components/EditorialMotion';

export type CollectionStatus = 'active' | 'archived';

export type CollectionAccentTone = 'pink' | 'blue' | 'lime' | 'cream';

export interface CollectionPhoto {
  id: string;
  image: string;
  caption: string;
  note?: string;
}

export interface CollectionProductLink {
  id: string;
  productSlug: string;
  /** Optional seasonal display name override (e.g. "Bánh Kem Dâu Noel") */
  seasonalTitle?: string;
  /** Optional seasonal photo override; falls back to Product Master photo */
  seasonalImage?: string;
  /** Optional seasonal price override in VND; falls back to Pricing Engine starting price */
  seasonalPriceVnd?: number | null;
  /** Short seasonal edition label or flavor hint */
  customNote?: string;
  /** Controls whether this specific cake can be ordered while the collection is open */
  isOrderable: boolean;
  /** Order of this product inside the collection grid */
  sortOrder?: number;
}

export interface EditorialCollection {
  id: string;
  slug: string;
  /** Short tab label displayed in the single-row collection tabs (e.g. "Giáng sinh", "Tết", "Hot Trend") */
  tabLabel: string;
  occasion: string;
  seasonYear: string;
  title: string;
  subtitle: string;
  story: string;
  coverImage: string;
  accentTone: CollectionAccentTone;
  /** Legacy compatibility field synced with acceptingOrders */
  status: CollectionStatus;
  /** Visibility switch: publicly shown as a tab on website */
  enabled: boolean;
  /** Order-taking switch: allows customers to click through & place order requests */
  acceptingOrders: boolean;
  /** Optional ISO YYYY-MM-DD schedule for website display visibility */
  displayStartDate?: string;
  displayEndDate?: string;
  /** Optional ISO YYYY-MM-DD schedule for accepting orders (separate from display) */
  orderStartDate?: string;
  orderEndDate?: string;
  sortOrder: number;
  gallery: CollectionPhoto[];
  relatedProducts: CollectionProductLink[];
}

export type MomentFrameStyle =
  | 'polaroid-tape'
  | 'gingham-pink'
  | 'pushpin'
  | 'lime-stripe'
  | 'polaroid-lime'
  | 'gingham-blue';

export interface MomentPhotoItem {
  id: string;
  image: string;
  caption: string;
  occasionTag: string;
  ctaLabel: string;
  isRealPhoto: boolean;
  rotateClass: string;
  frameStyle: MomentFrameStyle;
  stickerVariant?: CakeCrushStickerVariant;
  path: string;
  enabled: boolean;
  sortOrder: number;
}

export interface SiteSocialSettings {
  facebookUrl: string;
  facebookHandle: string;
  /** Chat channels the order receipt "Mở chat" button opens. Empty = not offered. */
  zaloUrl: string;
  messengerUrl: string;
  instagramUrl: string;
  clubEyebrow: string;
  clubHeadline: string;
  clubDescription: string;
  clubCtaLabel: string;
}
