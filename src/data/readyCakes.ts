import { CAKE_IMAGES } from './catalog';
import { CategoryId } from '../types/cake';

export interface StoreBranch {
  id: string;
  shortName: string;
  address: string;
  area: string;
  hours: string;
  pickupNote: string;
}

export type BranchInventoryStatus = 'in_stock' | 'out_of_stock' | 'unconfirmed';

export interface BranchInventoryRecord {
  status: BranchInventoryStatus;
  /** Present only when status === 'in_stock' */
  quantity?: number;
  /** Actual photo uploaded for this specific branch via Image Studio */
  branchImage?: string;
  /** Optional branch-specific display note */
  branchNote?: string;
  branchVariantLabel?: string;
  branchSize?: string;
  branchFlavor?: string;
  branchUpdatedAt?: string;
}

export type SweetnessLevel = 'it_ngot' | 'ngot_vua' | 'ngot_dam';
export type ServingRangeId = '1' | '2_3' | '4_6' | '7_10' | 'over_10';
export type CakeFormatId = 'banh_o' | 'banh_ly' | 'banh_mieng' | 'set_banh';

export interface ReadyCakeAttributes {
  /** Confirmed flavor tags — never inferred from free text */
  flavors?: string[];
  /** Confirmed sweetness level */
  sweetness?: SweetnessLevel;
  /** Confirmed recommended serving range */
  servingRange?: ServingRangeId;
  /** Confirmed cake type label */
  cakeType?: string;
  /** Confirmed occasions */
  occasions?: string[];
  /** Confirmed cake textures */
  textures?: string[];
  /** Confirmed presentation format */
  format?: CakeFormatId;
  /** Confirmed taste profile notes */
  tasteProfiles?: string[];
}

export interface ReadyCakeItem {
  id: string;
  masterProductId?: string;
  isDailyBranchCake?: boolean;
  categoryId: CategoryId;
  categoryLabel: string;
  name: string;
  size: string;
  flavor: string;
  variantLabel: string;
  description: string;
  priceVnd: number;
  image: string;
  allowQuickWriting: boolean;
  /** Structured attributes sourced from confirmed product data */
  attributes: ReadyCakeAttributes;
  /**
   * Inventory records keyed by branchId.
   * Missing branch key means no inventory data for that branch.
   * Never auto-generated as available.
   */
  inventoryByBranch: Record<string, BranchInventoryRecord>;
}

export const SWEETNESS_LABELS: Record<SweetnessLevel, string> = {
  it_ngot: 'Ít ngọt',
  ngot_vua: 'Ngọt vừa',
  ngot_dam: 'Ngọt đậm',
};

export const SERVING_RANGE_LABELS: Record<ServingRangeId, string> = {
  '1': '1 người',
  '2_3': '2–3 người',
  '4_6': '4–6 người',
  '7_10': '7–10 người',
  over_10: 'Trên 10 người',
};

export const CAKE_FORMAT_LABELS: Record<CakeFormatId, string> = {
  banh_o: 'Bánh ổ',
  banh_ly: 'Bánh ly',
  banh_mieng: 'Bánh miếng',
  set_banh: 'Set bánh',
};

const SWEETNESS_ORDER: SweetnessLevel[] = ['it_ngot', 'ngot_vua', 'ngot_dam'];
const SERVING_ORDER: ServingRangeId[] = ['1', '2_3', '4_6', '7_10', 'over_10'];
const FORMAT_ORDER: CakeFormatId[] = ['banh_o', 'banh_ly', 'banh_mieng', 'set_banh'];

export const STORE_BRANCHES: StoreBranch[] = [
  {
    id: 'tran-quoc-toan',
    shortName: 'Trần Quốc Toản',
    address: '74 Trần Quốc Toản, Đà Nẵng',
    area: 'Hải Châu',
    hours: '08:00 – 21:30',
    pickupNote: 'Nhận bánh nhanh tại quầy hoặc giao nội thành trong 30–45 phút.',
  },
  {
    id: 'nui-thanh',
    shortName: 'Núi Thành',
    address: '389 Núi Thành, Đà Nẵng',
    area: 'Hải Châu',
    hours: '08:00 – 21:30',
    pickupNote: 'Hỗ trợ viết chữ chúc mừng miễn phí trên mặt bánh trong 5–10 phút.',
  },
  {
    id: 'fpt-city',
    shortName: 'Khu Đô Thị FPT',
    address: 'V5 B05.45 Khu Đô Thị FPT, Đà Nẵng',
    area: 'Ngũ Hành Sơn',
    hours: '08:30 – 21:00',
    pickupNote: 'Thuận tiện ghé lấy bánh nhanh cho khu vực FPT City và Nam Đà Nẵng.',
  },
  {
    id: 'nguyen-cong-tru',
    shortName: 'Nguyễn Công Trứ',
    address: '111 Nguyễn Công Trứ, Sơn Trà, Đà Nẵng',
    area: 'Sơn Trà',
    hours: '08:00 – 21:30',
    pickupNote: 'Đầy đủ các dòng bánh lạnh Mousse, Tiramisu và Bento lấy ngay.',
  },
  {
    id: 'ton-duc-thang',
    shortName: 'Tôn Đức Thắng',
    address: '778 Tôn Đức Thắng, Liên Chiểu, Đà Nẵng',
    area: 'Liên Chiểu',
    hours: '08:00 – 21:30',
    pickupNote: 'Hỗ trợ giữ bánh tối đa 2 giờ sau khi tiệm xác nhận cùng bạn.',
  },
];

const inStock = (quantity: number): BranchInventoryRecord => ({
  status: 'in_stock',
  quantity,
});

const outOfStock: BranchInventoryRecord = {
  status: 'out_of_stock',
};

const unconfirmed: BranchInventoryRecord = {
  status: 'unconfirmed',
};

export const READY_CAKES: ReadyCakeItem[] = [
  {
    id: 'ready-fresh-strawberry-16',
    categoryId: 'FRESH_CREAM',
    categoryLabel: 'Bánh kem sữa tươi',
    name: 'Kem Sữa Tươi Dâu (16cm)',
    size: '16',
    flavor: 'Dâu tây tươi · Kem sữa tươi ít ngọt',
    variantLabel: 'Ổ tròn cốt thấp 16cm',
    description:
      'Cốt bánh bông lan mềm mịn, phủ kem sữa tươi nhẹ vị cùng dâu tây tươi cắt lát. Hỗ trợ viết lời chúc trực tiếp tại quầy.',
    priceVnd: 270000,
    image: CAKE_IMAGES.freshCreamHero,
    allowQuickWriting: true,
    attributes: {
      flavors: ['Dâu', 'Trái cây'],
      sweetness: 'it_ngot',
      servingRange: '4_6',
      cakeType: 'Kem sữa tươi',
      occasions: ['Sinh nhật', 'Kỷ niệm', 'Tặng quà'],
      textures: ['Mềm xốp', 'Kem béo'],
      format: 'banh_o',
      tasteProfiles: ['Chua nhẹ', 'Thanh mát'],
    },
    inventoryByBranch: {
      'tran-quoc-toan': inStock(3),
      'nui-thanh': inStock(2),
      'fpt-city': inStock(1),
      'nguyen-cong-tru': inStock(2),
      'ton-duc-thang': inStock(2),
    },
  },
  {
    id: 'ready-fresh-ribbon-14',
    categoryId: 'FRESH_CREAM',
    categoryLabel: 'Bánh kem sữa tươi',
    name: 'Kem Sữa Tươi Pastel (14cm)',
    size: '14',
    flavor: 'Vani sữa tươi · Nhân dâu nhẹ',
    variantLabel: 'Ổ tròn 14cm',
    description:
      'Tông trắng hồng phấn tối giản, lớp kem sữa tươi dịu ngọt kết hợp mứt dâu thơm nhẹ, gọn xinh cho buổi tiệc nhỏ.',
    priceVnd: 240000,
    image: CAKE_IMAGES.freshCreamHero,
    allowQuickWriting: true,
    attributes: {
      flavors: ['Dâu'],
      sweetness: 'ngot_vua',
      servingRange: '2_3',
      cakeType: 'Kem sữa tươi',
      occasions: ['Sinh nhật', 'Tặng quà', 'Kỷ niệm'],
      textures: ['Mềm xốp', 'Kem béo'],
      format: 'banh_o',
      tasteProfiles: ['Béo nhẹ'],
    },
    inventoryByBranch: {
      'tran-quoc-toan': inStock(2),
      'nui-thanh': inStock(1),
      'fpt-city': inStock(2),
      'nguyen-cong-tru': outOfStock,
      'ton-duc-thang': inStock(1),
    },
  },
  {
    id: 'ready-fresh-party-20',
    categoryId: 'FRESH_CREAM',
    categoryLabel: 'Bánh kem sữa tươi',
    name: 'Kem Sữa Tươi Dâu Tiệc Lớn (20cm)',
    size: '20',
    flavor: 'Dâu tây tươi · Kem sữa tươi thanh nhẹ',
    variantLabel: 'Ổ tròn 20cm cho tiệc đông',
    description:
      'Phiên bản kích thước lớn cho những buổi họp mặt đông người, giữ trọn vị kem sữa tươi thanh dịu cùng dâu tươi mọng nước.',
    priceVnd: 420000,
    image: CAKE_IMAGES.freshCreamHero,
    allowQuickWriting: true,
    attributes: {
      flavors: ['Dâu', 'Trái cây'],
      sweetness: 'it_ngot',
      servingRange: 'over_10',
      cakeType: 'Kem sữa tươi',
      occasions: ['Sinh nhật', 'Kỷ niệm', 'Tiệc nhóm'],
      textures: ['Mềm xốp'],
      format: 'banh_o',
      tasteProfiles: ['Thanh mát', 'Chua nhẹ'],
    },
    inventoryByBranch: {
      'tran-quoc-toan': inStock(1),
      'nui-thanh': inStock(1),
      'fpt-city': unconfirmed,
      'nguyen-cong-tru': outOfStock,
      'ton-duc-thang': outOfStock,
    },
  },
  {
    id: 'ready-bento-pink-9',
    categoryId: 'MINI',
    categoryLabel: 'Mini Cake',
    name: 'Mini Bento Nơ Hồng (9cm)',
    size: '9cm Tròn',
    flavor: 'Vani kem sữa tươi',
    variantLabel: 'Hộp Bento 9cm kèm thìa & nến',
    description:
      'Chiếc bánh nhỏ xinh cho 1 người hoặc cặp đôi, đóng hộp gọn gàng sẵn sàng mang theo tặng bất ngờ ngay trong ngày.',
    priceVnd: 110000,
    image: CAKE_IMAGES.bentoMini,
    allowQuickWriting: true,
    attributes: {
      flavors: ['Vani'],
      sweetness: 'ngot_vua',
      servingRange: '1',
      cakeType: 'Mini / Bento',
      occasions: ['Tặng quà', 'Ăn nhẹ', 'Sinh nhật'],
      textures: ['Mềm xốp'],
      format: 'banh_o',
      tasteProfiles: ['Béo nhẹ'],
    },
    inventoryByBranch: {
      'tran-quoc-toan': inStock(5),
      'nui-thanh': inStock(4),
      'fpt-city': inStock(3),
      'nguyen-cong-tru': inStock(4),
      'ton-duc-thang': inStock(3),
    },
  },
  {
    id: 'ready-bento-mica-9',
    categoryId: 'MINI',
    categoryLabel: 'Mini Cake',
    name: 'Mini Mica Tim Dâu (9cm)',
    size: '9cm Tim',
    flavor: 'Dâu tây sữa tươi',
    variantLabel: 'Hộp Mica trong suốt 9cm',
    description:
      'Bánh dáng trái tim 9cm trong hộp mica trong suốt tinh tế, điểm nhấn kem hồng nhạt và dâu tươi cho những lời chúc ngọt ngào.',
    priceVnd: 140000,
    image: CAKE_IMAGES.bentoMini,
    allowQuickWriting: true,
    attributes: {
      flavors: ['Dâu'],
      sweetness: 'it_ngot',
      servingRange: '2_3',
      cakeType: 'Mini / Bento',
      occasions: ['Kỷ niệm', 'Tặng quà'],
      textures: ['Mềm xốp'],
      format: 'banh_o',
      tasteProfiles: ['Chua nhẹ', 'Béo nhẹ'],
    },
    inventoryByBranch: {
      'tran-quoc-toan': inStock(2),
      'nui-thanh': outOfStock,
      'fpt-city': inStock(2),
      'nguyen-cong-tru': inStock(3),
      'ton-duc-thang': inStock(1),
    },
  },
  {
    id: 'ready-mousse-berry-16',
    categoryId: 'MOUSSE',
    categoryLabel: 'Bánh Mousse',
    name: 'Mousse Dâu Tằm (16cm)',
    size: '16',
    flavor: 'Dâu tằm & Phúc bồn tử',
    variantLabel: 'Ổ tròn lạnh 16cm',
    description:
      'Lớp mousse trái cây chua ngọt thanh mát, mượt nhẹ tan ngay trên đầu lưỡi, luôn được giữ lạnh chuẩn vị tại quầy.',
    priceVnd: 320000,
    image: CAKE_IMAGES.mousseBerry,
    allowQuickWriting: true,
    attributes: {
      flavors: ['Dâu', 'Trái cây'],
      sweetness: 'it_ngot',
      servingRange: '4_6',
      cakeType: 'Mousse',
      occasions: ['Sinh nhật', 'Kỷ niệm'],
      textures: ['Mousse mịn'],
      format: 'banh_o',
      tasteProfiles: ['Chua nhẹ', 'Thanh mát'],
    },
    inventoryByBranch: {
      'tran-quoc-toan': inStock(2),
      'nui-thanh': inStock(2),
      'fpt-city': outOfStock,
      'nguyen-cong-tru': inStock(2),
      'ton-duc-thang': inStock(1),
    },
  },
  {
    id: 'ready-mousse-cup-4',
    categoryId: 'MOUSSE',
    categoryLabel: 'Bánh Mousse',
    name: 'Set 4 Ly Mousse Trái Cây',
    size: '4 ly',
    flavor: 'Mix dâu, chanh dây, việt quất, xoài',
    variantLabel: 'Hộp mica 4 ly tròn',
    description:
      'Bốn ly mousse mix đủ vị trái cây tươi mát, gọn nhẹ dễ chia phần cho buổi trà chiều hoặc quà tặng bạn bè.',
    priceVnd: 240000,
    image: CAKE_IMAGES.mousseBerry,
    allowQuickWriting: false,
    attributes: {
      flavors: ['Trái cây', 'Dâu'],
      sweetness: 'it_ngot',
      servingRange: '2_3',
      cakeType: 'Mousse',
      occasions: ['Tặng quà', 'Ăn nhẹ', 'Tiệc nhóm'],
      textures: ['Mousse mịn'],
      format: 'set_banh',
      tasteProfiles: ['Chua nhẹ', 'Thanh mát'],
    },
    inventoryByBranch: {
      'tran-quoc-toan': inStock(4),
      'nui-thanh': inStock(3),
      'fpt-city': inStock(2),
      'nguyen-cong-tru': inStock(3),
      'ton-duc-thang': inStock(2),
    },
  },
  {
    id: 'ready-tiramisu-16',
    categoryId: 'TIRAMISU',
    categoryLabel: 'Bánh Tiramisu',
    name: 'Tiramisu Cổ Điển (16cm)',
    size: '16',
    flavor: 'Mascarpone · Espresso · Cacao',
    variantLabel: 'Ổ tròn lạnh 16cm',
    description:
      'Tiramisu chuẩn vị Ý với mascarpone béo dịu, cốt bánh thấm espresso thơm sâu và lớp cacao phủ mịn màng.',
    priceVnd: 330000,
    image: CAKE_IMAGES.tiramisuClassic,
    allowQuickWriting: true,
    attributes: {
      flavors: ['Cà phê', 'Phô mai'],
      sweetness: 'ngot_vua',
      servingRange: '4_6',
      cakeType: 'Tiramisu',
      occasions: ['Sinh nhật', 'Kỷ niệm'],
      textures: ['Mousse mịn', 'Kem béo'],
      format: 'banh_o',
      tasteProfiles: ['Vị đậm', 'Béo nhẹ'],
    },
    inventoryByBranch: {
      'tran-quoc-toan': inStock(1),
      'nui-thanh': inStock(2),
      'fpt-city': inStock(1),
      'nguyen-cong-tru': inStock(3),
      'ton-duc-thang': outOfStock,
    },
  },
  {
    id: 'ready-tiramisu-cup',
    categoryId: 'TIRAMISU',
    categoryLabel: 'Bánh Tiramisu',
    name: 'Tiramisu Ly Lẻ',
    size: '1 ly',
    flavor: 'Mascarpone · Espresso · Cacao',
    variantLabel: 'Ly lạnh dùng ngay',
    description:
      'Khẩu phần vừa vặn cho một buổi chiều thư giãn, trọn hương cà phê rang và kem mascarpone mềm tan.',
    priceVnd: 65000,
    image: CAKE_IMAGES.tiramisuClassic,
    allowQuickWriting: false,
    attributes: {
      flavors: ['Cà phê', 'Phô mai'],
      sweetness: 'ngot_vua',
      servingRange: '1',
      cakeType: 'Tiramisu',
      occasions: ['Ăn nhẹ'],
      textures: ['Mousse mịn'],
      format: 'banh_ly',
      tasteProfiles: ['Vị đậm', 'Béo nhẹ'],
    },
    inventoryByBranch: {
      'tran-quoc-toan': inStock(6),
      'nui-thanh': inStock(4),
      'fpt-city': inStock(3),
      'nguyen-cong-tru': inStock(5),
      'ton-duc-thang': unconfirmed,
    },
  },
  {
    id: 'ready-bltm-cheese-18',
    categoryId: 'BLTM',
    categoryLabel: 'Bông lan trứng muối',
    name: 'Bông Lan Trứng Muối Sốt Phô Mai (18cm)',
    size: '18',
    flavor: 'Trứng muối · Chà bông · Sốt phô mai',
    variantLabel: 'Ổ tròn 18cm nướng mới',
    description:
      'Nướng mới mỗi sáng với cốt bông lan ẩm mềm, trứng muối dẻo thơm, chà bông tơi và sốt phô mai béo dịu.',
    priceVnd: 240000,
    image: CAKE_IMAGES.bltmSaltedEgg,
    allowQuickWriting: true,
    attributes: {
      flavors: ['Phô mai'],
      sweetness: 'ngot_vua',
      servingRange: '7_10',
      cakeType: 'Bông lan trứng muối',
      occasions: ['Sinh nhật', 'Tiệc nhóm', 'Ăn nhẹ'],
      textures: ['Mềm xốp', 'Kem béo'],
      format: 'banh_o',
      tasteProfiles: ['Mặn ngọt', 'Béo nhẹ'],
    },
    inventoryByBranch: {
      'tran-quoc-toan': inStock(3),
      'nui-thanh': inStock(3),
      'fpt-city': inStock(2),
      'nguyen-cong-tru': inStock(1),
      'ton-duc-thang': inStock(3),
    },
  },
  {
    id: 'ready-salted-coffee-14',
    categoryId: 'SALTED_COFFEE',
    categoryLabel: 'Bánh Cà phê muối',
    name: 'Cà Phê Muối (14cm)',
    size: '14',
    flavor: 'Cà phê muối nguyên bản',
    variantLabel: 'Ổ tròn 14cm',
    description:
      'Hương espresso thơm dịu cân bằng hoàn hảo với lớp kem muối béo nhẹ, ăn cuốn vị mà không gây ngấy.',
    priceVnd: 230000,
    image: CAKE_IMAGES.coffeeSalted,
    allowQuickWriting: true,
    attributes: {
      flavors: ['Cà phê'],
      sweetness: 'ngot_vua',
      servingRange: '2_3',
      cakeType: 'Cà phê',
      occasions: ['Sinh nhật', 'Ăn nhẹ', 'Tặng quà'],
      textures: ['Mềm xốp', 'Kem béo'],
      format: 'banh_o',
      tasteProfiles: ['Vị đậm', 'Béo nhẹ'],
    },
    inventoryByBranch: {
      'tran-quoc-toan': outOfStock,
      'nui-thanh': inStock(2),
      'fpt-city': inStock(1),
      'nguyen-cong-tru': inStock(2),
      'ton-duc-thang': inStock(2),
    },
  },
  {
    id: 'ready-chocolate-cherry-14',
    categoryId: 'CHOCOLATE',
    categoryLabel: 'Bánh Socola',
    name: 'Chocolate Cherry (14cm)',
    size: '14',
    flavor: 'Socola Bỉ · Cherry chua ngọt',
    variantLabel: 'Ổ tròn 14cm',
    description:
      'Lớp kem socola Bỉ mềm mượt đậm vị, điểm xuyết cherry chín mọng cân bằng hương vị tinh tế.',
    priceVnd: 310000,
    image: CAKE_IMAGES.chocolateCherry,
    allowQuickWriting: true,
    attributes: {
      flavors: ['Chocolate', 'Trái cây'],
      sweetness: 'ngot_dam',
      servingRange: '4_6',
      cakeType: 'Socola',
      occasions: ['Sinh nhật', 'Kỷ niệm'],
      textures: ['Mềm xốp', 'Kem béo'],
      format: 'banh_o',
      tasteProfiles: ['Vị đậm', 'Chua nhẹ'],
    },
    inventoryByBranch: {
      'tran-quoc-toan': inStock(2),
      'nui-thanh': inStock(1),
      'fpt-city': outOfStock,
      'nguyen-cong-tru': inStock(1),
      'ton-duc-thang': inStock(1),
    },
  },
  {
    id: 'ready-chocolate-slice',
    categoryId: 'CHOCOLATE',
    categoryLabel: 'Bánh Socola',
    name: 'Chocolate Ganache (Bánh miếng)',
    size: '1 miếng',
    flavor: 'Socola đen Bỉ nguyên chất',
    variantLabel: 'Bánh cắt miếng dùng ngay',
    description:
      'Miếng bánh socola nhiều tầng ẩm mềm phủ ganache bóng mịn, dành riêng cho khoảnh khắc thưởng trà một mình.',
    priceVnd: 75000,
    image: CAKE_IMAGES.chocolateCherry,
    allowQuickWriting: false,
    attributes: {
      flavors: ['Chocolate'],
      sweetness: 'ngot_dam',
      servingRange: '1',
      cakeType: 'Socola',
      occasions: ['Ăn nhẹ'],
      textures: ['Mềm xốp', 'Kem béo'],
      format: 'banh_mieng',
      tasteProfiles: ['Vị đậm'],
    },
    inventoryByBranch: {
      'tran-quoc-toan': inStock(4),
      'nui-thanh': inStock(3),
      'fpt-city': outOfStock,
      'nguyen-cong-tru': inStock(2),
      'ton-duc-thang': inStock(2),
    },
  },
  {
    id: 'ready-burnt-cheese-14',
    categoryId: 'BURNT_CHEESE',
    categoryLabel: 'Burnt Cheesecake',
    name: 'Burnt Cheesecake (14cm)',
    size: '14cm',
    flavor: 'Phô mai nguyên bản nướng xém',
    variantLabel: 'Phiên bản đóng hộp quà 14cm',
    description:
      'Lớp mặt nướng caramel thơm lừng ôm trọn lõi phô mai tan chảy mềm mịn, ít ngọt và tinh giản trong hộp quà trang nhã.',
    priceVnd: 300000,
    image: CAKE_IMAGES.burntCheesecake,
    allowQuickWriting: false,
    attributes: {
      flavors: ['Phô mai'],
      sweetness: 'it_ngot',
      servingRange: '4_6',
      cakeType: 'Cheesecake',
      occasions: ['Tặng quà', 'Kỷ niệm', 'Ăn nhẹ'],
      textures: ['Nướng tan chảy', 'Kem béo'],
      format: 'banh_o',
      tasteProfiles: ['Béo nhẹ', 'Vị đậm'],
    },
    inventoryByBranch: {
      'tran-quoc-toan': inStock(2),
      'nui-thanh': inStock(2),
      'fpt-city': inStock(2),
      'nguyen-cong-tru': inStock(1),
      'ton-duc-thang': outOfStock,
    },
  },
  {
    id: 'ready-matcha-strawberry-14',
    categoryId: 'MATCHA',
    categoryLabel: 'Bánh Matcha',
    name: 'Matcha Dâu Tây (14cm)',
    size: '14',
    flavor: 'Whipping Matcha Nhật · Dâu tây tươi',
    variantLabel: 'Ổ tròn decor chuẩn 14cm',
    description:
      'Trà xanh Uji thanh mát dịu nhẹ kết hợp dâu tây tươi cắt lát, cân bằng hoàn hảo cho tín đồ vị trà ít ngọt.',
    priceVnd: 280000,
    image: CAKE_IMAGES.matchaStrawberry,
    allowQuickWriting: true,
    attributes: {
      flavors: ['Matcha', 'Dâu'],
      sweetness: 'it_ngot',
      servingRange: '4_6',
      cakeType: 'Matcha',
      occasions: ['Sinh nhật', 'Tặng quà'],
      textures: ['Mềm xốp'],
      format: 'banh_o',
      tasteProfiles: ['Thanh mát', 'Vị đậm'],
    },
    inventoryByBranch: {
      'tran-quoc-toan': inStock(2),
      'nui-thanh': inStock(1),
      'fpt-city': inStock(1),
      'nguyen-cong-tru': unconfirmed,
      'ton-duc-thang': inStock(1),
    },
  },
  {
    id: 'ready-red-velvet-18',
    categoryId: 'RED_VELVET',
    categoryLabel: 'Bánh Red Velvet',
    name: 'Red Velvet Kem Phô Mai (18cm)',
    size: '18',
    flavor: 'Cốt đỏ nhung · Cream Cheese béo dịu',
    variantLabel: 'Ổ tròn 18cm phủ kem phô mai',
    description:
      'Cốt bánh đỏ nhung ẩm mềm quyến rũ hòa quyện cùng lớp kem cream cheese mịn béo, nổi bật trên bàn tiệc 7–10 người.',
    priceVnd: 455000,
    image: CAKE_IMAGES.redVelvetBerry,
    allowQuickWriting: true,
    attributes: {
      flavors: ['Phô mai', 'Chocolate'],
      sweetness: 'ngot_vua',
      servingRange: '7_10',
      cakeType: 'Red Velvet',
      occasions: ['Sinh nhật', 'Kỷ niệm', 'Tiệc nhóm'],
      textures: ['Mềm xốp', 'Kem béo'],
      format: 'banh_o',
      tasteProfiles: ['Béo nhẹ'],
    },
    inventoryByBranch: {
      'tran-quoc-toan': inStock(1),
      'nui-thanh': inStock(2),
      'fpt-city': outOfStock,
      'nguyen-cong-tru': inStock(1),
      'ton-duc-thang': outOfStock,
    },
  },
];

export function getBranchById(branchId: string): StoreBranch | undefined {
  return STORE_BRANCHES.find((b) => b.id === branchId);
}

/** Returns exact recorded inventory for a branch without fabricating availability. */
export function getBranchInventory(
  cake: ReadyCakeItem,
  branchId: string
): BranchInventoryRecord | undefined {
  return cake.inventoryByBranch[branchId];
}

export interface CakeBranchAvailabilitySummary {
  /** Branches (among targetBranchIds) with confirmed stock > 0 */
  inStockBranches: Array<{ branch: StoreBranch; quantity: number }>;
  /** Branches (among targetBranchIds) whose inventory awaits store confirmation */
  unconfirmedBranches: StoreBranch[];
  /** Branches (among targetBranchIds) explicitly marked out of stock */
  outOfStockBranches: StoreBranch[];
  /** Whether the product has any displayable inventory status in targetBranchIds */
  isDisplayable: boolean;
}

export function getCakeAvailabilityForBranches(
  cake: ReadyCakeItem,
  targetBranchIds: string[]
): CakeBranchAvailabilitySummary {
  const inStockBranches: Array<{ branch: StoreBranch; quantity: number }> = [];
  const unconfirmedBranches: StoreBranch[] = [];
  const outOfStockBranches: StoreBranch[] = [];

  for (const branchId of targetBranchIds) {
    const branch = getBranchById(branchId);
    if (!branch) continue;

    const record = getBranchInventory(cake, branchId);
    if (!record) continue;

    if (record.status === 'in_stock' && (record.quantity ?? 0) > 0) {
      inStockBranches.push({ branch, quantity: record.quantity ?? 0 });
    } else if (record.status === 'unconfirmed') {
      unconfirmedBranches.push(branch);
    } else if (record.status === 'out_of_stock') {
      outOfStockBranches.push(branch);
    }
  }

  return {
    inStockBranches,
    unconfirmedBranches,
    outOfStockBranches,
    isDisplayable: inStockBranches.length > 0 || unconfirmedBranches.length > 0,
  };
}

export interface ReadyCakeFilterFacets {
  flavors: string[];
  sweetness: Array<{ id: SweetnessLevel; label: string }>;
  servingRanges: Array<{ id: ServingRangeId; label: string }>;
  cakeTypes: string[];
  occasions: string[];
  textures: string[];
  formats: Array<{ id: CakeFormatId; label: string }>;
  tasteProfiles: string[];
  minPriceVnd: number;
  maxPriceVnd: number;
}

/**
 * Dynamically derives every available filter option strictly from confirmed
 * product attribute data so replacing mock data with live inventory requires
 * zero UI changes.
 */
export function buildReadyCakeFilterFacets(items: ReadyCakeItem[]): ReadyCakeFilterFacets {
  const flavorSet = new Set<string>();
  const sweetnessSet = new Set<SweetnessLevel>();
  const servingSet = new Set<ServingRangeId>();
  const cakeTypeSet = new Set<string>();
  const occasionSet = new Set<string>();
  const textureSet = new Set<string>();
  const formatSet = new Set<CakeFormatId>();
  const tasteSet = new Set<string>();

  let minPriceVnd = Number.POSITIVE_INFINITY;
  let maxPriceVnd = 0;

  for (const item of items) {
    if (item.priceVnd < minPriceVnd) minPriceVnd = item.priceVnd;
    if (item.priceVnd > maxPriceVnd) maxPriceVnd = item.priceVnd;

    const attr = item.attributes;
    attr.flavors?.forEach((f) => flavorSet.add(f));
    if (attr.sweetness) sweetnessSet.add(attr.sweetness);
    if (attr.servingRange) servingSet.add(attr.servingRange);
    if (attr.cakeType) cakeTypeSet.add(attr.cakeType);
    attr.occasions?.forEach((o) => occasionSet.add(o));
    attr.textures?.forEach((t) => textureSet.add(t));
    if (attr.format) formatSet.add(attr.format);
    attr.tasteProfiles?.forEach((p) => tasteSet.add(p));
  }

  return {
    flavors: Array.from(flavorSet),
    sweetness: SWEETNESS_ORDER.filter((id) => sweetnessSet.has(id)).map((id) => ({
      id,
      label: SWEETNESS_LABELS[id],
    })),
    servingRanges: SERVING_ORDER.filter((id) => servingSet.has(id)).map((id) => ({
      id,
      label: SERVING_RANGE_LABELS[id],
    })),
    cakeTypes: Array.from(cakeTypeSet),
    occasions: Array.from(occasionSet),
    textures: Array.from(textureSet),
    formats: FORMAT_ORDER.filter((id) => formatSet.has(id)).map((id) => ({
      id,
      label: CAKE_FORMAT_LABELS[id],
    })),
    tasteProfiles: Array.from(tasteSet),
    minPriceVnd: Number.isFinite(minPriceVnd) ? minPriceVnd : 0,
    maxPriceVnd: maxPriceVnd > 0 ? maxPriceVnd : 500000,
  };
}
