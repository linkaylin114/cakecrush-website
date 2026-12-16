import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  BOOTSTRAP_GOOGLE_ADMIN_EMAIL,
  createStaffLogin,
  db,
  formatFirestoreError,
  handleFirestoreError,
  normalizeStaffUsername,
  OperationType,
  staffEmailToUsername,
  staffUsernameToEmail,
} from '../firebase';
import {
  AccessoryMasterItem,
  AuditLogRecord,
  BranchInventoryItem,
  BranchRecord,
  InventoryAdjustmentLog,
  MediaAssetRecord,
  PricingConfigDocument,
  ProductMasterRecord,
  SanitizedOrderReceipt,
  SiteContentDocument,
  StaffAccount,
  StaffInvite,
  TagConfigDocument,
  TagGroupKey,
} from '../types/admin';
import { OrderRequest, ReviewStatus, SalesQuoteRevision } from '../types/cake';
import {
  hasPermission,
  normalizeRolePermissions,
  PermissionSet,
  RolePermissionsDocument,
} from '../config/permissions';
import { EditorialCollection } from '../types/collections';
import { CAKE_IMAGES, CATEGORIES, PRODUCTS } from '../data/catalog';
import {
  CAKE_FORMAT_LABELS,
  READY_CAKES,
  SERVING_RANGE_LABELS,
  STORE_BRANCHES,
  SWEETNESS_LABELS,
} from '../data/readyCakes';
import {
  BENTO_INCLUDED_ACCESSORIES,
  EXTRA_PARTY_ACCESSORIES,
  NUMBER_CANDLE_PRICE_VND,
  STANDARD_INCLUDED_ACCESSORIES,
} from '../data/accessories';
import {
  DEFAULT_EDITORIAL_COLLECTIONS,
  DEFAULT_MOMENTS_GALLERY,
  DEFAULT_SOCIAL_SETTINGS,
} from '../data/collectionsStore';
import { SURFACE_DECOR_ELEMENTS } from '../data/masterPricing';
import {
  generateRequestCode,
  maskPhoneNumber,
  rebuildOrderRequestWithCode,
} from './requestStore';

// ============================================================================
// UTILITY HELPERS
// ============================================================================

export function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

export function slugifyId(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export async function optimizeImageToDataUrl(
  file: File,
  maxWidth = 960,
  quality = 0.78
): Promise<{ dataUrl: string; width: number; height: number; sizeBytes: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc tệp hình ảnh.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Tệp hình ảnh không hợp lệ.'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / Math.max(img.width, 1));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Trình duyệt không hỗ trợ xử lý ảnh.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        let q = quality;
        let dataUrl = canvas.toDataURL('image/webp', q);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', q);
        }
        // Keep payload well below Firestore 1MB document ceiling
        while (dataUrl.length > 420_000 && q > 0.42) {
          q -= 0.1;
          dataUrl = canvas.toDataURL('image/jpeg', q);
        }
        resolve({
          dataUrl,
          width,
          height,
          sizeBytes: Math.round((dataUrl.length * 3) / 4),
        });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

// ============================================================================
// DEFAULT SEED DATA (100% ALIGNED WITH EXISTING CUSTOMER WEBSITE)
// ============================================================================

export function buildDefaultBranches(): BranchRecord[] {
  return STORE_BRANCHES.map((b, idx) => ({
    id: b.id,
    name: `Cake Crush · ${b.shortName}`,
    shortName: b.shortName,
    district: b.area,
    address: b.address,
    hours: b.hours,
    phone: '0905 999 470',
    active: true,
    sortOrder: idx + 1,
    updatedAt: new Date().toISOString(),
  }));
}

export const DEFAULT_TAG_CONFIG: TagConfigDocument = {
  id: 'default',
  groups: [
    {
      key: 'flavors',
      label: 'Hương vị (Flavors)',
      multiSelect: true,
      description: 'Các hương vị chủ đạo dùng cho bộ lọc Có sẵn hôm nay & Find My Cake.',
      options: [
        'Dâu tây',
        'Vani sữa tươi',
        'Chocolate',
        'Matcha',
        'Tiramisu / Cà phê',
        'Trà Ô Long',
        'Chanh dây / Cam / Xoài',
        'Bơ / Kem phô mai',
        'Trứng muối',
        'Bạc hà',
        'Red Velvet',
      ].map((v) => ({ value: v, label: v, active: true })),
    },
    {
      key: 'sweetness',
      label: 'Độ ngọt (Sweetness)',
      multiSelect: false,
      description: 'Mức độ ngọt xác nhận từ công thức bếp — không suy đoán từ tên bánh.',
      options: (Object.entries(SWEETNESS_LABELS) as Array<[string, string]>).map(
        ([value, label]) => ({ value, label, active: true })
      ),
    },
    {
      key: 'textures',
      label: 'Kết cấu bánh (Texture)',
      multiSelect: true,
      description: 'Đặc trưng kết cấu cốt bánh và lớp kem.',
      options: [
        'Kem sữa tươi mềm mịn',
        'Mousse mát lạnh',
        'Bánh lạnh nhiều lớp',
        'Cốt bông lan mềm ẩm',
        'Béo mịn phô mai',
        'Vỏ su giòn nhẹ',
      ].map((v) => ({ value: v, label: v, active: true })),
    },
    {
      key: 'format',
      label: 'Dạng bánh (Cake Format)',
      multiSelect: false,
      description: 'Quy cách trình bày của sản phẩm.',
      options: (Object.entries(CAKE_FORMAT_LABELS) as Array<[string, string]>).map(
        ([value, label]) => ({ value, label, active: true })
      ),
    },
    {
      key: 'servingRange',
      label: 'Khẩu phần (Size / Servings)',
      multiSelect: false,
      description: 'Số người ăn phù hợp cho size mặc định.',
      options: (Object.entries(SERVING_RANGE_LABELS) as Array<[string, string]>).map(
        ([value, label]) => ({ value, label, active: true })
      ),
    },
    {
      key: 'occasions',
      label: 'Dịp tặng (Occasions)',
      multiSelect: true,
      description: 'Các dịp phổ biến giúp khách chọn nhanh.',
      options: [
        'Sinh nhật',
        'Tặng người yêu',
        'Kỷ niệm',
        'Tặng bạn bè / đồng nghiệp',
        'Tea break / Tiệc nhỏ',
        'Tự thưởng hôm nay',
      ].map((v) => ({ value: v, label: v, active: true })),
    },
    {
      key: 'tasteProfiles',
      label: 'Cảm vị (Taste Profile)',
      multiSelect: true,
      description: 'Hồ sơ cảm vị nổi bật của chiếc bánh.',
      options: [
        'Thanh mát trái cây',
        'Béo nhẹ sữa tươi',
        'Đậm vị cacao / trà',
        'Mặn ngọt hài hoà',
        'Chua dịu dễ ăn',
      ].map((v) => ({ value: v, label: v, active: true })),
    },
  ],
  requiredByCategory: {
    DEFAULT: ['flavors', 'sweetness', 'format', 'servingRange'],
    FRESH_CREAM: ['flavors', 'sweetness', 'textures', 'format', 'servingRange', 'occasions'],
    MOUSSE: ['flavors', 'sweetness', 'textures', 'format', 'servingRange'],
    TIRAMISU: ['flavors', 'sweetness', 'textures', 'format', 'servingRange'],
    MINI: ['flavors', 'sweetness', 'format', 'servingRange'],
  },
  priceRanges: [
    { id: 'under_200', label: 'Dưới 200.000đ', minVnd: 0, maxVnd: 200000 },
    { id: '200_350', label: '200.000đ – 350.000đ', minVnd: 200000, maxVnd: 350000 },
    { id: '350_550', label: '350.000đ – 550.000đ', minVnd: 350000, maxVnd: 550000 },
    { id: 'over_550', label: 'Trên 550.000đ', minVnd: 550000, maxVnd: null },
  ],
  updatedAt: new Date().toISOString(),
};

export function buildDefaultProductsMaster(): ProductMasterRecord[] {
  const now = new Date().toISOString();
  return PRODUCTS.map((p, idx) => {
    const matchedReady = READY_CAKES.find((r) => r.categoryId === p.categoryId);
    const defaultFormat =
      p.variants[0]?.format === 'cup_set'
        ? 'banh_ly'
        : p.variants[0]?.format === 'set'
          ? 'set_banh'
          : 'banh_o';

    return {
      ...p,
      code: `CC-${String(idx + 1).padStart(3, '0')}`,
      status: 'published',
      tags: {
        flavors: matchedReady?.attributes.flavors || (p.flavors?.slice(0, 2) ?? []),
        sweetness: matchedReady?.attributes.sweetness || 'it_ngot',
        textures: matchedReady?.attributes.textures || ['Kem sữa tươi mềm mịn'],
        format: matchedReady?.attributes.format || defaultFormat,
        servingRange: matchedReady?.attributes.servingRange || '4_6',
        occasions: matchedReady?.attributes.occasions || ['Sinh nhật'],
        tasteProfiles: matchedReady?.attributes.tasteProfiles || ['Béo nhẹ sữa tươi'],
      },
      readyCakeMeta: matchedReady
        ? {
            enabledForReadyCakes: true,
            readyCakeId: matchedReady.id,
            readyPriceVnd: matchedReady.priceVnd,
            readySizeLabel: matchedReady.size,
            readyServingsLabel: matchedReady.variantLabel,
            readyFlavorNote: matchedReady.flavor,
          }
        : { enabledForReadyCakes: false },
      updatedAt: now,
      updatedByName: 'Hệ thống Cake Crush',
    };
  });
}

export function buildDefaultBranchInventory(): BranchInventoryItem[] {
  const now = new Date().toISOString();
  const rows: BranchInventoryItem[] = [];
  for (const cake of READY_CAKES) {
    for (const branch of STORE_BRANCHES) {
      const rec = cake.inventoryByBranch[branch.id];
      const onHandQty = rec?.status === 'in_stock' ? rec.quantity ?? 0 : 0;
      const syncStatus = rec?.status === 'unconfirmed' ? 'unconfirmed' : 'confirmed';
      rows.push({
        id: `${cake.id}__${branch.id}`,
        productId: cake.id,
        branchId: branch.id,
        onHandQty,
        reservedQty: 0,
        isActive: rec ? rec.status !== 'out_of_stock' || onHandQty > 0 : false,
        syncStatus,
        updatedAt: now,
        updatedByName: 'Khởi tạo hệ thống',
      });
    }
  }
  return rows;
}

export function buildDefaultAccessoriesMaster(): AccessoryMasterItem[] {
  const now = new Date().toISOString();
  return EXTRA_PARTY_ACCESSORIES.map((acc, idx) => ({
    id: acc.id,
    code: `PK-${String(idx + 1).padStart(3, '0')}`,
    categoryId: acc.category,
    name: acc.title,
    shortDesc: acc.subtitle,
    priceVnd: acc.priceVnd,
    unitLabel: acc.category === 'plates' ? 'bộ' : 'cái',
    image: acc.imageUrl || CAKE_IMAGES.freshCreamHero,
    stockQty: 50,
    active: true,
    variants: acc.category === 'candles' ? ['Màu vàng đồng', 'Hồng pastel', 'Xanh navy'] : [],
    sortOrder: idx + 1,
    updatedAt: now,
  }));
}

export const DEFAULT_PRICING_CONFIG: PricingConfigDocument = {
  id: 'default',
  standardIncludedKit: STANDARD_INCLUDED_ACCESSORIES,
  bentoIncludedKit: BENTO_INCLUDED_ACCESSORIES,
  numberCandlePriceVnd: NUMBER_CANDLE_PRICE_VND,
  decorSurcharges: SURFACE_DECOR_ELEMENTS.map((el) => ({
    id: el.id,
    label: el.label,
    feeVnd: el.feeVnd ?? null,
    note: el.description,
    consultationTrigger: el.feeVnd === null,
  })),
  consultationRules: [
    'Hoa tươi thật (REAL_FLOWER) tính theo giá thị trường theo mùa — chuyển trạng thái cần tư vấn.',
    'Bánh tạo hình 3D phức tạp hoặc từ 2 tầng trở lên — giữ nguyên luồng tư vấn qua chat.',
    'Yêu cầu trong ngày chỉ nhận tối đa 2 chi tiết trang trí đơn giản tuỳ lịch bếp.',
    'Phụ kiện tặng kèm (Standard / Bento Kit) không bao giờ bị tính phí trùng lặp.',
  ],
  flavorCatalog: [
    'Vani sữa tươi',
    'Dâu tây tươi',
    'Socola Bỉ',
    'Matcha Nhật',
    'Trà Ô Long Nhãn',
    'Tiramisu Mascarpone',
    'Bắp phô mai',
    'Chanh dây mật ong',
    'Red Velvet Cream Cheese',
  ],
  updatedAt: new Date().toISOString(),
};

/** Fill social/chat fields added after a siteContent doc was first written. */
function withSocialDefaults(content: SiteContentDocument): SiteContentDocument {
  return {
    ...content,
    socialSettings: { ...DEFAULT_SOCIAL_SETTINGS, ...(content.socialSettings || {}) },
  };
}

export const DEFAULT_SITE_CONTENT: SiteContentDocument = {
  id: 'main',
  hero: {
    eyebrow: 'CAKE CRUSH ĐÀ NẴNG · FRESH DAILY',
    headline: 'Fresh cakes, made to celebrate.',
    subheadline:
      'Bánh kem sữa tươi ít ngọt làm mới mỗi ngày tại Đà Nẵng — đặt trước theo yêu cầu hoặc ghé 5 chi nhánh chọn bánh có sẵn hôm nay.',
    primaryCtaLabel: 'Đặt bánh trước',
    secondaryCtaLabel: 'Có sẵn hôm nay',
    heroImageUrl: CAKE_IMAGES.freshCreamHero,
    enabled: true,
  },
  featuredSection: {
    enabled: false, // Preserving user's explicit request to keep Featured Cakes hidden until re-enabled in Admin
    eyebrow: 'BESTSELLERS',
    headline: 'Những mẫu bánh được yêu thích',
    description: 'Các thiết kế kem sữa tươi ít ngọt được khách chọn nhiều nhất tuần qua.',
    featuredProductIds: PRODUCTS.filter((p) => p.featured).map((p) => p.id),
  },
  eventsSection: {
    enabled: true,
    eyebrow: 'CELEBRATIONS · TEA BREAKS · EVENTS',
    headline: 'Cake for the party, joy for the moment.',
    description:
      'Từ chiếc bánh nổi bật giữa bàn tiệc đến những món bánh nhỏ cho tea break, Cake Crush cùng bạn chuẩn bị những lựa chọn ngọt ngào phù hợp với từng dịp gặp gỡ.',
    ctaLead: "Got a date? Let's cake!",
    ctaLabel: "Let's talk cake!",
  },
  socialSettings: DEFAULT_SOCIAL_SETTINGS,
  moments: DEFAULT_MOMENTS_GALLERY,
  howToOrderSteps: [
    {
      id: 'step-1',
      stepNumber: '01',
      title: 'Chọn mẫu bánh hoặc tự thiết kế',
      description: 'Chọn dòng bánh yêu thích, kích thước, hương vị, cấp độ trang trí và phụ kiện đi kèm.',
      enabled: true,
      sortOrder: 1,
    },
    {
      id: 'step-2',
      stepNumber: '02',
      title: 'Xem giá dự kiến & gửi yêu cầu',
      description: 'Điền thời gian nhận, chi nhánh hoặc địa chỉ giao để nhận mã hồ sơ CC-... ngay lập tức.',
      enabled: true,
      sortOrder: 2,
    },
    {
      id: 'step-3',
      stepNumber: '03',
      title: 'Chốt mẫu & giá cuối qua chat',
      description: 'Đội ngũ tư vấn Cake Crush kiểm tra lịch bếp, báo giá cuối chính xác và xác nhận đơn cùng bạn.',
      enabled: true,
      sortOrder: 3,
    },
  ],
  faqs: [
    {
      id: 'faq-1',
      question: 'Bánh kem cần đặt trước bao lâu?',
      answer: 'Các mẫu trang trí cơ bản nên đặt trước 4–6 tiếng; mẫu vẽ chi tiết, nhiều tầng hoặc sự kiện nên đặt trước 1–3 ngày. Nếu cần gấp, bạn có thể chọn mục Có sẵn hôm nay tại 5 chi nhánh.',
      enabled: true,
      sortOrder: 1,
    },
    {
      id: 'faq-2',
      question: 'Giá hiển thị trên website đã là giá cuối cùng chưa?',
      answer: 'Giá trên web là giá dự kiến theo bảng giá nền. Các chi tiết đặc biệt như hoa tươi theo mùa, phụ kiện thêm hoặc phí giao xa sẽ được tư vấn viên xác nhận giá cuối trước khi chốt đơn.',
      enabled: true,
      sortOrder: 2,
    },
    {
      id: 'faq-3',
      question: 'Mỗi ổ bánh đã bao gồm phụ kiện gì?',
      answer: 'Bánh ổ tiêu chuẩn tặng kèm dao cắt, bộ dĩa nĩa, nến que (hoặc 1–2 nến số) và hộp/túi. Bánh Bento tặng kèm muỗng gỗ nhỏ và nến que cơ bản.',
      enabled: true,
      sortOrder: 3,
    },
  ],
  updatedAt: new Date().toISOString(),
  publishedAt: new Date().toISOString(),
  publishedBy: 'Hệ thống Cake Crush',
};

export function buildDefaultMediaAssets(): MediaAssetRecord[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'media-fresh-cream-hero',
      name: 'Bánh Kem Sữa Tươi Dâu Tối Giản',
      url: CAKE_IMAGES.freshCreamHero,
      folder: 'products',
      createdAt: now,
    },
    {
      id: 'media-tiramisu',
      name: 'Bánh Tiramisu Mascarpone',
      url: CAKE_IMAGES.tiramisuClassic,
      folder: 'products',
      createdAt: now,
    },
    {
      id: 'media-matcha',
      name: 'Bánh Matcha Dâu Tây',
      url: CAKE_IMAGES.matchaStrawberry,
      folder: 'products',
      createdAt: now,
    },
    {
      id: 'media-tin-fruit',
      name: 'Bánh Hộp Thiếc Trái Cây',
      url: '/assets/aistudio/image_d2b4ca1b.png',
      folder: 'collections',
      createdAt: now,
    },
    {
      id: 'media-crush-box',
      name: 'Hộp Bánh Crush Club',
      url: '/assets/aistudio/image_b64d555b.png',
      folder: 'content',
      createdAt: now,
    },
    {
      id: 'media-teabreak',
      name: 'Set Tea Break Hộp Thiếc',
      url: '/assets/aistudio/image_3785aff8.png',
      folder: 'content',
      createdAt: now,
    },
  ];
}

// ============================================================================
// REQUIRED-TAG & PRODUCT PUBLISH VALIDATION
// ============================================================================

export function validateProductForPublish(
  product: ProductMasterRecord,
  tagConfig: TagConfigDocument
): string[] {
  const errors: string[] = [];
  if (!product.name.trim()) errors.push('Thiếu tên sản phẩm.');
  if (!product.slug.trim()) errors.push('Thiếu đường dẫn (slug).');
  if (!product.shortDescription.trim()) errors.push('Thiếu mô tả ngắn.');
  if (!product.photos || product.photos.length === 0) errors.push('Cần ít nhất 1 ảnh bìa sản phẩm.');
  if (!product.variants || product.variants.length === 0) errors.push('Cần ít nhất 1 biến thể/size.');

  const requiredKeys: TagGroupKey[] =
    tagConfig.requiredByCategory[product.categoryId] ||
    tagConfig.requiredByCategory.DEFAULT ||
    ['flavors', 'sweetness', 'format', 'servingRange'];

  const groupLabelMap = new Map(tagConfig.groups.map((g) => [g.key, g.label]));

  for (const key of requiredKeys) {
    const val = product.tags?.[key];
    const isEmpty = Array.isArray(val) ? val.length === 0 : !val;
    if (isEmpty) {
      errors.push(`Thiếu tag bắt buộc: ${groupLabelMap.get(key) || key}.`);
    }
  }
  return errors;
}

// ============================================================================
// AUTH & STAFF RBAC RESOLUTION
// ============================================================================

export async function resolveOrClaimStaffAccount(user: User): Promise<{
  account: StaffAccount | null;
  status: 'authorized' | 'unauthorized' | 'inactive';
}> {
  const uid = user.uid;
  const email = (user.email || '').toLowerCase();
  const displayName = user.displayName || staffEmailToUsername(email) || 'Cake Crush Staff';
  const isPasswordLogin = user.providerData.some((p) => p.providerId === 'password');
  const now = new Date().toISOString();

  const staffRef = doc(db, 'staffAccounts', uid);
  try {
    const snap = await getDoc(staffRef);
    if (snap.exists()) {
      const existing = snap.data() as StaffAccount;
      if (!existing.active) {
        return { account: existing, status: 'inactive' };
      }
      return { account: existing, status: 'authorized' };
    }

    // Bootstrap Central Admin claim: the "admin" username/password login,
    // or the owner's verified Google account.
    const isBootstrapAdmin =
      (email === BOOTSTRAP_ADMIN_EMAIL.toLowerCase() && isPasswordLogin) ||
      (email === BOOTSTRAP_GOOGLE_ADMIN_EMAIL.toLowerCase() && user.emailVerified);
    if (isBootstrapAdmin) {
      const bootstrapAccount: StaffAccount = {
        uid,
        email,
        displayName,
        role: 'central_admin',
        branchIds: STORE_BRANCHES.map((b) => b.id),
        active: true,
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(staffRef, stripUndefined(bootstrapAccount));
      return { account: bootstrapAccount, status: 'authorized' };
    }

    // Check pre-provisioned invite by lowercase email
    if (email && user.emailVerified) {
      const inviteRef = doc(db, 'staffInvites', email);
      const inviteSnap = await getDoc(inviteRef);
      if (inviteSnap.exists()) {
        const invite = inviteSnap.data() as StaffInvite;
        if (invite.active) {
          const claimed: StaffAccount = {
            uid,
            email,
            displayName: invite.displayName || displayName,
            role: invite.role,
            branchIds: invite.branchIds || [],
            active: true,
            createdAt: now,
            updatedAt: now,
          };
          await setDoc(staffRef, stripUndefined(claimed));
          return { account: claimed, status: 'authorized' };
        }
      }
    }

    return { account: null, status: 'unauthorized' };
  } catch (error) {
    console.error('Staff account resolution error:', formatFirestoreError(error, OperationType.GET, `staffAccounts/${uid}`));
    return { account: null, status: 'unauthorized' };
  }
}

// ============================================================================
// INITIAL DATABASE SEED (IDEMPOTENT, CENTRAL ADMIN ONLY)
// ============================================================================

export async function seedInitialDatabaseIfEmpty(staff: StaffAccount): Promise<{
  seededCollections: string[];
}> {
  if (staff.role !== 'central_admin') {
    return { seededCollections: [] };
  }

  const seededCollections: string[] = [];

  const isCollectionEmpty = async (colName: string) => {
    const snap = await getDocs(query(collection(db, colName), limit(1)));
    return snap.empty;
  };

  // 1. Branches
  if (await isCollectionEmpty('branches')) {
    const batch = writeBatch(db);
    for (const b of buildDefaultBranches()) {
      batch.set(doc(db, 'branches', b.id), stripUndefined(b));
    }
    await batch.commit();
    seededCollections.push('branches');
  }

  // 2. Tag Config
  if (await isCollectionEmpty('tagConfig')) {
    await setDoc(doc(db, 'tagConfig', 'default'), stripUndefined(DEFAULT_TAG_CONFIG));
    seededCollections.push('tagConfig');
  }

  // 3. Products Master
  if (await isCollectionEmpty('products')) {
    const batch = writeBatch(db);
    for (const p of buildDefaultProductsMaster()) {
      batch.set(doc(db, 'products', p.id), stripUndefined(p));
    }
    await batch.commit();
    seededCollections.push('products');
  }

  // 4. Branch Inventory
  if (await isCollectionEmpty('branchInventory')) {
    const items = buildDefaultBranchInventory();
    // Chunk in batches of 400
    for (let i = 0; i < items.length; i += 400) {
      const batch = writeBatch(db);
      for (const item of items.slice(i, i + 400)) {
        batch.set(doc(db, 'branchInventory', item.id), stripUndefined(item));
      }
      await batch.commit();
    }
    seededCollections.push('branchInventory');
  }

  // 5. Collections
  if (await isCollectionEmpty('collections')) {
    const batch = writeBatch(db);
    for (const col of DEFAULT_EDITORIAL_COLLECTIONS) {
      batch.set(doc(db, 'collections', col.id), stripUndefined(col));
    }
    await batch.commit();
    seededCollections.push('collections');
  }

  // 6. Accessories
  if (await isCollectionEmpty('accessories')) {
    const batch = writeBatch(db);
    for (const acc of buildDefaultAccessoriesMaster()) {
      batch.set(doc(db, 'accessories', acc.id), stripUndefined(acc));
    }
    await batch.commit();
    seededCollections.push('accessories');
  }

  // 7. Pricing Config
  if (await isCollectionEmpty('pricingConfig')) {
    await setDoc(doc(db, 'pricingConfig', 'default'), stripUndefined(DEFAULT_PRICING_CONFIG));
    seededCollections.push('pricingConfig');
  }

  // 8. Site Content (Published + Draft)
  if (await isCollectionEmpty('siteContent')) {
    await setDoc(doc(db, 'siteContent', 'main'), stripUndefined(DEFAULT_SITE_CONTENT));
    await setDoc(doc(db, 'siteContentDrafts', 'main'), stripUndefined(DEFAULT_SITE_CONTENT));
    seededCollections.push('siteContent');
  }

  // 9. Media Library
  if (await isCollectionEmpty('mediaAssets')) {
    const batch = writeBatch(db);
    for (const m of buildDefaultMediaAssets()) {
      batch.set(doc(db, 'mediaAssets', m.id), stripUndefined(m));
    }
    await batch.commit();
    seededCollections.push('mediaAssets');
  }

  // 10. Sample Order & Event Requests (so Dashboard & Orders have realistic operational data on day 1)
  if (await isCollectionEmpty('orderRequests')) {
    const nowIso = new Date().toISOString();
    const sampleStandard: OrderRequest = {
      requestCode: 'CC-261127-1001',
      idempotencyKey: 'seed-fs-1001',
      requestType: 'standard',
      customer: { name: 'Nguyễn Minh Thư', phone: '0908 421 889' },
      contactChannel: 'zalo',
      fulfillment: {
        type: 'pickup',
        branch: '74 Trần Quốc Toản, Đà Nẵng',
        requestedDate: '2026-11-29',
        requestedTimeSlot: '14:00 – 16:00',
      },
      assignedBranchId: 'tran-quoc-toan',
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
            includedAccessoryKit: 'standard',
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
            priceVersion: 'v2026.1',
          },
        },
      ],
      estimatedTotalVnd: 290000,
      pricingStatus: 'priced',
      reviewStatus: 'awaiting_sales_review',
      submittedAt: nowIso,
      updatedAt: nowIso,
      quoteHistory: [],
      handoff: {
        requestCode: 'CC-261127-1001',
        provider: 'zalo',
        handoffStatus: 'chat_handoff_pending',
        messagePreview:
          'Chào Cake Crush, mình vừa gửi yêu cầu đặt bánh mã CC-261127-1001.',
        staffLookupPath: '/admin?tab=orders&code=CC-261127-1001',
      },
      statusHistory: [
        { status: 'submitted', at: nowIso, by: 'Hệ thống website' },
        { status: 'awaiting_sales_review', at: nowIso, by: 'Hệ thống website' },
      ],
    };

    const sampleEvent: OrderRequest = {
      requestCode: 'CC-261127-EVT1',
      idempotencyKey: 'seed-fs-evt-1',
      requestType: 'event_consultation',
      customer: { name: 'Trần Khánh Linh', phone: '0935 881 204' },
      contactChannel: 'messenger',
      fulfillment: {
        type: 'delivery',
        address: 'Tòa nhà FPT Complex, Ngũ Hành Sơn, Đà Nẵng',
        requestedDate: '2026-12-05',
        requestedTimeSlot: '09:00 – 11:00',
      },
      assignedBranchId: '',
      customerNote: 'Tea break workshop thiết kế khoảng 45 khách, ưu tiên bánh ngọt dịu dễ cầm tay.',
      eventDetails: {
        eventType: 'Workshop',
        eventDate: '2026-12-05',
        guestCount: '20 – 50 khách',
        cakeNeeds: ['Mini desserts', 'Tea break sets'],
        budgetNote: 'Khoảng 3.500.000đ – 4.500.000đ',
      },
      items: [],
      pricingStatus: 'consultation_required',
      reviewStatus: 'awaiting_sales_review',
      submittedAt: nowIso,
      updatedAt: nowIso,
      quoteHistory: [],
      handoff: {
        requestCode: 'CC-261127-EVT1',
        provider: 'messenger',
        handoffStatus: 'chat_handoff_pending',
        messagePreview:
          'Chào Cake Crush, mình gửi yêu cầu tư vấn bánh sự kiện mã CC-261127-EVT1 (Workshop · 20 – 50 khách).',
        staffLookupPath: '/admin?tab=events&code=CC-261127-EVT1',
      },
      statusHistory: [
        { status: 'submitted', at: nowIso, by: 'Hệ thống website' },
        { status: 'awaiting_sales_review', at: nowIso, by: 'Hệ thống website' },
      ],
    };

    await createOrderRequestInFirestore(sampleStandard);
    await createOrderRequestInFirestore(sampleEvent);
    seededCollections.push('orderRequests');
  }

  if (seededCollections.length > 0) {
    await writeAuditLog(staff, {
      action: 'seed_initial_data',
      entityType: 'system',
      entityId: 'bootstrap',
      summary: `Khởi tạo dữ liệu hệ thống ban đầu: ${seededCollections.join(', ')}`,
    });
  }

  return { seededCollections };
}

// ============================================================================
// AUDIT LOG WRITER (IMMUTABLE)
// ============================================================================

export async function writeAuditLog(
  staff: StaffAccount,
  entry: {
    action: string;
    entityType: AuditLogRecord['entityType'];
    entityId: string;
    summary: string;
    branchId?: string;
  }
): Promise<void> {
  const id = `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const payload: AuditLogRecord = {
    id,
    actorUid: staff.uid,
    actorEmail: staff.email,
    actorName: staff.displayName,
    actorRole: staff.role,
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId,
    summary: entry.summary.slice(0, 580),
    branchId: entry.branchId || '',
    createdAt: new Date().toISOString(),
  };
  try {
    await setDoc(doc(db, 'auditLogs', id), stripUndefined(payload));
  } catch (error) {
    console.warn('Audit log write failed:', formatFirestoreError(error, OperationType.CREATE, `auditLogs/${id}`));
  }
}

// ============================================================================
// ORDER REQUESTS + SANITIZED RECEIPTS (SPLIT-COLLECTION PII ISOLATION)
// ============================================================================

export function buildSanitizedReceipt(record: OrderRequest): SanitizedOrderReceipt {
  const latestQuote =
    record.quoteHistory && record.quoteHistory.length > 0
      ? record.quoteHistory[record.quoteHistory.length - 1]
      : undefined;
  return stripUndefined({
    requestCode: record.requestCode,
    idempotencyKey: record.idempotencyKey,
    confirmedOrderCode: record.confirmedOrderCode,
    requestType: record.requestType,
    customerDisplayName: record.customer.name,
    maskedPhone: maskPhoneNumber(record.customer.phone),
    contactChannel: record.contactChannel,
    requestedDate: record.fulfillment.requestedDate,
    requestedTimeSlot: record.fulfillment.requestedTimeSlot,
    fulfillmentType: record.fulfillment.type,
    branchLabel:
      record.fulfillment.type === 'pickup'
        ? record.fulfillment.branch || 'Cửa hàng Cake Crush'
        : 'Giao tận nơi (địa chỉ đã gửi riêng tới sale)',
    items: record.items,
    estimatedTotalVnd: record.estimatedTotalVnd,
    fromTotalVnd: record.fromTotalVnd,
    latestQuote,
    pricingStatus: record.pricingStatus,
    reviewStatus: record.reviewStatus,
    handoff: record.handoff,
    submittedAt: record.submittedAt,
    updatedAt: record.updatedAt || new Date().toISOString(),
  });
}

export function inferBranchIdFromRequest(
  record: OrderRequest,
  branches: BranchRecord[]
): string {
  if (record.assignedBranchId) return record.assignedBranchId;
  const readyItem = record.items.find((i) => i.config.readyBranchId);
  if (readyItem?.config.readyBranchId) return readyItem.config.readyBranchId;
  if (record.fulfillment.branch) {
    const matched = branches.find(
      (b) =>
        b.address === record.fulfillment.branch ||
        b.shortName === record.fulfillment.branch ||
        record.fulfillment.branch?.includes(b.shortName)
    );
    if (matched) return matched.id;
  }
  return '';
}

export type OrderSubmissionErrorCode =
  | 'validation'
  | 'network'
  | 'permission'
  | 'payload_too_large'
  | 'collision_exhausted'
  | 'unknown';

export class OrderRequestCollisionError extends Error {
  readonly requestCode: string;

  constructor(requestCode: string) {
    super(`Request code collision detected for ${requestCode}`);
    this.name = 'OrderRequestCollisionError';
    this.requestCode = requestCode;
  }
}

export class OrderSubmissionError extends Error {
  readonly code: OrderSubmissionErrorCode;
  readonly userMessage: string;
  readonly cause?: unknown;

  constructor(code: OrderSubmissionErrorCode, userMessage: string, cause?: unknown) {
    super(userMessage);
    this.name = 'OrderSubmissionError';
    this.code = code;
    this.userMessage = userMessage;
    this.cause = cause;
  }
}

const VALID_DOC_ID_REGEX = /^[a-zA-Z0-9._:@+-]+$/;
const MAX_COLLISION_RETRIES = 5;
const MAX_FIRESTORE_DOC_BYTES = 950_000;

export function validateOrderRequestPayload(record: OrderRequest): void {
  if (!record.requestCode || record.requestCode.length > 128 || !VALID_DOC_ID_REGEX.test(record.requestCode)) {
    throw new OrderSubmissionError(
      'validation',
      'Mã yêu cầu không hợp lệ. Vui lòng thử gửi lại.'
    );
  }
  if (!record.idempotencyKey || record.idempotencyKey.length > 128) {
    throw new OrderSubmissionError(
      'validation',
      'Thiếu mã định danh chống trùng lặp. Vui lòng thử gửi lại.'
    );
  }
  if (!record.customer.name.trim() || record.customer.name.trim().length > 140) {
    throw new OrderSubmissionError(
      'validation',
      'Họ tên khách hàng không hợp lệ (tối đa 140 ký tự).'
    );
  }
  if (!record.customer.phone.trim() || record.customer.phone.trim().length > 40) {
    throw new OrderSubmissionError(
      'validation',
      'Số điện thoại liên hệ không hợp lệ.'
    );
  }
  if (!record.fulfillment.requestedDate || record.fulfillment.requestedDate.length > 40) {
    throw new OrderSubmissionError(
      'validation',
      'Ngày nhận bánh chưa hợp lệ. Vui lòng kiểm tra lại.'
    );
  }
  if (!record.fulfillment.requestedTimeSlot || record.fulfillment.requestedTimeSlot.length > 80) {
    throw new OrderSubmissionError(
      'validation',
      'Khung giờ nhận bánh chưa hợp lệ. Vui lòng kiểm tra lại.'
    );
  }
  if (record.items.length > 30) {
    throw new OrderSubmissionError(
      'validation',
      'Một yêu cầu hỗ trợ tối đa 30 sản phẩm. Vui lòng tách thành 2 yêu cầu giúp Cake Crush.'
    );
  }
  const approxSize = JSON.stringify(record).length;
  if (approxSize > MAX_FIRESTORE_DOC_BYTES) {
    throw new OrderSubmissionError(
      'payload_too_large',
      'Dữ liệu yêu cầu vượt quá giới hạn lưu trữ (thường do ảnh tham khảo quá nặng). Vui lòng giảm dung lượng ảnh và thử lại.'
    );
  }
}

export function classifyOrderSubmissionError(error: unknown): OrderSubmissionError {
  if (error instanceof OrderSubmissionError) {
    return error;
  }

  const firebaseCode =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const message = error instanceof Error ? error.message : String(error || '');
  const lowerMsg = message.toLowerCase();

  if (
    firebaseCode === 'unavailable' ||
    firebaseCode === 'deadline-exceeded' ||
    firebaseCode === 'aborted' ||
    firebaseCode === 'failed-precondition' ||
    firebaseCode === 'network-request-failed' ||
    lowerMsg.includes('offline') ||
    lowerMsg.includes('network') ||
    lowerMsg.includes('unavailable') ||
    lowerMsg.includes('timed out')
  ) {
    return new OrderSubmissionError(
      'network',
      'Không thể kết nối tới máy chủ Cake Crush. Giỏ bánh và thông tin của bạn vẫn được giữ nguyên — vui lòng kiểm tra kết nối mạng và bấm Thử gửi lại.',
      error
    );
  }

  if (firebaseCode === 'invalid-argument' || firebaseCode === 'resource-exhausted') {
    return new OrderSubmissionError(
      'payload_too_large',
      'Dữ liệu yêu cầu vượt quá giới hạn lưu trữ hoặc không hợp lệ (có thể do ảnh tham khảo quá lớn). Giỏ bánh vẫn được giữ nguyên — vui lòng kiểm tra lại.',
      error
    );
  }

  if (firebaseCode === 'permission-denied') {
    return new OrderSubmissionError(
      'permission',
      'Hệ thống không thể xác thực dữ liệu yêu cầu lúc này. Giỏ bánh và thông tin của bạn vẫn được giữ nguyên — vui lòng kiểm tra lại thông tin và thử gửi lại.',
      error
    );
  }

  return new OrderSubmissionError(
    'unknown',
    'Chưa thể lưu yêu cầu đặt bánh vào hệ thống. Giỏ bánh và thông tin của bạn vẫn được giữ nguyên — vui lòng bấm Thử gửi lại.',
    error
  );
}

export interface AtomicOrderWriteAdapter {
  runAtomicCreate: (params: {
    requestCode: string;
    fullPayload: OrderRequest;
    receiptPayload: SanitizedOrderReceipt;
  }) => Promise<{ alreadyPersisted: boolean }>;
}

const defaultFirestoreOrderWriteAdapter: AtomicOrderWriteAdapter = {
  async runAtomicCreate({ requestCode, fullPayload, receiptPayload }) {
    const orderRef = doc(db, 'orderRequests', requestCode);
    const receiptRef = doc(db, 'orderRequestReceipts', requestCode);

    return runTransaction(db, async (tx) => {
      // orderRequestReceipts/{requestCode} allows single-doc get for all clients
      // (orderRequests/{requestCode} is private staff-only read).
      const existingReceiptSnap = await tx.get(receiptRef);

      if (existingReceiptSnap.exists()) {
        const existingReceipt = existingReceiptSnap.data() as SanitizedOrderReceipt;
        if (
          existingReceipt.idempotencyKey &&
          existingReceipt.idempotencyKey === fullPayload.idempotencyKey
        ) {
          // Idempotent retry: the exact same logical request already committed in Firestore.
          return { alreadyPersisted: true };
        }
        // Genuine requestCode collision with a different customer request: abort without overwriting.
        throw new OrderRequestCollisionError(requestCode);
      }

      // Atomic dual write: both orderRequests and orderRequestReceipts commit together or neither does.
      tx.set(orderRef, fullPayload);
      tx.set(receiptRef, receiptPayload);
      return { alreadyPersisted: false };
    });
  },
};

export interface CreateOrderRequestResult {
  record: OrderRequest;
  alreadyPersisted: boolean;
}

export async function createOrderRequestInFirestore(
  record: OrderRequest,
  branches: BranchRecord[] = buildDefaultBranches(),
  options?: {
    adapter?: AtomicOrderWriteAdapter;
    codeGenerator?: () => string;
    maxCollisionRetries?: number;
  }
): Promise<CreateOrderRequestResult> {
  const adapter = options?.adapter ?? defaultFirestoreOrderWriteAdapter;
  const codeGenerator = options?.codeGenerator ?? generateRequestCode;
  const maxCollisionRetries = options?.maxCollisionRetries ?? MAX_COLLISION_RETRIES;

  let candidate = record;

  for (let attempt = 0; attempt <= maxCollisionRetries; attempt += 1) {
    const nowIso = new Date().toISOString();
    const assignedBranchId = inferBranchIdFromRequest(candidate, branches);
    const fullPayload: OrderRequest = stripUndefined({
      ...candidate,
      assignedBranchId,
      reviewStatus: 'awaiting_sales_review' as ReviewStatus,
      confirmedOrderCode: '',
      updatedAt: nowIso,
    });

    validateOrderRequestPayload(fullPayload);
    const receiptPayload = buildSanitizedReceipt(fullPayload);

    try {
      const result = await adapter.runAtomicCreate({
        requestCode: fullPayload.requestCode,
        fullPayload,
        receiptPayload,
      });
      return {
        record: fullPayload,
        alreadyPersisted: result.alreadyPersisted,
      };
    } catch (error) {
      if (error instanceof OrderRequestCollisionError) {
        if (attempt < maxCollisionRetries) {
          // Regenerate only requestCode while keeping the exact same idempotencyKey and payload.
          candidate = rebuildOrderRequestWithCode(candidate, codeGenerator());
          continue;
        }
        throw new OrderSubmissionError(
          'collision_exhausted',
          'Không thể cấp mã yêu cầu duy nhất lúc này. Giỏ bánh và thông tin của bạn vẫn được giữ nguyên — vui lòng bấm Thử gửi lại.',
          error
        );
      }

      const classified = classifyOrderSubmissionError(error);
      console.error(
        'Firestore order submission failed:',
        formatFirestoreError(error, OperationType.CREATE, `orderRequests/${fullPayload.requestCode}`)
      );
      throw classified;
    }
  }

  throw new OrderSubmissionError(
    'collision_exhausted',
    'Không thể cấp mã yêu cầu duy nhất lúc này. Vui lòng bấm Thử gửi lại.'
  );
}

export type SanitizedReceiptFetchResult =
  | { status: 'found'; receipt: SanitizedOrderReceipt }
  | { status: 'not_found' }
  | { status: 'error'; message: string };

export async function fetchSanitizedReceiptWithStatus(
  requestCode: string
): Promise<SanitizedReceiptFetchResult> {
  const code = requestCode.trim().toUpperCase();
  if (!code || !VALID_DOC_ID_REGEX.test(code)) {
    return { status: 'not_found' };
  }
  try {
    const snap = await getDoc(doc(db, 'orderRequestReceipts', code));
    if (!snap.exists()) {
      return { status: 'not_found' };
    }
    return { status: 'found', receipt: snap.data() as SanitizedOrderReceipt };
  } catch (error) {
    console.warn(
      'Receipt lookup error:',
      formatFirestoreError(error, OperationType.GET, `orderRequestReceipts/${code}`)
    );
    return {
      status: 'error',
      message:
        'Không thể tải thông tin phiếu yêu cầu từ hệ thống lúc này. Vui lòng kiểm tra mạng và thử tải lại.',
    };
  }
}

export async function fetchSanitizedReceipt(
  requestCode: string
): Promise<SanitizedOrderReceipt | null> {
  const result = await fetchSanitizedReceiptWithStatus(requestCode);
  return result.status === 'found' ? result.receipt : null;
}

export async function updateReceiptHandoffInFirestore(
  requestCode: string,
  handoff: OrderRequest['handoff']
): Promise<void> {
  const nowIso = new Date().toISOString();
  try {
    await updateDoc(doc(db, 'orderRequestReceipts', requestCode), {
      handoff: stripUndefined(handoff),
      updatedAt: nowIso,
    });
  } catch (error) {
    console.warn('Receipt handoff sync skipped:', error);
  }
}

export async function updateOrderRequestByStaff(
  staff: StaffAccount,
  current: OrderRequest,
  patch: {
    reviewStatus?: ReviewStatus;
    assignedBranchId?: string;
    assignedStaffUid?: string;
    assignedSaleName?: string;
    internalNote?: string;
    statusNote?: string;
    newQuote?: Omit<SalesQuoteRevision, 'revision' | 'quotedAt'>;
    generateConfirmedCode?: boolean;
  }
): Promise<OrderRequest> {
  const nowIso = new Date().toISOString();
  const isQuoteAllowed = hasPermission(staff, 'quoteOrders');

  const nextStatus: ReviewStatus =
    patch.reviewStatus ??
    (patch.newQuote && current.reviewStatus === 'awaiting_sales_review'
      ? 'awaiting_customer_confirmation'
      : current.reviewStatus);

  const nextQuoteHistory = [...(current.quoteHistory || [])];
  let finalConfirmedPriceVnd = current.finalConfirmedPriceVnd;

  if (patch.newQuote && isQuoteAllowed) {
    const revision: SalesQuoteRevision = {
      ...patch.newQuote,
      revision: nextQuoteHistory.length + 1,
      quotedAt: nowIso,
    };
    nextQuoteHistory.push(revision);
    finalConfirmedPriceVnd = revision.finalPriceVnd;
  }

  let confirmedOrderCode = current.confirmedOrderCode || '';
  if (patch.generateConfirmedCode && isQuoteAllowed && !confirmedOrderCode) {
    confirmedOrderCode = `ORD-${current.requestCode.replace(/^CC-/, '')}`;
  }

  const nextStatusHistory = [...(current.statusHistory || [])];
  if (patch.reviewStatus && patch.reviewStatus !== current.reviewStatus) {
    nextStatusHistory.push({
      status: patch.reviewStatus,
      at: nowIso,
      by: staff.displayName,
      note: patch.statusNote,
    });
  } else if (patch.newQuote && isQuoteAllowed) {
    nextStatusHistory.push({
      status: nextStatus,
      at: nowIso,
      by: staff.displayName,
      note: `Cập nhật giá chốt: ${new Intl.NumberFormat('vi-VN').format(patch.newQuote.finalPriceVnd)}đ`,
    });
  }

  const updatePayload: Record<string, unknown> = {
    reviewStatus: nextStatus,
    assignedBranchId:
      patch.assignedBranchId !== undefined
        ? patch.assignedBranchId
        : current.assignedBranchId ?? '',
    assignedStaffUid:
      patch.assignedStaffUid !== undefined
        ? patch.assignedStaffUid
        : current.assignedStaffUid || staff.uid,
    assignedSaleName:
      patch.assignedSaleName !== undefined
        ? patch.assignedSaleName
        : current.assignedSaleName || staff.displayName,
    statusHistory: nextStatusHistory,
    internalNote:
      patch.internalNote !== undefined ? patch.internalNote : current.internalNote || '',
    updatedAt: nowIso,
  };

  if (isQuoteAllowed) {
    updatePayload.quoteHistory = nextQuoteHistory;
    if (confirmedOrderCode) {
      updatePayload.confirmedOrderCode = confirmedOrderCode;
    }
    if (finalConfirmedPriceVnd !== undefined) {
      updatePayload.finalConfirmedPriceVnd = finalConfirmedPriceVnd;
    }
  }

  const merged: OrderRequest = {
    ...current,
    ...(updatePayload as Partial<OrderRequest>),
  };

  try {
    await updateDoc(doc(db, 'orderRequests', current.requestCode), stripUndefined(updatePayload));
    await setDoc(
      doc(db, 'orderRequestReceipts', current.requestCode),
      buildSanitizedReceipt(merged),
      { merge: true }
    );
    await writeAuditLog(staff, {
      action: patch.newQuote ? 'update_order_quote' : 'update_order_status',
      entityType: current.requestType === 'event_consultation' ? 'event_request' : 'order_request',
      entityId: current.requestCode,
      branchId: merged.assignedBranchId || '',
      summary: `Cập nhật ${current.requestCode} -> trạng thái "${nextStatus}"${
        patch.newQuote ? `, giá chốt ${patch.newQuote.finalPriceVnd.toLocaleString('vi-VN')}đ` : ''
      }`,
    });
    return merged;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orderRequests/${current.requestCode}`);
  }
}

// ============================================================================
// BRANCH INVENTORY CRUD + IMMUTABLE INVENTORY LOGS
// ============================================================================

export function validateDailyBranchCake(input: {
  dailyCakeName?: string;
  dailyCategoryId?: string;
  customImageUrl?: string;
  selectedSize?: string;
  selectedFlavor?: string;
  dailyEstimatedPriceVnd?: number;
  dailyTags?: ProductMasterRecord['tags'];
}): string[] {
  const errors: string[] = [];
  if (!input.dailyCakeName?.trim()) errors.push('Vui lòng nhập tên mẫu bánh mới trong ngày.');
  if (!input.dailyCategoryId) errors.push('Vui lòng chọn dòng bánh.');
  if (!input.customImageUrl?.trim()) errors.push('Vui lòng tải lên ảnh thực tế của bánh.');
  if (!input.selectedSize?.trim()) errors.push('Vui lòng chọn hoặc nhập kích thước bánh.');
  if (!input.selectedFlavor?.trim()) errors.push('Vui lòng chọn hoặc nhập hương vị.');
  if (!input.dailyEstimatedPriceVnd || input.dailyEstimatedPriceVnd <= 0) {
    errors.push('Vui lòng nhập giá dự kiến hợp lệ (> 0đ).');
  }
  const tags = input.dailyTags;
  if (!tags?.sweetness) errors.push('Bắt buộc chọn tag Độ ngọt.');
  if (!tags?.flavors || tags.flavors.length === 0) errors.push('Bắt buộc chọn ít nhất 1 tag Hương vị.');
  if (!tags?.servingRange) errors.push('Bắt buộc chọn tag Khẩu phần.');
  if (!tags?.format) errors.push('Bắt buộc chọn tag Hình thức bánh.');
  return errors;
}

export async function upsertBranchInventoryItem(
  staff: StaffAccount,
  previous: BranchInventoryItem | null,
  next: {
    productId: string;
    masterProductId?: string;
    productName: string;
    branchId: string;
    sourceType?: BranchInventoryItem['sourceType'];
    approvalStatus?: BranchInventoryItem['approvalStatus'];
    onHandQty: number;
    reservedQty: number;
    isActive: boolean;
    syncStatus: 'confirmed' | 'unconfirmed';
    customImageUrl?: string;
    branchNote?: string;
    selectedVariantId?: string;
    selectedVariantLabel?: string;
    selectedSize?: string;
    selectedFlavor?: string;
    overridePriceVnd?: number | null;
    dailyCakeName?: string;
    dailyCategoryId?: BranchInventoryItem['dailyCategoryId'];
    dailyShortDescription?: string;
    dailyEstimatedPriceVnd?: number;
    dailyTags?: BranchInventoryItem['dailyTags'];
    allowQuickWriting?: boolean;
    reason?: string;
  }
): Promise<BranchInventoryItem> {
  const safeOnHand = Math.max(0, Math.floor(next.onHandQty));
  const safeReserved = Math.max(0, Math.floor(next.reservedQty));
  const itemId = previous?.id || `${next.productId}__${next.branchId}`;
  const nowIso = new Date().toISOString();
  const sourceType = next.sourceType ?? previous?.sourceType ?? 'master';
  const approvalStatus =
    next.approvalStatus ??
    previous?.approvalStatus ??
    (sourceType === 'master' ? 'approved' : 'draft');

  // Enforce RBAC safety on client as well as Firestore rules:
  // Unapproved daily custom cakes cannot be publicly active.
  const effectiveActive =
    sourceType === 'daily_custom' && approvalStatus !== 'approved' ? false : next.isActive;

  const fullPayload: BranchInventoryItem = stripUndefined({
    ...(previous || {}),
    id: itemId,
    productId: previous?.productId || next.productId,
    masterProductId: next.masterProductId ?? previous?.masterProductId,
    branchId: previous?.branchId || next.branchId,
    sourceType,
    approvalStatus,
    onHandQty: safeOnHand,
    reservedQty: safeReserved,
    isActive: effectiveActive,
    syncStatus: next.syncStatus,
    customImageUrl:
      next.customImageUrl !== undefined ? next.customImageUrl : previous?.customImageUrl,
    branchNote: next.branchNote !== undefined ? next.branchNote : previous?.branchNote,
    selectedVariantId:
      next.selectedVariantId !== undefined ? next.selectedVariantId : previous?.selectedVariantId,
    selectedVariantLabel:
      next.selectedVariantLabel !== undefined
        ? next.selectedVariantLabel
        : previous?.selectedVariantLabel,
    selectedSize: next.selectedSize !== undefined ? next.selectedSize : previous?.selectedSize,
    selectedFlavor:
      next.selectedFlavor !== undefined ? next.selectedFlavor : previous?.selectedFlavor,
    overridePriceVnd:
      next.overridePriceVnd !== undefined ? next.overridePriceVnd : previous?.overridePriceVnd,
    dailyCakeName: next.dailyCakeName !== undefined ? next.dailyCakeName : previous?.dailyCakeName,
    dailyCategoryId:
      next.dailyCategoryId !== undefined ? next.dailyCategoryId : previous?.dailyCategoryId,
    dailyShortDescription:
      next.dailyShortDescription !== undefined
        ? next.dailyShortDescription
        : previous?.dailyShortDescription,
    dailyEstimatedPriceVnd:
      next.dailyEstimatedPriceVnd !== undefined
        ? next.dailyEstimatedPriceVnd
        : previous?.dailyEstimatedPriceVnd,
    dailyTags: next.dailyTags !== undefined ? next.dailyTags : previous?.dailyTags,
    allowQuickWriting:
      next.allowQuickWriting !== undefined ? next.allowQuickWriting : previous?.allowQuickWriting,
    approvedByName:
      approvalStatus === 'approved' && sourceType === 'daily_custom' && hasPermission(staff, 'approveDailyCakes')
        ? previous?.approvedByName || staff.displayName
        : previous?.approvedByName,
    approvedAt:
      approvalStatus === 'approved' && sourceType === 'daily_custom' && hasPermission(staff, 'approveDailyCakes')
        ? previous?.approvedAt || nowIso
        : previous?.approvedAt,
    updatedAt: nowIso,
    updatedByUid: staff.uid,
    updatedByName: staff.displayName,
  });

  try {
    if (previous) {
      const updateFields: Record<string, unknown> = {
        onHandQty: safeOnHand,
        reservedQty: safeReserved,
        isActive: effectiveActive,
        syncStatus: next.syncStatus,
        updatedAt: nowIso,
        updatedByUid: staff.uid,
        updatedByName: staff.displayName,
      };
      if (next.customImageUrl !== undefined) updateFields.customImageUrl = next.customImageUrl;
      if (next.branchNote !== undefined) updateFields.branchNote = next.branchNote;
      if (next.selectedVariantId !== undefined) updateFields.selectedVariantId = next.selectedVariantId;
      if (next.selectedVariantLabel !== undefined)
        updateFields.selectedVariantLabel = next.selectedVariantLabel;
      if (next.selectedSize !== undefined) updateFields.selectedSize = next.selectedSize;
      if (next.selectedFlavor !== undefined) updateFields.selectedFlavor = next.selectedFlavor;
      if (next.overridePriceVnd !== undefined) updateFields.overridePriceVnd = next.overridePriceVnd;

      if (sourceType === 'daily_custom') {
        if (next.approvalStatus !== undefined) updateFields.approvalStatus = approvalStatus;
        if (next.dailyCakeName !== undefined) updateFields.dailyCakeName = next.dailyCakeName;
        if (next.dailyCategoryId !== undefined) updateFields.dailyCategoryId = next.dailyCategoryId;
        if (next.dailyShortDescription !== undefined)
          updateFields.dailyShortDescription = next.dailyShortDescription;
        if (next.dailyEstimatedPriceVnd !== undefined)
          updateFields.dailyEstimatedPriceVnd = next.dailyEstimatedPriceVnd;
        if (next.dailyTags !== undefined) updateFields.dailyTags = next.dailyTags;
        if (next.allowQuickWriting !== undefined)
          updateFields.allowQuickWriting = next.allowQuickWriting;
        if (approvalStatus === 'approved' && previous?.approvalStatus !== 'approved') {
          updateFields.approvedByName = staff.displayName;
          updateFields.approvedAt = nowIso;
        }
      }

      await updateDoc(doc(db, 'branchInventory', itemId), stripUndefined(updateFields));
    } else {
      await setDoc(doc(db, 'branchInventory', itemId), fullPayload);
    }

    const logId = `invlog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const invLog: InventoryAdjustmentLog = {
      id: logId,
      inventoryId: itemId,
      productId: fullPayload.productId,
      productName: next.productName,
      branchId: fullPayload.branchId,
      previousOnHand: previous?.onHandQty ?? 0,
      nextOnHand: safeOnHand,
      previousReserved: previous?.reservedQty ?? 0,
      nextReserved: safeReserved,
      reason: next.reason || (previous ? 'Cập nhật tồn kho & thông tin chi nhánh' : 'Thêm bánh có sẵn tại chi nhánh'),
      actorUid: staff.uid,
      actorName: staff.displayName,
      createdAt: nowIso,
    };
    await setDoc(doc(db, 'inventoryLogs', logId), stripUndefined(invLog));

    await writeAuditLog(staff, {
      action: previous ? 'update_inventory' : sourceType === 'daily_custom' ? 'create_daily_branch_cake' : 'add_branch_inventory',
      entityType: 'inventory',
      entityId: itemId,
      branchId: fullPayload.branchId,
      summary: `${previous ? 'Cập nhật' : 'Thêm mới'} "${next.productName}" (${fullPayload.branchId}): tồn ${previous?.onHandQty ?? 0} -> ${safeOnHand}${
        sourceType === 'daily_custom' ? ` · trạng thái duyệt: ${approvalStatus}` : ''
      }${next.customImageUrl ? ' · có ảnh thực tế chi nhánh' : ''}`,
    });

    return fullPayload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `branchInventory/${itemId}`);
  }
}

export async function reviewDailyBranchCake(
  staff: StaffAccount,
  item: BranchInventoryItem,
  decision: 'approved' | 'rejected',
  rejectionReason?: string
): Promise<void> {
  const nowIso = new Date().toISOString();
  const displayName = item.dailyCakeName || item.productId;
  try {
    await updateDoc(
      doc(db, 'branchInventory', item.id),
      stripUndefined({
        approvalStatus: decision,
        isActive: decision === 'approved',
        syncStatus: decision === 'approved' ? 'confirmed' : item.syncStatus,
        approvedByName: decision === 'approved' ? staff.displayName : undefined,
        approvedAt: decision === 'approved' ? nowIso : undefined,
        rejectionReason: decision === 'rejected' ? (rejectionReason || 'Cần bổ sung thông tin/ảnh thực tế') : '',
        updatedAt: nowIso,
        updatedByUid: staff.uid,
        updatedByName: staff.displayName,
      })
    );

    const logId = `invlog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    await setDoc(
      doc(db, 'inventoryLogs', logId),
      stripUndefined({
        id: logId,
        inventoryId: item.id,
        productId: item.productId,
        productName: displayName,
        branchId: item.branchId,
        previousOnHand: item.onHandQty,
        nextOnHand: item.onHandQty,
        previousReserved: item.reservedQty,
        nextReserved: item.reservedQty,
        reason:
          decision === 'approved'
            ? `Duyệt công khai mẫu bánh trong ngày`
            : `Từ chối duyệt: ${rejectionReason || 'Cần chỉnh sửa lại'}`,
        actorUid: staff.uid,
        actorName: staff.displayName,
        createdAt: nowIso,
      })
    );

    await writeAuditLog(staff, {
      action: decision === 'approved' ? 'approve_daily_branch_cake' : 'reject_daily_branch_cake',
      entityType: 'inventory',
      entityId: item.id,
      branchId: item.branchId,
      summary: `${decision === 'approved' ? 'Duyệt công khai' : 'Từ chối'} mẫu bánh trong ngày "${displayName}" tại ${item.branchId}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `branchInventory/${item.id}`);
  }
}

// ============================================================================
// CENTRAL ADMIN CRUD HELPERS
// ============================================================================

export async function saveProductMaster(
  staff: StaffAccount,
  product: ProductMasterRecord
): Promise<void> {
  const nowIso = new Date().toISOString();
  const payload: ProductMasterRecord = stripUndefined({
    ...product,
    updatedAt: nowIso,
    updatedByName: staff.displayName,
  });
  try {
    await setDoc(doc(db, 'products', product.id), payload);
    await writeAuditLog(staff, {
      action: 'save_product',
      entityType: 'product',
      entityId: product.id,
      summary: `Lưu sản phẩm "${product.name}" (${product.status})`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `products/${product.id}`);
  }
}

export async function deleteProductMaster(
  staff: StaffAccount,
  product: ProductMasterRecord
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', product.id));
    await writeAuditLog(staff, {
      action: 'delete_product',
      entityType: 'product',
      entityId: product.id,
      summary: `Xóa sản phẩm "${product.name}"`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${product.id}`);
  }
}

export async function saveTagConfig(
  staff: StaffAccount,
  config: TagConfigDocument
): Promise<void> {
  const payload = stripUndefined({
    ...config,
    id: 'default',
    updatedAt: new Date().toISOString(),
  });
  try {
    await setDoc(doc(db, 'tagConfig', 'default'), payload);
    await writeAuditLog(staff, {
      action: 'save_tag_config',
      entityType: 'tag_config',
      entityId: 'default',
      summary: `Cập nhật bộ tag lọc sản phẩm & quy tắc bắt buộc (${config.groups.length} nhóm tag)`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'tagConfig/default');
  }
}

export async function saveCollectionDoc(
  staff: StaffAccount,
  col: EditorialCollection
): Promise<void> {
  const payload = stripUndefined({ ...col, updatedAt: new Date().toISOString() });
  try {
    await setDoc(doc(db, 'collections', col.id), payload);
    await writeAuditLog(staff, {
      action: 'save_collection',
      entityType: 'collection',
      entityId: col.id,
      summary: `Lưu bộ sưu tập "${col.title}" (hiển thị: ${col.enabled ? 'Bật' : 'Ẩn'}, nhận đặt: ${col.acceptingOrders ? 'Mở' : 'Đóng'})`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `collections/${col.id}`);
  }
}

export async function deleteCollectionDoc(
  staff: StaffAccount,
  col: EditorialCollection
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'collections', col.id));
    await writeAuditLog(staff, {
      action: 'delete_collection',
      entityType: 'collection',
      entityId: col.id,
      summary: `Xóa bộ sưu tập "${col.title}"`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `collections/${col.id}`);
  }
}

export async function reorderCollectionDocs(
  staff: StaffAccount,
  ordered: EditorialCollection[]
): Promise<void> {
  try {
    const batch = writeBatch(db);
    ordered.forEach((col, idx) => {
      batch.set(
        doc(db, 'collections', col.id),
        stripUndefined({ ...col, sortOrder: idx + 1 })
      );
    });
    await batch.commit();
    await writeAuditLog(staff, {
      action: 'reorder_collections',
      entityType: 'collection',
      entityId: 'order',
      summary: `Sắp xếp lại thứ tự ${ordered.length} tab bộ sưu tập`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'collections');
  }
}

export async function saveAccessoryDoc(
  staff: StaffAccount,
  accessory: AccessoryMasterItem
): Promise<void> {
  const payload = stripUndefined({
    ...accessory,
    priceVnd: Math.max(0, Math.round(accessory.priceVnd)),
    updatedAt: new Date().toISOString(),
  });
  try {
    await setDoc(doc(db, 'accessories', accessory.id), payload);
    await writeAuditLog(staff, {
      action: 'save_accessory',
      entityType: 'accessory',
      entityId: accessory.id,
      summary: `Lưu phụ kiện "${accessory.name}" (${accessory.priceVnd.toLocaleString('vi-VN')}đ)`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `accessories/${accessory.id}`);
  }
}

export async function deleteAccessoryDoc(
  staff: StaffAccount,
  accessory: AccessoryMasterItem
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'accessories', accessory.id));
    await writeAuditLog(staff, {
      action: 'delete_accessory',
      entityType: 'accessory',
      entityId: accessory.id,
      summary: `Xóa phụ kiện "${accessory.name}"`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `accessories/${accessory.id}`);
  }
}

export async function savePricingConfigDoc(
  staff: StaffAccount,
  config: PricingConfigDocument
): Promise<void> {
  const payload = stripUndefined({
    ...config,
    id: 'default',
    updatedAt: new Date().toISOString(),
  });
  try {
    await setDoc(doc(db, 'pricingConfig', 'default'), payload);
    await writeAuditLog(staff, {
      action: 'save_pricing_config',
      entityType: 'pricing_config',
      entityId: 'default',
      summary: 'Cập nhật cấu hình phụ kiện tặng kèm, hương vị & quy tắc trang trí',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'pricingConfig/default');
  }
}

export async function saveSiteContentDraft(
  staff: StaffAccount,
  draft: SiteContentDocument
): Promise<void> {
  const payload = stripUndefined({
    ...draft,
    id: 'main',
    updatedAt: new Date().toISOString(),
  });
  try {
    await setDoc(doc(db, 'siteContentDrafts', 'main'), payload);
    await writeAuditLog(staff, {
      action: 'save_content_draft',
      entityType: 'site_content',
      entityId: 'main',
      summary: 'Lưu bản nháp nội dung Website',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'siteContentDrafts/main');
  }
}

export async function publishSiteContent(
  staff: StaffAccount,
  content: SiteContentDocument
): Promise<void> {
  const nowIso = new Date().toISOString();
  const payload = stripUndefined({
    ...content,
    id: 'main',
    updatedAt: nowIso,
    publishedAt: nowIso,
    publishedBy: staff.displayName,
  });
  try {
    await setDoc(doc(db, 'siteContent', 'main'), payload);
    await setDoc(doc(db, 'siteContentDrafts', 'main'), payload);
    await writeAuditLog(staff, {
      action: 'publish_site_content',
      entityType: 'site_content',
      entityId: 'main',
      summary: 'Xuất bản nội dung Website mới lên trang khách hàng',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'siteContent/main');
  }
}

export async function saveMediaAsset(
  staff: StaffAccount,
  asset: MediaAssetRecord
): Promise<void> {
  const payload = stripUndefined({
    ...asset,
    uploadedByUid: staff.uid,
    createdAt: asset.createdAt || new Date().toISOString(),
  });
  try {
    await setDoc(doc(db, 'mediaAssets', asset.id), payload);
    await writeAuditLog(staff, {
      action: 'upload_media',
      entityType: 'media',
      entityId: asset.id,
      summary: `Thêm ảnh "${asset.name}" vào thư viện (${asset.folder})`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `mediaAssets/${asset.id}`);
  }
}

export async function deleteMediaAsset(
  staff: StaffAccount,
  asset: MediaAssetRecord
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'mediaAssets', asset.id));
    await writeAuditLog(staff, {
      action: 'delete_media',
      entityType: 'media',
      entityId: asset.id,
      summary: `Xóa ảnh "${asset.name}" khỏi thư viện`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `mediaAssets/${asset.id}`);
  }
}

export async function saveBranchDoc(
  staff: StaffAccount,
  branch: BranchRecord
): Promise<void> {
  const payload = stripUndefined({
    ...branch,
    updatedAt: new Date().toISOString(),
  });
  try {
    await setDoc(doc(db, 'branches', branch.id), payload);
    await writeAuditLog(staff, {
      action: 'save_branch',
      entityType: 'branch',
      entityId: branch.id,
      summary: `Lưu chi nhánh "${branch.shortName}" (${branch.active ? 'Đang hoạt động' : 'Tạm đóng'})`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `branches/${branch.id}`);
  }
}

export async function saveStaffAccountByAdmin(
  admin: StaffAccount,
  account: StaffAccount
): Promise<void> {
  const payload = stripUndefined({
    ...account,
    email: account.email.toLowerCase(),
    updatedAt: new Date().toISOString(),
  });
  try {
    await setDoc(doc(db, 'staffAccounts', account.uid), payload);
    await writeAuditLog(admin, {
      action: 'update_staff_role',
      entityType: 'staff',
      entityId: account.uid,
      summary: `Cập nhật phân quyền ${account.email} -> ${account.role} (${account.branchIds.length} chi nhánh, ${account.active ? 'Hoạt động' : 'Khoá'})`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `staffAccounts/${account.uid}`);
  }
}

/**
 * Central Admin creates a username/password staff login plus its RBAC
 * document in one step. The login is created first so the username is taken
 * before the staff record grants it any access.
 */
export async function createStaffAccountByAdmin(
  admin: StaffAccount,
  input: {
    username: string;
    password: string;
    displayName: string;
    role: StaffAccount['role'];
    branchIds: string[];
  }
): Promise<StaffAccount> {
  const username = normalizeStaffUsername(input.username);
  const uid = await createStaffLogin(username, input.password);
  const now = new Date().toISOString();
  const account: StaffAccount = {
    uid,
    email: staffUsernameToEmail(username),
    displayName: input.displayName.trim() || username,
    role: input.role,
    branchIds: input.branchIds,
    active: true,
    createdAt: now,
    updatedAt: now,
  };
  try {
    await setDoc(doc(db, 'staffAccounts', uid), stripUndefined(account));
    await writeAuditLog(admin, {
      action: 'create_staff_account',
      entityType: 'staff',
      entityId: uid,
      summary: `Tạo tài khoản ${username} (${account.role}, ${account.branchIds.length} chi nhánh)`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `staffAccounts/${uid}`);
  }
  return account;
}

export async function saveStaffInviteByAdmin(
  admin: StaffAccount,
  invite: StaffInvite
): Promise<void> {
  const emailKey = invite.email.trim().toLowerCase();
  const payload: StaffInvite = stripUndefined({
    ...invite,
    email: emailKey,
    invitedByUid: admin.uid,
    createdAt: invite.createdAt || new Date().toISOString(),
  });
  try {
    await setDoc(doc(db, 'staffInvites', emailKey), payload);
    await writeAuditLog(admin, {
      action: 'invite_staff',
      entityType: 'staff',
      entityId: emailKey,
      summary: `Cấp quyền trước cho ${emailKey} (${invite.role}, ${invite.branchIds.length} chi nhánh)`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `staffInvites/${emailKey}`);
  }
}

export async function saveRolePermissions(
  admin: StaffAccount,
  permissions: RolePermissionsDocument
): Promise<void> {
  try {
    await setDoc(doc(db, 'rolePermissions', 'current'), {
      id: 'current',
      branch_manager: permissions.branch_manager,
      branch_staff: permissions.branch_staff,
      updatedAt: new Date().toISOString(),
      updatedByUid: admin.uid,
      updatedByName: admin.displayName,
    });
    const granted = (set: PermissionSet) =>
      Object.entries(set)
        .filter(([, on]) => on)
        .map(([key]) => key)
        .join(', ') || 'không có';
    const summaries = [
      ['Branch Manager', permissions.branch_manager],
      ['Branch Staff', permissions.branch_staff],
    ] as const;
    for (const [label, set] of summaries) {
      await writeAuditLog(admin, {
        action: 'update_role_permissions',
        entityType: 'staff',
        entityId: 'rolePermissions',
        summary: `Lưu quyền ${label}: ${granted(set)}`,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'rolePermissions/current');
  }
}

/** Live role permissions; falls back to the defaults when none are saved or readable. */
export function subscribeRolePermissions(
  onChange: (permissions: RolePermissionsDocument) => void
): () => void {
  return onSnapshot(
    doc(db, 'rolePermissions', 'current'),
    (snap) =>
      onChange(
        normalizeRolePermissions(snap.exists() ? (snap.data() as RolePermissionsDocument) : null)
      ),
    (err) => {
      console.warn('rolePermissions listener:', formatFirestoreError(err, OperationType.GET, 'rolePermissions/current'));
      onChange(normalizeRolePermissions());
    }
  );
}

/** Permanently removes a request and the customer's public receipt. */
export async function deleteOrderRequest(staff: StaffAccount, order: OrderRequest): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'orderRequests', order.requestCode));
    batch.delete(doc(db, 'orderRequestReceipts', order.requestCode));
    await batch.commit();
    await writeAuditLog(staff, {
      action: 'delete_order_request',
      entityType: order.requestType === 'event_consultation' ? 'event_request' : 'order_request',
      entityId: order.requestCode,
      branchId: order.assignedBranchId || '',
      summary: `Xoá vĩnh viễn yêu cầu ${order.requestCode}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `orderRequests/${order.requestCode}`);
  }
}

export async function deleteBranchInventoryItem(
  staff: StaffAccount,
  item: BranchInventoryItem,
  productName: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'branchInventory', item.id));
    await writeAuditLog(staff, {
      action: 'delete_branch_inventory',
      entityType: 'inventory',
      entityId: item.id,
      branchId: item.branchId,
      summary: `Xoá "${productName}" khỏi tồn kho ${item.branchId} (đang còn ${item.onHandQty})`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `branchInventory/${item.id}`);
  }
}

export async function deleteStaffInviteByAdmin(
  admin: StaffAccount,
  email: string
): Promise<void> {
  const emailKey = email.trim().toLowerCase();
  try {
    await deleteDoc(doc(db, 'staffInvites', emailKey));
    await writeAuditLog(admin, {
      action: 'revoke_staff_invite',
      entityType: 'staff',
      entityId: emailKey,
      summary: `Thu hồi lời mời phân quyền ${emailKey}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `staffInvites/${emailKey}`);
  }
}

// ============================================================================
// REAL-TIME SUBSCRIPTION HELPERS (FOR SHARED PUBLIC & RBAC ADMIN STREAMS)
// ============================================================================

export function subscribePublicCatalog(callbacks: {
  onBranches: (rows: BranchRecord[]) => void;
  onProducts: (rows: ProductMasterRecord[]) => void;
  onTagConfig: (cfg: TagConfigDocument) => void;
  onInventory: (rows: BranchInventoryItem[]) => void;
  onCollections: (rows: EditorialCollection[]) => void;
  onAccessories: (rows: AccessoryMasterItem[]) => void;
  onPricingConfig: (cfg: PricingConfigDocument) => void;
  onSiteContent: (content: SiteContentDocument) => void;
  onMedia: (rows: MediaAssetRecord[]) => void;
}): () => void {
  const unsubs: Array<() => void> = [];

  unsubs.push(
    onSnapshot(
      collection(db, 'branches'),
      (snap) => {
        if (!snap.empty) {
          const rows = snap.docs
            .map((d) => d.data() as BranchRecord)
            .sort((a, b) => a.sortOrder - b.sortOrder);
          callbacks.onBranches(rows);
        }
      },
      (err) => console.warn('branches listener:', formatFirestoreError(err, OperationType.LIST, 'branches'))
    )
  );

  // Public listener strictly filters status == 'published' to satisfy Firestore Rules
  unsubs.push(
    onSnapshot(
      query(collection(db, 'products'), where('status', '==', 'published')),
      (snap) => {
        if (!snap.empty) {
          callbacks.onProducts(snap.docs.map((d) => d.data() as ProductMasterRecord));
        }
      },
      (err) => console.warn('products public listener:', formatFirestoreError(err, OperationType.LIST, 'products'))
    )
  );

  unsubs.push(
    onSnapshot(
      doc(db, 'tagConfig', 'default'),
      (snap) => {
        if (snap.exists()) {
          callbacks.onTagConfig(snap.data() as TagConfigDocument);
        }
      },
      (err) => console.warn('tagConfig listener:', formatFirestoreError(err, OperationType.GET, 'tagConfig/default'))
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'branchInventory'),
      (snap) => {
        if (!snap.empty) {
          callbacks.onInventory(snap.docs.map((d) => d.data() as BranchInventoryItem));
        }
      },
      (err) => console.warn('branchInventory listener:', formatFirestoreError(err, OperationType.LIST, 'branchInventory'))
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'collections'),
      (snap) => {
        if (!snap.empty) {
          const rows = snap.docs
            .map((d) => d.data() as EditorialCollection)
            .sort((a, b) => a.sortOrder - b.sortOrder);
          callbacks.onCollections(rows);
        }
      },
      (err) => console.warn('collections listener:', formatFirestoreError(err, OperationType.LIST, 'collections'))
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'accessories'),
      (snap) => {
        if (!snap.empty) {
          const rows = snap.docs
            .map((d) => d.data() as AccessoryMasterItem)
            .sort((a, b) => a.sortOrder - b.sortOrder);
          callbacks.onAccessories(rows);
        }
      },
      (err) => console.warn('accessories listener:', formatFirestoreError(err, OperationType.LIST, 'accessories'))
    )
  );

  unsubs.push(
    onSnapshot(
      doc(db, 'pricingConfig', 'default'),
      (snap) => {
        if (snap.exists()) {
          callbacks.onPricingConfig(snap.data() as PricingConfigDocument);
        }
      },
      (err) => console.warn('pricingConfig listener:', formatFirestoreError(err, OperationType.GET, 'pricingConfig/default'))
    )
  );

  unsubs.push(
    onSnapshot(
      doc(db, 'siteContent', 'main'),
      (snap) => {
        if (snap.exists()) {
          callbacks.onSiteContent(withSocialDefaults(snap.data() as SiteContentDocument));
        }
      },
      (err) => console.warn('siteContent listener:', formatFirestoreError(err, OperationType.GET, 'siteContent/main'))
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'mediaAssets'),
      (snap) => {
        if (!snap.empty) {
          const rows = snap.docs
            .map((d) => d.data() as MediaAssetRecord)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          callbacks.onMedia(rows);
        }
      },
      (err) => console.warn('mediaAssets listener:', formatFirestoreError(err, OperationType.LIST, 'mediaAssets'))
    )
  );

  return () => unsubs.forEach((fn) => fn());
}

export function subscribeStaffOperationalData(
  staff: StaffAccount,
  callbacks: {
    onAllProducts: (rows: ProductMasterRecord[]) => void;
    onOrderRequests: (rows: OrderRequest[]) => void;
    onInventoryLogs: (rows: InventoryAdjustmentLog[]) => void;
    onAuditLogs: (rows: AuditLogRecord[]) => void;
    onStaffAccounts?: (rows: StaffAccount[]) => void;
    onStaffInvites?: (rows: StaffInvite[]) => void;
    onSiteContentDraft?: (draft: SiteContentDocument) => void;
  }
): () => void {
  const unsubs: Array<() => void> = [];

  // All products (including draft/hidden) for active staff
  unsubs.push(
    onSnapshot(
      collection(db, 'products'),
      (snap) => {
        callbacks.onAllProducts(snap.docs.map((d) => d.data() as ProductMasterRecord));
      },
      (err) => console.warn('staff products listener:', formatFirestoreError(err, OperationType.LIST, 'products'))
    )
  );

  // Branch-scoped Order & Event Requests query matching Firestore Rules
  // (assignedBranchId '' = unassigned requests, a separate permission)
  const orderBranchIds = hasPermission(staff, 'viewOrders')
    ? [
        ...(hasPermission(staff, 'viewUnassignedOrders') ? [''] : []),
        ...(staff.branchIds || []).filter(Boolean),
      ].slice(0, 10)
    : [];
  const ordersQuery =
    staff.role === 'central_admin'
      ? query(collection(db, 'orderRequests'), orderBy('submittedAt', 'desc'), limit(200))
      : orderBranchIds.length > 0
        ? query(collection(db, 'orderRequests'), where('assignedBranchId', 'in', orderBranchIds))
        : null;

  if (ordersQuery) {
    unsubs.push(
      onSnapshot(
        ordersQuery,
        (snap) => {
          const rows = snap.docs
            .map((d) => d.data() as OrderRequest)
            .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
          callbacks.onOrderRequests(rows);
        },
        (err) => console.warn('orderRequests listener:', formatFirestoreError(err, OperationType.LIST, 'orderRequests'))
      )
    );
  } else {
    callbacks.onOrderRequests([]);
  }

  // Branch-scoped Inventory Logs
  const invLogsQuery =
    staff.role === 'central_admin'
      ? query(collection(db, 'inventoryLogs'), orderBy('createdAt', 'desc'), limit(100))
      : staff.branchIds.length > 0
        ? query(
            collection(db, 'inventoryLogs'),
            where('branchId', 'in', staff.branchIds.slice(0, 10))
          )
        : null;

  if (invLogsQuery) {
    unsubs.push(
      onSnapshot(
        invLogsQuery,
        (snap) => {
          const rows = snap.docs
            .map((d) => d.data() as InventoryAdjustmentLog)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
            .slice(0, 100);
          callbacks.onInventoryLogs(rows);
        },
        (err) => console.warn('inventoryLogs listener:', formatFirestoreError(err, OperationType.LIST, 'inventoryLogs'))
      )
    );
  }

  // Audit Logs
  const auditQuery =
    hasPermission(staff, 'viewAllAuditLogs')
      ? query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(150))
      : query(collection(db, 'auditLogs'), where('actorUid', '==', staff.uid));

  unsubs.push(
    onSnapshot(
      auditQuery,
      (snap) => {
        const rows = snap.docs
          .map((d) => d.data() as AuditLogRecord)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .slice(0, 150);
        callbacks.onAuditLogs(rows);
      },
      (err) => console.warn('auditLogs listener:', formatFirestoreError(err, OperationType.LIST, 'auditLogs'))
    )
  );

  // Central Admin only streams
  if (staff.role === 'central_admin') {
    if (callbacks.onStaffAccounts) {
      unsubs.push(
        onSnapshot(
          collection(db, 'staffAccounts'),
          (snap) => {
            callbacks.onStaffAccounts?.(snap.docs.map((d) => d.data() as StaffAccount));
          },
          (err) => console.warn('staffAccounts listener:', formatFirestoreError(err, OperationType.LIST, 'staffAccounts'))
        )
      );
    }

    if (callbacks.onStaffInvites) {
      unsubs.push(
        onSnapshot(
          collection(db, 'staffInvites'),
          (snap) => {
            callbacks.onStaffInvites?.(snap.docs.map((d) => d.data() as StaffInvite));
          },
          (err) => console.warn('staffInvites listener:', formatFirestoreError(err, OperationType.LIST, 'staffInvites'))
        )
      );
    }

  }

  if (callbacks.onSiteContentDraft && hasPermission(staff, 'manageContent')) {
    unsubs.push(
      onSnapshot(
        doc(db, 'siteContentDrafts', 'main'),
        (snap) => {
          if (snap.exists()) {
            callbacks.onSiteContentDraft?.(withSocialDefaults(snap.data() as SiteContentDocument));
          }
        },
        (err) => console.warn('siteContentDrafts listener:', formatFirestoreError(err, OperationType.GET, 'siteContentDrafts/main'))
      )
    );
  }

  return () => unsubs.forEach((fn) => fn());
}

export { CATEGORIES };
