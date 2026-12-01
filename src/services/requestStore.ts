import { CAKE_IMAGES } from '../data/catalog';
import { PRICE_VERSION } from '../data/masterPricing';
import {
  CartItem,
  ContactChannel,
  FulfillmentType,
  HandoffStatus,
  OrderRequest,
  PricingStatus,
  ReviewStatus,
} from '../types/cake';

const REQUESTS_STORAGE_KEY = 'cakecrush_order_requests_v1';
const CART_STORAGE_KEY = 'cakecrush_request_cart_v1';

export const REVIEW_STATUS_META: Record<
  ReviewStatus,
  { label: string; customerLabel: string; description: string; tone: 'neutral' | 'blue' | 'pink' | 'green' | 'amber' | 'red' }
> = {
  draft: {
    label: 'Bản nháp',
    customerLabel: 'Bản nháp',
    description: 'Chưa gửi yêu cầu.',
    tone: 'neutral',
  },
  submitted: {
    label: 'Đã gửi yêu cầu',
    customerLabel: 'Đã ghi nhận yêu cầu',
    description: 'Yêu cầu đã được lưu vào hệ thống.',
    tone: 'blue',
  },
  awaiting_sales_review: {
    label: 'Chờ sale tiếp nhận',
    customerLabel: 'Chờ Cake Crush tư vấn và xác nhận',
    description: 'Sale chưa nhận xử lý yêu cầu này.',
    tone: 'amber',
  },
  in_consultation: {
    label: 'Đang tư vấn qua chat',
    customerLabel: 'Cake Crush đang kiểm tra và trao đổi qua chat',
    description: 'Sale đang rà soát mẫu bánh, lịch bếp và báo giá.',
    tone: 'blue',
  },
  awaiting_customer_confirmation: {
    label: 'Đã gửi báo giá · Chờ khách chốt',
    customerLabel: 'Đã có báo giá cuối · Chờ bạn xác nhận qua chat',
    description: 'Sale đã gửi báo giá cuối cùng, đang chờ khách đồng ý.',
    tone: 'pink',
  },
  needs_changes: {
    label: 'Cần bổ sung / điều chỉnh',
    customerLabel: 'Cần bổ sung thông tin qua chat',
    description: 'Mẫu bánh hoặc lịch nhận cần trao đổi điều chỉnh thêm.',
    tone: 'amber',
  },
  confirmed_by_sales: {
    label: 'Đã chốt với sale',
    customerLabel: 'Đã xác nhận cùng Cake Crush',
    description: 'Khách và sale đã thống nhất mẫu bánh, giá cuối và thời gian nhận.',
    tone: 'green',
  },
  in_production: {
    label: 'Đang làm bánh',
    customerLabel: 'Đang chuẩn bị bánh',
    description: 'Bếp đang thực hiện đơn bánh đã chốt.',
    tone: 'blue',
  },
  ready: {
    label: 'Bánh đã sẵn sàng',
    customerLabel: 'Bánh đã hoàn tất, sẵn sàng nhận/giao',
    description: 'Đơn bánh đã sẵn sàng bàn giao.',
    tone: 'green',
  },
  completed: {
    label: 'Hoàn tất',
    customerLabel: 'Đã hoàn tất',
    description: 'Đã giao/nhận bánh thành công.',
    tone: 'green',
  },
  declined: {
    label: 'Từ chối nhận đơn',
    customerLabel: 'Không thể tiếp nhận yêu cầu',
    description: 'Tiệm không thể đáp ứng mẫu bánh hoặc khung giờ yêu cầu.',
    tone: 'red',
  },
  cancelled: {
    label: 'Đã huỷ',
    customerLabel: 'Yêu cầu đã huỷ',
    description: 'Yêu cầu đã được huỷ theo trao đổi.',
    tone: 'neutral',
  },
};

export const HANDOFF_STATUS_LABELS: Record<HandoffStatus, string> = {
  request_saved: 'Đã lưu hồ sơ (chưa mở chat)',
  chat_handoff_pending: 'Sẵn sàng chuyển sang chat',
  chat_handoff_sent: 'Đã chuyển sang chat thành công (Demo)',
  chat_handoff_failed: 'Chuyển sang chat thất bại — Hồ sơ vẫn được lưu',
};

export const CONTACT_CHANNEL_LABELS: Record<ContactChannel, string> = {
  zalo: 'Zalo OA Cake Crush',
  messenger: 'Facebook Messenger',
  instagram: 'Instagram Direct',
};

const REQUEST_CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function randomFromAlphabet(length: number): string {
  const bytes = new Uint8Array(length);
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += REQUEST_CODE_ALPHABET[bytes[i] % REQUEST_CODE_ALPHABET.length];
  }
  return out;
}

export function generateRequestCode(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `CC-${yy}${mm}${dd}-${randomFromAlphabet(6)}`;
}

export function generateIdempotencyKey(prefix = 'req'): string {
  return `${prefix}-${Date.now().toString(36)}-${randomFromAlphabet(8).toLowerCase()}`;
}

export function buildSafeChatMessage(request: {
  requestCode: string;
  items: CartItem[];
  requestedDate: string;
  requestedTimeSlot: string;
  pricingStatus: PricingStatus;
}): string {
  const itemSummary = request.items
    .map((i) => {
      const extraText =
        i.config.extraAccessories && i.config.extraAccessories.length > 0
          ? ` + phụ kiện: ${i.config.extraAccessories
              .map((acc) => (acc.qty > 1 && !acc.detail ? `${acc.label} x${acc.qty}` : acc.label))
              .join(', ')}`
          : '';
      return `${i.qty}x ${i.title} (${i.config.variantLabel}, ${i.config.size})${extraText}`;
    })
    .join('; ');
  const priceLabel =
    request.pricingStatus === 'consultation_required'
      ? 'Cần tư vấn báo giá'
      : request.pricingStatus === 'from_price'
        ? 'Giá từ tham khảo'
        : 'Có giá dự kiến trên hồ sơ';

  // Per Spec §8.6: DO NOT include full phone number, delivery address, or sensitive notes in chat URL/template.
  return `Chào Cake Crush, mình vừa gửi yêu cầu đặt bánh mã ${request.requestCode}.\n- Mẫu bánh: ${itemSummary}\n- Dự kiến nhận: ${request.requestedDate} (${request.requestedTimeSlot})\n- Trạng thái giá: ${priceLabel}\nNhờ Cake Crush kiểm tra hồ sơ mã ${request.requestCode} và xác nhận giúp mình nhé!`;
}

function createSeedRequests(): OrderRequest[] {
  return [
    {
      requestCode: 'CC-261119-1001',
      idempotencyKey: 'seed-1001',
      requestType: 'standard',
      customer: { name: 'Nguyễn Minh Thư', phone: '0908 421 889' },
      contactChannel: 'zalo',
      fulfillment: {
        type: 'pickup',
        branch: '74 Trần Quốc Toản, Đà Nẵng',
        requestedDate: '2026-11-21',
        requestedTimeSlot: '14:00 – 16:00',
      },
      customerNote: 'Viết chữ "Happy Birthday Thảo" màu hồng nhẹ, giúp mình ít ngọt hơn một chút.',
      items: [
        {
          id: 'seed-item-1',
          productId: 'prod-fresh-strawberry',
          productSlug: 'banh-kem-sua-tuoi-dau-toi-gian',
          title: 'Bánh Kem Sữa Tươi Dâu Tối Giản',
          image: CAKE_IMAGES.freshCreamHero,
          qty: 1,
          config: {
            categoryId: 'FRESH_CREAM',
            productId: 'prod-fresh-strawberry',
            productName: 'Bánh Kem Sữa Tươi Dâu Tối Giản',
            variantId: 'cake_low',
            variantLabel: 'Ổ tròn · Cốt thấp (5–7cm)',
            format: 'whole_cake',
            shape: 'ROUND',
            size: '16',
            flavor: 'Dâu tây tươi',
            colorTone: 'Trắng kem nguyên bản',
            decorTierFeeVnd: 50000,
            decorTierLabel: 'Trang trí tiêu chuẩn (+50.000đ)',
            writingText: 'Happy Birthday Thảo',
          },
          quote: {
            status: 'priced',
            totalVnd: 290000,
            breakdown: [
              { label: 'Giá nền (Ổ tròn · Cốt thấp · 16cm)', amountVnd: 240000 },
              { label: 'Trang trí tiêu chuẩn (+50.000đ)', amountVnd: 50000 },
            ],
            warnings: [],
            consultationReasons: [],
            priceVersion: PRICE_VERSION,
          },
        },
      ],
      estimatedTotalVnd: 290000,
      pricingStatus: 'priced',
      reviewStatus: 'awaiting_sales_review',
      submittedAt: '2026-11-19T09:15:00.000Z',
      quoteHistory: [],
      handoff: {
        requestCode: 'CC-261119-1001',
        provider: 'zalo',
        handoffStatus: 'chat_handoff_sent',
        messagePreview:
          'Chào Cake Crush, mình vừa gửi yêu cầu đặt bánh mã CC-261119-1001. Mẫu bánh: 1x Bánh Kem Sữa Tươi Dâu Tối Giản (Ổ tròn · Cốt thấp, 16cm).',
        staffLookupPath: '/sale?code=CC-261119-1001',
        lastAttemptAt: '2026-11-19T09:15:20.000Z',
      },
      statusHistory: [
        { status: 'submitted', at: '2026-11-19T09:15:00.000Z', by: 'Hệ thống website' },
        { status: 'awaiting_sales_review', at: '2026-11-19T09:15:01.000Z', by: 'Hệ thống website' },
      ],
    },
    {
      requestCode: 'CC-261119-1002',
      idempotencyKey: 'seed-1002',
      requestType: 'standard',
      customer: { name: 'Trần Quốc Bảo', phone: '0932 715 304' },
      contactChannel: 'messenger',
      fulfillment: {
        type: 'delivery',
        address: '45 Bạch Đằng, Hải Châu, Đà Nẵng (Địa chỉ demo)',
        requestedDate: '2026-11-22',
        requestedTimeSlot: '17:00 – 19:00',
      },
      customerNote: 'Muốn thêm hoa tươi tông trắng hồng và thêm mứt dâu vào cốt 18cm.',
      items: [
        {
          id: 'seed-item-2',
          productId: 'prod-fresh-strawberry',
          productSlug: 'banh-kem-sua-tuoi-dau-toi-gian',
          title: 'Bánh Kem Sữa Tươi Dâu Tối Giản (Tự thiết kế)',
          image: CAKE_IMAGES.freshCreamHero,
          qty: 1,
          config: {
            categoryId: 'FRESH_CREAM',
            productId: 'prod-fresh-strawberry',
            productName: 'Bánh Kem Sữa Tươi Dâu Tối Giản',
            variantId: 'cake_tall',
            variantLabel: 'Ổ tròn · Cốt cao (12cm)',
            format: 'whole_cake',
            shape: 'ROUND',
            size: '18',
            flavor: 'Vani sữa tươi',
            colorTone: 'Hồng phấn nhẹ',
            decorTierFeeVnd: 80000,
            decorTierLabel: 'Trang trí khá chi tiết (+80.000đ)',
            extraJam: true,
            flowerOptionId: 'REAL_FLOWER',
            writingText: 'Anniversary 3 Years',
            isComplexReference: true,
          },
          quote: {
            status: 'consultation_required',
            fromPriceVnd: 490000,
            breakdown: [
              { label: 'Giá nền (Ổ tròn · Cốt cao 12cm · 18cm)', amountVnd: 410000 },
              { label: 'Trang trí khá chi tiết (+80.000đ)', amountVnd: 80000 },
              { label: 'Thêm nhân mứt', amountVnd: null, note: 'Cần tư vấn' },
              { label: 'Trang trí hoa tươi thật', amountVnd: null, note: 'Cần tư vấn' },
            ],
            warnings: ['Lưu ý (ISS-005): Bạn đang chọn đồng thời cấp trang trí và hạng mục hoa riêng.'],
            consultationReasons: [
              'Phụ phí thêm mứt cho size đúng 18cm đang chờ rà soát ngưỡng giá (ISS-002) — sale sẽ xác nhận trong chat.',
              'Hoa tươi thật (REAL_FLOWER) tính theo giá thị trường theo mùa — cần sale tư vấn và xác nhận.',
            ],
            priceVersion: PRICE_VERSION,
          },
        },
      ],
      estimatedTotalVnd: undefined,
      pricingStatus: 'consultation_required',
      reviewStatus: 'in_consultation',
      assignedSaleName: 'Minh Anh',
      submittedAt: '2026-11-19T08:40:00.000Z',
      quoteHistory: [
        {
          revision: 1,
          finalPriceVnd: 595000,
          adjustmentReason: 'Cộng phụ phí hoa tươi theo mùa (+65.000đ) và thêm nhân mứt size 18cm (+40.000đ).',
          notes: 'Đã gửi ảnh mẫu hoa hồng kem + baby trắng để khách duyệt trong Messenger.',
          quotedBy: 'Minh Anh',
          quotedAt: '2026-11-19T09:05:00.000Z',
        },
      ],
      handoff: {
        requestCode: 'CC-261119-1002',
        provider: 'messenger',
        handoffStatus: 'chat_handoff_sent',
        messagePreview:
          'Chào Cake Crush, mình vừa gửi yêu cầu đặt bánh mã CC-261119-1002 (Cần tư vấn báo giá).',
        staffLookupPath: '/sale?code=CC-261119-1002',
        lastAttemptAt: '2026-11-19T08:41:10.000Z',
      },
      statusHistory: [
        { status: 'submitted', at: '2026-11-19T08:40:00.000Z', by: 'Hệ thống website' },
        { status: 'awaiting_sales_review', at: '2026-11-19T08:40:01.000Z', by: 'Hệ thống website' },
        { status: 'in_consultation', at: '2026-11-19T08:52:00.000Z', by: 'Minh Anh', note: 'Đã nhận trao đổi trên Messenger' },
      ],
    },
    {
      requestCode: 'CC-261119-1003',
      confirmedOrderCode: 'ORD-261119-088',
      idempotencyKey: 'seed-1003',
      requestType: 'standard',
      customer: { name: 'Lê Hoàng Gia Hân', phone: '0919 604 218' },
      contactChannel: 'zalo',
      fulfillment: {
        type: 'pickup',
        branch: '389 Núi Thành, Đà Nẵng',
        requestedDate: '2026-11-20',
        requestedTimeSlot: '10:00 – 12:00',
      },
      customerNote: 'Kèm nến số 25 giúp mình nhé.',
      items: [
        {
          id: 'seed-item-3',
          productId: 'prod-tiramisu-classic',
          productSlug: 'banh-tiramisu-mascarpone-co-dien',
          title: 'Bánh Tiramisu Mascarpone Cổ Điển',
          image: CAKE_IMAGES.tiramisuClassic,
          qty: 1,
          config: {
            categoryId: 'TIRAMISU',
            productId: 'prod-tiramisu-classic',
            productName: 'Bánh Tiramisu Mascarpone Cổ Điển',
            variantId: 'whole_round',
            variantLabel: 'Ổ tròn (14–30cm)',
            format: 'whole_cake',
            shape: 'ROUND',
            size: '16',
            flavor: 'Tiramisu Cacao truyền thống',
            decorTierFeeVnd: 0,
            decorTierLabel: 'Trang trí cơ bản (trơn / viết chữ nhẹ)',
            writingText: 'Happy 25th',
          },
          quote: {
            status: 'priced',
            totalVnd: 330000,
            breakdown: [{ label: 'Giá nền (Ổ tròn · 16cm)', amountVnd: 330000 }],
            warnings: [],
            consultationReasons: [],
            priceVersion: PRICE_VERSION,
          },
        },
      ],
      estimatedTotalVnd: 330000,
      pricingStatus: 'priced',
      reviewStatus: 'confirmed_by_sales',
      assignedSaleName: 'Minh Anh',
      submittedAt: '2026-11-18T14:20:00.000Z',
      quoteHistory: [
        {
          revision: 1,
          finalPriceVnd: 330000,
          adjustmentReason: 'Giữ nguyên giá dự kiến; tặng kèm bộ nến và dao cắt tiêu chuẩn.',
          notes: 'Khách đã xác nhận qua Zalo và hoàn tất hướng dẫn đặt cọc ngoài website.',
          quotedBy: 'Minh Anh',
          quotedAt: '2026-11-18T14:35:00.000Z',
          customerAcknowledgedAt: '2026-11-18T14:42:00.000Z',
        },
      ],
      handoff: {
        requestCode: 'CC-261119-1003',
        provider: 'zalo',
        handoffStatus: 'chat_handoff_sent',
        messagePreview: 'Chào Cake Crush, mình vừa gửi yêu cầu đặt bánh mã CC-261119-1003.',
        staffLookupPath: '/sale?code=CC-261119-1003',
        lastAttemptAt: '2026-11-18T14:20:45.000Z',
      },
      statusHistory: [
        { status: 'submitted', at: '2026-11-18T14:20:00.000Z', by: 'Hệ thống website' },
        { status: 'in_consultation', at: '2026-11-18T14:25:00.000Z', by: 'Minh Anh' },
        { status: 'awaiting_customer_confirmation', at: '2026-11-18T14:35:00.000Z', by: 'Minh Anh' },
        {
          status: 'confirmed_by_sales',
          at: '2026-11-18T14:42:00.000Z',
          by: 'Minh Anh',
          note: 'Khách xác nhận đồng ý giá 330.000đ qua Zalo.',
        },
      ],
    },
  ];
}

export function loadStoredRequests(): OrderRequest[] {
  try {
    const raw = localStorage.getItem(REQUESTS_STORAGE_KEY);
    if (!raw) {
      const seeds = createSeedRequests();
      localStorage.setItem(REQUESTS_STORAGE_KEY, JSON.stringify(seeds));
      return seeds;
    }
    const parsed = JSON.parse(raw) as OrderRequest[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : createSeedRequests();
  } catch {
    return createSeedRequests();
  }
}

export function saveStoredRequests(requests: OrderRequest[]): void {
  try {
    localStorage.setItem(REQUESTS_STORAGE_KEY, JSON.stringify(requests));
  } catch {
    // Storage quota exceeded — ignore gracefully in demo mode
  }
}

export function loadStoredCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CartItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveStoredCart(items: CartItem[]): void {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage write errors
  }
}

export function summarizeCartPricing(items: CartItem[]): {
  status: PricingStatus;
  estimatedTotalVnd?: number;
  fromTotalVnd?: number;
} {
  if (items.length === 0) {
    return { status: 'priced', estimatedTotalVnd: 0 };
  }
  const hasConsult = items.some((i) => i.quote.status === 'consultation_required');
  const hasFrom = items.some((i) => i.quote.status === 'from_price');

  if (hasConsult) {
    const partial = items.reduce(
      (sum, i) => sum + (i.quote.totalVnd ?? i.quote.fromPriceVnd ?? 0) * i.qty,
      0
    );
    return {
      status: 'consultation_required',
      fromTotalVnd: partial > 0 ? partial : undefined,
    };
  }

  if (hasFrom) {
    const sumFrom = items.reduce(
      (sum, i) => sum + (i.quote.totalVnd ?? i.quote.fromPriceVnd ?? 0) * i.qty,
      0
    );
    return { status: 'from_price', fromTotalVnd: sumFrom };
  }

  const total = items.reduce((sum, i) => sum + (i.quote.totalVnd ?? 0) * i.qty, 0);
  return { status: 'priced', estimatedTotalVnd: total };
}

export interface CreateOrderRequestInput {
  idempotencyKey: string;
  /** Optional pre-allocated code reused across retries of the same failed submission */
  requestCode?: string;
  requestType?: 'standard' | 'event_consultation';
  customer: { name: string; phone: string };
  contactChannel: ContactChannel;
  fulfillment: {
    type: FulfillmentType;
    branch?: string;
    address?: string;
    requestedDate: string;
    requestedTimeSlot: string;
  };
  assignedBranchId?: string;
  customerNote?: string;
  eventDetails?: OrderRequest['eventDetails'];
  items: CartItem[];
}

export function buildOrderRequestRecord(input: CreateOrderRequestInput): OrderRequest {
  const requestCode = (input.requestCode || generateRequestCode()).trim().toUpperCase();
  const requestType = input.requestType ?? 'standard';
  const pricingSummary =
    requestType === 'event_consultation'
      ? { status: 'consultation_required' as PricingStatus }
      : summarizeCartPricing(input.items);

  const nowIso = new Date().toISOString();
  const messagePreview = buildSafeChatMessage({
    requestCode,
    items: input.items,
    requestedDate: input.fulfillment.requestedDate,
    requestedTimeSlot: input.fulfillment.requestedTimeSlot,
    pricingStatus: pricingSummary.status,
  });

  return {
    requestCode,
    idempotencyKey: input.idempotencyKey.trim(),
    requestType,
    customer: {
      name: input.customer.name.trim(),
      phone: input.customer.phone.trim(),
    },
    contactChannel: input.contactChannel,
    fulfillment: {
      ...input.fulfillment,
      branch: input.fulfillment.branch?.trim() || undefined,
      address: input.fulfillment.address?.trim() || undefined,
    },
    assignedBranchId: input.assignedBranchId || '',
    customerNote: input.customerNote?.trim() || undefined,
    eventDetails: input.eventDetails,
    items: input.items,
    estimatedTotalVnd: pricingSummary.estimatedTotalVnd,
    fromTotalVnd: pricingSummary.fromTotalVnd,
    pricingStatus: pricingSummary.status,
    reviewStatus: 'awaiting_sales_review',
    submittedAt: nowIso,
    updatedAt: nowIso,
    quoteHistory: [],
    handoff: {
      requestCode,
      provider: input.contactChannel,
      handoffStatus: 'chat_handoff_pending',
      messagePreview,
      staffLookupPath: `/admin?tab=${requestType === 'event_consultation' ? 'events' : 'orders'}&code=${requestCode}`,
    },
    statusHistory: [
      { status: 'submitted', at: nowIso, by: 'Hệ thống website' },
      { status: 'awaiting_sales_review', at: nowIso, by: 'Hệ thống website' },
    ],
  };
}

export function rebuildOrderRequestWithCode(
  record: OrderRequest,
  nextRequestCode: string
): OrderRequest {
  const normalizedCode = nextRequestCode.trim().toUpperCase();
  const messagePreview = buildSafeChatMessage({
    requestCode: normalizedCode,
    items: record.items,
    requestedDate: record.fulfillment.requestedDate,
    requestedTimeSlot: record.fulfillment.requestedTimeSlot,
    pricingStatus: record.pricingStatus,
  });

  return {
    ...record,
    requestCode: normalizedCode,
    handoff: {
      ...record.handoff,
      requestCode: normalizedCode,
      messagePreview,
      staffLookupPath: `/admin?tab=${record.requestType === 'event_consultation' ? 'events' : 'orders'}&code=${normalizedCode}`,
    },
  };
}

export function upsertStoredRequest(
  existing: OrderRequest[],
  record: OrderRequest
): OrderRequest[] {
  const filtered = existing.filter(
    (r) => r.requestCode !== record.requestCode && r.idempotencyKey !== record.idempotencyKey
  );
  const updatedList = [record, ...filtered];
  saveStoredRequests(updatedList);
  return updatedList;
}

export function createOrderRequestRecord(
  existing: OrderRequest[],
  input: CreateOrderRequestInput
): { record: OrderRequest; updatedList: OrderRequest[]; deduplicated: boolean } {
  // Idempotency guard per Spec §8.6
  const duplicate = existing.find((r) => r.idempotencyKey === input.idempotencyKey);
  if (duplicate) {
    return { record: duplicate, updatedList: existing, deduplicated: true };
  }

  const record = buildOrderRequestRecord(input);
  const updatedList = upsertStoredRequest(existing, record);
  return { record, updatedList, deduplicated: false };
}

export function maskPhoneNumber(phone: string): string {
  const trimmed = phone.trim();
  if (trimmed.includes('***')) return trimmed;
  const digits = trimmed.replace(/\s+/g, '');
  if (digits.length < 6) return '***';
  return `${digits.slice(0, 3)} *** ${digits.slice(-3)}`;
}
