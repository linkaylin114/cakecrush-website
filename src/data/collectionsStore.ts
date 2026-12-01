import { CAKE_IMAGES, getProductBySlug } from './catalog';
import {
  EditorialCollection,
  MomentPhotoItem,
  SiteSocialSettings,
} from '../types/collections';
import heroVnBakeryImg from '../assets/images/hero_vn_bakery_cake_1795590621718.jpg';
import studioVnBakerImg from '../assets/images/studio_vn_baker_piping_1795590637498.jpg';
import momentVnStaffPackingImg from '../assets/images/moment_vn_staff_packing_1795590612490.jpg';
import momentVnBakeryCounterImg from '../assets/images/moment_vn_bakery_counter_1795590617355.jpg';
import momentBirthdayImg from '../assets/images/moment_birthday_celebration_1795583247095.jpg';
import momentBentoUnboxingImg from '../assets/images/moment_bento_unboxing_1795583247310.jpg';

const COLLECTIONS_STORAGE_KEY = 'cakecrush_editorial_collections_v2';
const MOMENTS_STORAGE_KEY = 'cakecrush_editorial_moments_v1';
const SOCIAL_STORAGE_KEY = 'cakecrush_social_settings_v1';

export interface MediaPreset {
  id: string;
  label: string;
  url: string;
  category: 'real' | 'cake';
}

export const CAKE_CRUSH_MEDIA_PRESETS: MediaPreset[] = [
  {
    id: 'tin-fruit',
    label: 'Bánh hộp thiếc trái cây tươi',
    url: '/assets/aistudio/image_d2b4ca1b.png',
    category: 'real',
  },
  {
    id: 'longan-oolong',
    label: 'Longan Oolong hoa nhài',
    url: '/assets/aistudio/image_a2e1f8f9.png',
    category: 'real',
  },
  {
    id: 'crush-club-box',
    label: 'Hộp bánh Crush Club',
    url: '/assets/aistudio/image_b64d555b.png',
    category: 'real',
  },
  {
    id: 'tin-collection',
    label: 'Bộ sưu tập bánh hộp thiếc',
    url: '/assets/aistudio/image_3785aff8.png',
    category: 'real',
  },
  {
    id: 'vn-staff-packing',
    label: 'Nhân viên gói hộp bánh',
    url: momentVnStaffPackingImg,
    category: 'real',
  },
  {
    id: 'vn-bakery-counter',
    label: 'Tủ bánh cửa hàng Đà Nẵng',
    url: momentVnBakeryCounterImg,
    category: 'real',
  },
  {
    id: 'vn-hero-cake',
    label: 'Bánh kem dâu tươi bàn tiệc',
    url: heroVnBakeryImg,
    category: 'real',
  },
  {
    id: 'vn-baker-piping',
    label: 'Thợ bánh trang trí thủ công',
    url: studioVnBakerImg,
    category: 'real',
  },
  {
    id: 'birthday-moment',
    label: 'Khoảnh khắc tiệc sinh nhật',
    url: momentBirthdayImg,
    category: 'real',
  },
  {
    id: 'bento-unboxing',
    label: 'Mở hộp Mini Bento',
    url: momentBentoUnboxingImg,
    category: 'real',
  },
  {
    id: 'cake-fresh-cream',
    label: 'Kem Sữa Tươi Dâu',
    url: CAKE_IMAGES.freshCreamHero,
    category: 'cake',
  },
  {
    id: 'cake-mousse',
    label: 'Mousse Trái Cây',
    url: CAKE_IMAGES.mousseBerry,
    category: 'cake',
  },
  {
    id: 'cake-tiramisu',
    label: 'Tiramisu Mascarpone',
    url: CAKE_IMAGES.tiramisuClassic,
    category: 'cake',
  },
  {
    id: 'cake-chocolate',
    label: 'Socola Cherry',
    url: CAKE_IMAGES.chocolateCherry,
    category: 'cake',
  },
  {
    id: 'cake-coffee',
    label: 'Cà Phê Muối',
    url: CAKE_IMAGES.coffeeSalted,
    category: 'cake',
  },
  {
    id: 'cake-bltm',
    label: 'Bông Lan Trứng Muối',
    url: CAKE_IMAGES.bltmSaltedEgg,
    category: 'cake',
  },
  {
    id: 'cake-burnt-cheese',
    label: 'Burnt Cheesecake',
    url: CAKE_IMAGES.burntCheesecake,
    category: 'cake',
  },
  {
    id: 'cake-bento',
    label: 'Mini Bento Nơ',
    url: CAKE_IMAGES.bentoMini,
    category: 'cake',
  },
  {
    id: 'cake-red-velvet',
    label: 'Red Velvet Berry',
    url: CAKE_IMAGES.redVelvetBerry,
    category: 'cake',
  },
  {
    id: 'cake-matcha',
    label: 'Matcha Trái Cây',
    url: CAKE_IMAGES.matchaStrawberry,
    category: 'cake',
  },
];

export const DEFAULT_SOCIAL_SETTINGS: SiteSocialSettings = {
  facebookUrl: 'https://www.facebook.com/cakecrush47',
  facebookHandle: 'Cake Crush Đà Nẵng',
  zaloUrl: 'https://zalo.me/0906440597',
  messengerUrl: 'https://www.facebook.com/profile.php?id=61594861432307',
  instagramUrl: '',
  clubEyebrow: 'STAY SWEET, STAY CONNECTED',
  clubHeadline: 'Join the Crush Club!',
  clubDescription:
    'Theo dõi Cake Crush để không bỏ lỡ những chiếc bánh mới, bộ sưu tập theo mùa và những khoảnh khắc ngọt ngào tại tiệm.',
  clubCtaLabel: 'Follow Cake Crush',
};

export const DEFAULT_EDITORIAL_COLLECTIONS: EditorialCollection[] = [
  {
    id: 'col-christmas',
    slug: 'giang-sinh',
    tabLabel: 'Giáng sinh',
    occasion: 'Giáng sinh',
    seasonYear: '2026',
    title: 'Giáng sinh ngọt ngào',
    subtitle: 'Sắc đỏ nhung, socola ấm áp và những chiếc bánh xinh xắn cho đêm tiệc cuối năm.',
    story:
      'Những mẫu bánh mang không khí lễ hội ấm áp với cốt đỏ nhung mềm ẩm, ganache socola đắng nhẹ và set bánh nhỏ dễ chia cho bữa tiệc Giáng sinh.',
    coverImage: heroVnBakeryImg,
    accentTone: 'pink',
    status: 'active',
    enabled: true,
    acceptingOrders: true,
    sortOrder: 1,
    gallery: [
      {
        id: 'xm-1',
        image: momentVnStaffPackingImg,
        caption: 'Đóng hộp ruy-băng chỉn chu cho mùa lễ cuối năm',
        note: 'Giáng sinh Cake Crush',
      },
      {
        id: 'xm-2',
        image: heroVnBakeryImg,
        caption: 'Bánh kem dâu tươi điểm sắc đỏ nổi bật trên bàn tiệc',
        note: 'Ít ngọt · Dâu tươi',
      },
    ],
    relatedProducts: [
      {
        id: 'xm-p1',
        productSlug: 'banh-red-velvet',
        customNote: 'Cốt đỏ nhung · Cream cheese',
        isOrderable: true,
        sortOrder: 1,
      },
      {
        id: 'xm-p2',
        productSlug: 'banh-socola-va-chocolate-cherry',
        customNote: 'Ganache đắng nhẹ · Cherry đỏ',
        isOrderable: true,
        sortOrder: 2,
      },
      {
        id: 'xm-p3',
        productSlug: 'banh-chocomint',
        customNote: 'Bạc hà mát dịu · Decor gấu',
        isOrderable: true,
        sortOrder: 3,
      },
      {
        id: 'xm-p4',
        productSlug: 'set-cupcake-kem-tuoi',
        customNote: 'Set 6–12 bánh dễ chia tiệc',
        isOrderable: true,
        sortOrder: 4,
      },
    ],
  },
  {
    id: 'col-tet',
    slug: 'tet',
    tabLabel: 'Tết',
    occasion: 'Tết Sum Vầy',
    seasonYear: '2026',
    title: 'Tết ngọt lành & sum vầy',
    subtitle: 'Những vị bánh dễ chia, thơm trà và đậm đà cho ngày đầu năm quây quần bên gia đình.',
    story:
      'Chọn những dòng bánh trà thanh nhẹ, bông lan trứng muối đậm vị và combo tiệc trà gọn gàng để tiếp khách hay làm quà biếu đầu xuân.',
    coverImage: '/assets/aistudio/image_3785aff8.png',
    accentTone: 'lime',
    status: 'active',
    enabled: true,
    acceptingOrders: true,
    sortOrder: 2,
    gallery: [
      {
        id: 'tet-1',
        image: '/assets/aistudio/image_3785aff8.png',
        caption: 'Set bánh hộp thiếc đủ vị tiện biếu tặng đầu xuân',
        note: 'Tết Cake Crush',
      },
      {
        id: 'tet-2',
        image: '/assets/aistudio/image_a2e1f8f9.png',
        caption: 'Trà Ô Long nhãn thanh mát nhẹ vị',
        note: 'Vị trà được yêu thích',
      },
    ],
    relatedProducts: [
      {
        id: 'tet-p1',
        productSlug: 'bong-lan-trung-muoi-sot-pho-mai',
        customNote: 'Trứng muối dẻo béo · Sốt phô mai',
        isOrderable: true,
        sortOrder: 1,
      },
      {
        id: 'tet-p2',
        productSlug: 'banh-kem-tra-o-long',
        customNote: 'Trà Ô Long thanh tao · Ít ngọt',
        isOrderable: true,
        sortOrder: 2,
      },
      {
        id: 'tet-p3',
        productSlug: 'burnt-cheesecake-basque',
        customNote: 'Lõi phô mai nướng mềm ẩm',
        isOrderable: true,
        sortOrder: 3,
      },
      {
        id: 'tet-p4',
        productSlug: 'combo-tiec-tra-va-banh-man',
        customNote: 'Combo sẵn cho buổi họp mặt',
        isOrderable: true,
        sortOrder: 4,
      },
    ],
  },
  {
    id: 'col-hot-trend',
    slug: 'hot-trend',
    tabLabel: 'Hot Trend',
    occasion: 'Hot Trend',
    seasonYear: '2026',
    title: 'Những mẫu bánh Hot Trend',
    subtitle: 'Các kiểu bánh và hương vị đang được yêu thích nhất tại Cake Crush trong thời gian gần đây.',
    story:
      'Từ Mini Bento thắt nơ pastel, Kem sữa tươi dâu tối giản đến Cà phê muối béo dịu và Mousse trái cây mát lạnh.',
    coverImage: '/assets/aistudio/image_d2b4ca1b.png',
    accentTone: 'pink',
    status: 'active',
    enabled: true,
    acceptingOrders: true,
    sortOrder: 3,
    gallery: [
      {
        id: 'ht-1',
        image: '/assets/aistudio/image_d2b4ca1b.png',
        caption: 'Bánh hộp thiếc trái cây tươi mát lạnh mỗi ngày',
        note: 'Bestseller tại tiệm',
      },
      {
        id: 'ht-2',
        image: momentBentoUnboxingImg,
        caption: 'Mini Bento 9cm gọn xinh cho lời chúc bất ngờ',
        note: 'Viết chữ theo yêu cầu',
      },
    ],
    relatedProducts: [
      {
        id: 'ht-p1',
        productSlug: 'banh-kem-sua-tuoi-dau-toi-gian',
        customNote: 'Kem sữa tươi ít ngọt · Dâu tươi',
        isOrderable: true,
        sortOrder: 1,
      },
      {
        id: 'ht-p2',
        productSlug: 'mini-cake-bento-ribbon-9cm',
        customNote: 'Bento 9cm · Viết lời chúc riêng',
        isOrderable: true,
        sortOrder: 2,
      },
      {
        id: 'ht-p3',
        productSlug: 'banh-kem-ca-phe-muoi',
        customNote: 'Kem cà phê muối sánh mịn',
        isOrderable: true,
        sortOrder: 3,
      },
      {
        id: 'ht-p4',
        productSlug: 'banh-mousse-trai-cay-tuoi',
        customNote: 'Mát lạnh tan nhẹ · Ổ hoặc set ly',
        isOrderable: true,
        sortOrder: 4,
      },
    ],
  },
  {
    id: 'col-valentine',
    slug: 'valentine',
    tabLabel: 'Valentine',
    occasion: 'Valentine',
    seasonYear: '2026',
    title: 'Ngọt ngào cho hai người',
    subtitle: 'Dáng bánh trái tim, hộp mica trong suốt và vị cacao – mascarpone lãng mạn cho buổi hẹn đặc biệt.',
    story:
      'Lựa chọn gọn xinh và tinh tế cho ngày Lễ Tình Nhân hay dịp kỷ niệm riêng tư của hai người.',
    coverImage: studioVnBakerImg,
    accentTone: 'blue',
    status: 'active',
    enabled: true,
    acceptingOrders: true,
    sortOrder: 4,
    gallery: [
      {
        id: 'val-1',
        image: studioVnBakerImg,
        caption: 'Bắt kem thủ công từng nét mềm mại theo bảng màu pastel',
        note: 'Bếp Cake Crush',
      },
      {
        id: 'val-2',
        image: '/assets/aistudio/image_b64d555b.png',
        caption: 'Hộp quà phiên bản Crush Club chỉn chu khi trao tay',
        note: 'Sẵn ruy-băng quà tặng',
      },
    ],
    relatedProducts: [
      {
        id: 'val-p1',
        productSlug: 'banh-tiramisu-mascarpone-co-dien',
        customNote: 'Chọn ổ trái tim hoặc ổ tròn',
        isOrderable: true,
        sortOrder: 1,
      },
      {
        id: 'val-p2',
        productSlug: 'banh-socola-va-chocolate-cherry',
        customNote: 'Socola đắng nhẹ & cherry tươi',
        isOrderable: true,
        sortOrder: 2,
      },
      {
        id: 'val-p3',
        productSlug: 'mini-cake-bento-ribbon-9cm',
        customNote: 'Hộp mica trong suốt lịch sự',
        isOrderable: true,
        sortOrder: 3,
      },
      {
        id: 'val-p4',
        productSlug: 'banh-red-velvet',
        customNote: 'Cốt đỏ nhung lãng mạn',
        isOrderable: true,
        sortOrder: 4,
      },
    ],
  },
  {
    id: 'col-mid-autumn',
    slug: 'trung-thu',
    tabLabel: 'Trung thu',
    occasion: 'Trung thu',
    seasonYear: '2026',
    title: 'Mùa Trăng & Trà thanh nhẹ',
    subtitle: 'Các phiên bản bánh vị trà, trứng muối và hộp quà mùa trăng — hiện đang giới thiệu trước mùa mở bán.',
    story:
      'Bộ sưu tập mùa Trăng tập trung vào vị trà Ô Long, Matcha thanh mát và bánh nướng phô mai dùng kèm tách trà ấm. Sẽ mở lịch nhận đặt khi vào mùa Trung thu.',
    coverImage: '/assets/aistudio/image_a2e1f8f9.png',
    accentTone: 'cream',
    status: 'archived',
    enabled: true,
    acceptingOrders: false,
    sortOrder: 5,
    gallery: [
      {
        id: 'ma-1',
        image: '/assets/aistudio/image_a2e1f8f9.png',
        caption: 'Hương trà Ô Long hoa nhài thanh dịu cho đêm trăng',
        note: 'Giới thiệu mùa Trăng',
      },
    ],
    relatedProducts: [
      {
        id: 'ma-p1',
        productSlug: 'banh-kem-tra-o-long',
        customNote: 'Phiên bản mùa Trăng · Ô Long Nhãn',
        isOrderable: false,
        sortOrder: 1,
      },
      {
        id: 'ma-p2',
        productSlug: 'banh-kem-matcha-trai-cay',
        customNote: 'Matcha thanh mát · Trái cây tươi',
        isOrderable: false,
        sortOrder: 2,
      },
      {
        id: 'ma-p3',
        productSlug: 'bong-lan-trung-muoi-sot-pho-mai',
        customNote: 'Hộp quà trứng muối gia đình',
        isOrderable: false,
        sortOrder: 3,
      },
    ],
  },
  {
    id: 'col-special-edition',
    slug: 'phien-ban-dac-biet',
    tabLabel: 'Phiên bản đặc biệt',
    occasion: 'Phiên bản đặc biệt',
    seasonYear: '2026',
    title: 'Phiên bản đặc biệt của tiệm',
    subtitle: 'Những hương vị signature và món tráng miệng nhỏ gọn dành riêng cho những buổi hẹn thật đáng nhớ.',
    story:
      'Tập hợp các dòng bánh đặc trưng từ Matcha Nhật, Lemon Cheesecake chua dịu đến Su kem Singapore giòn vỏ và Panna Cotta trái cây.',
    coverImage: '/assets/aistudio/image_b64d555b.png',
    accentTone: 'blue',
    status: 'active',
    enabled: true,
    acceptingOrders: true,
    sortOrder: 6,
    gallery: [
      {
        id: 'sp-1',
        image: '/assets/aistudio/image_b64d555b.png',
        caption: 'Hộp bánh phiên bản đặc biệt Cake Crush',
        note: 'Signature Edition',
      },
    ],
    relatedProducts: [
      {
        id: 'sp-p1',
        productSlug: 'banh-kem-matcha-trai-cay',
        customNote: 'Matcha Dâu · Xoài · 3 vị',
        isOrderable: true,
        sortOrder: 1,
      },
      {
        id: 'sp-p2',
        productSlug: 'lemon-cheesecake',
        customNote: 'Phô mai chanh vàng tươi mát',
        isOrderable: true,
        sortOrder: 2,
      },
      {
        id: 'sp-p3',
        productSlug: 'su-kem-singapore',
        customNote: 'Vỏ giòn nhẹ · Nhân kem lạnh',
        isOrderable: true,
        sortOrder: 3,
      },
      {
        id: 'sp-p4',
        productSlug: 'set-panna-cotta-trai-cay',
        customNote: 'Mềm mịn vị trái cây tươi',
        isOrderable: true,
        sortOrder: 4,
      },
    ],
  },
];

export const DEFAULT_MOMENTS_GALLERY: MomentPhotoItem[] = [
  {
    id: 'm1',
    image: '/assets/aistudio/image_d2b4ca1b.png',
    caption: 'Bánh hộp thiếc trái cây tươi · Bưởi hồng, Cam Ô Long & Matcha',
    occasionTag: 'Mùa Hè & Tươi Mát',
    ctaLabel: 'Xem bánh có sẵn hôm nay',
    isRealPhoto: true,
    rotateClass: '-rotate-2',
    frameStyle: 'polaroid-tape',
    path: '/banh-san',
    enabled: true,
    sortOrder: 1,
  },
  {
    id: 'm2',
    image: momentVnStaffPackingImg,
    caption: 'Chăm chút gói từng hộp bánh gửi trao tận tay · Cake Crush',
    occasionTag: 'Góc Bếp & Đóng Hộp',
    ctaLabel: 'Khám phá mẫu bánh đặt trước',
    isRealPhoto: true,
    rotateClass: 'rotate-[1.5deg]',
    frameStyle: 'gingham-pink',
    stickerVariant: 'blue-stamp',
    path: '/banh',
    enabled: true,
    sortOrder: 2,
  },
  {
    id: 'm3',
    image: '/assets/aistudio/image_a2e1f8f9.png',
    caption: 'Longan Oolong thơm nhẹ hoa nhài · Tươi mới mỗi ngày',
    occasionTag: 'Vị Trà Thanh Nhẹ',
    ctaLabel: 'Xem bánh có sẵn hôm nay',
    isRealPhoto: true,
    rotateClass: '-rotate-1',
    frameStyle: 'pushpin',
    path: '/banh-san',
    enabled: true,
    sortOrder: 3,
  },
  {
    id: 'm4',
    image: momentVnBakeryCounterImg,
    caption: 'Góc tủ bánh mát lạnh tại cửa hàng Cake Crush Đà Nẵng',
    occasionTag: 'Cửa Hàng Đà Nẵng',
    ctaLabel: 'Xem tủ bánh sẵn tại tiệm',
    isRealPhoto: true,
    rotateClass: 'rotate-2',
    frameStyle: 'lime-stripe',
    stickerVariant: 'croissant',
    path: '/banh-san',
    enabled: true,
    sortOrder: 4,
  },
  {
    id: 'm5',
    image: '/assets/aistudio/image_b64d555b.png',
    caption: 'Hộp bánh phiên bản Crush Club · Niềm vui từng miếng nhỏ',
    occasionTag: 'Crush Club',
    ctaLabel: 'Xem bộ sưu tập bánh Cake Crush',
    isRealPhoto: true,
    rotateClass: '-rotate-[1.5deg]',
    frameStyle: 'polaroid-lime',
    path: '/banh',
    enabled: true,
    sortOrder: 5,
  },
  {
    id: 'm6',
    image: '/assets/aistudio/image_3785aff8.png',
    caption: 'Bộ sưu tập bánh hộp thiếc Cake Crush · Đủ vị tươi mát',
    occasionTag: 'Họp Mặt & Quà Tặng',
    ctaLabel: 'Xem bánh có sẵn hôm nay',
    isRealPhoto: true,
    rotateClass: 'rotate-1',
    frameStyle: 'gingham-blue',
    path: '/banh-san',
    enabled: true,
    sortOrder: 6,
  },
];

/** Local YYYY-MM-DD date string for comparing display & ordering schedule windows */
export function getLocalTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatIsoDateVn(iso?: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

/** True when a collection should appear as a public tab on the website */
export function isCollectionVisiblePublicly(
  col: EditorialCollection,
  todayIso: string = getLocalTodayIso()
): boolean {
  if (!col.enabled) return false;
  if (col.displayStartDate && todayIso < col.displayStartDate) return false;
  if (col.displayEndDate && todayIso > col.displayEndDate) return false;
  const hasValidProducts = col.relatedProducts.some((item) =>
    Boolean(getProductBySlug(item.productSlug))
  );
  return hasValidProducts;
}

/** True when a visible collection is actively open for order requests */
export function isCollectionAcceptingOrders(
  col: EditorialCollection,
  todayIso: string = getLocalTodayIso()
): boolean {
  if (!isCollectionVisiblePublicly(col, todayIso)) return false;
  if (!col.acceptingOrders) return false;
  if (col.orderStartDate && todayIso < col.orderStartDate) return false;
  if (col.orderEndDate && todayIso > col.orderEndDate) return false;
  return true;
}

/** Human-friendly customer status note when a collection is shown publicly before/after ordering */
export function getCollectionOrderingNotice(
  col: EditorialCollection,
  todayIso: string = getLocalTodayIso()
): string | null {
  if (isCollectionAcceptingOrders(col, todayIso)) return null;
  if (col.acceptingOrders && col.orderStartDate && todayIso < col.orderStartDate) {
    return `Giới thiệu trước · Mở nhận đặt từ ${formatIsoDateVn(col.orderStartDate)}`;
  }
  if (col.acceptingOrders && col.orderEndDate && todayIso > col.orderEndDate) {
    return 'Bộ sưu tập đã khép lại lịch nhận đặt mùa này';
  }
  return 'Bộ sưu tập đang giới thiệu trước · Hiện chưa mở nhận đặt';
}

function normalizeCollectionRecord(raw: Partial<EditorialCollection>, idx: number): EditorialCollection {
  const acceptingOrders =
    typeof raw.acceptingOrders === 'boolean'
      ? raw.acceptingOrders
      : raw.status !== 'archived';
  return {
    id: raw.id || `col-${idx + 1}`,
    slug: raw.slug || `bo-suu-tap-${idx + 1}`,
    tabLabel: raw.tabLabel || raw.occasion || raw.title || `Bộ sưu tập ${idx + 1}`,
    occasion: raw.occasion || raw.tabLabel || 'Mùa lễ',
    seasonYear: raw.seasonYear || String(new Date().getFullYear()),
    title: raw.title || raw.tabLabel || 'Bộ sưu tập Cake Crush',
    subtitle: raw.subtitle || '',
    story: raw.story || raw.subtitle || '',
    coverImage: raw.coverImage || CAKE_CRUSH_MEDIA_PRESETS[0].url,
    accentTone: raw.accentTone || 'pink',
    status: acceptingOrders ? 'active' : 'archived',
    enabled: typeof raw.enabled === 'boolean' ? raw.enabled : true,
    acceptingOrders,
    displayStartDate: raw.displayStartDate || undefined,
    displayEndDate: raw.displayEndDate || undefined,
    orderStartDate: raw.orderStartDate || undefined,
    orderEndDate: raw.orderEndDate || undefined,
    sortOrder: typeof raw.sortOrder === 'number' ? raw.sortOrder : idx + 1,
    gallery: Array.isArray(raw.gallery) ? raw.gallery : [],
    relatedProducts: Array.isArray(raw.relatedProducts)
      ? raw.relatedProducts.map((p, pIdx) => ({
          ...p,
          sortOrder: typeof p.sortOrder === 'number' ? p.sortOrder : pIdx + 1,
        }))
      : [],
  };
}

export function loadStoredCollections(): EditorialCollection[] {
  if (typeof window === 'undefined') return DEFAULT_EDITORIAL_COLLECTIONS;
  try {
    const raw = window.localStorage.getItem(COLLECTIONS_STORAGE_KEY);
    if (!raw) return DEFAULT_EDITORIAL_COLLECTIONS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_EDITORIAL_COLLECTIONS;
    return parsed.map((item, idx) => normalizeCollectionRecord(item, idx));
  } catch {
    return DEFAULT_EDITORIAL_COLLECTIONS;
  }
}

export function saveStoredCollections(collections: EditorialCollection[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(COLLECTIONS_STORAGE_KEY, JSON.stringify(collections));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStoredMoments(): MomentPhotoItem[] {
  if (typeof window === 'undefined') return DEFAULT_MOMENTS_GALLERY;
  try {
    const raw = window.localStorage.getItem(MOMENTS_STORAGE_KEY);
    if (!raw) return DEFAULT_MOMENTS_GALLERY;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_MOMENTS_GALLERY;
    return parsed;
  } catch {
    return DEFAULT_MOMENTS_GALLERY;
  }
}

export function saveStoredMoments(moments: MomentPhotoItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MOMENTS_STORAGE_KEY, JSON.stringify(moments));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStoredSocialSettings(): SiteSocialSettings {
  if (typeof window === 'undefined') return DEFAULT_SOCIAL_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SOCIAL_STORAGE_KEY);
    if (!raw) return DEFAULT_SOCIAL_SETTINGS;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return DEFAULT_SOCIAL_SETTINGS;
    const merged: SiteSocialSettings = {
      ...DEFAULT_SOCIAL_SETTINGS,
      ...parsed,
    };
    if (merged.facebookUrl === 'https://www.facebook.com/cakecrushdanang') {
      merged.facebookUrl = DEFAULT_SOCIAL_SETTINGS.facebookUrl;
    }
    return merged;
  } catch {
    return DEFAULT_SOCIAL_SETTINGS;
  }
}

export function saveStoredSocialSettings(settings: SiteSocialSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SOCIAL_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function slugifyVietnamese(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}
