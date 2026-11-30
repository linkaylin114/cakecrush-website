import { CakeShape, CategoryId } from '../types/cake';

export interface MatrixEntry {
  categoryId: CategoryId;
  variant: string;
  shape: CakeShape;
  size: string;
  height?: string;
  tierFeeVnd: number;
  totalVnd: number;
  hasMismatchAnomaly?: boolean;
  anomalyNote?: string;
}

export interface CustomRuleOption {
  id: string;
  group: 'DRAWING' | 'FRUIT' | 'FLOWER' | 'SCULPT';
  label: string;
  description: string;
  computeFee: (sizeCm: number | null) => {
    feeVnd: number | null;
    requiresConsultation: boolean;
    reason?: string;
  };
}

export const PRICE_VERSION = 'Master Pricing v0.1 (DRAFT — Demo tham khảo)';

export const DECORATION_TIER_LABELS: Record<number, string> = {
  0: 'Trang trí cơ bản (trơn / viết chữ nhẹ)',
  5000: 'Thêm chi tiết nhỏ (+5.000đ)',
  30000: 'Trang trí tối giản / viền kem (+30.000đ)',
  50000: 'Trang trí tiêu chuẩn (+50.000đ)',
  80000: 'Trang trí khá chi tiết (+80.000đ)',
  100000: 'Trang trí nhiều chi tiết (+100.000đ)',
  120000: 'Trang trí cầu kỳ (+120.000đ)',
  150000: 'Trang trí đặc biệt (+150.000đ)',
  180000: 'Trang trí cao cấp (+180.000đ)',
};

export interface SurfaceDecorElement {
  id: string;
  label: string;
  description: string;
  feeVnd: number;
  allowedCategories: CategoryId[];
  leadTimeWarning?: string;
}

export const SURFACE_DECOR_ELEMENTS: SurfaceDecorElement[] = [
  // Cream-based whole cakes (Kem sữa tươi, Mini, Cà phê, Socola, Red Velvet)
  {
    id: 'border_piping',
    label: 'Bắt viền kem sò / viền ruy băng nhẹ',
    description: 'Viền kem quanh mép bánh phong cách Hàn Quốc tối giản',
    feeVnd: 30000,
    allowedCategories: ['FRESH_CREAM', 'MINI', 'SALTED_COFFEE', 'COCONUT_COFFEE', 'CHOCOLATE', 'RED_VELVET'],
  },
  {
    id: 'pearls_ribbon',
    label: 'Gắn nơ ruy băng / rắc ngọc trai nhẹ',
    description: 'Điểm nhấn nữ tính, tinh gọn cho tiệc sinh nhật & kỷ niệm',
    feeVnd: 30000,
    allowedCategories: ['FRESH_CREAM', 'MINI', 'SALTED_COFFEE', 'COCONUT_COFFEE', 'RED_VELVET'],
  },
  {
    id: 'pastel_ombre',
    label: 'Phủ kem loang màu / hiệu ứng màu pastel',
    description: 'Phối 2–3 sắc kem dịu chuyển màu mềm mại trên nền kem sữa tươi',
    feeVnd: 50000,
    allowedCategories: ['FRESH_CREAM', 'MINI'],
  },
  {
    id: 'edible_print_topper',
    label: 'In ảnh giấy ăn / Topper thiết kế riêng',
    description: 'In hình kỷ niệm hoặc cắm bộ topper chữ theo chủ đề',
    feeVnd: 50000,
    allowedCategories: ['FRESH_CREAM', 'RED_VELVET'],
  },
  {
    id: 'vintage_lambeth',
    label: 'Bắt kem cổ điển nhiều lớp (Vintage / Lambeth)',
    description: 'Nhiều lớp viền bèo nổi công phu quanh thân và mặt bánh kem sữa tươi',
    feeVnd: 80000,
    allowedCategories: ['FRESH_CREAM'],
  },
  {
    id: 'mini_paper_clay',
    label: 'Gắn charm bột giấy Nhật (đặt trước 2–3 ngày)',
    description: 'Chi tiết tạo hình nhỏ xinh chuyên dùng cho dòng Mini Cake',
    feeVnd: 50000,
    allowedCategories: ['MINI'],
    leadTimeWarning: 'Trang trí bột giấy Nhật cho Mini Cake cần đặt trước tối thiểu 2–3 ngày.',
  },
  // Chilled & Soft-cream cakes (Mousse, Tiramisu, Socola, Red Velvet, Cà phê)
  {
    id: 'mousse_fresh_fruit',
    label: 'Điểm trái cây tươi (dâu tây / quả mọng)',
    description: 'Bổ sung trái cây tươi theo mùa hài hòa trên mặt bánh lạnh hoặc socola',
    feeVnd: 30000,
    allowedCategories: ['MOUSSE', 'TIRAMISU', 'CHOCOLATE', 'RED_VELVET'],
  },
  {
    id: 'choco_plaque_topper',
    label: 'Bảng chữ socola / Topper chúc mừng',
    description: 'Phù hợp mặt bánh phủ cacao, mousse, socola hoặc cà phê muối',
    feeVnd: 30000,
    allowedCategories: ['MOUSSE', 'TIRAMISU', 'SALTED_COFFEE', 'COCONUT_COFFEE', 'CHOCOLATE'],
  },
  {
    id: 'macaron_cookies',
    label: 'Điểm bánh macaron / thanh socola nhỏ',
    description: 'Tăng điểm nhấn bề mặt với phụ kiện ăn được gọn nhẹ',
    feeVnd: 50000,
    allowedCategories: ['FRESH_CREAM', 'MOUSSE', 'SALTED_COFFEE', 'COCONUT_COFFEE', 'CHOCOLATE'],
  },
  {
    id: 'tira_ladyfinger_ribbon',
    label: 'Viền bánh Ladyfinger & thắt nơ ruy băng',
    description: 'Xếp viền bánh quy sâm-panh cổ điển quanh thành ổ Tiramisu kèm nơ',
    feeVnd: 50000,
    allowedCategories: ['TIRAMISU'],
  },
  // Savory Salted Egg Sponge Cake (Bông lan trứng muối — ONLY savory-appropriate add-ons)
  {
    id: 'bltm_extra_salted_egg',
    label: 'Thêm trứng muối & chà bông đầy mặt',
    description: 'Tăng gấp đôi lượng trứng muối dẻo béo và chà bông tơi phủ đều',
    feeVnd: 30000,
    allowedCategories: ['BLTM'],
  },
  {
    id: 'bltm_extra_sauce',
    label: 'Thêm sốt phô mai / sốt dầu trứng béo mịn',
    description: 'Tăng lượng sốt tự nấu phủ viền hoặc để riêng hũ kèm bánh',
    feeVnd: 30000,
    allowedCategories: ['BLTM'],
  },
  {
    id: 'bltm_topper_card',
    label: 'Cắm topper sinh nhật & bảng chữ chúc mừng',
    description: 'Thẻ chữ sinh nhật và bảng chúc mừng gọn gàng phù hợp bánh mặn',
    feeVnd: 30000,
    allowedCategories: ['BLTM'],
  },
  {
    id: 'bltm_cheese_flowers',
    label: 'Trang trí tạo hình hoa phô mai & viền sốt',
    description: 'Xếp lát phô mai cuộn hoa và đi viền sốt hài hòa trên mặt bánh mặn',
    feeVnd: 50000,
    allowedCategories: ['BLTM'],
  },
];

export function getSurfaceDecorElementsForCategory(
  categoryId: CategoryId,
  format?: 'whole_cake' | 'cup_set' | 'mini' | 'set'
): SurfaceDecorElement[] {
  // Cup sets & box sets keep clean standardized presentation
  if (format === 'cup_set' || format === 'set') {
    if (categoryId === 'BLTM') {
      return SURFACE_DECOR_ELEMENTS.filter((el) => el.id === 'bltm_topper_card' || el.id === 'bltm_extra_sauce');
    }
    if (categoryId === 'MOUSSE' || categoryId === 'TIRAMISU') {
      return SURFACE_DECOR_ELEMENTS.filter((el) => el.id === 'choco_plaque_topper');
    }
    return [];
  }
  return SURFACE_DECOR_ELEMENTS.filter((el) => el.allowedCategories.includes(categoryId));
}

export function classifyDecorationLevel(
  totalDecorFeeVnd: number,
  requiresConsultation: boolean
): string {
  if (requiresConsultation) return 'Cần sale xem mẫu & xác định mức phí';
  if (totalDecorFeeVnd <= 0) return 'Cơ bản (trơn / viết chữ nhẹ)';
  if (totalDecorFeeVnd <= 30000) return 'Mức Tối giản';
  if (totalDecorFeeVnd <= 50000) return 'Mức Tiêu chuẩn';
  if (totalDecorFeeVnd <= 80000) return 'Mức Khá chi tiết';
  if (totalDecorFeeVnd <= 100000) return 'Mức Nhiều chi tiết';
  if (totalDecorFeeVnd <= 120000) return 'Mức Cầu kỳ';
  if (totalDecorFeeVnd <= 150000) return 'Mức Đặc biệt';
  return 'Mức Cao cấp / Thiết kế nhiều hạng mục';
}

export const BASE_PRICE_MATRIX: Record<
  string,
  {
    categoryId: CategoryId;
    variant: string;
    shape: CakeShape;
    heightLabel: string;
    sizes: Record<string, number>;
    tierFees: number[];
    anomalies?: Record<string, string>;
  }
> = {
  'FRESH_CREAM:cake_low:ROUND': {
    categoryId: 'FRESH_CREAM',
    variant: 'cake_low',
    shape: 'ROUND',
    heightLabel: 'Cao 5–7cm',
    sizes: {
      '12': 190000,
      '14': 210000,
      '16': 240000,
      '18': 275000,
      '20': 330000,
      '22': 390000,
      '24': 450000,
      '30': 770000,
      '35': 950000,
    },
    tierFees: [0, 5000, 30000, 50000, 80000, 100000, 120000, 150000, 180000],
    anomalies: {
      '30': 'Size 30cm cốt thấp có sai lệch bảng giá nguồn khi cộng phụ phí decor (ISS-M0002..M0016) — cần sale xác nhận giá cuối.',
      '35': 'Size 35cm cốt thấp có sai lệch bảng giá nguồn khi cộng phụ phí decor (ISS-M0003..M0017) — cần sale xác nhận giá cuối.',
    },
  },
  'FRESH_CREAM:cake_tall:ROUND': {
    categoryId: 'FRESH_CREAM',
    variant: 'cake_tall',
    shape: 'ROUND',
    heightLabel: 'Cao 12cm',
    sizes: {
      '12': 285000,
      '14': 315000,
      '16': 360000,
      '18': 410000,
      '20': 495000,
    },
    tierFees: [0, 30000, 50000, 80000, 100000, 150000],
  },
  'FRESH_CREAM:cake_heart:HEART': {
    categoryId: 'FRESH_CREAM',
    variant: 'cake_heart',
    shape: 'HEART',
    heightLabel: 'Cốt tiêu chuẩn',
    sizes: {
      '16': 240000,
      '18': 275000,
      '22': 390000,
      '30': 670000,
    },
    tierFees: [0, 30000, 50000, 80000, 100000, 120000, 150000, 180000],
  },
  'FRESH_CREAM:cake_square:SQUARE': {
    categoryId: 'FRESH_CREAM',
    variant: 'cake_square',
    shape: 'SQUARE',
    heightLabel: 'Cốt tiêu chuẩn',
    sizes: {
      '16': 260000,
      '20': 350000,
      '24': 500000,
      '30': 750000,
      '35': 900000,
    },
    tierFees: [0, 30000, 50000, 80000, 100000, 120000, 150000, 180000],
  },
  'FRESH_CREAM:cake_rectangle:RECTANGLE': {
    categoryId: 'FRESH_CREAM',
    variant: 'cake_rectangle',
    shape: 'RECTANGLE',
    heightLabel: 'Cốt tiêu chuẩn',
    sizes: {
      '15x20': 260000,
      '18x25': 450000,
      '20x30': 550000,
    },
    tierFees: [0, 30000, 50000, 80000, 100000],
  },
  'MOUSSE:whole_cake:ROUND': {
    categoryId: 'MOUSSE',
    variant: 'whole_cake',
    shape: 'ROUND',
    heightLabel: 'Ổ Mousse tiêu chuẩn',
    sizes: {
      '14': 240000,
      '16': 290000,
      '18': 360000,
      '20': 410000,
      '22': 480000,
      '24': 610000,
      '30': 790000,
    },
    tierFees: [0, 30000, 50000, 80000, 100000],
  },
  'TIRAMISU:whole_cake:ROUND': {
    categoryId: 'TIRAMISU',
    variant: 'whole_cake',
    shape: 'ROUND',
    heightLabel: 'Ổ Tiramisu tròn',
    sizes: {
      '14': 270000,
      '16': 330000,
      '18': 390000,
      '20': 450000,
      '22': 510000,
      '24': 660000,
      '30': 900000,
    },
    tierFees: [0, 30000, 50000, 80000, 100000],
  },
  'TIRAMISU:whole_cake:HEART': {
    categoryId: 'TIRAMISU',
    variant: 'whole_cake',
    shape: 'HEART',
    heightLabel: 'Ổ Tiramisu trái tim',
    sizes: {
      '14': 250000,
      '16': 300000,
      '18': 370000,
      '22': 480000,
      '30': 800000,
    },
    tierFees: [0, 30000, 50000, 80000, 100000],
  },
  'BLTM:egg_sauce:ROUND': {
    categoryId: 'BLTM',
    variant: 'egg_sauce',
    shape: 'ROUND',
    heightLabel: 'Sốt dầu trứng · Tròn',
    sizes: {
      '16': 175000,
      '18': 195000,
      '20': 255000,
      '24': 320000,
      '30': 430000,
    },
    tierFees: [0, 30000, 50000, 80000, 100000],
  },
  'BLTM:egg_sauce:HEART': {
    categoryId: 'BLTM',
    variant: 'egg_sauce',
    shape: 'HEART',
    heightLabel: 'Sốt dầu trứng · Tim',
    sizes: {
      '18': 185000,
      '22': 240000,
      '30': 390000,
    },
    tierFees: [0, 30000, 50000, 80000, 100000],
  },
  'BLTM:egg_sauce:SQUARE': {
    categoryId: 'BLTM',
    variant: 'egg_sauce',
    shape: 'SQUARE',
    heightLabel: 'Sốt dầu trứng · Vuông',
    sizes: {
      '16': 170000,
      '20': 265000,
      '25': 360000,
    },
    tierFees: [0, 30000, 50000, 80000, 100000],
  },
  'BLTM:cheese_sauce:ROUND': {
    categoryId: 'BLTM',
    variant: 'cheese_sauce',
    shape: 'ROUND',
    heightLabel: 'Sốt phô mai · Tròn',
    sizes: {
      '16': 195000,
      '18': 240000,
      '20': 300000,
      '24': 390000,
      '30': 550000,
    },
    tierFees: [0, 30000, 50000, 80000, 100000],
  },
  'BLTM:cheese_sauce:HEART': {
    categoryId: 'BLTM',
    variant: 'cheese_sauce',
    shape: 'HEART',
    heightLabel: 'Sốt phô mai · Tim',
    sizes: {
      '18': 220000,
      '22': 285000,
      '30': 440000,
    },
    tierFees: [0, 30000, 50000, 80000, 100000],
  },
  'BLTM:cheese_sauce:SQUARE': {
    categoryId: 'BLTM',
    variant: 'cheese_sauce',
    shape: 'SQUARE',
    heightLabel: 'Sốt phô mai · Vuông',
    sizes: {
      '16': 190000,
      '20': 300000,
      '25': 400000,
    },
    tierFees: [0, 30000, 50000, 80000, 100000],
  },
  'COCONUT_COFFEE:whole_cake:ROUND': {
    categoryId: 'COCONUT_COFFEE',
    variant: 'whole_cake',
    shape: 'ROUND',
    heightLabel: 'Ổ tròn',
    sizes: {
      '12': 200000,
      '14': 230000,
      '16': 260000,
      '18': 320000,
      '20': 370000,
    },
    tierFees: [0, 30000, 50000, 80000, 100000, 120000],
  },
  'SALTED_COFFEE:whole_cake:ROUND': {
    categoryId: 'SALTED_COFFEE',
    variant: 'whole_cake',
    shape: 'ROUND',
    heightLabel: 'Ổ tròn',
    sizes: {
      '12': 200000,
      '14': 230000,
      '16': 260000,
      '18': 320000,
      '20': 370000,
    },
    tierFees: [0, 30000, 50000, 80000, 100000, 120000],
  },
  'SALTED_COFFEE:whole_cake:HEART': {
    categoryId: 'SALTED_COFFEE',
    variant: 'whole_cake',
    shape: 'HEART',
    heightLabel: 'Ổ trái tim',
    sizes: {
      '16': 280000,
      '18': 320000,
      '22': 440000,
    },
    tierFees: [0, 30000, 50000],
  },
  'SALTED_COFFEE:whole_cake:SQUARE': {
    categoryId: 'SALTED_COFFEE',
    variant: 'whole_cake',
    shape: 'SQUARE',
    heightLabel: 'Ổ vuông',
    sizes: {
      '16': 300000,
      '20': 410000,
      '25': 670000,
    },
    tierFees: [0, 30000, 50000],
  },
  'CHOCOLATE:standard:ROUND': {
    categoryId: 'CHOCOLATE',
    variant: 'standard',
    shape: 'ROUND',
    heightLabel: 'Ổ tròn',
    sizes: {
      '12': 200000,
      '14': 230000,
      '16': 260000,
      '18': 320000,
      '20': 370000,
    },
    tierFees: [0, 30000, 50000, 80000, 100000, 120000],
  },
  'CHOCOLATE:standard:HEART': {
    categoryId: 'CHOCOLATE',
    variant: 'standard',
    shape: 'HEART',
    heightLabel: 'Ổ trái tim',
    sizes: {
      '16': 280000,
      '18': 320000,
      '22': 440000,
    },
    tierFees: [0, 30000, 50000],
  },
  'CHOCOLATE:standard:SQUARE': {
    categoryId: 'CHOCOLATE',
    variant: 'standard',
    shape: 'SQUARE',
    heightLabel: 'Ổ vuông',
    sizes: {
      '16': 300000,
      '20': 410000,
      '25': 670000,
    },
    tierFees: [0, 30000, 50000],
  },
};

export const DRAWING_CUSTOM_RULES: CustomRuleOption[] = [
  {
    id: 'none',
    group: 'DRAWING',
    label: 'Không vẽ hình',
    description: 'Chỉ trang trí kem/chữ theo cấp độ đã chọn',
    computeFee: () => ({ feeVnd: 0, requiresConsultation: false }),
  },
  {
    id: 'DRAW_SIMPLE',
    group: 'DRAWING',
    label: 'Vẽ nét đơn giản (< 15 phút)',
    description: 'Icon nhỏ, đường nét tối giản',
    computeFee: () => ({ feeVnd: 0, requiresConsultation: false }),
  },
  {
    id: 'DRAW_MED',
    group: 'DRAWING',
    label: 'Vẽ mức trung bình',
    description: 'Size < 16cm: +50.000đ · Từ 16cm: +80.000đ',
    computeFee: (sizeCm) => {
      if (!sizeCm) return { feeVnd: null, requiresConsultation: true, reason: 'Cần xác nhận kích thước bánh cho hạng mục vẽ.' };
      return { feeVnd: sizeCm < 16 ? 50000 : 80000, requiresConsultation: false };
    },
  },
  {
    id: 'DRAW_COMPLEX',
    group: 'DRAWING',
    label: 'Vẽ chi tiết / nhiều màu',
    description: 'Size < 16cm: +100.000đ · Từ 16cm: +150.000đ',
    computeFee: (sizeCm) => {
      if (!sizeCm) return { feeVnd: null, requiresConsultation: true, reason: 'Cần xác nhận kích thước bánh cho hạng mục vẽ phức tạp.' };
      return { feeVnd: sizeCm < 16 ? 100000 : 150000, requiresConsultation: false };
    },
  },
  {
    id: 'PORTRAIT_LINE_1',
    group: 'DRAWING',
    label: 'Vẽ chân dung nét đơn (1 người)',
    description: '+50.000đ · Cần gửi ảnh tham khảo rõ nét',
    computeFee: () => ({ feeVnd: 50000, requiresConsultation: false }),
  },
  {
    id: 'PORTRAIT_COLOR_1',
    group: 'DRAWING',
    label: 'Vẽ chân dung màu (1 người)',
    description: '+80.000đ · Cần gửi ảnh tham khảo',
    computeFee: () => ({ feeVnd: 80000, requiresConsultation: false }),
  },
  {
    id: 'PORTRAIT_COLOR_2',
    group: 'DRAWING',
    label: 'Vẽ chân dung màu (2 người)',
    description: '+120.000đ · Cần gửi ảnh tham khảo',
    computeFee: () => ({ feeVnd: 120000, requiresConsultation: false }),
  },
  {
    id: 'CARTOON_BODY_SIMPLE',
    group: 'DRAWING',
    label: 'Vẽ nhân vật hoạt hình toàn thân (đơn giản)',
    description: '+60.000đ',
    computeFee: () => ({ feeVnd: 60000, requiresConsultation: false }),
  },
  {
    id: 'CARTOON_BODY_DETAILED',
    group: 'DRAWING',
    label: 'Vẽ nhân vật hoạt hình toàn thân (chi tiết)',
    description: '+80.000đ',
    computeFee: () => ({ feeVnd: 80000, requiresConsultation: false }),
  },
  {
    id: 'CARTOON_FACE',
    group: 'DRAWING',
    label: 'Vẽ mặt nhân vật hoạt hình (cần xem mẫu)',
    description: 'Khoảng 30.000đ – 50.000đ tùy mẫu (Cần tư vấn)',
    computeFee: () => ({
      feeVnd: null,
      requiresConsultation: true,
      reason: 'Vẽ mặt nhân vật hoạt hình có biên độ 30.000đ–50.000đ tùy độ chi tiết (CARTOON_FACE) — cần sale xem mẫu để báo giá.',
    }),
  },
];

export const FRUIT_CUSTOM_RULES: CustomRuleOption[] = [
  {
    id: 'none',
    group: 'FRUIT',
    label: 'Không thêm trái cây tươi',
    description: 'Theo mặc định của mẫu bánh',
    computeFee: () => ({ feeVnd: 0, requiresConsultation: false }),
  },
  {
    id: 'FRUIT_SIMPLE',
    group: 'FRUIT',
    label: 'Điểm trái cây đơn giản',
    description: 'Miễn phí điểm nhẹ một vài lát trái cây',
    computeFee: () => ({ feeVnd: 0, requiresConsultation: false }),
  },
  {
    id: 'FRUIT_BORDER',
    group: 'FRUIT',
    label: 'Viền trái cây quanh mặt bánh',
    description: 'Size < 16cm: +30.000đ · 16–19cm: +50.000đ',
    computeFee: (sizeCm) => {
      if (!sizeCm) return { feeVnd: null, requiresConsultation: true, reason: 'Cần sale kiểm tra kích thước cho viền trái cây.' };
      if (sizeCm < 16) return { feeVnd: 30000, requiresConsultation: false };
      if (sizeCm < 20) return { feeVnd: 50000, requiresConsultation: false };
      return {
        feeVnd: null,
        requiresConsultation: true,
        reason: 'Viền trái cây cho bánh từ 20cm trở lên chưa có mức cố định — cần sale báo giá.',
      };
    },
  },
  {
    id: 'FRUIT_HALF',
    group: 'FRUIT',
    label: 'Phủ nửa mặt trái cây tươi',
    description: 'Size < 16cm: +50.000đ · Từ 16cm: +100.000đ',
    computeFee: (sizeCm) => {
      if (!sizeCm) return { feeVnd: null, requiresConsultation: true, reason: 'Cần xác nhận size bánh cho trái cây nửa mặt.' };
      return { feeVnd: sizeCm < 16 ? 50000 : 100000, requiresConsultation: false };
    },
  },
  {
    id: 'FRUIT_FULL',
    group: 'FRUIT',
    label: 'Phủ đầy mặt / Mix nhiều loại trái cây',
    description: '< 16cm: +80.000đ · 16–22cm: +150.000đ · > 22cm: Cần tư vấn',
    computeFee: (sizeCm) => {
      if (!sizeCm) return { feeVnd: null, requiresConsultation: true, reason: 'Cần xác nhận size bánh cho trái cây phủ đầy mặt.' };
      if (sizeCm < 16) return { feeVnd: 80000, requiresConsultation: false };
      if (sizeCm <= 22) return { feeVnd: 150000, requiresConsultation: false };
      return {
        feeVnd: null,
        requiresConsultation: true,
        reason: 'Trái cây full/mix cho size trên 22cm (ISS-003 / FRUIT_FULL_GT25) — cần sale kiểm tra nguyên liệu và báo giá.',
      };
    },
  },
];

export const FLOWER_CUSTOM_RULES: CustomRuleOption[] = [
  {
    id: 'none',
    group: 'FLOWER',
    label: 'Không bắt hoa kem / hoa tươi',
    description: 'Giữ bố cục tối giản',
    computeFee: () => ({ feeVnd: 0, requiresConsultation: false }),
  },
  {
    id: 'FLOWER_SIMPLE',
    group: 'FLOWER',
    label: 'Hoa kem nét đơn giản (< 15 phút)',
    description: 'Điểm vài bông nhỏ nhẹ nhàng',
    computeFee: () => ({ feeVnd: 0, requiresConsultation: false }),
  },
  {
    id: 'FLOWER_LT6',
    group: 'FLOWER',
    label: 'Bắt hoa kem (dưới 6 bông chính)',
    description: '+50.000đ',
    computeFee: () => ({ feeVnd: 50000, requiresConsultation: false }),
  },
  {
    id: 'FLOWER_LT10',
    group: 'FLOWER',
    label: 'Bắt hoa kem (6 – 9 bông chính)',
    description: '+80.000đ',
    computeFee: () => ({ feeVnd: 80000, requiresConsultation: false }),
  },
  {
    id: 'FLOWER_EXACT_10',
    group: 'FLOWER',
    label: 'Bắt hoa kem (đúng 10 bông chính)',
    description: 'Cần sale xác nhận ngưỡng báo giá',
    computeFee: () => ({
      feeVnd: null,
      requiresConsultation: true,
      reason: 'Ngưỡng đúng 10 bông chính (ISS-004) cần sale xác nhận trực tiếp trước khi chốt giá.',
    }),
  },
  {
    id: 'FLOWER_GT10',
    group: 'FLOWER',
    label: 'Bắt hoa kem nhiều (trên 10 bông chính)',
    description: '+150.000đ',
    computeFee: () => ({ feeVnd: 150000, requiresConsultation: false }),
  },
  {
    id: 'FLOWER_COMPLEX',
    group: 'FLOWER',
    label: 'Bắt hoa nổi cầu kỳ / bó hoa phức tạp',
    description: 'Cần sale xem mẫu để báo giá',
    computeFee: () => ({
      feeVnd: null,
      requiresConsultation: true,
      reason: 'Trang trí hoa kem phức tạp (FLOWER_COMPLEX) cần sale kiểm tra kỹ thuật và báo giá.',
    }),
  },
  {
    id: 'REAL_FLOWER',
    group: 'FLOWER',
    label: 'Trang trí hoa tươi thật',
    description: 'Tính theo giá hoa thị trường tại thời điểm đặt',
    computeFee: () => ({
      feeVnd: null,
      requiresConsultation: true,
      reason: 'Hoa tươi thật (REAL_FLOWER) tính theo giá thị trường theo mùa — cần sale tư vấn và xác nhận.',
    }),
  },
];

export const SCULPT_CUSTOM_RULES: CustomRuleOption[] = [
  {
    id: 'none',
    group: 'SCULPT',
    label: 'Không tạo hình nổi 3D',
    description: 'Bề mặt bánh chuẩn',
    computeFee: () => ({ feeVnd: 0, requiresConsultation: false }),
  },
  {
    id: 'SCULPT_HEAD_NO_SPONGE',
    group: 'SCULPT',
    label: 'Tạo hình đầu thú / nhân vật nhỏ (không cốt bông lan)',
    description: '+30.000đ',
    computeFee: () => ({ feeVnd: 30000, requiresConsultation: false }),
  },
  {
    id: 'SCULPT_HEAD_WITH_SPONGE',
    group: 'SCULPT',
    label: 'Tạo hình đầu nổi lớn (có cốt bông lan)',
    description: '+80.000đ',
    computeFee: () => ({ feeVnd: 80000, requiresConsultation: false }),
  },
  {
    id: 'SCULPT_MULTICOLOR',
    group: 'SCULPT',
    label: 'Tạo hình phối nhiều màu kem',
    description: '+100.000đ',
    computeFee: () => ({ feeVnd: 100000, requiresConsultation: false }),
  },
  {
    id: 'SCULPT_FULL_BODY',
    group: 'SCULPT',
    label: 'Tạo hình toàn thân 3D',
    description: '+150.000đ',
    computeFee: () => ({ feeVnd: 150000, requiresConsultation: false }),
  },
  {
    id: 'GOLD_POT_0',
    group: 'SCULPT',
    label: 'Tạo hình hũ vàng (không kèm linh vật)',
    description: '+50.000đ',
    computeFee: () => ({ feeVnd: 50000, requiresConsultation: false }),
  },
  {
    id: 'GOLD_POT_1',
    group: 'SCULPT',
    label: 'Tạo hình hũ vàng + 1 linh vật',
    description: '+80.000đ',
    computeFee: () => ({ feeVnd: 80000, requiresConsultation: false }),
  },
  {
    id: 'GOLD_POT_2',
    group: 'SCULPT',
    label: 'Tạo hình hũ vàng + 2 linh vật',
    description: '+110.000đ',
    computeFee: () => ({ feeVnd: 110000, requiresConsultation: false }),
  },
];

export function computeExtraJamFee(sizeCm: number | null): {
  feeVnd: number | null;
  requiresConsultation: boolean;
  reason?: string;
} {
  if (!sizeCm) {
    return {
      feeVnd: null,
      requiresConsultation: true,
      reason: 'Cần xác định kích thước bánh để tính phí thêm mứt nhân.',
    };
  }
  if (sizeCm < 18) return { feeVnd: 30000, requiresConsultation: false };
  if (sizeCm === 18) {
    return {
      feeVnd: null,
      requiresConsultation: true,
      reason: 'Phụ phí thêm mứt cho size đúng 18cm đang chờ rà soát ngưỡng giá (ISS-002) — sale sẽ xác nhận trong chat.',
    };
  }
  if (sizeCm < 25) return { feeVnd: 50000, requiresConsultation: false };
  return { feeVnd: 100000, requiresConsultation: false };
}

export const SERVING_GUIDES: Record<string, string> = {
  '6': '1 người',
  '8': '1–2 người',
  '9': '1–2 người',
  '10': '2–3 người',
  '12': '2–4 người',
  '14': '4–6 người',
  '16': '6–8 người',
  '18': '8–10 người',
  '20': '10–14 người',
  '22': '14–16 người',
  '24': '16–20 người',
  '25': '18–22 người',
  '30': '25–30 người',
  '35': '35–40 người',
  '15x20': '8–12 người',
  '18x25': '15–18 người',
  '20x30': '20–25 người',
};

export const CAKE_COLOR_TONES = [
  { id: 'white_cream', label: 'Trắng kem nguyên bản', swatch: '#FAF8F5' },
  { id: 'piggy_pink', label: 'Hồng phấn nhẹ', swatch: '#FFE6EC' },
  { id: 'brink_pink', label: 'Hồng dâu nhấn', swatch: '#F0547A' },
  { id: 'sky_blue', label: 'Xanh pastel', swatch: '#DCE8FF' },
  { id: 'imperial_blue', label: 'Xanh navy cổ điển', swatch: '#000F7F' },
  { id: 'butter_yellow', label: 'Vàng bơ nhạt', swatch: '#FFF1C1' },
  { id: 'sage_green', label: 'Xanh lá dịu', swatch: '#DCEAD6' },
  { id: 'chocolate_brown', label: 'Nâu cacao ấm', swatch: '#6B4226' },
];
