import {
  BASE_PRICE_MATRIX,
  classifyDecorationLevel,
  computeExtraJamFee,
  DECORATION_TIER_LABELS,
  DRAWING_CUSTOM_RULES,
  FLOWER_CUSTOM_RULES,
  FRUIT_CUSTOM_RULES,
  PRICE_VERSION,
  SCULPT_CUSTOM_RULES,
  SURFACE_DECOR_ELEMENTS,
} from '../data/masterPricing';
import { PRODUCTS } from '../data/catalog';
import {
  CakeConfiguration,
  CakeShape,
  CategoryId,
  PriceBreakdownLine,
  PricingQuote,
  Product,
  ProductVariantOption,
} from '../types/cake';

export function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN').format(amount) + 'đ';
}

export function parsePrimarySizeCm(size: string): number | null {
  const match = size.match(/\d+/);
  if (!match) return null;
  const num = Number(match[0]);
  return Number.isFinite(num) ? num : null;
}

export function getMatrixKey(categoryId: CategoryId, matrixVariant: string, shape: CakeShape): string {
  return `${categoryId}:${matrixVariant}:${shape}`;
}

export function getAvailableSizesForVariant(
  categoryId: CategoryId,
  variant: ProductVariantOption
): Array<{ size: string; label: string; basePriceVnd: number | null; isFromPrice?: boolean }> {
  if (variant.fixedSizes && variant.fixedSizes.length > 0) {
    return variant.fixedSizes.map((s) => ({
      size: s.size,
      label: s.label,
      basePriceVnd: s.priceVnd,
      isFromPrice: s.isFromPrice,
    }));
  }

  if (variant.matrixVariant && variant.shape) {
    const entry = BASE_PRICE_MATRIX[getMatrixKey(categoryId, variant.matrixVariant, variant.shape)];
    if (entry) {
      return Object.entries(entry.sizes).map(([size, basePriceVnd]) => ({
        size,
        label: size.includes('x') ? `${size}cm` : `${size}cm`,
        basePriceVnd,
      }));
    }
  }

  return [];
}

export function getVariantSizes(
  product: Pick<Product, 'categoryId'>,
  variant: ProductVariantOption
): Array<{ size: string; label: string; priceVnd: number; isFromPrice?: boolean }> {
  return getAvailableSizesForVariant(product.categoryId, variant).map((s) => ({
    size: s.size,
    label: s.label,
    priceVnd: s.basePriceVnd ?? 0,
    isFromPrice: s.isFromPrice,
  }));
}

/**
 * Master price for the variant + size a branch stocks. Used when the inventory
 * item has no branch price of its own (Branch Staff cannot set one).
 * `size` may be the stored size value or its display label.
 */
export function getMasterSizePriceVnd(
  product: Pick<Product, 'categoryId' | 'variants'>,
  selection: { variantId?: string; variantLabel?: string; size?: string }
): number | null {
  const variant =
    product.variants.find((v) => v.id === selection.variantId) ||
    product.variants.find((v) => v.label === selection.variantLabel);
  if (!variant || !selection.size) return null;
  const match = getVariantSizes(product, variant).find(
    (s) => s.label === selection.size || s.size === selection.size
  );
  return match && match.priceVnd > 0 ? match.priceVnd : null;
}

export function getAvailableDecorTiers(
  categoryId: CategoryId,
  variant: ProductVariantOption
): Array<{ feeVnd: number; label: string }> {
  if (!variant.matrixVariant || !variant.shape) return [];
  const entry = BASE_PRICE_MATRIX[getMatrixKey(categoryId, variant.matrixVariant, variant.shape)];
  if (!entry) return [];
  return entry.tierFees.map((feeVnd) => ({
    feeVnd,
    label: DECORATION_TIER_LABELS[feeVnd] || `Cấp trang trí (+${formatVnd(feeVnd)})`,
  }));
}

export function getProductStartingQuote(product: Product): PricingQuote {
  let minPrice: number | null = null;
  let hasFromOnly = false;

  for (const variant of product.variants) {
    const sizes = getAvailableSizesForVariant(product.categoryId, variant);
    for (const s of sizes) {
      if (s.basePriceVnd !== null) {
        if (minPrice === null || s.basePriceVnd < minPrice) {
          minPrice = s.basePriceVnd;
          hasFromOnly = Boolean(s.isFromPrice);
        }
      }
    }
  }

  if (minPrice === null) {
    return {
      status: 'consultation_required',
      breakdown: [],
      warnings: [],
      consultationReasons: ['Cấu hình sản phẩm cần tư vấn trực tiếp với sale.'],
      priceVersion: PRICE_VERSION,
    };
  }

  return {
    status: 'from_price',
    fromPriceVnd: minPrice,
    breakdown: [
      {
        label: hasFromOnly ? 'Giá khởi điểm tham khảo' : 'Giá nền khởi điểm',
        amountVnd: minPrice,
      },
    ],
    warnings: [],
    consultationReasons: [],
    priceVersion: PRICE_VERSION,
  };
}

/**
 * Replaceable PricingAdapter (Spec §7.2 & §9).
 * Automatically derives the decoration level & surcharge from concrete chosen decoration items
 * and Master Pricing Custom_Rules while preserving all Data_Issues anomalies.
 */
export function calculatePricingQuote(config: CakeConfiguration): PricingQuote {
  const breakdown: PriceBreakdownLine[] = [];
  const warnings: string[] = [];
  const consultationReasons: string[] = [];

  const product =
    PRODUCTS.find((p) => p.id === config.productId) ||
    PRODUCTS.find((p) => p.categoryId === config.categoryId);

  const variant =
    product?.variants.find((v) => v.id === config.variantId) || product?.variants[0];

  if (!product || !variant) {
    return {
      status: 'consultation_required',
      breakdown: [],
      warnings: [],
      consultationReasons: ['Chưa tìm thấy bảng giá nền cho cấu hình này — cần sale báo giá.'],
      priceVersion: PRICE_VERSION,
    };
  }

  let basePriceVnd: number | null = null;
  let isFromPrice = false;
  let matrixEntry: (typeof BASE_PRICE_MATRIX)[string] | undefined;

  if (variant.fixedSizes && variant.fixedSizes.length > 0) {
    const sizeMatch = variant.fixedSizes.find((s) => s.size === config.size);
    if (sizeMatch) {
      basePriceVnd = sizeMatch.priceVnd;
      isFromPrice = Boolean(sizeMatch.isFromPrice);
    }
  } else if (variant.matrixVariant && variant.shape) {
    matrixEntry = BASE_PRICE_MATRIX[getMatrixKey(config.categoryId, variant.matrixVariant, variant.shape)];
    if (matrixEntry && config.size in matrixEntry.sizes) {
      basePriceVnd = matrixEntry.sizes[config.size];
    }
  }

  if (basePriceVnd === null) {
    consultationReasons.push('Kích thước hoặc quy cách này chưa có giá cố định trên web — cần sale xác nhận.');
  } else {
    breakdown.push({
      label: `Giá nền (${variant.label} · ${config.size}${/^\d+$/.test(config.size) ? 'cm' : ''})`,
      amountVnd: basePriceVnd,
    });
  }

  const sizeCm = parsePrimarySizeCm(config.size);

  // Track total decoration surcharges & item count from concrete user selections
  let totalDecorFeeVnd = 0;
  let decorItemCount = 0;
  let decorRequiresConsultation = false;

  // 1. Concrete surface decoration elements (viền kem, nơ ruy băng, loang màu, topper, macaron, vintage...)
  const selectedSurfaceElements = (config.decorElementIds || [])
    .map((id) => SURFACE_DECOR_ELEMENTS.find((el) => el.id === id))
    .filter((el): el is NonNullable<typeof el> => Boolean(el));

  for (const el of selectedSurfaceElements) {
    decorItemCount += 1;
    totalDecorFeeVnd += el.feeVnd;
    breakdown.push({
      label: el.label,
      amountVnd: el.feeVnd,
    });
    if (el.leadTimeWarning && !warnings.includes(el.leadTimeWarning)) {
      warnings.push(el.leadTimeWarning);
    }
  }

  // Legacy support if an older config explicitly supplied decorTierFeeVnd without decorElementIds
  if (selectedSurfaceElements.length === 0 && (config.decorTierFeeVnd ?? 0) > 0) {
    const legacyFee = config.decorTierFeeVnd ?? 0;
    decorItemCount += 1;
    totalDecorFeeVnd += legacyFee;
    breakdown.push({
      label: config.decorTierLabel || DECORATION_TIER_LABELS[legacyFee] || 'Phụ phí trang trí',
      amountVnd: legacyFee,
    });
  }

  // 2. Extra Jam rule (T16 / ISS-002)
  if (config.extraJam) {
    const jamResult = computeExtraJamFee(sizeCm);
    if (jamResult.requiresConsultation || jamResult.feeVnd === null) {
      consultationReasons.push(jamResult.reason || 'Cần sale xác nhận phụ phí thêm mứt.');
      breakdown.push({ label: 'Thêm nhân mứt', amountVnd: null, note: 'Cần tư vấn' });
    } else {
      breakdown.push({ label: 'Thêm nhân mứt', amountVnd: jamResult.feeVnd });
    }
  }

  // 3. Concrete Custom Rules (Drawing, Fruit, Flower, Sculpt)
  if (config.drawingOptionId && config.drawingOptionId !== 'none') {
    const rule = DRAWING_CUSTOM_RULES.find((r) => r.id === config.drawingOptionId);
    if (rule) {
      decorItemCount += 1;
      const res = rule.computeFee(sizeCm);
      if (res.requiresConsultation || res.feeVnd === null) {
        decorRequiresConsultation = true;
        consultationReasons.push(res.reason || `Hạng mục "${rule.label}" cần sale xem mẫu để báo giá.`);
        breakdown.push({ label: rule.label, amountVnd: null, note: 'Cần tư vấn' });
      } else {
        totalDecorFeeVnd += res.feeVnd;
        if (res.feeVnd > 0) {
          breakdown.push({ label: rule.label, amountVnd: res.feeVnd });
        }
      }
    }
  }

  if (config.fruitOptionId && config.fruitOptionId !== 'none') {
    const rule = FRUIT_CUSTOM_RULES.find((r) => r.id === config.fruitOptionId);
    if (rule) {
      decorItemCount += 1;
      const res = rule.computeFee(sizeCm);
      if (res.requiresConsultation || res.feeVnd === null) {
        decorRequiresConsultation = true;
        consultationReasons.push(res.reason || `Hạng mục "${rule.label}" cần sale báo giá.`);
        breakdown.push({ label: rule.label, amountVnd: null, note: 'Cần tư vấn' });
      } else {
        totalDecorFeeVnd += res.feeVnd;
        if (res.feeVnd > 0) {
          breakdown.push({ label: rule.label, amountVnd: res.feeVnd });
        }
      }
    }
  }

  if (config.flowerOptionId && config.flowerOptionId !== 'none') {
    const rule = FLOWER_CUSTOM_RULES.find((r) => r.id === config.flowerOptionId);
    if (rule) {
      decorItemCount += 1;
      const res = rule.computeFee(sizeCm);
      if (res.requiresConsultation || res.feeVnd === null) {
        decorRequiresConsultation = true;
        consultationReasons.push(res.reason || `Hạng mục "${rule.label}" cần sale báo giá.`);
        breakdown.push({ label: rule.label, amountVnd: null, note: 'Cần tư vấn' });
      } else {
        totalDecorFeeVnd += res.feeVnd;
        if (res.feeVnd > 0) {
          breakdown.push({ label: rule.label, amountVnd: res.feeVnd });
        }
      }
    }
  }

  if (config.sculptOptionId && config.sculptOptionId !== 'none') {
    const rule = SCULPT_CUSTOM_RULES.find((r) => r.id === config.sculptOptionId);
    if (rule) {
      decorItemCount += 1;
      const res = rule.computeFee(sizeCm);
      if (res.requiresConsultation || res.feeVnd === null) {
        decorRequiresConsultation = true;
        consultationReasons.push(res.reason || `Hạng mục "${rule.label}" cần sale báo giá.`);
        breakdown.push({ label: rule.label, amountVnd: null, note: 'Cần tư vấn' });
      } else {
        totalDecorFeeVnd += res.feeVnd;
        if (res.feeVnd > 0) {
          breakdown.push({ label: rule.label, amountVnd: res.feeVnd });
        }
      }
    }
  }

  // Known Master Pricing Data anomalies (ISS-M0002..M0017: 30cm/35cm low cake with decor > 0)
  if (matrixEntry?.anomalies && matrixEntry.anomalies[config.size] && totalDecorFeeVnd > 0) {
    decorRequiresConsultation = true;
    consultationReasons.push(matrixEntry.anomalies[config.size]);
  }

  // Matrix decoration cap check for lines with limited max decor tier (e.g., Heart/Square Salted Coffee max +50k)
  if (matrixEntry && matrixEntry.tierFees.length > 0 && product.decorPolicy !== 'full_custom') {
    const maxTierFee = Math.max(...matrixEntry.tierFees);
    if (totalDecorFeeVnd > maxTierFee) {
      decorRequiresConsultation = true;
      consultationReasons.push(
        `Tổng hạng mục trang trí (+${formatVnd(totalDecorFeeVnd)}) vượt ngưỡng tiêu chuẩn (+${formatVnd(maxTierFee)}) của phiên bản ${variant.label} — sale sẽ kiểm tra khả năng thực hiện và báo giá.`
      );
    }
  }

  // Complex reference photo attached -> triggers consultation
  if (config.isComplexReference) {
    decorRequiresConsultation = true;
    consultationReasons.push(
      'Bạn có yêu cầu làm theo ảnh tham khảo có chi tiết riêng — website không tự định giá bằng AI, sale sẽ xem ảnh và báo giá chính xác qua chat.'
    );
  }

  // Multi-item overlap review hint (replaces confusing manual tier + custom rule overlap)
  if (selectedSurfaceElements.length >= 2 && totalDecorFeeVnd >= 100000) {
    warnings.push(
      'Bạn chọn khá nhiều hạng mục trang trí kết hợp — sale sẽ rà soát tổng thể bố cục để tối ưu chi phí phù hợp nhất khi trao đổi qua chat.'
    );
  }

  if (config.isSameDay && (totalDecorFeeVnd > 30000 || decorItemCount > 2)) {
    warnings.push(
      'Đơn gấp trong ngày chỉ áp dụng mẫu đơn giản (tối đa 2 chi tiết nhỏ). Sale sẽ kiểm tra lịch bếp khi trao đổi.'
    );
  }

  if (config.categoryId === 'MINI' && config.note?.toLowerCase().includes('bột giấy')) {
    warnings.push('Trang trí bột giấy Nhật cho Mini Cake cần đặt trước 2–3 ngày.');
  }

  // 4. Optional Extra Party Accessories (number candles, hat, glasses, sash, etc.)
  if (config.extraAccessories && config.extraAccessories.length > 0) {
    for (const acc of config.extraAccessories) {
      if (acc.qty <= 0) continue;
      breakdown.push({
        label: acc.qty > 1 && !acc.detail ? `${acc.label} × ${acc.qty}` : acc.label,
        amountVnd: acc.unitPriceVnd * acc.qty,
      });
    }
  }

  const derivedDecorLevel = {
    levelName: classifyDecorationLevel(totalDecorFeeVnd, decorRequiresConsultation),
    feeVnd: decorRequiresConsultation ? null : totalDecorFeeVnd,
    itemCount: decorItemCount,
  };

  if (consultationReasons.length > 0) {
    const partialSum = breakdown.reduce((acc, item) => acc + (item.amountVnd ?? 0), 0);
    return {
      status: 'consultation_required',
      fromPriceVnd: partialSum > 0 ? partialSum : undefined,
      breakdown,
      warnings,
      consultationReasons,
      derivedDecorLevel,
      priceVersion: PRICE_VERSION,
    };
  }

  const totalVnd = breakdown.reduce((acc, item) => acc + (item.amountVnd ?? 0), 0);

  if (isFromPrice) {
    return {
      status: 'from_price',
      fromPriceVnd: totalVnd,
      breakdown,
      warnings,
      consultationReasons: [],
      derivedDecorLevel,
      priceVersion: PRICE_VERSION,
    };
  }

  return {
    status: 'priced',
    totalVnd,
    breakdown,
    warnings,
    consultationReasons: [],
    derivedDecorLevel,
    priceVersion: PRICE_VERSION,
  };
}
