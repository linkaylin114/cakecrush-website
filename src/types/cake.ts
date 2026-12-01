export type CategoryId =
  | 'FRESH_CREAM'
  | 'MINI'
  | 'MOUSSE'
  | 'TIRAMISU'
  | 'BLTM'
  | 'COCONUT_COFFEE'
  | 'SALTED_COFFEE'
  | 'CHOCOLATE'
  | 'MATCHA'
  | 'OOLONG'
  | 'CHOCOMINT'
  | 'RED_VELVET'
  | 'BURNT_CHEESE'
  | 'LEMON_CHEESE'
  | 'CUPCAKE'
  | 'CREAM_PUFF'
  | 'PANNA_COTTA'
  | 'COMBO';

export type CakeShape = 'ROUND' | 'HEART' | 'SQUARE' | 'RECTANGLE';

export type PricingStatus = 'priced' | 'from_price' | 'consultation_required';

export type ReviewStatus =
  | 'draft'
  | 'submitted'
  | 'awaiting_sales_review'
  | 'in_consultation'
  | 'awaiting_customer_confirmation'
  | 'needs_changes'
  | 'confirmed_by_sales'
  | 'in_production'
  | 'ready'
  | 'completed'
  | 'declined'
  | 'cancelled';

export type HandoffStatus =
  | 'request_saved'
  | 'chat_handoff_pending'
  | 'chat_handoff_sent'
  | 'chat_handoff_failed';

export type ContactChannel = 'zalo' | 'messenger' | 'instagram';

export type FulfillmentType = 'pickup' | 'delivery';

export type ImageGenerationSize = '1K' | '2K' | '4K';

export interface Category {
  id: CategoryId;
  slug: string;
  order: number;
  name: string;
  subtypesLabel: string;
  shortDescription: string;
  featured: boolean;
  customizable: boolean;
  coverImage: string;
  formats: Array<'whole_cake' | 'cup_set' | 'mini' | 'set'>;
}

export interface ProductVariantOption {
  id: string;
  label: string;
  format: 'whole_cake' | 'cup_set' | 'mini' | 'set';
  matrixVariant?: string;
  shape?: CakeShape;
  description?: string;
  fixedSizes?: Array<{
    size: string;
    label: string;
    priceVnd: number | null;
    servings: string;
    isFromPrice?: boolean;
  }>;
}

export interface Product {
  id: string;
  slug: string;
  categoryId: CategoryId;
  name: string;
  shortDescription: string;
  description: string;
  photos: string[];
  featured?: boolean;
  defaultVariantId: string;
  variants: ProductVariantOption[];
  flavors?: string[];
  decorPolicy: 'full_custom' | 'tier_only' | 'limited_soft_cream' | 'fixed_decor' | 'variant_locked';
  leadTimeNote: string;
  restrictionNotes: string[];
  allowExtraJam?: boolean;
  allowWriting?: boolean;
  allowColorChoice?: boolean;
  isDemoPhoto: boolean;
}

export interface SelectedExtraAccessory {
  id: string;
  label: string;
  unitPriceVnd: number;
  qty: number;
  detail?: string;
}

export interface CakeConfiguration {
  categoryId: CategoryId;
  productId?: string;
  productName: string;
  variantId: string;
  variantLabel: string;
  format: 'whole_cake' | 'cup_set' | 'mini' | 'set';
  shape?: CakeShape;
  size: string;
  flavor?: string;
  colorTone?: string;
  decorElementIds?: string[];
  decorTierFeeVnd?: number;
  decorTierLabel?: string;
  extraJam?: boolean;
  drawingOptionId?: string;
  fruitOptionId?: string;
  flowerOptionId?: string;
  sculptOptionId?: string;
  writingText?: string;
  note?: string;
  referenceImageUrl?: string;
  referenceImageSource?: 'upload' | 'ai_preview';
  isSameDay?: boolean;
  isComplexReference?: boolean;
  isReadyMade?: boolean;
  readyBranchId?: string;
  readyBranchName?: string;
  desiredDate?: string;
  desiredTimeSlot?: string;
  desiredFulfillment?: FulfillmentType;
  includedAccessoryKit?: 'bento' | 'standard';
  includedCandleChoice?: 'stick' | 'number';
  includedCandleNumbers?: string;
  greetingCardMessage?: string;
  extraAccessories?: SelectedExtraAccessory[];
}

export interface PriceBreakdownLine {
  label: string;
  amountVnd: number | null;
  note?: string;
}

export interface PricingQuote {
  status: PricingStatus;
  totalVnd?: number;
  fromPriceVnd?: number;
  breakdown: PriceBreakdownLine[];
  warnings: string[];
  consultationReasons: string[];
  derivedDecorLevel?: {
    levelName: string;
    feeVnd: number | null;
    itemCount: number;
  };
  priceVersion: string;
}

export interface CartItem {
  id: string;
  productId?: string;
  productSlug?: string;
  title: string;
  image: string;
  qty: number;
  config: CakeConfiguration;
  quote: PricingQuote;
}

export interface SalesQuoteRevision {
  revision: number;
  finalPriceVnd: number;
  adjustmentReason: string;
  notes: string;
  quotedBy: string;
  quotedAt: string;
  customerAcknowledgedAt?: string;
}

export interface ChatHandoff {
  requestCode: string;
  provider: ContactChannel;
  handoffStatus: HandoffStatus;
  messagePreview: string;
  staffLookupPath: string;
  lastAttemptAt?: string;
  error?: string;
}

export interface EventConsultationDetails {
  eventType: string;
  eventDate?: string;
  guestCount?: string;
  cakeNeeds?: string[];
  budgetNote?: string;
  referenceImageUrl?: string;
  referenceImageName?: string;
}

export interface OrderRequest {
  requestCode: string;
  confirmedOrderCode?: string;
  idempotencyKey: string;
  requestType: 'standard' | 'event_consultation';
  customer: {
    name: string;
    phone: string;
  };
  contactChannel: ContactChannel;
  fulfillment: {
    type: FulfillmentType;
    branch?: string;
    address?: string;
    requestedDate: string;
    requestedTimeSlot: string;
  };
  assignedBranchId?: string;
  assignedStaffUid?: string;
  customerNote?: string;
  internalNote?: string;
  items: CartItem[];
  eventDetails?: EventConsultationDetails;
  estimatedTotalVnd?: number;
  fromTotalVnd?: number;
  finalConfirmedPriceVnd?: number;
  pricingStatus: PricingStatus;
  reviewStatus: ReviewStatus;
  assignedSaleName?: string;
  submittedAt: string;
  updatedAt?: string;
  quoteHistory: SalesQuoteRevision[];
  handoff: ChatHandoff;
  statusHistory: Array<{
    status: ReviewStatus;
    at: string;
    by: string;
    note?: string;
  }>;
}

