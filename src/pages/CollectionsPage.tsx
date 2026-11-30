import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'motion/react';
import { ArrowRight, ArrowUpRight, Clock, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MomentPhotoItem } from '../types/collections';
import { getProductBySlug } from '../data/catalog';
import {
  getCollectionOrderingNotice,
  getLocalTodayIso,
  isCollectionAcceptingOrders,
  isCollectionVisiblePublicly,
} from '../data/collectionsStore';
import { formatVnd, getProductStartingQuote } from '../services/pricingAdapter';
import {
  BlockRibbonDivider,
  CakeCrushSticker,
  EDITORIAL_EASE,
  EditorialReveal,
  NotebookPunchHeader,
  ScallopLip,
  SquiggleDivider,
  WashiTape,
} from '../components/EditorialMotion';
import { CakeCutoutStage, getCakeStageMeta } from '../components/CakeCutoutStage';

export function CollectionsPage() {
  const { collections, moments, publishedProducts, navigate, search } = useApp();
  const [lightboxMoment, setLightboxMoment] = useState<MomentPhotoItem | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);
  const showcaseRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const stickerLeftY = useTransform(scrollYProgress, [0, 1], [0, -34]);
  const stickerRightY = useTransform(scrollYProgress, [0, 1], [0, 28]);

  const todayIso = useMemo(() => getLocalTodayIso(), []);

  const visibleCollections = useMemo(
    () =>
      [...collections]
        .filter((c) => isCollectionVisiblePublicly(c, todayIso))
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [collections, todayIso]
  );

  const requestedTab = useMemo(() => {
    const params = new URLSearchParams(search);
    return params.get('tab') || '';
  }, [search]);

  const [activeSlug, setActiveSlug] = useState<string>(() => {
    if (requestedTab && visibleCollections.some((c) => c.slug === requestedTab)) {
      return requestedTab;
    }
    return visibleCollections[0]?.slug || '';
  });

  useEffect(() => {
    if (requestedTab && visibleCollections.some((c) => c.slug === requestedTab)) {
      setActiveSlug(requestedTab);
      return;
    }
    if (!visibleCollections.some((c) => c.slug === activeSlug)) {
      setActiveSlug(visibleCollections[0]?.slug || '');
    }
  }, [requestedTab, visibleCollections, activeSlug]);

  const activeCollection = useMemo(
    () => visibleCollections.find((c) => c.slug === activeSlug) || visibleCollections[0] || null,
    [visibleCollections, activeSlug]
  );

  const activeProducts = useMemo(() => {
    if (!activeCollection) return [];
    const collectionAcceptsOrders = isCollectionAcceptingOrders(activeCollection, todayIso);
    const isFutureOrderWindow = Boolean(
      activeCollection.acceptingOrders &&
        activeCollection.orderStartDate &&
        todayIso < activeCollection.orderStartDate
    );

    return [...activeCollection.relatedProducts]
      .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999))
      .map((link) => {
        const product =
          publishedProducts.find((p) => p.slug === link.productSlug) ||
          getProductBySlug(link.productSlug);
        if (!product) return null;
        const starting = getProductStartingQuote(product);
        const displayTitle = link.seasonalTitle?.trim() || product.name;
        const hasSeasonalPhoto = Boolean(link.seasonalImage && link.seasonalImage.trim());
        const displayPrice =
          typeof link.seasonalPriceVnd === 'number' && link.seasonalPriceVnd > 0
            ? formatVnd(link.seasonalPriceVnd)
            : starting.fromPriceVnd
              ? `Từ ${formatVnd(starting.fromPriceVnd)}`
              : 'Liên hệ tư vấn';
        const canOrder = collectionAcceptsOrders && link.isOrderable;
        const statusLabel = isFutureOrderWindow ? 'Sắp mở đặt' : 'Chỉ xem tham khảo';

        return {
          link,
          product,
          displayTitle,
          hasSeasonalPhoto,
          displayPrice,
          canOrder,
          statusLabel,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
  }, [activeCollection, publishedProducts, todayIso]);

  const orderingNotice = useMemo(
    () => (activeCollection ? getCollectionOrderingNotice(activeCollection, todayIso) : null),
    [activeCollection, todayIso]
  );

  const visibleMoments = useMemo(
    () =>
      [...moments]
        .filter((m) => m.enabled)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .slice(0, 6),
    [moments]
  );

  const selectCollectionAndScroll = (slug: string) => {
    setActiveSlug(slug);
    if (showcaseRef.current) {
      showcaseRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const gridColumnClass =
    activeProducts.length === 1
      ? 'grid-cols-1 max-w-sm mx-auto'
      : activeProducts.length === 2
        ? 'grid-cols-1 sm:grid-cols-2 max-w-3xl mx-auto'
        : activeProducts.length === 3
          ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
          : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';

  return (
    <div className="overflow-x-clip -mb-20">
      {/* =====================================================================
          1. EDITORIAL HERO — Kept intact per design specification
         ===================================================================== */}
      <section
        ref={heroRef}
        className="relative bg-editorial-grid pt-4 pb-16 sm:pb-20 lg:pb-24 overflow-hidden"
      >
        <ScallopLip className="-mt-4 mb-8 lg:mb-12" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left Copy */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.52, ease: EDITORIAL_EASE }}
              className="lg:col-span-6 space-y-6 relative z-10"
            >
              <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.2em] text-brand-pink">
                CAKE CRUSH COLLECTIONS
              </p>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[4rem] font-extrabold text-brand-blue tracking-[-0.03em] leading-[1.01] text-balance">
                Sweet moments,{' '}
                <span className="relative inline-block text-brand-pink italic font-bold">
                  beautifully made.
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 260 18"
                    fill="none"
                    className="absolute -bottom-2 left-0 w-full h-3.5 text-brand-lime pointer-events-none"
                    preserveAspectRatio="none"
                  >
                    <path
                      d="M4 12 C 70 4, 180 3, 256 10"
                      stroke="currentColor"
                      strokeWidth="5.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h1>

              <p className="text-base sm:text-lg text-text-body/90 leading-relaxed max-w-lg pt-1">
                Khám phá những chiếc bánh dành riêng cho mùa lễ, những xu hướng mới và các dịp thật đặc biệt.
              </p>
            </motion.div>

            {/* Right Editorial Photo Collage Preview */}
            <div className="lg:col-span-6 relative">
              <div className="relative mx-auto max-w-lg min-h-[290px] sm:min-h-[360px] flex items-center justify-center">
                <motion.div
                  style={{ y: stickerLeftY }}
                  className="hidden sm:block absolute -top-5 -left-3 z-30 w-24 -rotate-10"
                >
                  <CakeCrushSticker variant="joy" className="w-full" />
                </motion.div>

                <motion.div
                  style={{ y: stickerRightY }}
                  className="hidden sm:block absolute -bottom-5 right-2 z-30 w-16 rotate-12"
                >
                  <CakeCrushSticker variant="scallop-logo" className="w-full" />
                </motion.div>

                {/* Back tilted Polaroid */}
                <motion.div
                  initial={{ opacity: 0, rotate: 6, y: 16 }}
                  animate={{ opacity: 1, rotate: 5, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.12, ease: EDITORIAL_EASE }}
                  onClick={() => {
                    if (visibleCollections[1]) {
                      selectCollectionAndScroll(visibleCollections[1].slug);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if ((e.key === 'Enter' || e.key === ' ') && visibleCollections[1]) {
                      e.preventDefault();
                      selectCollectionAndScroll(visibleCollections[1].slug);
                    }
                  }}
                  className="hidden sm:block absolute right-0 top-4 w-56 bg-editorial-gingham-pink p-2.5 border border-brand-pink/35 shadow-lg cursor-pointer hover:rotate-2 transition-transform"
                >
                  <div className="bg-white p-1.5 pb-3">
                    <div className="aspect-[4/3.6] overflow-hidden bg-brand-cream">
                      <img
                        src={visibleCollections[1]?.coverImage || '/assets/aistudio/image_b64d555b.png'}
                        alt={visibleCollections[1]?.title || 'Bộ sưu tập Cake Crush'}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <p className="text-[11px] font-bold text-brand-blue mt-2 truncate">
                      {visibleCollections[1]?.tabLabel || 'Crush Club Edition'}
                    </p>
                  </div>
                </motion.div>

                {/* Front Hero Polaroid */}
                <motion.div
                  initial={{ opacity: 0, rotate: -4, y: 18 }}
                  animate={{ opacity: 1, rotate: -2.5, y: 0 }}
                  whileHover={{ rotate: 0, y: -4 }}
                  transition={{ duration: 0.55, ease: EDITORIAL_EASE }}
                  onClick={() => {
                    if (visibleCollections[0]) {
                      selectCollectionAndScroll(visibleCollections[0].slug);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if ((e.key === 'Enter' || e.key === ' ') && visibleCollections[0]) {
                      e.preventDefault();
                      selectCollectionAndScroll(visibleCollections[0].slug);
                    }
                  }}
                  className="relative z-20 w-72 sm:w-80 sm:-translate-x-10 bg-white p-3.5 pb-5 border border-brand-blue/15 shadow-[0_20px_42px_rgba(0,15,127,0.16)] cursor-pointer"
                >
                  <WashiTape
                    color="pink"
                    className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-24 -rotate-2 z-20"
                  />
                  <div className="aspect-[4/3.7] overflow-hidden bg-brand-cream">
                    <img
                      src={visibleCollections[0]?.coverImage || '/assets/aistudio/image_d2b4ca1b.png'}
                      alt={visibleCollections[0]?.title || 'Bộ sưu tập nổi bật Cake Crush'}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="pt-3.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-brand-pink truncate">
                        {visibleCollections[0]?.tabLabel || 'Seasonal Highlight'}
                      </p>
                      <p className="text-sm font-extrabold text-brand-blue truncate">
                        {visibleCollections[0]?.title || 'Giáng sinh ngọt ngào'}
                      </p>
                    </div>
                    <span className="w-8 h-8 rounded-full bg-brand-lime text-brand-blue flex items-center justify-center shrink-0">
                      <ArrowUpRight className="w-4 h-4" />
                    </span>
                  </div>
                </motion.div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <BlockRibbonDivider colorA="#000F7F" colorB="#FFE6EC" colorC="#F0547A" />

      {/* =====================================================================
          2. SINGLE-LEVEL COLLECTION TABS + SPIRAL NOTEBOOK PRODUCT GRID
             Inspired by editorial spiral lookbook board
         ===================================================================== */}
      <section
        id="collections-showcase"
        ref={showcaseRef}
        className="relative bg-brand-pink py-12 sm:py-16 lg:py-20 scroll-mt-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-7 sm:space-y-9">
          {visibleCollections.length === 0 ? (
            <div className="bg-[#FFFDF9] border-2 border-brand-blue/15 p-10 sm:p-14 text-center space-y-4 shadow-[0_20px_50px_rgba(0,15,127,0.18)]">
              <p className="font-display text-2xl font-extrabold text-brand-blue">
                Bộ sưu tập mới đang được chuẩn bị
              </p>
              <p className="text-sm text-text-muted max-w-md mx-auto">
                Trong lúc chờ mùa lễ tiếp theo, bạn có thể khám phá các mẫu bánh đặt trước hiện có tại Cake Crush.
              </p>
              <button
                type="button"
                onClick={() => navigate('/banh')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brand-blue text-white text-sm font-bold hover:bg-brand-pink transition-colors"
              >
                <span>Xem menu đặt trước</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <>
              {/* Single-Row Dynamic Collection Tabs (Horizontal Scroll on Mobile) */}
              <div className="flex justify-center">
                <div
                  role="tablist"
                  aria-label="Chọn bộ sưu tập"
                  className="inline-flex items-center gap-1.5 sm:gap-2 max-w-full overflow-x-auto no-scrollbar flex-nowrap bg-[#FFFDF9]/95 p-1.5 sm:p-2 rounded-full border-2 border-brand-blue shadow-[0_8px_0_rgba(0,15,127,0.22)]"
                >
                  {visibleCollections.map((col) => {
                    const isSelected = activeCollection?.id === col.id;
                    return (
                      <button
                        key={col.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => setActiveSlug(col.slug)}
                        className={`relative px-4 sm:px-5 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isSelected
                            ? 'text-white'
                            : 'text-brand-blue/80 hover:text-brand-blue hover:bg-brand-pink-soft/75'
                        }`}
                      >
                        {isSelected && (
                          <motion.span
                            layoutId="activeCollectionTabPill"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-full bg-brand-blue"
                          />
                        )}
                        <span className="relative z-10 inline-flex items-center gap-1.5">
                          {isSelected && (
                            <span
                              aria-hidden="true"
                              className="w-1.5 h-1.5 rounded-full bg-brand-lime"
                            />
                          )}
                          <span>{col.tabLabel}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Spiral-Notebook Editorial Product Showcase Board */}
              {activeCollection && (
                <div className="relative bg-[#FFFDF9] border-2 border-brand-blue shadow-[0_24px_56px_rgba(0,15,127,0.22)]">
                  {/* Spiral Ring Punch-Hole Header */}
                  <div className="pt-1.5 px-2 sm:px-4">
                    <NotebookPunchHeader holeColor="#F0547A" ringColor="#000F7F" />
                  </div>

                  {/* Subtle Editorial Sticker Accents on Desktop */}
                  <CakeCrushSticker
                    variant="lime-seal"
                    className="hidden lg:block absolute -top-7 -right-5 w-18 rotate-12 z-20"
                  />
                  <CakeCrushSticker
                    variant="strawberry-slice"
                    className="hidden lg:block absolute -bottom-6 -left-5 w-16 -rotate-12 z-20"
                  />

                  <div className="px-4 sm:px-8 lg:px-12 pt-5 pb-10 sm:pt-7 sm:pb-12">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={activeCollection.id}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
                        className="space-y-8 sm:space-y-10"
                      >
                        {/* Centered Collection Title & 1-Sentence Subtitle */}
                        <div className="max-w-2xl mx-auto text-center space-y-2.5">
                          <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.2em] text-brand-pink">
                            {activeCollection.tabLabel}
                          </p>
                          <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-brand-blue tracking-[-0.025em] leading-[1.06]">
                            {activeCollection.title}
                          </h2>
                          {activeCollection.subtitle && (
                            <p className="text-sm sm:text-base text-text-muted leading-relaxed">
                              {activeCollection.subtitle}
                            </p>
                          )}

                          {/* Calm 1-line notice only when collection is visible publicly before/after ordering */}
                          {orderingNotice && (
                            <p className="inline-flex items-center justify-center gap-1.5 pt-1 text-xs sm:text-sm font-semibold text-brand-pink">
                              <Clock className="w-3.5 h-3.5 shrink-0" />
                              <span>{orderingNotice}</span>
                            </p>
                          )}
                        </div>

                        {/* Hairline-Bordered Editorial Product Grid */}
                        <div className="border border-brand-blue/25 bg-brand-blue/20 overflow-hidden">
                          <div className={`grid gap-px ${gridColumnClass}`}>
                            {activeProducts.map(
                              (
                                {
                                  link,
                                  product,
                                  displayTitle,
                                  hasSeasonalPhoto,
                                  displayPrice,
                                  canOrder,
                                  statusLabel,
                                },
                                idx
                              ) => {
                                const stageMeta = getCakeStageMeta(
                                  product.name,
                                  product.categoryId
                                );

                                const cardInner = (
                                  <>
                                    {/* Top Editorial Micro-Index Row */}
                                    <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-brand-blue/55 pb-3.5">
                                      <span className="tabular-nums">
                                        {String(idx + 1).padStart(2, '0')}
                                      </span>
                                      <span className="truncate text-right text-brand-pink/85">
                                        {activeCollection.tabLabel}
                                      </span>
                                    </div>

                                    {/* Prominent Cake Visual Stage */}
                                    <div className="relative mb-4">
                                      {hasSeasonalPhoto ? (
                                        <div className="aspect-square overflow-hidden bg-brand-cream border border-brand-blue/8">
                                          <img
                                            src={link.seasonalImage}
                                            alt={displayTitle}
                                            referrerPolicy="no-referrer"
                                            className={`w-full h-full object-cover object-center transition-transform duration-500 ${
                                              canOrder
                                                ? 'group-hover:scale-[1.05]'
                                                : 'saturate-[0.92]'
                                            }`}
                                          />
                                        </div>
                                      ) : (
                                        <CakeCutoutStage
                                          src={product.photos[0]}
                                          alt={displayTitle}
                                          backdropTitle={stageMeta.backdropTitle}
                                          backdropKicker={stageMeta.backdropKicker}
                                          tone={idx % 2 === 0 ? 'cream' : 'blush'}
                                          pattern={stageMeta.pattern}
                                          posterSize="sm"
                                          aspectClassName="aspect-square"
                                        />
                                      )}
                                    </div>

                                    {/* Cake Name & Short Note */}
                                    <div className="space-y-1.5 flex-1">
                                      <h3
                                        className={`font-display text-lg sm:text-[1.2rem] font-extrabold leading-snug transition-colors ${
                                          canOrder
                                            ? 'text-brand-blue group-hover:text-brand-pink'
                                            : 'text-brand-blue/85'
                                        }`}
                                      >
                                        {displayTitle}
                                      </h3>
                                      <p className="text-xs text-text-muted leading-relaxed line-clamp-2">
                                        {link.customNote || product.shortDescription}
                                      </p>
                                    </div>

                                    {/* Price + Action Row */}
                                    <div className="mt-5 pt-3.5 border-t border-brand-blue/12 flex items-center justify-between gap-2">
                                      <span className="text-sm font-extrabold text-brand-blue tabular-nums">
                                        {displayPrice}
                                      </span>
                                      {canOrder ? (
                                        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-brand-pink group-hover:text-brand-blue transition-colors shrink-0">
                                          <span>Chọn mẫu</span>
                                          <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                                        </span>
                                      ) : (
                                        <span className="text-[11px] font-semibold text-text-muted shrink-0">
                                          {statusLabel}
                                        </span>
                                      )}
                                    </div>
                                  </>
                                );

                                if (canOrder) {
                                  return (
                                    <button
                                      key={link.id}
                                      type="button"
                                      onClick={() => navigate(`/banh/${product.slug}`)}
                                      className="group text-left bg-[#FFFDF9] hover:bg-brand-cream/85 p-5 sm:p-6 flex flex-col justify-between transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-brand-pink"
                                    >
                                      {cardInner}
                                    </button>
                                  );
                                }

                                return (
                                  <div
                                    key={link.id}
                                    className="bg-[#FAF6F0] p-5 sm:p-6 flex flex-col justify-between"
                                  >
                                    {cardInner}
                                  </div>
                                );
                              }
                            )}
                          </div>
                        </div>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* Playful Squiggle Transition into Subdued Sweet Memories Wall */}
      <SquiggleDivider topBgColor="#F0547A" bottomBgColor="#FFFDF9" strokeColor="#000F7F" />

      {/* =====================================================================
          3. SWEET MEMORIES — Subdued Editorial Photo Wall (4–6 real photos)
         ===================================================================== */}
      {visibleMoments.length > 0 && (
        <section className="bg-editorial-grid py-14 sm:py-20">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <EditorialReveal>
              <div className="max-w-xl mx-auto text-center space-y-2">
                <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-brand-blue tracking-tight">
                  Sweet Memories.
                </h2>
                <p className="text-sm sm:text-base text-text-muted leading-relaxed">
                  Một chút ngọt ngào từ những mùa lễ đã qua tại Cake Crush.
                </p>
              </div>
            </EditorialReveal>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-5 sm:gap-7">
              {visibleMoments.map((moment, idx) => {
                const tiltClass =
                  idx % 3 === 0
                    ? '-rotate-[1.4deg]'
                    : idx % 3 === 1
                      ? 'rotate-[1.2deg]'
                      : '-rotate-[0.8deg]';

                return (
                  <EditorialReveal key={moment.id} delay={(idx % 3) * 0.06}>
                    <button
                      type="button"
                      onClick={() => setLightboxMoment(moment)}
                      className={`relative w-full group text-left bg-white p-2.5 sm:p-3 pb-3.5 sm:pb-4 border border-brand-blue/12 shadow-[0_10px_24px_rgba(0,15,127,0.09)] transition-all duration-300 hover:rotate-0 hover:-translate-y-1 hover:shadow-lg cursor-pointer ${tiltClass}`}
                    >
                      {idx % 2 === 0 && (
                        <WashiTape
                          color={idx % 4 === 0 ? 'pink' : 'lime'}
                          className="absolute -top-2 left-1/2 -translate-x-1/2 w-14 h-3.5 -rotate-2 z-20"
                        />
                      )}
                      <div className="aspect-square overflow-hidden bg-brand-cream">
                        <img
                          src={moment.image}
                          alt={moment.caption}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                      <p className="text-xs font-semibold text-brand-blue/90 mt-2.5 px-0.5 leading-snug line-clamp-2">
                        {moment.caption}
                      </p>
                    </button>
                  </EditorialReveal>
                );
              })}
            </div>
          </div>
        </section>
      )}

      <BlockRibbonDivider colorA="#000F7F" colorB="#F0547A" colorC="#FFE6EC" />

      {/* Clean Zoom-Only Lightbox (Image + Caption Only) */}
      <AnimatePresence>
        {lightboxMoment && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-brand-blue/75 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setLightboxMoment(null)}
            role="dialog"
            aria-modal="true"
            aria-label={lightboxMoment.caption}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
              className="w-full max-w-lg bg-white p-4 sm:p-5 border-2 border-brand-blue shadow-2xl space-y-3.5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-bold text-brand-blue leading-snug pt-0.5">
                  {lightboxMoment.caption}
                </p>
                <button
                  type="button"
                  onClick={() => setLightboxMoment(null)}
                  className="p-1.5 rounded-full text-text-muted hover:bg-brand-pink-soft hover:text-brand-blue shrink-0 transition-colors"
                  aria-label="Đóng ảnh"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="relative aspect-[4/3.6] overflow-hidden bg-brand-cream border border-brand-blue/10">
                <img
                  src={lightboxMoment.image}
                  alt={lightboxMoment.caption}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
