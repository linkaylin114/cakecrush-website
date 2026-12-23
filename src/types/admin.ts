import {
  CartItem,
  CategoryId,
  ContactChannel,
  FulfillmentType,
  HandoffStatus,
  PricingStatus,
  Product,
  ReviewStatus,
  SalesQuoteRevision,
} from './cake';
import { AccessoryCategoryId, IncludedAccessoryItem } from '../data/accessories';
import {
  CakeFormatId,
  ServingRangeId,
  SweetnessLevel,
} from '../data/readyCakes';
import type { PermissionSet } from '../config/permissions';
import { MomentPhotoItem, SiteSocialSettings } from './collections';

export type StaffRole = 'central_admin' | 'branch_manager' | 'branch_staff';

export const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  central_admin: 'Central Admin',
  branch_manager: 'Branch Manager',
  branch_staff: 'Branch Staff',
};

export interface StaffAccount {
  uid: string;
  email: string;
  displayName: string;
  role: StaffRole;
  branchIds: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
  /** Session only, never stored: what this role may do, from rolePermissions/current. */
  permissions?: PermissionSet;
}

export interface StaffInvite {
  email: string;
  displayName: string;
  role: StaffRole;
  branchIds: string[];
  active: boolean;
  invitedByUid?: string;
  createdAt: string;
}

export interface BranchRecord {
  id: string;
  name: string;
  shortName: string;
  district: string;
  address: string;
  hours: string;
  phone: string;
  active: boolean;
  sortOrder: number;
  updatedAt?: string;
}

export type ProductStatus = 'draft' | 'published' | 'hidden';

export interface ProductTagValues {
  flavors: string[];
  sweetness?: SweetnessLevel;
  textures: string[];
  format?: CakeFormatId;
  servingRange?: ServingRangeId;
  occasions: string[];
  tasteProfiles: string[];
}

export interface ReadyCakeMeta {
  enabledForReadyCakes: boolean;
  readyCakeId?: string;
  readyPriceVnd?: number;
  readySizeLabel?: string;
  readyServingsLabel?: string;
  readyFlavorNote?: string;
  readyPickupLead?: string;
  readySubtitle?: string;
}

export interface ProductMasterRecord extends Product {
  code: string;
  status: ProductStatus;
  tags: ProductTagValues;
  readyCakeMeta?: ReadyCakeMeta;
  updatedAt?: string;
  updatedByName?: string;
}

export type TagGroupKey =
  | 'flavors'
  | 'sweetness'
  | 'textures'
  | 'format'
  | 'servingRange'
  | 'occasions'
  | 'tasteProfiles';

export interface TagOptionItem {
  value: string;
  label: string;
  active: boolean;
}

export interface TagGroupRecord {
  key: TagGroupKey;
  label: string;
  multiSelect: boolean;
  description: string;
  options: TagOptionItem[];
}

export interface PriceRangeRule {
  id: string;
  label: string;
  minVnd: number;
  maxVnd: number | null;
}

export interface TagConfigDocument {
  id: string;
  groups: TagGroupRecord[];
  requiredByCategory: Record<string, TagGroupKey[]>;
  priceRanges: PriceRangeRule[];
  updatedAt: string;
}

export type InventorySourceType = 'master' | 'daily_custom';
export type InventoryApprovalStatus = 'approved' | 'draft' | 'pending_approval' | 'rejected';

export interface BranchInventoryItem {
  id: string; // `${productId}__${branchId}`
  productId: string;
  /** References ProductMasterRecord.id when added from Product Master */
  masterProductId?: string;
  branchId: string;
  sourceType?: InventorySourceType;
  approvalStatus?: InventoryApprovalStatus;
  onHandQty: number;
  reservedQty: number;
  isActive: boolean;
  syncStatus: 'confirmed' | 'unconfirmed';
  /** Branch-specific actual photo (prioritized on /banh-san for this branch) */
  customImageUrl?: string;
  /** Branch-specific display note (never overwrites Product Master) */
  branchNote?: string;
  selectedVariantId?: string;
  selectedVariantLabel?: string;
  selectedSize?: string;
  selectedFlavor?: string;
  overridePriceVnd?: number | null;
  /** Daily custom cake fields (only for sourceType === 'daily_custom') */
  dailyCakeName?: string;
  dailyCategoryId?: CategoryId;
  dailyShortDescription?: string;
  dailyEstimatedPriceVnd?: number;
  dailyTags?: ProductTagValues;
  allowQuickWriting?: boolean;
  approvedByName?: string;
  approvedAt?: string;
  rejectionReason?: string;
  updatedAt: string;
  updatedByUid?: string;
  updatedByName?: string;
}

export interface InventoryAdjustmentLog {
  id: string;
  inventoryId: string;
  productId: string;
  productName: string;
  branchId: string;
  previousOnHand: number;
  nextOnHand: number;
  previousReserved: number;
  nextReserved: number;
  reason: string;
  actorUid: string;
  actorName: string;
  createdAt: string;
}

export interface AccessoryMasterItem {
  id: string;
  code: string;
  categoryId: AccessoryCategoryId;
  name: string;
  shortDesc: string;
  priceVnd: number;
  unitLabel: string;
  image: string;
  stockQty: number | null;
  active: boolean;
  variants: string[];
  sortOrder: number;
  updatedAt?: string;
}

export interface DecorSurchargeConfig {
  id: string;
  label: string;
  feeVnd: number | null;
  note: string;
  consultationTrigger: boolean;
}

export interface PricingConfigDocument {
  id: string;
  standardIncludedKit: IncludedAccessoryItem[];
  bentoIncludedKit: IncludedAccessoryItem[];
  numberCandlePriceVnd: number;
  decorSurcharges: DecorSurchargeConfig[];
  consultationRules: string[];
  flavorCatalog: string[];
  updatedAt: string;
}

export interface SiteFaqItem {
  id: string;
  question: string;
  answer: string;
  enabled: boolean;
  sortOrder: number;
}

export interface SiteHowToOrderStep {
  id: string;
  stepNumber: string;
  title: string;
  description: string;
  enabled: boolean;
  sortOrder: number;
}

export interface SiteContentDocument {
  id: string;
  hero: {
    eyebrow: string;
    headline: string;
    subheadline: string;
    primaryCtaLabel: string;
    secondaryCtaLabel: string;
    heroImageUrl: string;
    enabled: boolean;
  };
  featuredSection: {
    enabled: boolean;
    eyebrow: string;
    headline: string;
    description: string;
    featuredProductIds: string[];
  };
  eventsSection: {
    enabled: boolean;
    eyebrow: string;
    headline: string;
    description: string;
    ctaLead: string;
    ctaLabel: string;
  };
  socialSettings: SiteSocialSettings;
  moments: MomentPhotoItem[];
  howToOrderSteps: SiteHowToOrderStep[];
  faqs: SiteFaqItem[];
  updatedAt: string;
  publishedAt?: string;
  publishedBy?: string;
}

export interface MediaAssetRecord {
  id: string;
  name: string;
  url: string;
  folder: 'products' | 'collections' | 'accessories' | 'content' | 'branch_inventory' | 'general';
  width?: number;
  height?: number;
  sizeBytes?: number;
  uploadedByUid?: string;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  actorUid: string;
  actorEmail: string;
  actorName: string;
  actorRole: StaffRole;
  action: string;
  entityType:
    | 'product'
    | 'inventory'
    | 'order_request'
    | 'event_request'
    | 'collection'
    | 'tag_config'
    | 'accessory'
    | 'pricing_config'
    | 'site_content'
    | 'media'
    | 'blog_post'
    | 'branch'
    | 'staff'
    | 'system';
  entityId: string;
  summary: string;
  branchId?: string;
  createdAt: string;
}

export interface SanitizedOrderReceipt {
  requestCode: string;
  idempotencyKey?: string;
  confirmedOrderCode?: string;
  requestType: 'standard' | 'event_consultation';
  customerDisplayName: string;
  maskedPhone: string;
  contactChannel: ContactChannel;
  requestedDate: string;
  requestedTimeSlot: string;
  fulfillmentType: FulfillmentType;
  branchLabel: string;
  items: CartItem[];
  estimatedTotalVnd?: number;
  fromTotalVnd?: number;
  latestQuote?: SalesQuoteRevision;
  pricingStatus: PricingStatus;
  reviewStatus: ReviewStatus;
  handoff: {
    requestCode: string;
    provider: ContactChannel;
    handoffStatus: HandoffStatus;
    messagePreview: string;
    staffLookupPath: string;
    lastAttemptAt?: string;
    error?: string;
  };
  submittedAt: string;
  updatedAt: string;
}

export type CategoryCodeMap = CategoryId;
