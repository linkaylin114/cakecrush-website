import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  ImagePlus,
  Info,
  ShoppingBag,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  CATEGORIES,
  getCategoryById,
  getCategoryBySlug,
  getProductsByCategory,
} from '../data/catalog';
import { CAKE_COLOR_TONES, SERVING_GUIDES } from '../data/masterPricing';
import {
  calculatePricingQuote,
  formatVnd,
  getAvailableSizesForVariant,
} from '../services/pricingAdapter';
import { CakeConfiguration, CategoryId } from '../types/cake';
import { CakeConceptGenerator } from '../components/CakeConceptGenerator';
import { compressReferenceImage, REFERENCE_IMAGE_MAX_INPUT_BYTES } from '../services/referenceImage';
import { EDITORIAL_EASE, WaveDivider } from '../components/EditorialMotion';

// The AI concept generator calls /api/generate-cake-preview, which only exists
// on the Express server (server.ts). Hidden for static hosting (e.g. Cloudflare
// Pages); set to true again once that endpoint is available where you deploy.
const SHOW_AI_CONCEPT_GENERATOR = false;

interface CustomizerPageProps {
  categorySlug?: string;
}

const STUDIO_STEPS = [
  { num: 1 as const, label: '01 · Chọn vị & cỡ' },
  { num: 2 as const, label: '02 · Phong cách' },
  { num: 3 as const, label: '03 · Ngày nhận' },
];

const VISUAL_STYLES = [
  {
    id: 'korean_minimal',
    label: 'Tối giản Hàn Quốc',
    promptHint: 'phong cách bánh kem Hàn Quốc tối giản, mặt kem láng mịn, bố cục thoáng tinh tế',
  },
  {
    id: 'vintage_lambeth',
    label: 'Vintage cổ điển',
    promptHint: 'phong cách Vintage Lambeth với các lớp viền kem bèo nổi thanh lịch và nơ mảnh',
  },
  {
    id: 'cute_playful',
    label: 'Dễ thương / Vẽ hình',
    promptHint: 'phong cách dễ thương trẻ trung, nét vẽ kem mềm mại vui tươi',
  },
  {
    id: 'floral_elegant',
    label: 'Hoa thanh lịch',
    promptHint: 'phong cách điểm hoa tinh tế trang nhã, phối sắc nhẹ nhàng sang trọng',
  },
  {
    id: 'modern_bold',
    label: 'Hiện đại năng động',
    promptHint: 'phong cách hiện đại cá tính, phối màu trẻ trung nổi bật cho bữa tiệc',
  },
];

const STUDIO_TIME_SLOTS = [
  '09:00 – 11:00',
  '11:00 – 13:00',
  '14:00 – 16:00',
  '16:00 – 18:00',
  '18:00 – 20:00',
];

const QUICK_CHANGE_CHIPS_BY_CATEGORY: Partial<Record<CategoryId, string[]>> = {
  FRESH_CREAM: [
    'Thêm nơ ruy băng hồng pastel',
    'Viền kem sò quanh mép trên & dưới',
    'Xếp dâu tây tươi lệch một bên',
    'Phối loang màu trắng – hồng nhẹ',
    'Vẽ hình chibi nhỏ ở giữa bánh',
  ],
  MINI: [
    'Nền kem trắng vẽ trái tim hồng nhỏ',
    'Viền kem mảnh & gắn nơ nhỏ xinh',
    'Phong cách lịch mini ghi ngày kỷ niệm',
    'Tông màu pastel nhẹ, viết chữ nổi bật',
  ],
  MOUSSE: [
    'Điểm thêm dâu tây và việt quất tươi',
    'Đặt bảng chữ socola gọn một góc',
    'Giữ mặt bóng gương tối giản sang trọng',
  ],
  TIRAMISU: [
    'Viền bánh Ladyfinger buộc nơ ruy băng',
    'Rắc cacao mịn kèm bảng chữ chúc mừng',
    'Điểm thêm vài quả dâu tươi ở góc bánh',
  ],
  BLTM: [
    'Thêm trứng muối & chà bông đầy mặt',
    'Tạo hình hoa lát phô mai ở giữa',
    'Cắm topper Happy Birthday gọn gàng',
    'Viền sốt phô mai béo quanh mép bánh',
  ],
  SALTED_COFFEE: [
    'Rắc vụn hạnh nhân & bảng chữ socola',
    'Bắt viền kem muối mềm quanh mép',
    'Điểm thêm nơ mảnh tông nâu – kem',
  ],
  CHOCOLATE: [
    'Điểm quả mọng tươi trên nền ganache',
    'Bảng chữ socola trắng nổi bật',
    'Rắc bột cacao và điểm vụn socola',
  ],
  RED_VELVET: [
    'Rắc vụn nhung đỏ quanh chân bánh',
    'Điểm dâu tươi và viền kem phô mai',
    'Gắn nơ đỏ đô thanh lịch',
  ],
};

function getTodayDateStr(): string {
  return new Date().toISOString().split('T')[0];
}

function getTomorrowDateStr(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}

export function CustomizerPage({ categorySlug }: CustomizerPageProps) {
  const { navigate, addToCart, showToast } = useApp();

  const studioCategories = useMemo(
    () => CATEGORIES.filter((c) => c.customizable),
    []
  );

  const initialCat = categorySlug ? getCategoryBySlug(categorySlug) : undefined;
  const [selectedCategoryId, setSelectedCategoryId] = useState<CategoryId>(
    initialCat && initialCat.customizable ? initialCat.id : 'FRESH_CREAM'
  );
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);

  useEffect(() => {
    if (categorySlug) {
      const cat = getCategoryBySlug(categorySlug);
      if (cat && cat.customizable) {
        setSelectedCategoryId(cat.id);
      }
    }
  }, [categorySlug]);

  const activeCategory = getCategoryById(selectedCategoryId) || studioCategories[0];
  const activeProduct = useMemo(
    () => getProductsByCategory(activeCategory.id)[0],
    [activeCategory.id]
  );

  const [variantId, setVariantId] = useState<string>(activeProduct?.defaultVariantId || '');
  const [size, setSize] = useState<string>('');
  const [flavor, setFlavor] = useState<string>(activeProduct?.flavors?.[0] || '');
  const [colorTone, setColorTone] = useState<string>(CAKE_COLOR_TONES[0].label);
  const [styleId, setStyleId] = useState<string>(VISUAL_STYLES[0].id);
  const [customChanges, setCustomChanges] = useState<string>('');
  const [writingText, setWritingText] = useState<string>('');
  const [desiredDate, setDesiredDate] = useState<string>(getTomorrowDateStr);
  const [desiredTimeSlot, setDesiredTimeSlot] = useState<string>(STUDIO_TIME_SLOTS[2]);
  const [referenceImageUrl, setReferenceImageUrl] = useState<string | undefined>();
  const [referenceImageSource, setReferenceImageSource] = useState<'upload' | 'ai_preview' | undefined>();
  const [qty, setQty] = useState<number>(1);

  useEffect(() => {
    if (!activeProduct) return;
    setVariantId(activeProduct.defaultVariantId);
    setFlavor(activeProduct.flavors?.[0] || '');
    setColorTone(CAKE_COLOR_TONES[0].label);
    setCustomChanges('');
  }, [activeProduct?.id]);

  const selectedVariant = useMemo(() => {
    if (!activeProduct) return undefined;
    return activeProduct.variants.find((v) => v.id === variantId) || activeProduct.variants[0];
  }, [activeProduct, variantId]);

  const availableSizes = useMemo(() => {
    if (!activeProduct || !selectedVariant) return [];
    return getAvailableSizesForVariant(activeProduct.categoryId, selectedVariant);
  }, [activeProduct, selectedVariant]);

  useEffect(() => {
    if (availableSizes.length > 0 && !availableSizes.some((s) => s.size === size)) {
      setSize(availableSizes[0].size);
    }
  }, [availableSizes, size]);

  const selectedStyle = VISUAL_STYLES.find((s) => s.id === styleId) || VISUAL_STYLES[0];
  const isSavoryLine = activeCategory.id === 'BLTM';
  const quickChips = QUICK_CHANGE_CHIPS_BY_CATEGORY[activeCategory.id] || [];
  const isSameDay = desiredDate === getTodayDateStr();
  const activeColorSwatch =
    CAKE_COLOR_TONES.find((t) => t.label === colorTone)?.swatch || '#FFFFFF';

  const conceptPromptDescription = useMemo(() => {
    if (!activeProduct || !selectedVariant) return '';
    const parts = [
      `Bánh ${activeCategory.name} (${selectedVariant.label})`,
      `size ${size || availableSizes[0]?.size || ''}${/^\d+$/.test(size) ? 'cm' : ''}`,
      flavor ? `vị ${flavor}` : '',
      !isSavoryLine && activeProduct.allowColorChoice ? `tông màu ${colorTone}` : '',
      !isSavoryLine
        ? selectedStyle.promptHint
        : 'phong cách bánh bông lan trứng muối hiện đại sạch đẹp, phủ chà bông trứng muối và sốt phô mai',
      customChanges.trim() ? `chi tiết thay đổi riêng: ${customChanges.trim()}` : '',
      writingText.trim() ? `chữ viết trên bánh: "${writingText.trim()}"` : '',
    ].filter(Boolean);
    return parts.join(', ');
  }, [
    activeCategory.name,
    activeProduct,
    selectedVariant,
    size,
    availableSizes,
    flavor,
    isSavoryLine,
    colorTone,
    selectedStyle.promptHint,
    customChanges,
    writingText,
  ]);

  const currentConfig: CakeConfiguration | null = useMemo(() => {
    if (!activeProduct || !selectedVariant) return null;
    const summaryNoteParts = [
      !isSavoryLine ? `Phong cách: ${selectedStyle.label}` : '',
      customChanges.trim() ? `Chi tiết thay đổi: ${customChanges.trim()}` : '',
    ].filter(Boolean);

    return {
      categoryId: activeProduct.categoryId,
      productId: activeProduct.id,
      productName: `${activeProduct.name} (Thiết kế riêng)`,
      variantId: selectedVariant.id,
      variantLabel: selectedVariant.label,
      format: selectedVariant.format,
      shape: selectedVariant.shape,
      size: size || availableSizes[0]?.size || '',
      flavor: flavor || undefined,
      colorTone: activeProduct.allowColorChoice && !isSavoryLine ? colorTone : undefined,
      writingText: writingText.trim() || undefined,
      desiredDate: desiredDate || undefined,
      desiredTimeSlot: desiredTimeSlot || undefined,
      isSameDay,
      note: summaryNoteParts.join(' · ') || 'Mẫu phác họa tại Studio Tự thiết kế Cake Crush.',
      referenceImageUrl,
      referenceImageSource,
      isComplexReference: Boolean(referenceImageUrl || customChanges.trim()),
    };
  }, [
    activeProduct,
    selectedVariant,
    isSavoryLine,
    selectedStyle.label,
    customChanges,
    size,
    availableSizes,
    flavor,
    colorTone,
    writingText,
    desiredDate,
    desiredTimeSlot,
    isSameDay,
    referenceImageUrl,
    referenceImageSource,
  ]);

  const quote = useMemo(() => {
    if (!currentConfig) return null;
    return calculatePricingQuote(currentConfig);
  }, [currentConfig]);

  if (!activeProduct || !selectedVariant || !currentConfig || !quote) {
    return null;
  }

  const handleAppendQuickChip = (chip: string) => {
    setCustomChanges((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return chip;
      if (trimmed.toLowerCase().includes(chip.toLowerCase())) return prev;
      return `${trimmed}, ${chip.toLowerCase()}`;
    });
  };

  const handleUploadReference = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > REFERENCE_IMAGE_MAX_INPUT_BYTES) {
      showToast('Ảnh quá lớn, vui lòng chọn ảnh dưới 15MB.', 'error');
      return;
    }
    try {
      setReferenceImageUrl(await compressReferenceImage(file));
      setReferenceImageSource('upload');
      showToast('Đã đính kèm ảnh mẫu của bạn vào bản thiết kế.', 'success');
    } catch {
      showToast('Không đọc được ảnh này. Vui lòng chọn ảnh JPG, PNG hoặc WebP.', 'error');
    }
  };

  const handleSaveDesign = (goToRequestNow: boolean) => {
    addToCart({
      id: `studio-${activeProduct.categoryId}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      productId: activeProduct.id,
      productSlug: activeProduct.slug,
      title: `${activeProduct.name} (Thiết kế riêng)`,
      image: referenceImageUrl || activeProduct.photos[0],
      qty,
      config: currentConfig,
      quote,
    });
    if (goToRequestNow) {
      navigate('/gui-yeu-cau');
    }
  };

  return (
    <div className="overflow-x-clip -mb-20">
      {/* =====================================================================
          1. STUDIO HERO — Soft Pink Vertical Pinstripes + Floating Cream Banner
         ===================================================================== */}
      <section className="bg-editorial-stripes py-10 sm:py-14 border-b border-brand-pink/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-[2.25rem] bg-white border border-brand-blue/10 p-6 sm:p-9 shadow-sm flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-brand-pink">
                <Wand2 className="w-3.5 h-3.5" />
                <span>Made Just For You · Tự thiết kế bánh</span>
              </p>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-brand-blue tracking-[-0.03em] leading-[1.04]">
                Phác họa chiếc bánh mang dấu ấn của riêng bạn
              </h1>
              <p className="text-sm sm:text-base text-text-muted leading-relaxed">
                Chọn hương vị bạn yêu thích, phối sắc màu dịu mắt và thêm những chi tiết thật riêng. Cake Crush sẽ cùng bạn hoàn thiện chiếc bánh vừa vặn cho khoảnh khắc đặc biệt sắp tới.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate('/banh')}
              className="shrink-0 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-brand-cream border border-brand-blue/15 text-brand-blue text-xs sm:text-sm font-semibold hover:border-brand-pink transition-colors self-start lg:self-auto"
            >
              <span>Xem các mẫu có sẵn</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* =====================================================================
          2. 3-STEP INTERACTIVE STUDIO + STICKY PREVIEW & AI CANVAS
         ===================================================================== */}
      <section className="bg-brand-cream py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT COLUMN: 3 Interactive Animated Steps */}
            <div className="lg:col-span-6 space-y-5">
              {/* Animated 3-Step Switcher */}
              <div
                className="grid grid-cols-3 gap-2 p-1.5 rounded-full bg-white border border-brand-blue/12 shadow-xs"
                role="tablist"
                aria-label="Các bước tự thiết kế bánh"
              >
                {STUDIO_STEPS.map((st) => {
                  const active = activeStep === st.num;
                  const completed = activeStep > st.num;
                  return (
                    <button
                      key={st.num}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveStep(st.num)}
                      className={`relative py-2.5 px-2 sm:px-3 rounded-full text-[11px] sm:text-xs font-bold transition-colors text-center truncate ${
                        active
                          ? 'text-white'
                          : completed
                            ? 'text-brand-blue hover:text-brand-pink'
                            : 'text-text-muted hover:text-brand-blue'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="studio-step-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-full bg-brand-blue"
                        />
                      )}
                      <span className="relative z-10 inline-flex items-center gap-1">
                        {completed && <Check className="w-3 h-3 text-brand-pink shrink-0" />}
                        <span className="truncate">{st.label}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Animated Step Panel */}
              <div className="rounded-[2.25rem] bg-white border border-brand-blue/10 p-6 sm:p-8 shadow-xs overflow-hidden">
                <AnimatePresence mode="wait">
                  {/* STEP 1: Base Cake, Variant, Size & Flavor */}
                  {activeStep === 1 && (
                    <motion.div
                      key="studio-step-1"
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 12 }}
                      transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                      className="space-y-6"
                    >
                      <div>
                        <p className="text-xs font-bold text-brand-pink">Bước 01 / 03</p>
                        <h2 className="text-2xl font-extrabold text-brand-blue mt-0.5">
                          Chọn dòng bánh & hương vị yêu thích
                        </h2>
                        <p className="text-xs text-text-muted mt-1 leading-relaxed">
                          Bắt đầu từ chiếc bánh nền hợp gu của bạn — từ kem sữa tươi thanh nhẹ đến tiramisu hay bánh mini nhỏ xinh.
                        </p>
                      </div>

                      <div className="space-y-2.5">
                        <span className="block text-xs font-bold text-brand-blue">Dòng bánh</span>
                        <div className="flex flex-wrap gap-2">
                          {studioCategories.map((cat) => {
                            const active = cat.id === activeCategory.id;
                            return (
                              <motion.button
                                key={cat.id}
                                type="button"
                                whileTap={{ scale: 0.96 }}
                                onClick={() => {
                                  setSelectedCategoryId(cat.id);
                                  navigate(`/tu-thiet-ke/${cat.slug}`);
                                }}
                                className={`px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-colors ${
                                  active
                                    ? 'bg-brand-blue text-white border-brand-blue shadow-xs'
                                    : 'bg-brand-cream/60 text-brand-blue border-brand-blue/12 hover:border-brand-pink'
                                }`}
                              >
                                {cat.name}
                              </motion.button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label
                            htmlFor="studio-variant"
                            className="block text-xs font-bold text-brand-blue mb-1.5"
                          >
                            Kiểu dáng bánh
                          </label>
                          <select
                            id="studio-variant"
                            value={selectedVariant.id}
                            onChange={(e) => setVariantId(e.target.value)}
                            className="w-full rounded-xl border border-brand-blue/15 bg-white px-3.5 py-2.5 text-sm text-brand-blue focus:border-brand-pink focus:outline-none"
                          >
                            {activeProduct.variants.map((v) => (
                              <option key={v.id} value={v.id}>
                                {v.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor="studio-size"
                            className="block text-xs font-bold text-brand-blue mb-1.5"
                          >
                            Kích thước
                          </label>
                          <select
                            id="studio-size"
                            value={size}
                            onChange={(e) => setSize(e.target.value)}
                            className="w-full rounded-xl border border-brand-blue/15 bg-white px-3.5 py-2.5 text-sm text-brand-blue focus:border-brand-pink focus:outline-none"
                          >
                            {availableSizes.map((s) => {
                              const servings =
                                selectedVariant.fixedSizes?.find((fs) => fs.size === s.size)
                                  ?.servings || SERVING_GUIDES[s.size];
                              return (
                                <option key={s.size} value={s.size}>
                                  {s.label}
                                  {s.basePriceVnd !== null ? ` — ${formatVnd(s.basePriceVnd)}` : ''}
                                  {servings ? ` (${servings})` : ''}
                                </option>
                              );
                            })}
                          </select>
                        </div>
                      </div>

                      {activeProduct.flavors && activeProduct.flavors.length > 0 && (
                        <div className="space-y-2.5">
                          <span className="block text-xs font-bold text-brand-blue">Hương vị</span>
                          <div className="flex flex-wrap gap-2">
                            {activeProduct.flavors.map((fl) => (
                              <motion.button
                                key={fl}
                                type="button"
                                whileTap={{ scale: 0.96 }}
                                onClick={() => setFlavor(fl)}
                                className={`px-3.5 py-2 rounded-full border text-xs font-semibold transition-colors ${
                                  flavor === fl
                                    ? 'border-brand-pink bg-brand-pink-soft text-brand-blue'
                                    : 'border-brand-blue/15 bg-white text-text-body hover:border-brand-blue/40'
                                }`}
                              >
                                {fl}
                              </motion.button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="pt-4 border-t border-border-subtle flex justify-end">
                        <button
                          type="button"
                          onClick={() => setActiveStep(2)}
                          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brand-blue text-white text-sm font-bold hover:bg-brand-pink transition-colors"
                        >
                          <span>Tiếp tục: Chọn phong cách</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {/* STEP 2: Style, Colors, Concrete Changes & Reference Photo */}
                  {activeStep === 2 && (
                    <motion.div
                      key="studio-step-2"
                      initial={{ opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -12 }}
                      transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                      className="space-y-6"
                    >
                      <div>
                        <p className="text-xs font-bold text-brand-pink">Bước 02 / 03</p>
                        <h2 className="text-2xl font-extrabold text-brand-blue mt-0.5">
                          Thổi hồn cho chiếc bánh của bạn
                        </h2>
                        <p className="text-xs text-text-muted mt-1 leading-relaxed">
                          Chọn sắc màu chủ đạo, phong cách trang trí và ghi lại những chi tiết nhỏ để Cake Crush hiểu đúng ý bạn nhất.
                        </p>
                      </div>

                      {!isSavoryLine && (
                        <div className="space-y-2.5">
                          <span className="block text-xs font-bold text-brand-blue">
                            Phong cách thiết kế
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {VISUAL_STYLES.map((st) => {
                              const active = st.id === styleId;
                              return (
                                <motion.button
                                  key={st.id}
                                  type="button"
                                  whileTap={{ scale: 0.96 }}
                                  onClick={() => setStyleId(st.id)}
                                  className={`px-3.5 py-2 rounded-full border text-xs font-semibold transition-colors ${
                                    active
                                      ? 'border-brand-blue bg-brand-blue text-white'
                                      : 'border-brand-blue/15 bg-white text-brand-blue hover:border-brand-pink'
                                  }`}
                                >
                                  {st.label}
                                </motion.button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {activeProduct.allowColorChoice && !isSavoryLine && (
                        <div className="space-y-2.5">
                          <span className="block text-xs font-bold text-brand-blue">
                            Tông màu kem chủ đạo:{' '}
                            <span className="font-normal text-text-muted">{colorTone}</span>
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {CAKE_COLOR_TONES.map((tone) => (
                              <motion.button
                                key={tone.id}
                                type="button"
                                whileTap={{ scale: 0.96 }}
                                onClick={() => setColorTone(tone.label)}
                                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs transition-colors ${
                                  colorTone === tone.label
                                    ? 'border-brand-pink bg-brand-pink-soft text-brand-blue font-bold'
                                    : 'border-brand-blue/15 bg-white text-text-body hover:border-brand-blue/40'
                                }`}
                              >
                                <span
                                  className="w-3.5 h-3.5 rounded-full border border-black/10 shrink-0"
                                  style={{ backgroundColor: tone.swatch }}
                                />
                                <span>{tone.label}</span>
                              </motion.button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="space-y-2.5">
                        <label
                          htmlFor="studio-changes"
                          className="block text-xs font-bold text-brand-blue"
                        >
                          Những chi tiết bạn muốn điểm xuyết thêm
                        </label>
                        <textarea
                          id="studio-changes"
                          rows={3}
                          value={customChanges}
                          onChange={(e) => setCustomChanges(e.target.value)}
                          placeholder={
                            isSavoryLine
                              ? 'VD: Xếp hoa phô mai ở giữa, thêm nhiều trứng muối xung quanh và cắm topper sinh nhật...'
                              : 'VD: Phủ kem hồng phấn nhạt, bắt viền ruy băng mảnh, vẽ chú mèo nhỏ đội mũ sinh nhật...'
                          }
                          className="w-full rounded-2xl border border-brand-blue/15 bg-white px-4 py-3 text-sm text-brand-blue placeholder:text-text-muted focus:border-brand-pink focus:outline-none"
                        />

                        {quickChips.length > 0 && (
                          <div className="space-y-1.5">
                            <span className="block text-[11px] text-text-muted">
                              Một vài gợi ý xinh cho dòng {activeCategory.name}:
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {quickChips.map((chip) => (
                                <motion.button
                                  key={chip}
                                  type="button"
                                  whileTap={{ scale: 0.95 }}
                                  onClick={() => handleAppendQuickChip(chip)}
                                  className="px-3 py-1.5 rounded-full bg-brand-cream border border-brand-blue/12 text-[11px] font-semibold text-brand-blue hover:bg-brand-lime hover:border-brand-blue/25 transition-colors"
                                >
                                  + {chip}
                                </motion.button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {activeProduct.allowWriting && (
                        <div className="space-y-1.5">
                          <label
                            htmlFor="studio-writing"
                            className="block text-xs font-bold text-brand-blue"
                          >
                            Lời chúc viết trên bánh (không bắt buộc)
                          </label>
                          <input
                            id="studio-writing"
                            type="text"
                            maxLength={80}
                            value={writingText}
                            onChange={(e) => setWritingText(e.target.value)}
                            placeholder="VD: Happy Birthday Linh Nhi · 24"
                            className="w-full rounded-xl border border-brand-blue/15 bg-white px-4 py-2.5 text-sm text-brand-blue placeholder:text-text-muted focus:border-brand-pink focus:outline-none"
                          />
                        </div>
                      )}

                      <div className="pt-2 border-t border-border-subtle flex flex-wrap items-center justify-between gap-3">
                        <span className="text-xs text-text-muted">
                          Bạn đã có sẵn hình tham khảo yêu thích?
                        </span>
                        <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-brand-blue/20 text-xs font-bold text-brand-blue hover:border-brand-pink cursor-pointer transition-colors">
                          <ImagePlus className="w-3.5 h-3.5 text-brand-pink" />
                          <span>Chọn ảnh từ máy</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleUploadReference}
                            className="sr-only"
                          />
                        </label>
                      </div>

                      <div className="pt-4 border-t border-border-subtle flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setActiveStep(1)}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold text-brand-blue hover:bg-brand-pink-soft transition-colors"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          <span>Quay lại</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveStep(3)}
                          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brand-blue text-white text-sm font-bold hover:bg-brand-pink transition-colors"
                        >
                          <span>Tiếp tục: Chọn ngày nhận</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {/* STEP 3: Desired Schedule, Qty & Submit */}
                  {activeStep === 3 && (
                    <motion.div
                      key="studio-step-3"
                      initial={{ opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -12 }}
                      transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                      className="space-y-6"
                    >
                      <div>
                        <p className="text-xs font-bold text-brand-pink">Bước 03 / 03</p>
                        <h2 className="text-2xl font-extrabold text-brand-blue mt-0.5">
                          Hẹn ngày nhận & gửi ý tưởng cho tiệm
                        </h2>
                        <p className="text-xs text-text-muted mt-1 leading-relaxed">
                          Chọn thời gian bạn dự kiến nhận bánh. Đội ngũ Cake Crush sẽ xem ý tưởng và trao đổi cùng bạn về chi tiết cũng như mức giá cuối cùng.
                        </p>
                      </div>

                      <div className="rounded-2xl bg-brand-pink-soft/55 border border-brand-pink/20 p-5 space-y-4">
                        <div className="flex items-center gap-2 text-sm font-extrabold text-brand-blue">
                          <CalendarClock className="w-4 h-4 text-brand-pink shrink-0" />
                          <span>Ngày & khung giờ nhận dự kiến</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label
                              htmlFor="studio-date"
                              className="block text-xs font-bold text-brand-blue mb-1"
                            >
                              Ngày nhận bánh
                            </label>
                            <input
                              id="studio-date"
                              type="date"
                              min={getTodayDateStr()}
                              value={desiredDate}
                              onChange={(e) => setDesiredDate(e.target.value)}
                              className="w-full rounded-xl border border-brand-blue/15 bg-white px-3.5 py-2.5 text-sm text-brand-blue focus:border-brand-pink focus:outline-none"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="studio-slot"
                              className="block text-xs font-bold text-brand-blue mb-1"
                            >
                              Khung giờ nhận
                            </label>
                            <select
                              id="studio-slot"
                              value={desiredTimeSlot}
                              onChange={(e) => setDesiredTimeSlot(e.target.value)}
                              className="w-full rounded-xl border border-brand-blue/15 bg-white px-3.5 py-2.5 text-sm text-brand-blue focus:border-brand-pink focus:outline-none"
                            >
                              {STUDIO_TIME_SLOTS.map((slot) => (
                                <option key={slot} value={slot}>
                                  {slot}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                        {isSameDay && (
                          <p className="text-xs text-amber-900 flex items-start gap-2 leading-relaxed">
                            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
                            <span>
                              Bánh thiết kế riêng thường cần chuẩn bị trước 1–2 ngày. Nếu cần gấp trong hôm nay, Cake Crush sẽ kiểm tra lịch bếp và phản hồi sớm cho bạn nhé.
                            </span>
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between rounded-2xl bg-brand-cream px-4 py-3 border border-brand-blue/10">
                        <span className="text-xs font-bold text-brand-blue">Số lượng bánh</span>
                        <div className="inline-flex items-center rounded-full border border-brand-blue/15 bg-white">
                          <button
                            type="button"
                            onClick={() => setQty((q) => Math.max(1, q - 1))}
                            className="px-3.5 py-1 text-sm text-brand-blue hover:bg-brand-pink-soft rounded-l-full"
                            aria-label="Giảm số lượng"
                          >
                            −
                          </button>
                          <span className="px-3 text-xs font-extrabold tabular-nums text-brand-blue">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => setQty((q) => q + 1)}
                            className="px-3.5 py-1 text-sm text-brand-blue hover:bg-brand-pink-soft rounded-r-full"
                            aria-label="Tăng số lượng"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      {quote.consultationReasons.length > 0 && (
                        <div className="rounded-2xl bg-brand-pink-soft/50 border border-brand-pink/25 p-4 text-xs text-brand-blue flex items-start gap-2 leading-relaxed">
                          <AlertTriangle className="w-4 h-4 text-brand-pink shrink-0 mt-0.5" />
                          <span>
                            Ý tưởng cùng hình ảnh tham khảo của bạn sẽ được gửi đến Cake Crush để đội ngũ tư vấn trao đổi chi tiết và báo mức giá phù hợp nhất.
                          </span>
                        </div>
                      )}

                      <div className="flex flex-col sm:flex-row gap-3 pt-1">
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.98 }}
                          onClick={() => handleSaveDesign(true)}
                          className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-brand-blue text-white text-sm font-bold hover:bg-brand-pink transition-colors"
                        >
                          <Sparkles className="w-4 h-4 text-brand-lime" />
                          <span>Gửi ý tưởng đến Cake Crush</span>
                        </motion.button>
                        <button
                          type="button"
                          onClick={() => handleSaveDesign(false)}
                          className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full border border-brand-blue bg-white text-brand-blue text-sm font-bold hover:bg-brand-pink-soft transition-colors"
                        >
                          <ShoppingBag className="w-4 h-4" />
                          <span>Thêm vào giỏ bánh</span>
                        </button>
                      </div>

                      <div className="pt-2 border-t border-border-subtle">
                        <button
                          type="button"
                          onClick={() => setActiveStep(2)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-text-muted hover:text-brand-blue"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          <span>Chỉnh sửa lại phong cách & chi tiết</span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* RIGHT COLUMN: Sticky Live Visual Preview Ticket + AI Concept Canvas */}
            <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-6">
              {/* Live Design Snapshot Ticket */}
              <motion.div
                layout
                className="rounded-[2.25rem] bg-brand-blue text-white p-6 space-y-4 shadow-lg"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-brand-lime">Chiếc bánh bạn đang phác họa</p>
                    <h3 className="text-xl font-extrabold text-white leading-snug">
                      {activeProduct.name} · Size {currentConfig.size}
                      {/^\d+$/.test(currentConfig.size) ? 'cm' : ''}
                    </h3>
                    <p className="text-xs text-white/75">
                      {selectedVariant.label}
                      {currentConfig.flavor ? ` · ${currentConfig.flavor}` : ''}
                    </p>
                  </div>
                  <img
                    src={referenceImageUrl || activeProduct.photos[0]}
                    alt={activeProduct.name}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-2xl object-contain p-1.5 border-2 border-white/25 shrink-0 bg-brand-pink-soft"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/15 text-xs">
                  {!isSavoryLine && (
                    <div>
                      <span className="text-white/60 block">Phong cách</span>
                      <span className="font-bold text-white">{selectedStyle.label}</span>
                    </div>
                  )}
                  {!isSavoryLine && activeProduct.allowColorChoice && (
                    <div>
                      <span className="text-white/60 block">Tông màu</span>
                      <span className="font-bold text-white inline-flex items-center gap-1.5">
                        <span
                          className="w-3 h-3 rounded-full border border-white/40 inline-block"
                          style={{ backgroundColor: activeColorSwatch }}
                        />
                        {colorTone}
                      </span>
                    </div>
                  )}
                  <div>
                    <span className="text-white/60 block">Ngày nhận dự kiến</span>
                    <span className="font-bold text-brand-lime tabular-nums">
                      {desiredDate} · {desiredTimeSlot}
                    </span>
                  </div>
                  <div>
                    <span className="text-white/60 block">Giá dự kiến</span>
                    <span className="font-extrabold text-white tabular-nums">
                      {quote.totalVnd
                        ? formatVnd(quote.totalVnd * qty)
                        : quote.fromPriceVnd
                          ? `Từ ${formatVnd(quote.fromPriceVnd * qty)}`
                          : 'Tư vấn riêng qua chat'}
                    </span>
                  </div>
                </div>

                {referenceImageUrl && (
                  <div className="rounded-2xl bg-white/10 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-brand-lime">
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Đã đính kèm{' '}
                        {referenceImageSource === 'ai_preview' ? 'ảnh phác họa' : 'ảnh tham khảo của bạn'}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setReferenceImageUrl(undefined);
                        setReferenceImageSource(undefined);
                      }}
                      className="text-white/75 hover:text-white underline shrink-0"
                    >
                      Gỡ ảnh
                    </button>
                  </div>
                )}

                {activeStep < 3 && (
                  <div className="pt-2 border-t border-white/15 flex items-center justify-between gap-3">
                    <div className="text-xs">
                      <span className="text-white/65 block">Mức giá dự kiến</span>
                      <span className="font-bold text-brand-lime">
                        {quote.status === 'consultation_required'
                          ? 'Cake Crush báo giá sau khi xem mẫu'
                          : quote.totalVnd
                            ? formatVnd(quote.totalVnd * qty)
                            : quote.fromPriceVnd
                              ? `Từ ${formatVnd(quote.fromPriceVnd * qty)}`
                              : 'Trao đổi trực tiếp cùng tiệm'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveStep(3)}
                      className="px-4 py-2 rounded-full bg-brand-lime text-brand-blue text-xs font-extrabold hover:bg-brand-lime-hover transition-colors shrink-0"
                    >
                      Chọn ngày nhận →
                    </button>
                  </div>
                )}
              </motion.div>

              {/* AI Concept Image Generator (1K / 2K / 4K) */}
              {SHOW_AI_CONCEPT_GENERATOR && (
                <CakeConceptGenerator
                  defaultDescription={conceptPromptDescription}
                  attachedUrl={referenceImageUrl}
                  onAttachImage={(dataUrl) => {
                    setReferenceImageUrl(dataUrl);
                    setReferenceImageSource('ai_preview');
                    showToast('Đã đính kèm ảnh minh họa vào bản thiết kế.', 'success');
                  }}
                />
              )}
            </div>
          </div>
        </div>
      </section>

      <WaveDivider topBgClass="bg-brand-cream" fillColor="#FFE6EC" />
    </div>
  );
}
