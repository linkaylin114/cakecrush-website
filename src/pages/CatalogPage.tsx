import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  GalleryHorizontalEnd,
  LayoutGrid,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATEGORIES, getCategoryById, getCategoryBySlug, PRODUCTS } from '../data/catalog';
import { formatVnd, getProductStartingQuote } from '../services/pricingAdapter';
import { CategoryId, Product } from '../types/cake';
import { CakeCutoutStage, getCakeStageMeta, StageTone } from '../components/CakeCutoutStage';
import {
  BlockRibbonDivider,
  CakeCrushSticker,
  EDITORIAL_EASE,
  EditorialReveal,
  ScallopLip,
  SquiggleDivider,
  WashiTape,
  WaveDivider,
} from '../components/EditorialMotion';
import studioVnBakerImg from '../assets/images/studio_vn_baker_piping_1795590637498.jpg';

type FormatFilter = 'all' | 'whole_cake' | 'cup_set' | 'mini' | 'set';
type SortOption = 'default' | 'price_asc' | 'price_desc';
type ViewMode = 'showcase' | 'grid';

const COLLECTION_MARQUEE_ITEMS = [
  '18 Dòng Bánh Thủ Công',
  'Nướng Mới Mỗi Sáng',
  'Kem Sữa Tươi Ít Ngọt',
  'Mousse Trái Cây Tươi',
  'Tiramisu Mascarpone Ý',
  'Mini Bento Viết Chữ Riêng',
  'Tùy Chỉnh Size & Hương Vị',
  'Giá Dự Kiến Tức Thì',
];

const GRID_STAGE_TONES: StageTone[] = ['blush', 'cream', 'powder'];

const STARRY_NAVY_PATTERN_STYLE: React.CSSProperties = {
  backgroundColor: '#000F7F',
  backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 56 56"><path d="M14 6 L15.8 11.4 L21.4 11.4 L16.9 14.7 L18.6 20.1 L14 16.8 L9.4 20.1 L11.1 14.7 L6.6 11.4 L12.2 11.4 Z" fill="#D6F000" opacity="0.24"/><circle cx="42" cy="18" r="2" fill="#FFE6EC" opacity="0.3"/><path d="M40 38 L41.4 42.2 L45.8 42.2 L42.2 44.8 L43.6 49 L40 46.4 L36.4 49 L37.8 44.8 L34.2 42.2 L38.6 42.2 Z" fill="#F0547A" opacity="0.3"/></svg>'
  )}")`,
  backgroundSize: '56px 56px',
};

interface LookbookRunwayCardProps {
  product: Product;
  idx: number;
  offset: number;
  isActive: boolean;
  cardRef: (el: HTMLElement | null) => void;
  onCardClick: () => void;
  onActionClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

/**
 * Choreographed Lookbook Runway Card:
 * - Active center pedestal responds with subtle 3D spring tilt on pointer hover,
 *   soft levitating cake spotlight, and an official spinning Cake Crush seal sticker.
 * - Neighboring cards fan out at subtle editorial angles (±2.5deg / ±4deg) for spatial depth.
 */
function LookbookRunwayCard({
  product,
  idx,
  offset,
  isActive,
  cardRef,
  onCardClick,
  onActionClick,
}: LookbookRunwayCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const cat = getCategoryById(product.categoryId);
  const starting = getProductStartingQuote(product);
  const stageMeta = getCakeStageMeta(product.name, product.categoryId);

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const tiltX = useSpring(rawRotateX, { stiffness: 260, damping: 24 });
  const tiltY = useSpring(rawRotateY, { stiffness: 260, damping: 24 });

  useEffect(() => {
    if (!isActive) {
      rawRotateX.set(0);
      rawRotateY.set(0);
    }
  }, [isActive, rawRotateX, rawRotateY]);

  const handlePointerMove = (e: React.MouseEvent<HTMLElement>) => {
    if (!isActive || prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    rawRotateY.set(px * 7);
    rawRotateX.set(-py * 5.5);
  };

  const handlePointerLeave = () => {
    rawRotateX.set(0);
    rawRotateY.set(0);
  };

  const distance = Math.abs(offset);
  const positionClass = isActive
    ? 'bg-brand-blue text-white shadow-[0_34px_64px_-16px_rgba(0,15,127,0.48)] border-brand-lime/35 scale-[1.03] -translate-y-2 rotate-0 opacity-100 z-30'
    : distance === 1
      ? `bg-white text-brand-blue border-brand-blue/12 shadow-[0_14px_30px_-14px_rgba(0,15,127,0.16)] scale-[0.87] translate-y-4 opacity-85 hover:opacity-100 z-20 ${
          offset < 0 ? '-rotate-[2.5deg]' : 'rotate-[2.5deg]'
        }`
      : `bg-white/95 text-brand-blue border-brand-blue/10 shadow-xs scale-[0.8] translate-y-6 opacity-60 hover:opacity-85 z-10 ${
          offset < 0 ? '-rotate-[4deg]' : 'rotate-[4deg]'
        }`;

  return (
    <motion.article
      ref={cardRef}
      onClick={onCardClick}
      onMouseMove={handlePointerMove}
      onMouseLeave={handlePointerLeave}
      style={
        isActive && !prefersReducedMotion
          ? {
              rotateX: tiltX,
              rotateY: tiltY,
              transformPerspective: 1000,
              transformStyle: 'preserve-3d',
            }
          : undefined
      }
      className={`group relative snap-center shrink-0 w-[78vw] sm:w-[335px] lg:w-[360px] rounded-[2.25rem] border pt-36 sm:pt-42 px-6 pb-6 cursor-pointer overflow-visible flex flex-col will-change-transform transition-[transform,opacity,background-color,box-shadow,border-color] duration-300 ease-out ${positionClass}`}
    >
      {/* Subtle architectural grid texture inside the active blue pedestal */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 rounded-[2.25rem] overflow-hidden transition-opacity duration-300 ${
          isActive ? 'opacity-18' : 'opacity-0'
        }`}
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.45) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
        }}
      />

      {/* Luminous editorial halo behind the active cake crown */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute left-1/2 -translate-x-1/2 -top-12 w-56 h-56 rounded-full blur-2xl transition-opacity duration-500 ${
          isActive
            ? 'bg-gradient-to-tr from-brand-pink/35 via-brand-lime/25 to-white/25 opacity-100'
            : 'opacity-0'
        }`}
      />

      {/* Decorative Washi Tape on adjacent resting cards for tactile pinboard personality */}
      {!isActive && distance === 1 && (
        <WashiTape
          color={idx % 2 === 0 ? 'pink' : 'lime'}
          className={`absolute -top-2.5 ${
            offset < 0 ? 'left-7 -rotate-6' : 'right-7 rotate-6'
          } z-20 opacity-85`}
        />
      )}

      {/* Official Cake Crush rotating seal badge popping onto the active pedestal */}
      <AnimatePresence>
        {isActive && (
          <motion.div
            key={`seal-${product.id}`}
            initial={{ opacity: 0, scale: 0.4, rotate: -35 }}
            animate={{ opacity: 1, scale: 1, rotate: 8 }}
            exit={{ opacity: 0, scale: 0.5, rotate: 20 }}
            transition={{ type: 'spring', stiffness: 420, damping: 18 }}
            className="pointer-events-none absolute -top-6 -right-4 sm:-right-5 z-30 w-16 h-16 sm:w-[70px] sm:h-[70px]"
          >
            <div className="w-full h-full animate-slow-spin">
              <CakeCrushSticker
                variant={idx % 2 === 0 ? 'lime-seal' : 'scallop-logo'}
                className="w-full h-full"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Editorial card index stamp on upper-left */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-5 left-6 z-10 text-[11px] font-extrabold tabular-nums tracking-[0.12em] transition-colors duration-300 ${
          isActive ? 'text-brand-lime/90' : 'text-brand-blue/35'
        }`}
      >
        {String(idx + 1).padStart(2, '0')}
      </span>

      {/* Floating Cutout Cake — active cake gently levitates with GPU-only animation */}
      <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 -top-24 sm:-top-28 w-[220px] h-[220px] sm:w-[248px] sm:h-[248px] z-20 flex items-end justify-center">
        {/* Ground contact shadow */}
        <div
          aria-hidden="true"
          className={`absolute bottom-1 left-1/2 -translate-x-1/2 w-[68%] h-4 rounded-full blur-sm transition-[opacity,transform] duration-300 ${
            isActive
              ? 'bg-black/42 opacity-100 scale-110'
              : 'bg-brand-blue/16 opacity-65 scale-88'
          }`}
        />
        <img
          src={product.photos[0]}
          alt={product.name}
          referrerPolicy="no-referrer"
          decoding="async"
          loading={idx < 4 ? 'eager' : 'lazy'}
          draggable={false}
          className={`relative z-10 w-full h-full object-contain object-bottom origin-bottom will-change-transform transition-transform duration-300 ease-out ${
            isActive
              ? 'animate-cake-float drop-shadow-[0_24px_24px_rgba(0,0,0,0.34)]'
              : 'scale-[0.78] translate-y-2 drop-shadow-[0_10px_12px_rgba(0,15,127,0.14)] group-hover:scale-[0.83]'
          }`}
        />
      </div>

      {/* Card Content */}
      <div className="relative z-10 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          <p
            className={`text-[11px] font-bold uppercase tracking-[0.14em] transition-colors duration-300 ${
              isActive ? 'text-brand-lime' : 'text-brand-pink'
            }`}
          >
            {cat?.name}
          </p>
          <h2
            className={`text-2xl font-extrabold leading-tight line-clamp-1 transition-colors duration-300 ${
              isActive ? 'text-white' : 'text-brand-blue'
            }`}
          >
            {product.name}
          </h2>
          <p
            className={`text-xs line-clamp-1 leading-relaxed transition-colors duration-300 ${
              isActive ? 'text-white/75' : 'text-text-muted'
            }`}
          >
            {stageMeta.backdropKicker}
          </p>
        </div>

        {/* Clean Spec Rows */}
        <div
          className={`space-y-2.5 text-xs pt-3 border-t transition-colors duration-300 ${
            isActive ? 'border-white/15' : 'border-brand-blue/10'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className={isActive ? 'text-white/70' : 'text-text-muted'}>Hương vị</span>
            <span
              className={`font-semibold truncate max-w-[185px] text-right ${
                isActive ? 'text-white' : 'text-brand-blue'
              }`}
            >
              {product.flavors?.[0] || stageMeta.backdropKicker}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className={isActive ? 'text-white/70' : 'text-text-muted'}>Giá dự kiến</span>
            <span
              className={`font-extrabold tabular-nums text-sm ${
                isActive ? 'text-brand-lime' : 'text-brand-pink'
              }`}
            >
              {starting.fromPriceVnd
                ? `Từ ${formatVnd(starting.fromPriceVnd)}`
                : 'Tư vấn báo giá'}
            </span>
          </div>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={onActionClick}
          className={`w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full text-xs sm:text-sm font-extrabold transition-colors duration-200 whitespace-nowrap ${
            isActive
              ? 'bg-brand-lime text-brand-blue hover:bg-white shadow-sm'
              : 'bg-brand-cream text-brand-blue hover:bg-brand-pink-soft'
          }`}
        >
          <span>{isActive ? 'Tùy chỉnh mẫu này' : 'Xem mẫu này'}</span>
          <ArrowRight
            className={`w-4 h-4 transition-transform duration-200 ${
              isActive ? 'group-hover:translate-x-1' : ''
            }`}
          />
        </motion.button>
      </div>
    </motion.article>
  );
}

export function CatalogPage() {
  const { search, navigate } = useApp();
  const prefersReducedMotion = useReducedMotion();

  const initialCategorySlug = useMemo(() => {
    const params = new URLSearchParams(search);
    return params.get('category') || 'all';
  }, [search]);

  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>(() => {
    if (initialCategorySlug === 'all') return 'all';
    return getCategoryBySlug(initialCategorySlug)?.id || 'all';
  });
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [keyword, setKeyword] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('showcase');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDraggingRail, setIsDraggingRail] = useState(false);

  const heroRef = useRef<HTMLElement | null>(null);
  const stageSectionRef = useRef<HTMLElement | null>(null);
  const bespokeRef = useRef<HTMLElement | null>(null);
  const railRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const isDraggingRef = useRef(false);
  const didDragRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragScrollLeftRef = useRef(0);
  const scrollRafRef = useRef<number | null>(null);
  const activeIndexRef = useRef(0);

  // Subtle GPU-composited scroll parallax for editorial stickers & bespoke photo collage
  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroStickerUpY = useTransform(
    heroScrollProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [0, -24]
  );
  const heroStickerDownY = useTransform(
    heroScrollProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [0, 18]
  );

  const { scrollYProgress: stageScrollProgress } = useScroll({
    target: stageSectionRef,
    offset: ['start end', 'end start'],
  });
  const stageStickerLeftY = useTransform(
    stageScrollProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [26, -26]
  );
  const stageStickerRightY = useTransform(
    stageScrollProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [-22, 22]
  );

  const { scrollYProgress: bespokeScrollProgress } = useScroll({
    target: bespokeRef,
    offset: ['start end', 'end start'],
  });
  const bespokePhotoBackY = useTransform(
    bespokeScrollProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [20, -18]
  );
  const bespokePhotoFrontY = useTransform(
    bespokeScrollProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [-14, 18]
  );

  useEffect(() => {
    if (initialCategorySlug === 'all') {
      setSelectedCategory('all');
    } else {
      const cat = getCategoryBySlug(initialCategorySlug);
      setSelectedCategory(cat ? cat.id : 'all');
    }
    setFormatFilter('all');
    setActiveIndex(0);
  }, [initialCategorySlug]);

  const activeCategoryObj =
    selectedCategory === 'all' ? undefined : getCategoryById(selectedCategory);

  const showMousseTiramisuFormatToggle =
    selectedCategory === 'MOUSSE' || selectedCategory === 'TIRAMISU';

  const { publishedProducts } = useApp();

  const filteredProducts = useMemo(() => {
    const q = keyword.trim().toLowerCase();

    const sourceList = publishedProducts.length > 0 ? publishedProducts : PRODUCTS;
    const list = sourceList.filter((product) => {
      if (selectedCategory !== 'all' && product.categoryId !== selectedCategory) {
        return false;
      }

      if (formatFilter !== 'all') {
        const hasFormat = product.variants.some((v) => v.format === formatFilter);
        if (!hasFormat) return false;
      }

      if (q) {
        const cat = getCategoryById(product.categoryId);
        const hay = [
          product.name,
          product.shortDescription,
          cat?.name || '',
          ...(product.flavors || []),
          ...product.variants.map((v) => v.label),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    if (sortBy === 'default') return list;

    return [...list].sort((a, b) => {
      const qa = getProductStartingQuote(a).fromPriceVnd ?? Number.MAX_SAFE_INTEGER;
      const qb = getProductStartingQuote(b).fromPriceVnd ?? Number.MAX_SAFE_INTEGER;
      return sortBy === 'price_asc' ? qa - qb : qb - qa;
    });
  }, [selectedCategory, formatFilter, keyword, sortBy]);

  useEffect(() => {
    activeIndexRef.current = 0;
    setActiveIndex(0);
    if (railRef.current) {
      railRef.current.scrollTo({ left: 0, behavior: 'auto' });
    }
  }, [selectedCategory, formatFilter, keyword, sortBy, viewMode]);

  useEffect(() => {
    return () => {
      if (scrollRafRef.current !== null) {
        cancelAnimationFrame(scrollRafRef.current);
      }
    };
  }, []);

  const findClosestCardIndex = useCallback(() => {
    const rail = railRef.current;
    if (!rail || filteredProducts.length === 0) return 0;
    const center = rail.scrollLeft + rail.clientWidth / 2;
    let closestIdx = 0;
    let closestDist = Infinity;

    for (let idx = 0; idx < filteredProducts.length; idx++) {
      const el = cardRefs.current[idx];
      if (!el) continue;
      const cardCenter = el.offsetLeft + el.clientWidth / 2;
      const dist = Math.abs(cardCenter - center);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = idx;
      }
    }

    return closestIdx;
  }, [filteredProducts.length]);

  const scrollToCard = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(filteredProducts.length - 1, index));
      activeIndexRef.current = clamped;
      setActiveIndex(clamped);
      const card = cardRefs.current[clamped];
      const rail = railRef.current;
      if (card && rail) {
        const targetLeft = card.offsetLeft - (rail.clientWidth - card.clientWidth) / 2;
        rail.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
      }
    },
    [filteredProducts.length]
  );

  // Keyboard ArrowLeft / ArrowRight support for Lookbook runway
  useEffect(() => {
    if (viewMode !== 'showcase' || filteredProducts.length <= 1) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        scrollToCard(activeIndexRef.current + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        scrollToCard(activeIndexRef.current - 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewMode, filteredProducts.length, scrollToCard]);

  const handleRailScroll = useCallback(() => {
    if (scrollRafRef.current !== null) return;
    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = null;
      const closestIdx = findClosestCardIndex();
      if (closestIdx !== activeIndexRef.current) {
        activeIndexRef.current = closestIdx;
        setActiveIndex(closestIdx);
      }
    });
  }, [findClosestCardIndex]);

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const rail = railRef.current;
    if (!rail) return;
    isDraggingRef.current = true;
    didDragRef.current = false;
    setIsDraggingRail(true);
    dragStartXRef.current = e.pageX - rail.offsetLeft;
    dragScrollLeftRef.current = rail.scrollLeft;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || !railRef.current) return;
    const x = e.pageX - railRef.current.offsetLeft;
    const delta = x - dragStartXRef.current;
    if (Math.abs(delta) > 6) {
      didDragRef.current = true;
    }
    e.preventDefault();
    railRef.current.scrollLeft = dragScrollLeftRef.current - delta * 1.15;
  };

  const stopDragging = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setIsDraggingRail(false);
    if (didDragRef.current) {
      const closestIdx = findClosestCardIndex();
      scrollToCard(closestIdx);
    }
  };

  const handleSelectCategory = (catId: CategoryId | 'all') => {
    setSelectedCategory(catId);
    setFormatFilter('all');
    if (catId === 'all') {
      navigate('/banh');
    } else {
      const cat = getCategoryById(catId);
      if (cat) navigate(`/banh?category=${cat.slug}`);
    }
  };

  const resetFilters = () => {
    setSelectedCategory('all');
    setFormatFilter('all');
    setSortBy('default');
    setKeyword('');
    navigate('/banh');
  };

  const activeProduct = filteredProducts[activeIndex] || filteredProducts[0];
  const activeProductCategory = activeProduct
    ? getCategoryById(activeProduct.categoryId)
    : undefined;
  const activeStageMeta = activeProduct
    ? getCakeStageMeta(activeProduct.name, activeProduct.categoryId)
    : undefined;

  const progressRatio =
    filteredProducts.length > 1 ? activeIndex / (filteredProducts.length - 1) : 1;

  return (
    <div className="overflow-x-clip -mb-20">
      {/* =====================================================================
          1. COLLECTION HERO & ANIMATED FILTER DECK — Playful Editorial Grid
         ===================================================================== */}
      <section ref={heroRef} className="relative bg-editorial-grid pt-4 pb-11 overflow-hidden">
        <ScallopLip className="-mt-4 mb-6" />

        {/* Interactive Official Cake Crush Stickers framing the Hero cleanly on larger screens */}
        <motion.button
          type="button"
          onClick={() => navigate('/banh-san')}
          aria-label="Joy, baked fresh daily — Xem bánh có sẵn hôm nay"
          style={{ y: heroStickerUpY }}
          initial={{ opacity: 0, scale: 0.82, rotate: -14 }}
          animate={{ opacity: 1, scale: 1, rotate: -9 }}
          whileHover={{ scale: 1.16, rotate: 4, y: -4 }}
          whileTap={{ scale: 0.95 }}
          transition={{
            opacity: { duration: 0.45, delay: 0.15 },
            scale: { type: 'spring', stiffness: 420, damping: 16 },
            rotate: { type: 'spring', stiffness: 360, damping: 15 },
          }}
          className="hidden xl:block absolute top-11 right-[29%] z-10 w-28 cursor-pointer"
        >
          <CakeCrushSticker variant="joy" className="w-full" />
        </motion.button>

        <motion.div
          aria-hidden="true"
          style={{ y: heroStickerDownY }}
          initial={{ opacity: 0, scale: 0.8, rotate: 14 }}
          animate={{ opacity: 1, scale: 1, rotate: 11 }}
          whileHover={{ scale: 1.2, rotate: -10 }}
          transition={{ type: 'spring', stiffness: 380, damping: 15 }}
          className="hidden lg:block absolute top-14 right-6 xl:right-12 z-10 w-16 xl:w-20 cursor-pointer"
        >
          <CakeCrushSticker variant="cherry-slice" className="w-full" />
        </motion.div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 relative z-20">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, ease: EDITORIAL_EASE }}
              className="space-y-3 max-w-2xl"
            >
              <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.16em] text-brand-pink">
                The Cake Collection · 18 dòng bánh thủ công
              </p>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.65rem] font-extrabold text-brand-blue tracking-[-0.03em] leading-[1.02]">
                {activeCategoryObj ? (
                  <span className="relative inline-block">
                    {activeCategoryObj.name}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 220 18"
                      fill="none"
                      className="absolute -bottom-2 left-0 w-full h-3.5 text-brand-lime pointer-events-none"
                      preserveAspectRatio="none"
                    >
                      <motion.path
                        key={activeCategoryObj.id}
                        d="M4 12 C 62 3, 154 3, 216 11"
                        stroke="currentColor"
                        strokeWidth="6"
                        strokeLinecap="round"
                        initial={{ pathLength: 0, opacity: 0 }}
                        animate={{ pathLength: 1, opacity: 1 }}
                        transition={{ duration: 0.55, ease: EDITORIAL_EASE }}
                      />
                    </svg>
                  </span>
                ) : (
                  <>
                    Đặt bánh{' '}
                    <span className="relative inline-block text-brand-pink italic font-bold">
                      trước.
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 180 18"
                        fill="none"
                        className="absolute -bottom-2 left-0 w-full h-3.5 text-brand-lime pointer-events-none"
                        preserveAspectRatio="none"
                      >
                        <motion.path
                          d="M4 12 C 48 4, 128 3, 176 11"
                          stroke="currentColor"
                          strokeWidth="6"
                          strokeLinecap="round"
                          initial={{ pathLength: 0, opacity: 0 }}
                          animate={{ pathLength: 1, opacity: 1 }}
                          transition={{ duration: 0.6, delay: 0.12, ease: EDITORIAL_EASE }}
                        />
                      </svg>
                    </span>
                  </>
                )}
              </h1>

              <p className="text-sm sm:text-base text-text-body/85 leading-relaxed pt-1">
                {activeCategoryObj
                  ? activeCategoryObj.shortDescription
                  : 'Khám phá trọn bộ sưu tập bánh Cake Crush — chọn mẫu bạn thích, tùy chỉnh kích thước, hương vị, trang trí đúng từng dòng bánh và xem giá dự kiến tức thì.'}
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.08, ease: EDITORIAL_EASE }}
              className="flex flex-wrap items-center gap-3 shrink-0"
            >
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => navigate('/banh-san')}
                className="px-5 py-3 rounded-full bg-white border border-brand-blue/20 text-brand-blue text-xs sm:text-sm font-semibold hover:border-brand-pink hover:text-brand-pink transition-colors whitespace-nowrap shadow-xs"
              >
                Cần gấp? Có sẵn hôm nay
              </motion.button>
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() =>
                  navigate(
                    activeCategoryObj && activeCategoryObj.customizable
                      ? `/tu-thiet-ke/${activeCategoryObj.slug}`
                      : '/tu-thiet-ke'
                  )
                }
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-brand-lime text-brand-blue text-xs sm:text-sm font-bold hover:bg-brand-lime-hover transition-colors whitespace-nowrap border border-brand-blue/10 shadow-xs"
              >
                <Sparkles className="w-4 h-4" />
                <span>Tự thiết kế mẫu riêng</span>
              </motion.button>
            </motion.div>
          </div>

          {/* Animated Category Tabs */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar overscroll-x-contain scroll-smooth">
              <button
                type="button"
                onClick={() => handleSelectCategory('all')}
                className={`relative whitespace-nowrap shrink-0 px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-colors ${
                  selectedCategory === 'all'
                    ? 'text-white'
                    : 'bg-white/95 text-brand-blue border border-brand-blue/12 hover:border-brand-pink'
                }`}
              >
                {selectedCategory === 'all' && (
                  <motion.span
                    layoutId="catalog-cat-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-brand-blue"
                  />
                )}
                <span className="relative z-10">Tất cả (18 dòng)</span>
              </button>

              {CATEGORIES.map((cat) => {
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleSelectCategory(cat.id)}
                    className={`relative whitespace-nowrap shrink-0 px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-colors ${
                      active
                        ? 'text-white'
                        : 'bg-white/95 text-brand-blue border border-brand-blue/12 hover:border-brand-pink'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="catalog-cat-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-brand-blue"
                      />
                    )}
                    <span className="relative z-10">{cat.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Contextual Format Sub-filter for Mousse & Tiramisu */}
            <AnimatePresence>
              {showMousseTiramisuFormatToggle && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                  className="rounded-2xl bg-brand-pink-soft/85 border border-brand-pink/25 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <span className="text-sm font-bold text-brand-blue">
                    Chọn quy cách cho dòng {activeCategoryObj?.name}:
                  </span>
                  <div className="flex items-center gap-2">
                    {[
                      { id: 'all', label: 'Tất cả (Ổ & Ly)' },
                      { id: 'whole_cake', label: 'Dạng Ổ bánh' },
                      { id: 'cup_set', label: 'Dạng Set ly' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setFormatFilter(opt.id as FormatFilter)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                          formatFilter === opt.id
                            ? 'bg-brand-blue text-white'
                            : 'bg-white text-brand-blue hover:bg-brand-lime'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Search, Format, Sort & Animated View Mode Switcher */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-4 relative">
                <Search className="w-4 h-4 text-brand-pink absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Tìm tên bánh, hương vị..."
                  className="w-full rounded-2xl border border-brand-blue/15 bg-white pl-11 pr-4 py-2.5 text-sm text-brand-blue placeholder:text-text-muted focus:border-brand-pink focus:outline-none"
                />
              </div>

              <div className="md:col-span-3">
                <select
                  value={formatFilter}
                  onChange={(e) => setFormatFilter(e.target.value as FormatFilter)}
                  aria-label="Lọc theo quy cách"
                  className="w-full rounded-2xl border border-brand-blue/15 bg-white px-4 py-2.5 text-sm text-brand-blue focus:border-brand-pink focus:outline-none"
                >
                  <option value="all">Tất cả quy cách</option>
                  <option value="whole_cake">Ổ bánh (Whole cake)</option>
                  <option value="mini">Bánh Mini / Bento</option>
                  <option value="cup_set">Set ly (Mousse / Tiramisu / Panna Cotta)</option>
                  <option value="set">Set hộp (Cupcake / Su kem / Combo)</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Sắp xếp"
                  className="w-full rounded-2xl border border-brand-blue/15 bg-white px-4 py-2.5 text-sm text-brand-blue focus:border-brand-pink focus:outline-none"
                >
                  <option value="default">Sắp xếp mặc định</option>
                  <option value="price_asc">Giá thấp đến cao</option>
                  <option value="price_desc">Giá cao đến thấp</option>
                </select>
              </div>

              <div className="md:col-span-3 flex items-center justify-end">
                <div
                  className="inline-flex rounded-full bg-white border border-brand-blue/15 p-1 w-full md:w-auto"
                  role="group"
                  aria-label="Chế độ xem bộ sưu tập"
                >
                  {[
                    { id: 'showcase' as const, label: 'Lookbook ngang', icon: GalleryHorizontalEnd },
                    { id: 'grid' as const, label: 'Bộ sưu tập', icon: LayoutGrid },
                  ].map((mode) => {
                    const Icon = mode.icon;
                    const active = viewMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setViewMode(mode.id)}
                        className={`relative flex-1 md:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                          active ? 'text-white' : 'text-text-muted hover:text-brand-blue'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="catalog-view-pill"
                            transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                            className="absolute inset-0 rounded-full bg-brand-blue"
                          />
                        )}
                        <Icon className="w-3.5 h-3.5 relative z-10" />
                        <span className="relative z-10">{mode.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          KINETIC BRAND MARQUEE & PATTERN BREAK — Matching Homepage Energy
         ===================================================================== */}
      <div
        aria-hidden="true"
        className="marquee-wrapper bg-brand-blue text-white py-2.5 overflow-hidden border-y border-brand-blue/15 select-none"
      >
        <div className="animate-marquee flex items-center gap-7 whitespace-nowrap">
          {[...COLLECTION_MARQUEE_ITEMS, ...COLLECTION_MARQUEE_ITEMS].map((item, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-7 text-[11px] sm:text-xs font-bold tracking-[0.14em] uppercase"
            >
              <span className={idx % 2 === 0 ? 'text-white' : 'text-brand-lime'}>{item}</span>
              <span className="w-1.5 h-1.5 rounded-full bg-brand-pink inline-block" />
            </span>
          ))}
        </div>
      </div>
      <BlockRibbonDivider colorA="#000F7F" colorB="#FFE6EC" colorC="#D6F000" />

      {/* =====================================================================
          2. COLLECTION GALLERY STAGE — Editorial Cream / Dotted Runway
         ===================================================================== */}
      <section
        ref={stageSectionRef}
        className="relative bg-brand-cream py-12 sm:py-16 min-h-[58vh] overflow-hidden"
      >
        {/* Ambient spotlight glow grounding the Lookbook center stage */}
        {viewMode === 'showcase' && filteredProducts.length > 0 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[54%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[540px] h-[380px] rounded-full bg-gradient-to-tr from-brand-pink-soft via-white/80 to-brand-lime/20 blur-3xl opacity-85"
          />
        )}

        {/* Flanking Interactive Stickers with Gentle Vertical Scroll Parallax */}
        {viewMode === 'showcase' && filteredProducts.length > 0 && (
          <>
            <motion.div
              aria-hidden="true"
              style={{ y: stageStickerLeftY }}
              whileHover={{ scale: 1.2, rotate: -14 }}
              transition={{ type: 'spring', stiffness: 380, damping: 14 }}
              className="hidden 2xl:block absolute left-8 top-44 z-10 w-20 -rotate-12 cursor-pointer"
            >
              <CakeCrushSticker variant="strawberry-slice" className="w-full" />
            </motion.div>

            <motion.div
              aria-hidden="true"
              style={{ y: stageStickerRightY }}
              whileHover={{ scale: 1.18, rotate: 16 }}
              transition={{ type: 'spring', stiffness: 380, damping: 14 }}
              className="hidden 2xl:block absolute right-8 bottom-24 z-10 w-20 rotate-12 cursor-pointer"
            >
              <CakeCrushSticker variant="croissant" className="w-full" />
            </motion.div>
          </>
        )}

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-6 flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted relative z-20">
          <span className="tabular-nums font-medium">
            Đang hiển thị <strong className="text-brand-blue">{filteredProducts.length}</strong> mẫu bánh
            {viewMode === 'showcase' && filteredProducts.length > 1
              ? ' · Kéo ngang, dùng phím ← → hoặc bấm mũi tên để lướt Lookbook'
              : ''}
          </span>
          {(selectedCategory !== 'all' || formatFilter !== 'all' || keyword.trim() !== '') && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-semibold text-brand-pink hover:underline"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Xóa bộ lọc</span>
            </button>
          )}
        </div>

        <AnimatePresence mode="wait">
          {/* ===============================================================
              LOOKBOOK HORIZONTAL RUNWAY MODE
             =============================================================== */}
          {filteredProducts.length > 0 && viewMode === 'showcase' && (
            <motion.div
              key="showcase-mode"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
              className="space-y-6 relative z-20"
            >
              {/* Mechanical Flip Counter + Live Active Spotlight Readout + Tactile Nav */}
              {filteredProducts.length > 1 && (
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Animated vertical rolling index */}
                    <div className="relative h-9 min-w-[3.25rem] px-3 rounded-full bg-brand-blue text-brand-lime flex items-center justify-center overflow-hidden shadow-xs">
                      <AnimatePresence mode="popLayout" initial={false}>
                        <motion.span
                          key={activeIndex}
                          initial={{ y: 16, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          exit={{ y: -16, opacity: 0 }}
                          transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                          className="font-display text-sm font-extrabold tabular-nums"
                        >
                          {String(activeIndex + 1).padStart(2, '0')}
                        </motion.span>
                      </AnimatePresence>
                    </div>

                    <span className="text-xs font-semibold text-text-muted tabular-nums">
                      / {String(filteredProducts.length).padStart(2, '0')}
                    </span>

                    {/* Live sliding category & flavor note */}
                    <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-brand-blue/15 min-w-0 overflow-hidden">
                      <AnimatePresence mode="wait">
                        <motion.div
                          key={activeProduct?.id || 'none'}
                          initial={{ opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -10 }}
                          transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                          className="flex items-center gap-2 text-xs truncate"
                        >
                          {activeProductCategory && (
                            <span className="font-extrabold text-brand-pink shrink-0">
                              {activeProductCategory.name}
                            </span>
                          )}
                          {activeStageMeta && (
                            <>
                              <span aria-hidden="true" className="text-brand-blue/30">
                                ·
                              </span>
                              <span className="text-text-muted truncate">
                                {activeStageMeta.backdropKicker}
                              </span>
                            </>
                          )}
                        </motion.div>
                      </AnimatePresence>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.92 }}
                      onClick={() => scrollToCard(activeIndex - 1)}
                      disabled={activeIndex === 0}
                      className="w-11 h-11 rounded-full bg-white border border-brand-blue/15 flex items-center justify-center text-brand-blue hover:bg-brand-blue hover:text-white disabled:opacity-35 transition-colors shadow-xs"
                      aria-label="Mẫu bánh trước"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.92 }}
                      onClick={() => scrollToCard(activeIndex + 1)}
                      disabled={activeIndex >= filteredProducts.length - 1}
                      className="w-11 h-11 rounded-full bg-white border border-brand-blue/15 flex items-center justify-center text-brand-blue hover:bg-brand-blue hover:text-white disabled:opacity-35 transition-colors shadow-xs"
                      aria-label="Mẫu bánh tiếp theo"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </motion.button>
                  </div>
                </div>
              )}

              {/* Break-out Lookbook Runway Rail */}
              <div
                ref={railRef}
                onScroll={handleRailScroll}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={stopDragging}
                onMouseLeave={stopDragging}
                className={`flex items-stretch gap-5 sm:gap-7 overflow-x-auto overscroll-x-contain no-scrollbar px-[11vw] sm:px-[calc(50%-168px)] lg:px-[calc(50%-180px)] pt-36 sm:pt-44 pb-12 select-none ${
                  isDraggingRail
                    ? 'snap-none cursor-grabbing'
                    : 'snap-x snap-proximity cursor-grab'
                }`}
              >
                {filteredProducts.map((product, idx) => {
                  const isActive = idx === activeIndex;
                  const offset = idx - activeIndex;

                  return (
                    <LookbookRunwayCard
                      key={product.id}
                      product={product}
                      idx={idx}
                      offset={offset}
                      isActive={isActive}
                      cardRef={(el) => {
                        cardRefs.current[idx] = el;
                      }}
                      onCardClick={() => {
                        if (didDragRef.current) {
                          didDragRef.current = false;
                          return;
                        }
                        if (isActive) {
                          navigate(`/banh/${product.slug}`);
                        } else {
                          scrollToCard(idx);
                        }
                      }}
                      onActionClick={(e) => {
                        e.stopPropagation();
                        if (isActive) {
                          navigate(`/banh/${product.slug}`);
                        } else {
                          scrollToCard(idx);
                        }
                      }}
                    />
                  );
                })}
              </div>

              {/* Interactive Runway Scrubber & Quick-Jump Progress Track */}
              {filteredProducts.length > 1 && (
                <div className="max-w-xl mx-auto px-4 sm:px-6 space-y-3">
                  {/* Smooth spring progress bar */}
                  <div className="relative h-1.5 rounded-full bg-brand-blue/10 overflow-hidden">
                    <motion.div
                      className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-brand-pink via-brand-blue to-brand-pink origin-left"
                      animate={{ width: `${Math.max(8, progressRatio * 100)}%` }}
                      transition={{ type: 'spring', stiffness: 300, damping: 28 }}
                    />
                  </div>

                  {/* Clickable quick-jump dots for effortless browsing */}
                  <div
                    className="flex items-center justify-center flex-wrap gap-1.5"
                    role="tablist"
                    aria-label="Chọn nhanh mẫu bánh trên Lookbook"
                  >
                    {filteredProducts.map((item, idx) => {
                      const active = idx === activeIndex;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          aria-label={`Xem ${item.name}`}
                          onClick={() => scrollToCard(idx)}
                          className={`h-2.5 rounded-full transition-[width,background-color] duration-200 ${
                            active
                              ? 'w-7 bg-brand-blue'
                              : 'w-2.5 bg-brand-blue/20 hover:bg-brand-pink/70'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* ===============================================================
              EDITORIAL COLLECTION GRID MODE
             =============================================================== */}
          {filteredProducts.length > 0 && viewMode === 'grid' && (
            <motion.div
              key="grid-mode"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-20"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
                {filteredProducts.map((product, idx) => {
                  const cat = getCategoryById(product.categoryId);
                  const starting = getProductStartingQuote(product);
                  const stageMeta = getCakeStageMeta(product.name, product.categoryId);
                  const tone = GRID_STAGE_TONES[idx % GRID_STAGE_TONES.length];
                  const staggerOffset =
                    idx % 3 === 1 ? 'lg:translate-y-4' : idx % 3 === 2 ? 'lg:translate-y-1' : '';

                  return (
                    <EditorialReveal
                      key={product.id}
                      delay={(idx % 3) * 0.05}
                      className={staggerOffset}
                    >
                      <motion.article
                        whileHover={{ y: -6, rotate: idx % 2 === 0 ? -0.5 : 0.5 }}
                        transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                        onClick={() => navigate(`/banh/${product.slug}`)}
                        className="group relative cursor-pointer rounded-[2rem] border border-brand-blue/10 bg-white p-3.5 transition-colors hover:border-brand-pink flex flex-col h-full shadow-xs hover:shadow-[0_22px_40px_-18px_rgba(0,15,127,0.22)]"
                      >
                        {product.featured && (
                          <WashiTape
                            color={idx % 2 === 0 ? 'lime' : 'pink'}
                            className="absolute -top-2 left-8 z-20 -rotate-3 opacity-90"
                          />
                        )}

                        <CakeCutoutStage
                          src={product.photos[0]}
                          alt={product.name}
                          backdropTitle={stageMeta.backdropTitle}
                          backdropKicker={stageMeta.backdropKicker}
                          tone={tone}
                          pattern={stageMeta.pattern}
                          aspectClassName="aspect-[4/3.5]"
                          className="rounded-[1.5rem]"
                          enableParallax
                          parallaxDepth={idx % 3 === 1 ? 15 : idx % 3 === 2 ? 10 : 12}
                        >
                          {starting.fromPriceVnd && (
                            <span className="absolute bottom-3 right-3 z-20 px-3 py-1 rounded-full bg-brand-blue text-white text-xs font-extrabold tabular-nums shadow-sm group-hover:bg-brand-lime group-hover:text-brand-blue transition-colors">
                              Từ {formatVnd(starting.fromPriceVnd)}
                            </span>
                          )}
                        </CakeCutoutStage>

                        <div className="pt-4 px-2 pb-2 space-y-2 flex-1 flex flex-col">
                          <div className="flex items-center justify-between gap-2 text-xs text-text-muted">
                            <span className="font-semibold text-brand-pink">{cat?.name}</span>
                            <span className="text-[11px] font-bold text-brand-blue/35 tabular-nums">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                          </div>

                          <h2 className="text-xl font-extrabold text-brand-blue group-hover:text-brand-pink transition-colors leading-snug">
                            {product.name}
                          </h2>

                          <p className="text-sm text-text-muted line-clamp-2 leading-relaxed flex-1">
                            {product.shortDescription}
                          </p>

                          <div className="pt-3 mt-1 border-t border-brand-blue/10 flex items-center justify-between">
                            <span className="text-xs font-semibold text-text-muted">
                              {starting.fromPriceVnd ? 'Tùy chỉnh size & vị' : 'Cần tư vấn báo giá'}
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-brand-blue group-hover:text-brand-pink transition-colors">
                              <span>Xem chi tiết</span>
                              <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                            </span>
                          </div>
                        </div>
                      </motion.article>
                    </EditorialReveal>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* EMPTY STATE */}
          {filteredProducts.length === 0 && (
            <motion.div
              key="empty-mode"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 relative z-20"
            >
              <div className="rounded-[2.25rem] border border-brand-blue/12 bg-white py-16 px-6 text-center space-y-4 shadow-xs">
                <div className="w-16 mx-auto">
                  <CakeCrushSticker variant="cherry-slice" className="w-full" />
                </div>
                <p className="text-xl font-extrabold text-brand-blue">
                  Chưa tìm thấy mẫu bánh khớp với bộ lọc hiện tại
                </p>
                <p className="text-sm text-text-muted max-w-md mx-auto">
                  Thử đặt lại bộ lọc hoặc chuyển sang Studio Tự thiết kế để phác họa mẫu bánh theo ý riêng của bạn.
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brand-blue text-white text-sm font-semibold hover:bg-brand-blue-hover transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Đặt lại bộ lọc</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/tu-thiet-ke')}
                    className="px-6 py-3 rounded-full bg-brand-lime text-brand-blue text-sm font-bold hover:bg-brand-lime-hover transition-colors"
                  >
                    Mở Studio Tự thiết kế
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* =====================================================================
          3. EVENT & BESPOKE CALLOUT BAND — Starry Navy Collage transitioning to Footer
         ===================================================================== */}
      <SquiggleDivider topBgColor="#FDF7F0" bottomBgColor="#000F7F" strokeColor="#D6F000" />
      <section
        ref={bespokeRef}
        style={STARRY_NAVY_PATTERN_STYLE}
        className="relative text-white py-16 sm:py-20 overflow-hidden"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Left Bespoke Copy & Actions */}
          <EditorialReveal className="lg:col-span-7 space-y-5 relative z-10">
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-brand-lime">
              Made Just For You
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-white leading-[1.08] tracking-[-0.02em]">
              Mỗi dịp đặc biệt, một chiếc bánh{' '}
              <span className="text-brand-lime italic font-bold">thật riêng.</span>
            </h2>
            <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-xl">
              Từ ý tưởng nhỏ xinh đến những buổi tiệc đáng nhớ, Cake Crush cùng bạn phác họa sắc màu, chọn hương vị và chăm chút từng đường kem phù hợp với khoảnh khắc của riêng bạn.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => navigate('/tu-thiet-ke')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-brand-lime text-brand-blue text-sm font-extrabold hover:bg-white transition-colors whitespace-nowrap shadow-md"
              >
                <Sparkles className="w-4 h-4" />
                <span>Tự thiết kế bánh</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => navigate('/lien-he?topic=event')}
                className="px-6 py-3.5 rounded-full border border-white/35 text-white text-sm font-semibold hover:bg-white hover:text-brand-blue transition-colors whitespace-nowrap"
              >
                Tư vấn bánh sự kiện
              </motion.button>
            </div>
          </EditorialReveal>

          {/* Right Layered Studio Polaroid Collage with Scroll Parallax & Official Stickers */}
          <div className="lg:col-span-5 relative flex items-center justify-center py-4 lg:py-0">
            <div className="relative w-full max-w-[23rem] h-[270px] sm:h-[295px]">
              {/* Back Polaroid: Real Crush Club Box */}
              <motion.div
                style={{ y: bespokePhotoBackY }}
                whileHover={{ rotate: -2, scale: 1.03 }}
                transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                onClick={() => navigate('/tu-thiet-ke')}
                className="cursor-pointer absolute left-0 top-5 w-[58%] bg-white p-2.5 pb-6 shadow-xl -rotate-6 border border-brand-blue/10"
              >
                <WashiTape
                  color="lime"
                  className="absolute -top-2.5 left-1/2 -translate-x-1/2 -rotate-3"
                />
                <div className="aspect-[4/4.3] overflow-hidden bg-brand-pink-soft">
                  <img
                    src="/assets/aistudio/image_b64d555b.png"
                    alt="Hộp bánh phiên bản Crush Club"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="mt-2 text-[10px] font-bold text-brand-blue text-center truncate">
                  Crush Club Box
                </p>
              </motion.div>

              {/* Front Polaroid: Cake Crush Baker Piping */}
              <motion.div
                style={{ y: bespokePhotoFrontY }}
                whileHover={{ rotate: 1, scale: 1.04 }}
                transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                onClick={() => navigate('/tu-thiet-ke')}
                className="cursor-pointer absolute right-0 top-0 w-[62%] bg-brand-cream p-2.5 pb-7 shadow-2xl rotate-[4deg] border border-brand-blue/10 z-10"
              >
                <WashiTape
                  color="pink"
                  className="absolute -top-2.5 right-6 rotate-6"
                />
                <div className="aspect-[4/4.2] overflow-hidden bg-brand-pink-soft">
                  <img
                    src={studioVnBakerImg}
                    alt="Thợ bánh Cake Crush tỉ mỉ bắt kem hoàn thiện mẫu đặt riêng"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="mt-2 text-[10px] font-bold text-brand-blue text-center truncate">
                  Handcrafted at Cake Crush Studio
                </p>
              </motion.div>

              {/* Interactive Official Cake Crush Sticker overlapping collage corner */}
              <motion.button
                type="button"
                onClick={() => navigate('/tu-thiet-ke')}
                aria-label="Our cakes, your crush — Mở Studio tự thiết kế"
                whileHover={{ scale: 1.18, rotate: -6, y: -4 }}
                whileTap={{ scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 420, damping: 16 }}
                className="absolute -bottom-3 left-[36%] z-20 w-20 sm:w-24 -rotate-6 cursor-pointer"
              >
                <CakeCrushSticker variant="pancake-tag" className="w-full" />
              </motion.button>

              <motion.div
                aria-hidden="true"
                whileHover={{ scale: 1.3, rotate: 24 }}
                transition={{ type: 'spring', stiffness: 420, damping: 14 }}
                className="absolute -top-4 left-[38%] z-20 w-11 h-9 cursor-pointer"
              >
                <CakeCrushSticker variant="star-cluster" className="w-full h-full" />
              </motion.div>
            </div>
          </div>
        </div>
      </section>
      <WaveDivider topBgClass="bg-brand-blue" fillColor="#FFE6EC" flip />
    </div>
  );
}
