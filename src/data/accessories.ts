import { CategoryId, SelectedExtraAccessory } from '../types/cake';

/** Official Cake Crush included accessory kit photograph */
export const CAKE_CRUSH_KIT_IMAGE = '/assets/aistudio/image_8fb4d7ac.png';

export type AccessoryCategoryId = 'candles' | 'plates' | 'hats' | 'glasses' | 'sashes';

export interface AccessoryCategoryMeta {
  id: AccessoryCategoryId;
  label: string;
  shortLabel: string;
  includedGuardNote?: string;
}

export interface IncludedAccessoryItem {
  id: string;
  title: string;
  subtitle: string;
}

export interface ExtraPartyAccessoryOption {
  id: string;
  category: AccessoryCategoryId;
  title: string;
  subtitle: string;
  priceVnd: number;
  iconKey: 'hat' | 'glasses' | 'sash' | 'sparkler' | 'plates' | 'candle';
  imageUrl?: string;
  isDemoPhoto?: boolean;
  isDemoPrice?: boolean;
  previewTint?: 'pink' | 'blue' | 'cream' | 'lime';
}

export const ACCESSORY_CATEGORIES: AccessoryCategoryMeta[] = [
  {
    id: 'candles',
    label: 'Nến',
    shortLabel: 'Nến',
    includedGuardNote:
      'Mỗi bánh tiêu chuẩn đã tặng sẵn 1 bộ nến que hoặc nến số — mục này chỉ tính phí khi bạn muốn mua thêm.',
  },
  {
    id: 'plates',
    label: 'Bộ dĩa & nĩa',
    shortLabel: 'Dĩa & nĩa',
    includedGuardNote:
      'Mỗi bánh tiêu chuẩn đã tặng sẵn dĩa & nĩa giấy theo size — chỉ cần mua thêm nếu tiệc đông khách.',
  },
  {
    id: 'hats',
    label: 'Nón sinh nhật',
    shortLabel: 'Nón',
  },
  {
    id: 'glasses',
    label: 'Kính sinh nhật',
    shortLabel: 'Kính',
  },
  {
    id: 'sashes',
    label: 'Sash sinh nhật',
    shortLabel: 'Sash',
  },
];

export const STANDARD_INCLUDED_ACCESSORIES: IncludedAccessoryItem[] = [
  {
    id: 'forks_plates',
    title: 'Nĩa & dĩa giấy',
    subtitle: 'Chuẩn bị theo kích thước bánh',
  },
  {
    id: 'cake_knife',
    title: 'Dao cắt bánh',
    subtitle: 'Tiện dụng cho buổi tiệc',
  },
  {
    id: 'matches',
    title: 'Hộp diêm',
    subtitle: 'Thiết kế nhỏ gọn đi kèm',
  },
  {
    id: 'candles',
    title: 'Nến que hoặc nến số',
    subtitle: 'Tặng kèm 1 bộ nến que nhiều màu hoặc nến số',
  },
  {
    id: 'greeting_card',
    title: 'Thiệp chúc mừng miễn phí',
    subtitle: 'Thiệp Happy Birthday Cake Crush gửi kèm lời chúc',
  },
];

export const BENTO_INCLUDED_ACCESSORIES: IncludedAccessoryItem[] = [
  {
    id: 'bento_candle',
    title: '1 nến ngắn nhỏ',
    subtitle: 'Vừa xinh với mặt bánh Bento',
  },
  {
    id: 'bento_spoon',
    title: '1 muỗng nhỏ',
    subtitle: 'Đóng gọn cùng hộp bánh tiện mang đi',
  },
];

export const NUMBER_CANDLE_PRICE_VND = 15000;

export const EXTRA_PARTY_ACCESSORIES: ExtraPartyAccessoryOption[] = [
  // 1. NẾN (ngoài nến số bấm chọn 0–9)
  {
    id: 'spiral_candles',
    category: 'candles',
    title: 'Bộ nến xoắn ánh kim (6 cây)',
    subtitle: 'Nến dài thanh mảnh, ánh nhũ sang nhẹ',
    priceVnd: 20000,
    iconKey: 'sparkler',
    isDemoPhoto: true,
    isDemoPrice: true,
    previewTint: 'cream',
  },
  {
    id: 'extra_stick_candles',
    category: 'candles',
    title: 'Vỉ nến que nhiều màu thêm (10 cây)',
    subtitle: 'Mua thêm ngoài bộ nến tặng kèm sẵn',
    priceVnd: 15000,
    iconKey: 'candle',
    imageUrl: CAKE_CRUSH_KIT_IMAGE,
    isDemoPrice: true,
    previewTint: 'pink',
  },
  {
    id: 'happy_birthday_letter_candle',
    category: 'candles',
    title: 'Bộ nến chữ Happy Birthday',
    subtitle: 'Tông pastel nổi bật trên bánh kem trơn',
    priceVnd: 25000,
    iconKey: 'sparkler',
    isDemoPhoto: true,
    isDemoPrice: true,
    previewTint: 'blue',
  },

  // 2. BỘ DĨA & NĨA
  {
    id: 'extra_plates_forks',
    category: 'plates',
    title: 'Bộ dĩa & nĩa giấy thêm (5 bộ)',
    subtitle: 'Mua thêm dự phòng ngoài bộ tặng kèm',
    priceVnd: 15000,
    iconKey: 'plates',
    imageUrl: CAKE_CRUSH_KIT_IMAGE,
    isDemoPrice: true,
    previewTint: 'pink',
  },
  {
    id: 'party_plates_forks_10',
    category: 'plates',
    title: 'Bộ dĩa & nĩa tiệc đông (10 bộ)',
    subtitle: 'Phù hợp buổi tiệc văn phòng hoặc gia đình',
    priceVnd: 25000,
    iconKey: 'plates',
    isDemoPhoto: true,
    isDemoPrice: true,
    previewTint: 'cream',
  },

  // 3. NÓN SINH NHẬT
  {
    id: 'party_hat',
    category: 'hats',
    title: 'Nón chóp pastel chấm bi',
    subtitle: 'Tông hồng kem & xanh navy xinh xắn',
    priceVnd: 20000,
    iconKey: 'hat',
    isDemoPhoto: true,
    isDemoPrice: true,
    previewTint: 'pink',
  },
  {
    id: 'party_hat_crown',
    category: 'hats',
    title: 'Nón vương miện sinh nhật ánh kim',
    subtitle: 'Gọn nhẹ, nổi bật khi chụp ảnh thổi nến',
    priceVnd: 25000,
    iconKey: 'hat',
    isDemoPhoto: true,
    isDemoPrice: true,
    previewTint: 'lime',
  },
  {
    id: 'party_hat_stripe',
    category: 'hats',
    title: 'Nón sinh nhật Happy Birthday sọc',
    subtitle: 'Họa tiết sọc vui tươi kèm cục pom-pom',
    priceVnd: 20000,
    iconKey: 'hat',
    isDemoPhoto: true,
    isDemoPrice: true,
    previewTint: 'blue',
  },

  // 4. KÍNH SINH NHẬT
  {
    id: 'party_glasses',
    category: 'glasses',
    title: 'Kính Happy Birthday chữ nổi',
    subtitle: 'Gọng nhựa nhẹ, phối màu ngọt ngào',
    priceVnd: 25000,
    iconKey: 'glasses',
    isDemoPhoto: true,
    isDemoPrice: true,
    previewTint: 'blue',
  },
  {
    id: 'party_glasses_cake',
    category: 'glasses',
    title: 'Kính tạo hình bánh kem vui nhộn',
    subtitle: 'Phụ kiện chụp hình check-in nổi bật',
    priceVnd: 30000,
    iconKey: 'glasses',
    isDemoPhoto: true,
    isDemoPrice: true,
    previewTint: 'pink',
  },

  // 5. SASH SINH NHẬT
  {
    id: 'party_sash',
    category: 'sashes',
    title: 'Sash lụa Birthday Girl / Boy',
    subtitle: 'Dải băng lụa mềm, chữ ép kim sắc nét',
    priceVnd: 40000,
    iconKey: 'sash',
    isDemoPhoto: true,
    isDemoPrice: true,
    previewTint: 'pink',
  },
  {
    id: 'party_sash_sparkle',
    category: 'sashes',
    title: 'Sash Happy Birthday ánh kim',
    subtitle: 'Nổi bật cho nhân vật chính buổi tiệc tối',
    priceVnd: 45000,
    iconKey: 'sash',
    isDemoPhoto: true,
    isDemoPrice: true,
    previewTint: 'cream',
  },
];

/**
 * Determines whether a cake receives the Bento kit (1 mini candle + 1 spoon)
 * instead of the full standard Cake Crush accessory kit.
 */
export function isBentoAccessoryKit(params: {
  categoryId?: CategoryId | string;
  variantId?: string;
  name?: string;
  format?: string;
}): boolean {
  if (params.categoryId === 'MINI') return true;
  if (params.format === 'mini') return true;
  if (params.variantId === 'bento' || params.variantId === 'mini_9cm') return true;
  if (params.name && params.name.toLowerCase().includes('bento')) return true;
  return false;
}

export function buildSelectedExtraAccessories(
  extraNumberDigits: string[],
  itemQuantities: Record<string, number>
): SelectedExtraAccessory[] {
  const result: SelectedExtraAccessory[] = [];

  if (extraNumberDigits.length > 0) {
    const joined = extraNumberDigits.join('');
    result.push({
      id: `number-candles-${joined}`,
      label: `Nến số thêm (số ${joined})`,
      unitPriceVnd: NUMBER_CANDLE_PRICE_VND,
      qty: extraNumberDigits.length,
      detail: joined,
    });
  }

  for (const opt of EXTRA_PARTY_ACCESSORIES) {
    const q = itemQuantities[opt.id] ?? 0;
    if (q > 0) {
      result.push({
        id: opt.id,
        label: opt.title,
        unitPriceVnd: opt.priceVnd,
        qty: q,
      });
    }
  }

  return result;
}

export function calculateAccessoriesTotalVnd(items?: SelectedExtraAccessory[]): number {
  if (!items || items.length === 0) return 0;
  return items.reduce((sum, item) => sum + item.unitPriceVnd * item.qty, 0);
}
