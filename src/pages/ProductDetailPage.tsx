import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronRight,
  ImagePlus,
  Info,
  Sparkles,
  X,
  ZoomIn,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getCategoryById, getProductBySlug } from '../data/catalog';
import {
  CAKE_COLOR_TONES,
  DRAWING_CUSTOM_RULES,
  FLOWER_CUSTOM_RULES,
  FRUIT_CUSTOM_RULES,
  getSurfaceDecorElementsForCategory,
  SCULPT_CUSTOM_RULES,
  SERVING_GUIDES,
} from '../data/masterPricing';
import {
  calculatePricingQuote,
  formatVnd,
  getAvailableSizesForVariant,
} from '../services/pricingAdapter';
import { CakeConfiguration } from '../types/cake';
import { CakeCutoutStage, getCakeStageMeta } from '../components/CakeCutoutStage';
import {
  EDITORIAL_EASE,
  ScallopLip,
  WaveDivider,
} from '../components/EditorialMotion';
import { CakeAccessoriesSection } from '../components/CakeAccessoriesSection';
import { CakeConfigAccordion } from '../components/CakeConfigAccordion';
import {
  CakePriceSummaryCard,
  MobileStickyPriceBar,
} from '../components/CakePriceSummaryCard';
import { buildSelectedExtraAccessories, isBentoAccessoryKit } from '../data/accessories';
import { compressReferenceImage, REFERENCE_IMAGE_MAX_INPUT_BYTES } from '../services/referenceImage';

interface ProductDetailPageProps {
  slug: string;
}

type ConfigSectionKey = 'variant' | 'size' | 'flavor' | 'decor' | 'extras';

const ORDER_TIME_SLOTS = [
  '09:00 – 11:00',
  '11:00 – 13:00',
  '14:00 – 16:00',
  '16:00 – 18:00',
  '18:00 – 20:00',
];

function getTodayDateStr(): string {
  return new Date().toISOString().split('T')[0];
}

function getTomorrowDateStr(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}

function formatDateShortVi(isoDate: string): string {
  if (!isoDate) return '';
  if (isoDate === getTodayDateStr()) return 'Hôm nay';
  if (isoDate === getTomorrowDateStr()) return 'Ngày mai';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}`;
}

export function ProductDetailPage({ slug }: ProductDetailPageProps) {
  const { navigate, addToCart, showToast, publishedProducts } = useApp();
  const product =
    publishedProducts.find((p) => p.slug === slug) || getProductBySlug(slug);

  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [notesExpanded, setNotesExpanded] = useState(false);

  // Configuration state (preserved across accordion collapse/expand)
  const [variantId, setVariantId] = useState(product?.defaultVariantId || '');
  const [size, setSize] = useState('');
  const [flavor, setFlavor] = useState(product?.flavors?.[0] || '');
  const [colorTone, setColorTone] = useState(CAKE_COLOR_TONES[0].label);
  const [decorElementIds, setDecorElementIds] = useState<string[]>([]);
  const [drawingOptionId, setDrawingOptionId] = useState<string>('none');
  const [fruitOptionId, setFruitOptionId] = useState<string>('none');
  const [flowerOptionId, setFlowerOptionId] = useState<string>('none');
  const [sculptOptionId, setSculptOptionId] = useState<string>('none');
  const [extraJam, setExtraJam] = useState(false);
  const [writingText, setWritingText] = useState('');
  const [desiredDate, setDesiredDate] = useState<string>(getTomorrowDateStr);
  const [desiredTimeSlot, setDesiredTimeSlot] = useState<string>(ORDER_TIME_SLOTS[2]);
  const [note, setNote] = useState('');
  const [referenceImageUrl, setReferenceImageUrl] = useState<string | undefined>();
  const [isComplexReference, setIsComplexReference] = useState(false);
  const [qty, setQty] = useState(1);

  // Accessories state
  const [includedCandleChoice, setIncludedCandleChoice] = useState<'stick' | 'number'>('stick');
  const [includedCandleNumbers, setIncludedCandleNumbers] = useState('');
  const [greetingCardMessage, setGreetingCardMessage] = useState('');
  const [extraNumberDigits, setExtraNumberDigits] = useState<string[]>([]);
  const [extraItemQuantities, setExtraItemQuantities] = useState<Record<string, number>>({});

  // Accordion open state: start with first relevant step open
  const [openSection, setOpenSection] = useState<ConfigSectionKey | null>(() =>
    product && product.variants.length > 1 ? 'variant' : 'size'
  );

  useEffect(() => {
    if (!product) return;
    setActivePhotoIndex(0);
    setNotesExpanded(false);
    setVariantId(product.defaultVariantId);
    setFlavor(product.flavors?.[0] || '');
    setColorTone(CAKE_COLOR_TONES[0].label);
    setDecorElementIds([]);
    setDrawingOptionId('none');
    setFruitOptionId('none');
    setFlowerOptionId('none');
    setSculptOptionId('none');
    setExtraJam(false);
    setWritingText('');
    setDesiredDate(getTomorrowDateStr());
    setDesiredTimeSlot(ORDER_TIME_SLOTS[2]);
    setNote('');
    setReferenceImageUrl(undefined);
    setIsComplexReference(false);
    setQty(1);
    setIncludedCandleChoice('stick');
    setIncludedCandleNumbers('');
    setGreetingCardMessage('');
    setExtraNumberDigits([]);
    setExtraItemQuantities({});
    setOpenSection(product.variants.length > 1 ? 'variant' : 'size');
  }, [product?.id]);

  const selectedVariant = useMemo(() => {
    if (!product) return undefined;
    return product.variants.find((v) => v.id === variantId) || product.variants[0];
  }, [product, variantId]);

  const availableSizes = useMemo(() => {
    if (!product || !selectedVariant) return [];
    return getAvailableSizesForVariant(product.categoryId, selectedVariant);
  }, [product, selectedVariant]);

  const availableSurfaceElements = useMemo(() => {
    if (!product || !selectedVariant) return [];
    return getSurfaceDecorElementsForCategory(product.categoryId, selectedVariant.format);
  }, [product, selectedVariant]);

  useEffect(() => {
    const validIds = new Set(availableSurfaceElements.map((el) => el.id));
    setDecorElementIds((prev) => {
      const next = prev.filter((id) => validIds.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [availableSurfaceElements]);

  useEffect(() => {
    if (availableSizes.length > 0 && !availableSizes.some((s) => s.size === size)) {
      setSize(availableSizes[0].size);
    }
  }, [availableSizes, size]);

  const toggleDecorElement = (id: string) => {
    setDecorElementIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleChangeExtraItemQuantity = (itemId: string, nextQty: number) => {
    setExtraItemQuantities((prev) => {
      if (nextQty <= 0) {
        const next = { ...prev };
        delete next[itemId];
        return next;
      }
      return { ...prev, [itemId]: nextQty };
    });
  };

  const isBentoKit = useMemo(
    () =>
      isBentoAccessoryKit({
        categoryId: product?.categoryId,
        variantId: selectedVariant?.id,
        name: product?.name,
        format: selectedVariant?.format,
      }),
    [product?.categoryId, product?.name, selectedVariant?.format, selectedVariant?.id]
  );

  const selectedExtraAccessories = useMemo(
    () => buildSelectedExtraAccessories(extraNumberDigits, extraItemQuantities),
    [extraNumberDigits, extraItemQuantities]
  );

  const category = product ? getCategoryById(product.categoryId) : undefined;
  const allowFullCustomRules = product?.decorPolicy === 'full_custom';
  const isSameDay = desiredDate === getTodayDateStr();

  const hasDecorSection =
    availableSurfaceElements.length > 0 ||
    allowFullCustomRules ||
    Boolean(product?.allowColorChoice) ||
    Boolean(product?.allowExtraJam);

  const currentConfig: CakeConfiguration | null = useMemo(() => {
    if (!product || !selectedVariant) return null;
    return {
      categoryId: product.categoryId,
      productId: product.id,
      productName: product.name,
      variantId: selectedVariant.id,
      variantLabel: selectedVariant.label,
      format: selectedVariant.format,
      shape: selectedVariant.shape,
      size: size || availableSizes[0]?.size || '',
      flavor: flavor || undefined,
      colorTone: product.allowColorChoice ? colorTone : undefined,
      decorElementIds: availableSurfaceElements.length > 0 ? decorElementIds : undefined,
      drawingOptionId: allowFullCustomRules ? drawingOptionId : undefined,
      fruitOptionId: allowFullCustomRules ? fruitOptionId : undefined,
      flowerOptionId: allowFullCustomRules ? flowerOptionId : undefined,
      sculptOptionId: allowFullCustomRules ? sculptOptionId : undefined,
      extraJam: product.allowExtraJam ? extraJam : undefined,
      writingText: writingText.trim() || undefined,
      desiredDate: desiredDate || undefined,
      desiredTimeSlot: desiredTimeSlot || undefined,
      isSameDay,
      note: note.trim() || undefined,
      referenceImageUrl,
      referenceImageSource: referenceImageUrl ? 'upload' : undefined,
      isComplexReference: referenceImageUrl ? isComplexReference : false,
      includedAccessoryKit: isBentoKit ? 'bento' : 'standard',
      includedCandleChoice: isBentoKit ? undefined : includedCandleChoice,
      includedCandleNumbers:
        !isBentoKit && includedCandleChoice === 'number'
          ? includedCandleNumbers.trim() || undefined
          : undefined,
      greetingCardMessage: !isBentoKit ? greetingCardMessage.trim() || undefined : undefined,
      extraAccessories: selectedExtraAccessories.length > 0 ? selectedExtraAccessories : undefined,
    };
  }, [
    product,
    selectedVariant,
    size,
    availableSizes,
    flavor,
    colorTone,
    availableSurfaceElements.length,
    decorElementIds,
    allowFullCustomRules,
    drawingOptionId,
    fruitOptionId,
    flowerOptionId,
    sculptOptionId,
    extraJam,
    writingText,
    desiredDate,
    desiredTimeSlot,
    isSameDay,
    note,
    referenceImageUrl,
    isComplexReference,
    isBentoKit,
    includedCandleChoice,
    includedCandleNumbers,
    greetingCardMessage,
    selectedExtraAccessories,
  ]);

  const quote = useMemo(() => {
    if (!currentConfig) return null;
    return calculatePricingQuote(currentConfig);
  }, [currentConfig]);

  if (!product || !selectedVariant || !currentConfig || !quote) {
    return (
      <div className="bg-brand-cream min-h-[60vh] flex items-center justify-center px-4 py-20">
        <div className="max-w-md text-center space-y-4">
          <h1 className="text-3xl font-extrabold text-brand-blue">Không tìm thấy mẫu bánh</h1>
          <p className="text-sm text-text-muted">
            Mẫu bánh bạn đang tìm không tồn tại hoặc đã thay đổi đường dẫn.
          </p>
          <button
            type="button"
            onClick={() => navigate('/banh')}
            className="px-6 py-3 rounded-full bg-brand-blue text-white text-sm font-semibold"
          >
            Quay lại Đặt bánh trước
          </button>
        </div>
      </div>
    );
  }

  // Dynamic step numbers based only on visible sections for this cake
  let stepCounter = 0;
  const nextStepLabel = () => {
    stepCounter += 1;
    return `0${stepCounter}`;
  };
  const variantStep = product.variants.length > 1 ? nextStepLabel() : null;
  const sizeStep = nextStepLabel();
  const flavorStep = product.flavors && product.flavors.length > 0 ? nextStepLabel() : null;
  const decorStep = hasDecorSection ? nextStepLabel() : null;
  const extrasStep = nextStepLabel();

  const toggleSection = (key: ConfigSectionKey) => {
    setOpenSection((prev) => (prev === key ? null : key));
  };

  // Summaries shown on collapsed accordion headers
  const selectedSizeObj = availableSizes.find((s) => s.size === currentConfig.size) ?? availableSizes[0];
  const selectedServingGuide =
    selectedVariant.fixedSizes?.find((fs) => fs.size === selectedSizeObj?.size)?.servings ||
    (selectedSizeObj ? SERVING_GUIDES[selectedSizeObj.size] : undefined);

  const sizeSummary = [selectedSizeObj?.label || currentConfig.size, selectedServingGuide]
    .filter(Boolean)
    .join(' · ');

  const sizePriceHint =
    selectedSizeObj?.basePriceVnd !== null && selectedSizeObj?.basePriceVnd !== undefined
      ? `${selectedSizeObj.isFromPrice ? 'Từ ' : ''}${formatVnd(selectedSizeObj.basePriceVnd)}`
      : 'Tư vấn báo giá';

  const decorSummaryParts: string[] = [];
  if (quote.derivedDecorLevel && quote.derivedDecorLevel.itemCount > 0) {
    decorSummaryParts.push(quote.derivedDecorLevel.levelName);
  } else if (availableSurfaceElements.length > 0 || allowFullCustomRules) {
    decorSummaryParts.push('Cơ bản');
  }
  if (product.allowColorChoice) {
    decorSummaryParts.push(colorTone);
  }
  if (product.allowExtraJam && extraJam) {
    decorSummaryParts.push('Thêm nhân mứt');
  }
  const decorSummary = decorSummaryParts.join(' · ') || 'Cơ bản';

  const decorFeeVnd = quote.derivedDecorLevel?.feeVnd;
  const decorPriceHint =
    decorFeeVnd === null
      ? 'Cần tư vấn'
      : typeof decorFeeVnd === 'number' && decorFeeVnd > 0
        ? `+${formatVnd(decorFeeVnd)}`
        : undefined;

  const extrasSummaryParts: string[] = [
    `${formatDateShortVi(desiredDate)} · ${desiredTimeSlot}`,
  ];
  if (writingText.trim()) extrasSummaryParts.push(`"${writingText.trim()}"`);
  if (referenceImageUrl) extrasSummaryParts.push('Có ảnh mẫu');
  if (note.trim()) extrasSummaryParts.push('Có ghi chú');
  const extrasSummary = extrasSummaryParts.join(' · ');

  const includedSummaryText = isBentoKit
    ? '1 nến ngắn nhỏ & 1 muỗng nhỏ'
    : `Nĩa, dĩa, dao, diêm, thiệp & ${
        includedCandleChoice === 'number'
          ? `nến số${includedCandleNumbers ? ` (${includedCandleNumbers})` : ''}`
          : 'nến que'
      }`;

  const handleReferenceFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > REFERENCE_IMAGE_MAX_INPUT_BYTES) {
      showToast('Ảnh tham khảo quá lớn, vui lòng chọn ảnh dưới 15MB.', 'error');
      return;
    }
    try {
      setReferenceImageUrl(await compressReferenceImage(file));
    } catch {
      showToast('Không đọc được ảnh này. Vui lòng chọn ảnh JPG, PNG hoặc WebP.', 'error');
    }
  };

  const handleAddToCart = () => {
    addToCart({
      id: `${product.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      productId: product.id,
      productSlug: product.slug,
      title: product.name,
      image: product.photos[0],
      qty,
      config: currentConfig,
      quote,
    });
  };

  const handleBuyNowRequest = () => {
    handleAddToCart();
    navigate('/gui-yeu-cau');
  };

  const handleJumpToSummary = () => {
    const el = document.getElementById('pdp-price-summary');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const stageMeta = getCakeStageMeta(product.name, product.categoryId);

  return (
    <div className="overflow-x-clip -mb-20">
      <div className="bg-brand-cream pt-4 pb-28 xl:pb-16">
        <ScallopLip className="-mt-4 mb-5" />

        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8">
          {/* Editorial Breadcrumb */}
          <nav
            className="flex items-center gap-2 text-xs text-text-muted mb-6 flex-wrap"
            aria-label="Breadcrumb"
          >
            <button type="button" onClick={() => navigate('/')} className="hover:text-brand-pink">
              Trang chủ
            </button>
            <ChevronRight className="w-3.5 h-3.5" />
            <button type="button" onClick={() => navigate('/banh')} className="hover:text-brand-pink">
              Đặt bánh trước
            </button>
            {category && (
              <>
                <ChevronRight className="w-3.5 h-3.5" />
                <button
                  type="button"
                  onClick={() => navigate(`/banh?category=${category.slug}`)}
                  className="hover:text-brand-pink"
                >
                  {category.name}
                </button>
              </>
            )}
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-brand-blue font-bold">{product.name}</span>
          </nav>

          {/* 3-Column Modern Playful Editorial Studio Grid on xl+, 2-Column on lg, Stacked on Mobile */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 xl:gap-8 items-start">
            {/* =================================================================
                COLUMN 1: PROMINENT STICKY GALLERY & COMPACT CAKE NOTES
               ================================================================= */}
            <div className="lg:col-span-5 xl:col-span-4 xl:sticky xl:top-24 space-y-4">
              <div className="relative rounded-t-[5.5rem] rounded-b-[2rem] bg-brand-pink p-2.5 border border-brand-pink/20 shadow-md">
                <div className="relative rounded-t-[4.85rem] rounded-b-[1.5rem] overflow-hidden">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activePhotoIndex}
                      initial={{ opacity: 0.4, scale: 1.015 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0.4 }}
                      transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                    >
                      <CakeCutoutStage
                        src={product.photos[activePhotoIndex] || product.photos[0]}
                        alt={product.name}
                        backdropTitle={stageMeta.backdropTitle}
                        backdropKicker={stageMeta.backdropKicker}
                        tone="blush"
                        pattern={stageMeta.pattern}
                        posterSize="lg"
                        aspectClassName="aspect-[4/3.8]"
                        className="cursor-zoom-in"
                        onClick={() => setLightboxOpen(true)}
                      />
                    </motion.div>
                  </AnimatePresence>

                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    className="absolute bottom-3.5 right-3.5 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 backdrop-blur-xs text-xs font-bold text-brand-blue border border-brand-blue/10 hover:bg-brand-lime transition-colors shadow-xs"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                    <span>Phóng to</span>
                  </button>
                </div>
              </div>

              {product.photos.length > 1 && (
                <div className="flex items-center gap-2.5">
                  {product.photos.map((photo, idx) => (
                    <button
                      key={`${photo}-${idx}`}
                      type="button"
                      onClick={() => setActivePhotoIndex(idx)}
                      className={`w-16 h-16 rounded-2xl overflow-hidden border-2 bg-brand-pink-soft/80 p-1.5 transition-colors ${
                        idx === activePhotoIndex
                          ? 'border-brand-pink shadow-xs'
                          : 'border-white opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={photo}
                        alt={`${product.name} góc ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                      />
                    </button>
                  ))}
                </div>
              )}

              {/* Compact Product Description & Collapsible Notes */}
              <div className="rounded-3xl bg-white border border-brand-blue/10 p-5 space-y-2.5">
                <p className="text-xs sm:text-sm text-text-body leading-relaxed">
                  {product.description}
                </p>
                <p className="text-xs text-text-muted leading-relaxed pt-2 border-t border-brand-blue/8">
                  <span className="font-bold text-brand-blue">Đặt trước: </span>
                  {product.leadTimeNote}
                </p>

                {product.restrictionNotes.length > 0 && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setNotesExpanded((prev) => !prev)}
                      aria-expanded={notesExpanded}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-pink hover:text-brand-blue transition-colors"
                    >
                      <span>Lưu ý dòng {category?.name}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-150 ${
                          notesExpanded ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    <AnimatePresence initial={false}>
                      {notesExpanded && (
                        <motion.ul
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.18, ease: EDITORIAL_EASE }}
                          className="overflow-hidden space-y-1.5 pt-2 text-xs text-text-muted"
                        >
                          {product.restrictionNotes.map((noteItem, idx) => (
                            <li key={idx} className="flex items-start gap-2 leading-relaxed">
                              <Info className="w-3.5 h-3.5 text-brand-pink shrink-0 mt-0.5" />
                              <span>{noteItem}</span>
                            </li>
                          ))}
                        </motion.ul>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </div>

              {/* Compact Studio Callout */}
              <div className="rounded-3xl bg-brand-pink-soft/75 border border-brand-pink/20 px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-brand-blue flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-brand-pink shrink-0" />
                    <span>Muốn tự phác họa ý tưởng riêng?</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      category && category.customizable
                        ? `/tu-thiet-ke/${category.slug}`
                        : '/tu-thiet-ke'
                    )
                  }
                  className="shrink-0 px-3.5 py-1.5 rounded-full bg-brand-blue text-white text-xs font-bold hover:bg-brand-pink transition-colors whitespace-nowrap"
                >
                  Mở Studio →
                </button>
              </div>
            </div>

            {/* =================================================================
                COLUMN 2: COLLAPSIBLE ACCORDION CONFIGURATOR & ACCESSORIES
               ================================================================= */}
            <div className="lg:col-span-7 xl:col-span-5 space-y-5">
              {/* Product Title Header */}
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-brand-pink">
                  {category?.name}
                </p>
                <h1 className="text-3xl sm:text-[2.15rem] font-extrabold text-brand-blue tracking-tight leading-[1.08] [text-wrap:balance]">
                  {product.name}
                </h1>
              </div>

              {/* A. ACCORDION CAKE CONFIGURATION */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-xs font-extrabold text-brand-blue">Tùy chỉnh chiếc bánh</h2>
                  <span className="text-[11px] text-text-muted">Chạm từng mục để mở hoặc đổi</span>
                </div>

                {/* 1. Variant / Format Accordion (only if > 1 variant) */}
                {variantStep && (
                  <CakeConfigAccordion
                    stepLabel={variantStep}
                    title="Dạng bánh"
                    summary={selectedVariant.label}
                    isOpen={openSection === 'variant'}
                    onToggle={() => toggleSection('variant')}
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                      {product.variants.map((v) => {
                        const selected = v.id === selectedVariant.id;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => {
                              setVariantId(v.id);
                              setOpenSection(null);
                            }}
                            className={`text-left px-4 py-3 rounded-2xl border text-xs sm:text-sm transition-colors ${
                              selected
                                ? 'border-brand-blue bg-brand-blue text-white font-bold'
                                : 'border-brand-blue/15 bg-brand-cream/40 text-brand-blue hover:border-brand-pink'
                            }`}
                          >
                            {v.label}
                          </button>
                        );
                      })}
                    </div>
                  </CakeConfigAccordion>
                )}

                {/* 2. Size Accordion */}
                <CakeConfigAccordion
                  stepLabel={sizeStep}
                  title="Kích thước"
                  summary={sizeSummary}
                  priceHint={sizePriceHint}
                  priceHintTone={
                    selectedSizeObj?.basePriceVnd === null ? 'pink' : 'default'
                  }
                  isOpen={openSection === 'size'}
                  onToggle={() => toggleSection('size')}
                >
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2">
                    {availableSizes.map((s) => {
                      const selected = s.size === currentConfig.size;
                      const servingGuide =
                        selectedVariant.fixedSizes?.find((fs) => fs.size === s.size)?.servings ||
                        SERVING_GUIDES[s.size];
                      return (
                        <button
                          key={s.size}
                          type="button"
                          onClick={() => {
                            setSize(s.size);
                            setOpenSection(null);
                          }}
                          className={`text-left px-3.5 py-2.5 rounded-2xl border transition-colors ${
                            selected
                              ? 'border-brand-pink bg-brand-pink-soft/65'
                              : 'border-brand-blue/12 bg-white hover:border-brand-blue/40'
                          }`}
                        >
                          <span className="block text-sm font-extrabold text-brand-blue">
                            {s.label}
                          </span>
                          <span className="block text-xs font-bold text-brand-pink tabular-nums mt-0.5">
                            {s.basePriceVnd !== null
                              ? `${s.isFromPrice ? 'Từ ' : ''}${formatVnd(s.basePriceVnd)}`
                              : 'Tư vấn báo giá'}
                          </span>
                          {servingGuide && (
                            <span className="block text-[11px] text-text-muted mt-0.5">
                              {servingGuide}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </CakeConfigAccordion>

                {/* 3. Flavor Accordion (only if product has flavors) */}
                {flavorStep && product.flavors && (
                  <CakeConfigAccordion
                    stepLabel={flavorStep}
                    title="Hương vị"
                    summary={flavor || product.flavors[0]}
                    isOpen={openSection === 'flavor'}
                    onToggle={() => toggleSection('flavor')}
                  >
                    <div className="flex flex-wrap gap-2 pt-2">
                      {product.flavors.map((fl) => {
                        const selected = flavor === fl;
                        return (
                          <button
                            key={fl}
                            type="button"
                            onClick={() => {
                              setFlavor(fl);
                              setOpenSection(null);
                            }}
                            className={`px-4 py-2 rounded-full border text-xs sm:text-sm transition-colors ${
                              selected
                                ? 'border-brand-blue bg-brand-blue text-white font-bold'
                                : 'border-brand-blue/15 bg-white text-brand-blue hover:border-brand-pink'
                            }`}
                          >
                            {fl}
                          </button>
                        );
                      })}
                    </div>
                  </CakeConfigAccordion>
                )}

                {/* 4. Decoration & Color Accordion (only if applicable to this cake) */}
                {decorStep ? (
                  <CakeConfigAccordion
                    stepLabel={decorStep}
                    title="Trang trí & Tông màu"
                    summary={decorSummary}
                    priceHint={decorPriceHint}
                    priceHintTone="pink"
                    isOpen={openSection === 'decor'}
                    onToggle={() => toggleSection('decor')}
                  >
                    <div className="space-y-4 pt-2">
                      {/* Color Tone */}
                      {product.allowColorChoice && (
                        <div className="space-y-2">
                          <span className="block text-xs font-bold text-brand-blue">
                            Tông màu chủ đạo:{' '}
                            <span className="font-normal text-text-muted">{colorTone}</span>
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {CAKE_COLOR_TONES.map((tone) => {
                              const selected = colorTone === tone.label;
                              return (
                                <button
                                  key={tone.id}
                                  type="button"
                                  onClick={() => setColorTone(tone.label)}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs transition-colors ${
                                    selected
                                      ? 'border-brand-pink bg-brand-pink-soft/65 text-brand-blue font-bold'
                                      : 'border-brand-blue/15 bg-white text-text-body hover:border-brand-blue/40'
                                  }`}
                                >
                                  <span
                                    className="w-3 h-3 rounded-full border border-black/10 shrink-0"
                                    style={{ backgroundColor: tone.swatch }}
                                  />
                                  <span>{tone.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Surface Decoration Items */}
                      {availableSurfaceElements.length > 0 && (
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-brand-blue">
                              Chi tiết trang trí phù hợp
                            </span>
                            {quote.derivedDecorLevel && (
                              <span className="text-[11px] font-bold text-brand-pink tabular-nums">
                                {quote.derivedDecorLevel.levelName}
                                {quote.derivedDecorLevel.feeVnd === null
                                  ? ' · Cần tư vấn'
                                  : quote.derivedDecorLevel.feeVnd > 0
                                    ? ` (+${formatVnd(quote.derivedDecorLevel.feeVnd)})`
                                    : ''}
                              </span>
                            )}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {availableSurfaceElements.map((el) => {
                              const checked = decorElementIds.includes(el.id);
                              return (
                                <button
                                  key={el.id}
                                  type="button"
                                  onClick={() => toggleDecorElement(el.id)}
                                  className={`text-left p-3 rounded-2xl border transition-colors flex items-start gap-2.5 ${
                                    checked
                                      ? 'border-brand-pink bg-brand-pink-soft/50'
                                      : 'border-brand-blue/12 bg-white hover:border-brand-blue/35'
                                  }`}
                                >
                                  <span
                                    className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-colors ${
                                      checked
                                        ? 'bg-brand-blue border-brand-blue text-brand-lime'
                                        : 'border-brand-blue/25 bg-white'
                                    }`}
                                  >
                                    {checked && <Check className="w-3 h-3" />}
                                  </span>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-baseline justify-between gap-1.5">
                                      <span className="text-xs font-bold text-brand-blue leading-snug">
                                        {el.label}
                                      </span>
                                      <span className="text-[11px] font-extrabold text-brand-pink tabular-nums shrink-0">
                                        +{formatVnd(el.feeVnd)}
                                      </span>
                                    </div>
                                    <span className="block text-[11px] text-text-muted mt-0.5 leading-snug">
                                      {el.description}
                                    </span>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Full Custom Rules (FRESH_CREAM only) */}
                      {allowFullCustomRules && (
                        <div className="space-y-2.5 pt-3 border-t border-brand-blue/8">
                          <span className="block text-xs font-bold text-brand-blue">
                            Vẽ hình, trái cây tươi, bắt hoa & tạo hình 3D
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label htmlFor="pdp-drawing" className="block text-[11px] font-bold text-text-muted mb-1">
                                Vẽ hình / Nhân vật
                              </label>
                              <select
                                id="pdp-drawing"
                                value={drawingOptionId}
                                onChange={(e) => setDrawingOptionId(e.target.value)}
                                className="w-full rounded-xl border border-brand-blue/15 bg-white px-3 py-2 text-xs text-brand-blue focus:border-brand-pink focus:outline-none"
                              >
                                {DRAWING_CUSTOM_RULES.map((r) => (
                                  <option key={r.id} value={r.id}>
                                    {r.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label htmlFor="pdp-fruit" className="block text-[11px] font-bold text-text-muted mb-1">
                                Trái cây tươi
                              </label>
                              <select
                                id="pdp-fruit"
                                value={fruitOptionId}
                                onChange={(e) => setFruitOptionId(e.target.value)}
                                className="w-full rounded-xl border border-brand-blue/15 bg-white px-3 py-2 text-xs text-brand-blue focus:border-brand-pink focus:outline-none"
                              >
                                {FRUIT_CUSTOM_RULES.map((r) => (
                                  <option key={r.id} value={r.id}>
                                    {r.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label htmlFor="pdp-flower" className="block text-[11px] font-bold text-text-muted mb-1">
                                Bắt hoa kem / Hoa tươi
                              </label>
                              <select
                                id="pdp-flower"
                                value={flowerOptionId}
                                onChange={(e) => setFlowerOptionId(e.target.value)}
                                className="w-full rounded-xl border border-brand-blue/15 bg-white px-3 py-2 text-xs text-brand-blue focus:border-brand-pink focus:outline-none"
                              >
                                {FLOWER_CUSTOM_RULES.map((r) => (
                                  <option key={r.id} value={r.id}>
                                    {r.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label htmlFor="pdp-sculpt" className="block text-[11px] font-bold text-text-muted mb-1">
                                Tạo hình 3D / Hũ vàng
                              </label>
                              <select
                                id="pdp-sculpt"
                                value={sculptOptionId}
                                onChange={(e) => setSculptOptionId(e.target.value)}
                                className="w-full rounded-xl border border-brand-blue/15 bg-white px-3 py-2 text-xs text-brand-blue focus:border-brand-pink focus:outline-none"
                              >
                                {SCULPT_CUSTOM_RULES.map((r) => (
                                  <option key={r.id} value={r.id}>
                                    {r.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Extra Jam */}
                      {product.allowExtraJam && (
                        <label className="flex items-start gap-2.5 rounded-2xl border border-brand-blue/12 bg-brand-cream/40 p-3 cursor-pointer hover:bg-brand-cream/75 transition-colors">
                          <input
                            type="checkbox"
                            checked={extraJam}
                            onChange={(e) => setExtraJam(e.target.checked)}
                            className="mt-0.5 h-4 w-4 accent-brand-blue rounded"
                          />
                          <div className="text-xs">
                            <span className="font-bold text-brand-blue block">
                              Thêm nhân mứt trái cây
                            </span>
                            <span className="text-[11px] text-text-muted">
                              Size &lt; 18cm: +30k · 19–24cm: +50k · Từ 25cm: +100k (size 18cm cần tư vấn).
                            </span>
                          </div>
                        </label>
                      )}

                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={() => setOpenSection(null)}
                          className="px-4 py-2 rounded-full bg-brand-blue text-white text-xs font-bold hover:bg-brand-pink transition-colors"
                        >
                          Xong phần trang trí
                        </button>
                      </div>
                    </div>
                  </CakeConfigAccordion>
                ) : (
                  <div className="rounded-2xl bg-white border border-brand-blue/10 px-4 py-3 text-xs text-text-muted">
                    <span className="font-bold text-brand-blue">Trang trí tiêu chuẩn: </span>
                    Phiên bản này giữ hoàn thiện chuẩn của Cake Crush để đảm bảo hương vị tốt nhất.
                  </div>
                )}

                {/* 5. Date, Time & Extra Requests Accordion */}
                <CakeConfigAccordion
                  stepLabel={extrasStep}
                  title="Lịch nhận & Yêu cầu thêm"
                  summary={extrasSummary}
                  isOpen={openSection === 'extras'}
                  onToggle={() => toggleSection('extras')}
                >
                  <div className="space-y-4 pt-2">
                    {/* Date & Time */}
                    <div className="rounded-2xl bg-brand-pink-soft/45 border border-brand-pink/20 p-3.5 space-y-2.5">
                      <div className="flex items-center gap-1.5 text-xs font-extrabold text-brand-blue">
                        <CalendarClock className="w-3.5 h-3.5 text-brand-pink shrink-0" />
                        <span>Ngày & khung giờ nhận bánh dự kiến</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label htmlFor="pdp-date" className="block text-[11px] font-bold text-brand-blue mb-1">
                            Ngày nhận bánh
                          </label>
                          <input
                            id="pdp-date"
                            type="date"
                            min={getTodayDateStr()}
                            value={desiredDate}
                            onChange={(e) => setDesiredDate(e.target.value)}
                            className="w-full rounded-xl border border-brand-blue/15 bg-white px-3 py-2 text-xs text-brand-blue focus:border-brand-pink focus:outline-none"
                          />
                        </div>
                        <div>
                          <label htmlFor="pdp-slot" className="block text-[11px] font-bold text-brand-blue mb-1">
                            Khung giờ nhận
                          </label>
                          <select
                            id="pdp-slot"
                            value={desiredTimeSlot}
                            onChange={(e) => setDesiredTimeSlot(e.target.value)}
                            className="w-full rounded-xl border border-brand-blue/15 bg-white px-3 py-2 text-xs text-brand-blue focus:border-brand-pink focus:outline-none"
                          >
                            {ORDER_TIME_SLOTS.map((slot) => (
                              <option key={slot} value={slot}>
                                {slot}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      {isSameDay && (
                        <p className="text-[11px] text-amber-900 flex items-start gap-1.5 leading-relaxed">
                          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
                          <span>
                            Đơn nhận trong ngày áp dụng mẫu đơn giản tùy lịch bếp — Cake Crush sẽ xác nhận qua chat.
                          </span>
                        </p>
                      )}
                    </div>

                    {/* Writing on cake */}
                    {product.allowWriting && (
                      <div className="space-y-1.5">
                        <label htmlFor="detail-writing" className="block text-xs font-bold text-brand-blue">
                          Chữ viết trên bánh (không bắt buộc)
                        </label>
                        <input
                          id="detail-writing"
                          type="text"
                          maxLength={80}
                          value={writingText}
                          onChange={(e) => setWritingText(e.target.value)}
                          placeholder="VD: Happy Birthday Minh Anh"
                          className="w-full rounded-xl border border-brand-blue/15 bg-white px-3.5 py-2 text-xs sm:text-sm text-brand-blue placeholder:text-text-muted focus:border-brand-pink focus:outline-none"
                        />
                      </div>
                    )}

                    {/* Reference Photo */}
                    <div className="space-y-2">
                      <span className="block text-xs font-bold text-brand-blue">
                        Ảnh tham khảo (không bắt buộc)
                      </span>
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-brand-blue/20 text-xs font-bold text-brand-blue hover:border-brand-pink cursor-pointer transition-colors">
                          <ImagePlus className="w-3.5 h-3.5 text-brand-pink" />
                          <span>{referenceImageUrl ? 'Đổi ảnh mẫu' : 'Tải ảnh mẫu từ máy'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleReferenceFile}
                            className="sr-only"
                          />
                        </label>
                        {referenceImageUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              setReferenceImageUrl(undefined);
                              setIsComplexReference(false);
                            }}
                            className="text-xs font-semibold text-text-muted hover:text-red-600"
                          >
                            Xóa ảnh
                          </button>
                        )}
                      </div>

                      {referenceImageUrl && (
                        <div className="space-y-2 pt-1">
                          <img
                            src={referenceImageUrl}
                            alt="Ảnh tham khảo đính kèm"
                            className="w-24 h-20 object-cover rounded-xl border border-brand-blue/10"
                          />
                          <label className="flex items-start gap-2 text-xs text-text-body cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isComplexReference}
                              onChange={(e) => setIsComplexReference(e.target.checked)}
                              className="mt-0.5 accent-brand-blue"
                            />
                            <span>
                              Ảnh mẫu có chi tiết riêng ngoài mẫu chuẩn (chuyển sang Cần tư vấn báo giá).
                            </span>
                          </label>
                        </div>
                      )}
                    </div>

                    {/* Additional Note */}
                    <div className="space-y-1.5">
                      <label htmlFor="detail-note" className="block text-xs font-bold text-brand-blue">
                        Ghi chú thêm cho bếp (không bắt buộc)
                      </label>
                      <textarea
                        id="detail-note"
                        rows={2}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Ví dụ: ít ngọt hơn chút, dị ứng hạt, ưu tiên màu nón pastel..."
                        className="w-full rounded-xl border border-brand-blue/15 bg-white px-3.5 py-2 text-xs sm:text-sm text-brand-blue placeholder:text-text-muted focus:border-brand-pink focus:outline-none"
                      />
                    </div>

                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => setOpenSection(null)}
                        className="px-4 py-2 rounded-full bg-brand-blue text-white text-xs font-bold hover:bg-brand-pink transition-colors"
                      >
                        Lưu & thu gọn
                      </button>
                    </div>
                  </div>
                </CakeConfigAccordion>
              </div>

              {/* B. MINIMAL INCLUDED ACCESSORIES & 5-GROUP ADD-ONS */}
              <div className="space-y-2.5 pt-1">
                <div className="px-1">
                  <h2 className="text-xs font-extrabold text-brand-blue">Phụ kiện đi kèm & Mua thêm</h2>
                </div>
                <CakeAccessoriesSection
                  isBento={isBentoKit}
                  includedCandleChoice={includedCandleChoice}
                  onChangeIncludedCandleChoice={setIncludedCandleChoice}
                  includedCandleNumbers={includedCandleNumbers}
                  onChangeIncludedCandleNumbers={setIncludedCandleNumbers}
                  greetingCardMessage={greetingCardMessage}
                  onChangeGreetingCardMessage={setGreetingCardMessage}
                  extraNumberDigits={extraNumberDigits}
                  onChangeExtraNumberDigits={setExtraNumberDigits}
                  extraItemQuantities={extraItemQuantities}
                  onChangeExtraItemQuantity={handleChangeExtraItemQuantity}
                />
              </div>

              <button
                type="button"
                onClick={() => navigate('/banh')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-muted hover:text-brand-pink pt-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Quay lại bộ sưu tập Đặt bánh trước</span>
              </button>
            </div>

            {/* =================================================================
                COLUMN 3: STICKY HIGHLIGHTED BRANDED PRICE SUMMARY
               ================================================================= */}
            <div className="lg:col-span-7 lg:col-start-6 xl:col-span-3 xl:col-start-auto xl:sticky xl:top-24">
              <CakePriceSummaryCard
                config={currentConfig}
                quote={quote}
                qty={qty}
                onChangeQty={setQty}
                isBentoKit={isBentoKit}
                includedSummaryText={includedSummaryText}
                onAddToCart={handleAddToCart}
                onBuyNowRequest={handleBuyNowRequest}
                onEditSchedule={() => {
                  setOpenSection('extras');
                  window.setTimeout(() => {
                    document
                      .getElementById('pdp-date')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }, 120);
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <WaveDivider topBgClass="bg-brand-cream" fillColor="#FFE6EC" />

      {/* Mobile & Tablet Fixed Compact Price Summary + CTA Bar */}
      <MobileStickyPriceBar
        quote={quote}
        qty={qty}
        onAddToCart={handleAddToCart}
        onJumpToSummary={handleJumpToSummary}
      />

      {/* Animated Lightbox Modal */}
      <AnimatePresence>
        {lightboxOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-brand-blue/80 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setLightboxOpen(false)}
            role="dialog"
            aria-modal="true"
          >
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="absolute top-5 right-5 p-2.5 rounded-full bg-white text-brand-blue"
              aria-label="Đóng ảnh phóng to"
            >
              <X className="w-5 h-5" />
            </button>
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="w-full max-w-xl rounded-[2.5rem] bg-brand-pink-soft p-6 sm:p-10 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={product.photos[activePhotoIndex] || product.photos[0]}
                alt={product.name}
                referrerPolicy="no-referrer"
                className="w-full max-h-[70vh] object-contain mx-auto"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
