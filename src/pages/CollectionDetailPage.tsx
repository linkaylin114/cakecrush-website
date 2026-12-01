import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Archive,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getCategoryById, getProductBySlug } from '../data/catalog';
import {
  getCollectionOrderingNotice,
  getLocalTodayIso,
  isCollectionAcceptingOrders,
  isCollectionVisiblePublicly,
} from '../data/collectionsStore';
import { formatVnd, getProductStartingQuote } from '../services/pricingAdapter';
import { CollectionPhoto } from '../types/collections';
import {
  BlockRibbonDivider,
  CakeCrushSticker,
  EDITORIAL_EASE,
  EditorialReveal,
  ScallopLip,
  SquiggleDivider,
  WashiTape,
} from '../components/EditorialMotion';
import { CakeCutoutStage, getCakeStageMeta } from '../components/CakeCutoutStage';

interface CollectionDetailPageProps {
  slug: string;
}

export function CollectionDetailPage({ slug }: CollectionDetailPageProps) {
  const { collections, navigate } = useApp();
  const [activeLightbox, setActiveLightbox] = useState<CollectionPhoto | null>(null);

  const todayIso = useMemo(() => getLocalTodayIso(), []);

  const collection = useMemo(
    () => collections.find((c) => c.slug === slug && isCollectionVisiblePublicly(c, todayIso)),
    [collections, slug, todayIso]
  );

  const otherCollections = useMemo(
    () =>
      collections
        .filter((c) => isCollectionVisiblePublicly(c, todayIso) && c.slug !== slug)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .slice(0, 3),
    [collections, slug, todayIso]
  );

  if (!collection) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-5">
        <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-brand-pink">
          CAKE CRUSH COLLECTIONS
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-brand-blue">
          Không tìm thấy bộ sưu tập này
        </h1>
        <p className="text-sm sm:text-base text-text-muted">
          Bộ sưu tập có thể đã được ẩn hoặc thay đổi đường dẫn. Bạn có thể xem các bộ sưu tập đang hiển thị tại trang Bộ sưu tập nhé.
        </p>
        <button
          type="button"
          onClick={() => navigate('/bo-suu-tap')}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brand-blue text-white text-sm font-bold hover:bg-brand-pink transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại trang Bộ sưu tập</span>
        </button>
      </div>
    );
  }

  const isAcceptingOrders = isCollectionAcceptingOrders(collection, todayIso);
  const isArchived = !isAcceptingOrders;
  const orderingNotice = getCollectionOrderingNotice(collection, todayIso);

  const resolvedProducts = [...collection.relatedProducts]
    .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999))
    .map((link) => {
      const product = getProductBySlug(link.productSlug);
      if (!product) return null;
      return {
        link,
        product,
        canOrder: isAcceptingOrders && link.isOrderable,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  return (
    <div className="overflow-x-clip -mb-20">
      {/* =====================================================================
          1. COLLECTION DETAIL HERO
         ===================================================================== */}
      <section className="relative bg-editorial-grid pt-4 pb-16 sm:pb-22">
        <ScallopLip className="-mt-4 mb-6 lg:mb-10" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <button
            type="button"
            onClick={() => navigate('/bo-suu-tap')}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-brand-blue hover:text-brand-pink transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Tất cả bộ sưu tập</span>
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-center">
            {/* Editorial Copy */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: EDITORIAL_EASE }}
              className="lg:col-span-6 space-y-5"
            >
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-bold">
                <span className="uppercase tracking-[0.16em] text-brand-pink">
                  {collection.occasion}
                </span>
                <span className="text-text-muted" aria-hidden="true">
                  ·
                </span>
                <span className="text-text-muted tabular-nums">Mùa {collection.seasonYear}</span>
                <span className="text-text-muted" aria-hidden="true">
                  ·
                </span>
                <span className={isArchived ? 'text-text-muted' : 'text-brand-blue'}>
                  {isArchived ? 'Album lưu niệm (Đã ngừng nhận đặt)' : 'Đang mở bán trong mùa'}
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-5xl lg:text-[3.5rem] font-extrabold text-brand-blue tracking-[-0.025em] leading-[1.04] text-balance">
                {collection.title}
              </h1>

              <p className="text-base sm:text-lg font-medium text-text-body leading-relaxed">
                {collection.subtitle}
              </p>

              <p className="text-sm sm:text-base text-text-muted leading-relaxed">
                {collection.story}
              </p>

              {/* Non-Orderable Preview Notice */}
              {isArchived ? (
                <div className="bg-brand-cream border border-dashed border-brand-blue/30 p-4 sm:p-5 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-brand-blue">
                    <Archive className="w-4 h-4 text-brand-pink shrink-0" />
                    <span>{orderingNotice || 'Bộ sưu tập hiện chưa mở nhận đặt'}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
                    Các mẫu bánh trong bộ sưu tập này hiện hiển thị để bạn xem trước cảm hứng và chưa mở nhận đặt.
                  </p>
                  <div className="pt-1 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => navigate('/banh')}
                      className="text-xs font-bold text-brand-blue hover:text-brand-pink transition-colors"
                    >
                      Xem các dòng bánh đang nhận đặt →
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/tu-thiet-ke')}
                      className="text-xs font-bold text-brand-pink hover:text-brand-blue transition-colors"
                    >
                      Tự thiết kế theo phong cách tương tự →
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-3.5 pt-2">
                  {resolvedProducts.some((r) => r.canOrder) && (
                    <button
                      type="button"
                      onClick={() => {
                        const el = document.getElementById('collection-products');
                        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brand-blue text-white text-sm font-semibold hover:bg-brand-pink transition-colors"
                    >
                      <span>Xem các mẫu bánh trong bộ sưu tập</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => navigate('/lien-he?topic=event')}
                    className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-semibold text-brand-blue hover:text-brand-pink transition-colors"
                  >
                    <span>Đặt bánh tiệc theo chủ đề này</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </motion.div>

            {/* Right Cover Showcase Frame */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.58, delay: 0.08, ease: EDITORIAL_EASE }}
              className="lg:col-span-6 relative"
            >
              <div className="relative bg-white p-3.5 sm:p-4 border-2 border-brand-blue shadow-[10px_10px_0_#000F7F]">
                <WashiTape
                  color={isArchived ? 'blue' : 'pink'}
                  className="absolute -top-3 left-10 w-24 -rotate-3 z-20"
                />
                {!isArchived && (
                  <CakeCrushSticker
                    variant="joy"
                    className="hidden sm:block absolute -bottom-7 -right-5 z-20 w-24 rotate-6"
                  />
                )}
                <div className="aspect-[4/3.3] overflow-hidden bg-brand-cream">
                  <img
                    src={collection.coverImage}
                    alt={collection.title}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover object-center ${
                      isArchived ? 'saturate-[0.9]' : ''
                    }`}
                  />
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <BlockRibbonDivider colorA="#000F7F" colorB="#FFE6EC" colorC="#F0547A" />

      {/* =====================================================================
          2. COLLECTION PHOTO GALLERY
         ===================================================================== */}
      {collection.gallery.length > 0 && (
        <section className="bg-brand-cream py-16 sm:py-22">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <EditorialReveal>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-1.5">
                  <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-brand-pink">
                    Editorial Gallery
                  </p>
                  <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-brand-blue tracking-tight">
                    Khoảnh khắc trong bộ sưu tập
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-text-muted tabular-nums">
                  {collection.gallery.length} khung hình · Chạm để xem phóng lớn
                </p>
              </div>
            </EditorialReveal>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {collection.gallery.map((photo, idx) => {
                const frameStyles = [
                  'bg-white p-3 pb-4 border border-brand-blue/12 -rotate-[0.8deg]',
                  'bg-editorial-gingham-pink p-3 border border-brand-pink/30 rotate-[0.8deg]',
                  'bg-editorial-stripes-lime p-3 border border-brand-blue/15 -rotate-[0.6deg]',
                ];
                const frameClass = frameStyles[idx % frameStyles.length];
                const hasInnerCard = idx % 3 !== 0;

                return (
                  <EditorialReveal key={photo.id} delay={(idx % 3) * 0.07}>
                    <button
                      type="button"
                      onClick={() => setActiveLightbox(photo)}
                      className={`relative w-full group text-left shadow-[0_12px_26px_rgba(0,15,127,0.1)] hover:rotate-0 hover:-translate-y-1.5 transition-all duration-300 ${frameClass}`}
                    >
                      {idx % 3 === 0 && (
                        <WashiTape
                          color="pink"
                          className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-18 h-4 -rotate-2 z-20"
                        />
                      )}
                      <div className={hasInnerCard ? 'bg-white p-2 pb-3 border border-brand-blue/8' : ''}>
                        <div className="aspect-[4/3.6] overflow-hidden bg-brand-cream">
                          <img
                            src={photo.image}
                            alt={photo.caption}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                        <div className="pt-3 px-1 space-y-0.5">
                          {photo.note && (
                            <p className="text-[11px] font-bold text-brand-pink">{photo.note}</p>
                          )}
                          <p className="text-sm font-bold text-brand-blue leading-snug">
                            {photo.caption}
                          </p>
                        </div>
                      </div>
                    </button>
                  </EditorialReveal>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          3. RELATED PRODUCTS (Active orderable vs Archived non-orderable memory)
         ===================================================================== */}
      {resolvedProducts.length > 0 && (
        <>
          <SquiggleDivider topBgColor="#FDF7F0" bottomBgColor="#FFFFFF" strokeColor="#000F7F" />
          <section id="collection-products" className="bg-white py-16 sm:py-22 scroll-mt-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
              <EditorialReveal>
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                  <div className="space-y-1.5 max-w-2xl">
                    <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-brand-pink">
                      {isArchived ? 'Archive Keepsakes' : 'Featured Cakes'}
                    </p>
                    <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-brand-blue tracking-tight">
                      {isArchived
                        ? 'Các thiết kế lưu niệm thuộc mùa này'
                        : 'Những mẫu bánh trong bộ sưu tập'}
                    </h2>
                    <p className="text-sm text-text-muted">
                      {isArchived
                        ? 'Các mẫu phiên bản mùa lễ cũ chỉ hiển thị để tham khảo cảm hứng và không còn mở nhận đặt.'
                        : 'Chọn mẫu bánh để xem chi tiết cốt bánh, kích thước và giá dự kiến trước khi gửi yêu cầu.'}
                    </p>
                  </div>
                </div>
              </EditorialReveal>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {resolvedProducts.map(({ link, product, canOrder }, idx) => {
                  const cat = getCategoryById(product.categoryId);
                  const starting = getProductStartingQuote(product);
                  const stageMeta = getCakeStageMeta(product.name, product.categoryId);
                  const displayTitle = link.seasonalTitle?.trim() || product.name;
                  const displayPrice =
                    typeof link.seasonalPriceVnd === 'number' && link.seasonalPriceVnd > 0
                      ? formatVnd(link.seasonalPriceVnd)
                      : starting.fromPriceVnd
                        ? `Từ ${formatVnd(starting.fromPriceVnd)}`
                        : 'Liên hệ tư vấn';
                  const hasSeasonalImg = Boolean(link.seasonalImage && link.seasonalImage.trim());

                  if (!canOrder) {
                    return (
                      <EditorialReveal key={link.id} delay={idx * 0.08} className="flex">
                        <div className="w-full bg-brand-cream/85 border border-dashed border-brand-blue/25 p-4 flex flex-col justify-between gap-4">
                          <div className="space-y-4">
                            {hasSeasonalImg ? (
                              <div className="aspect-[4/3.4] overflow-hidden bg-brand-cream">
                                <img
                                  src={link.seasonalImage}
                                  alt={displayTitle}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            ) : (
                              <CakeCutoutStage
                                src={product.photos[0]}
                                alt={displayTitle}
                                backdropTitle="PREVIEW"
                                backdropKicker={collection.seasonYear}
                                tone="cream"
                                pattern="halo"
                                posterSize="sm"
                                aspectClassName="aspect-[4/3.4]"
                              />
                            )}
                            <div className="space-y-1.5 px-1">
                              <p className="text-[11px] font-semibold text-text-muted">
                                {cat?.name} · {collection.tabLabel}
                              </p>
                              <h3 className="font-display text-xl font-extrabold text-brand-blue">
                                {displayTitle}
                              </h3>
                              <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
                                {link.customNote || product.shortDescription}
                              </p>
                            </div>
                          </div>
                          <div className="pt-3 border-t border-dashed border-brand-blue/15 flex items-center justify-between text-xs text-text-muted">
                            <span className="font-bold text-brand-blue/80 tabular-nums">
                              {displayPrice}
                            </span>
                            <span className="font-semibold">Chưa mở nhận đặt</span>
                          </div>
                        </div>
                      </EditorialReveal>
                    );
                  }

                  return (
                    <EditorialReveal key={link.id} delay={idx * 0.08} className="flex">
                      <button
                        type="button"
                        onClick={() => navigate(`/banh/${product.slug}`)}
                        className="w-full group text-left bg-brand-cream border border-brand-blue/12 p-4 hover:border-brand-pink hover:-translate-y-1 transition-all flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-4">
                          {hasSeasonalImg ? (
                            <div className="aspect-[4/3.4] overflow-hidden bg-brand-cream">
                              <img
                                src={link.seasonalImage}
                                alt={displayTitle}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                            </div>
                          ) : (
                            <CakeCutoutStage
                              src={product.photos[0]}
                              alt={displayTitle}
                              backdropTitle={stageMeta.backdropTitle}
                              backdropKicker={stageMeta.backdropKicker}
                              tone={idx % 2 === 0 ? 'blush' : 'cream'}
                              pattern={stageMeta.pattern}
                              posterSize="sm"
                              aspectClassName="aspect-[4/3.4]"
                            />
                          )}
                          <div className="space-y-1.5 px-1">
                            <p className="text-xs font-medium text-text-muted">
                              {cat?.name} · {product.variants.length} quy cách
                            </p>
                            <h3 className="font-display text-xl font-extrabold text-brand-blue group-hover:text-brand-pink transition-colors">
                              {displayTitle}
                            </h3>
                            <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
                              {link.customNote || product.shortDescription}
                            </p>
                          </div>
                        </div>

                        <div className="pt-3.5 border-t border-dashed border-brand-blue/15 flex items-center justify-between gap-2 text-xs px-1">
                          <span className="font-extrabold text-brand-blue tabular-nums">
                            {displayPrice}
                          </span>
                          <span className="font-bold text-brand-pink inline-flex items-center gap-1">
                            <span>Chọn mẫu</span>
                            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                          </span>
                        </div>
                      </button>
                    </EditorialReveal>
                  );
                })}
              </div>
            </div>
          </section>
        </>
      )}

      {/* =====================================================================
          4. EXPLORE OTHER COLLECTIONS
         ===================================================================== */}
      {otherCollections.length > 0 && (
        <section className="bg-brand-pink-soft/75 border-t border-brand-pink/20 py-14 sm:py-18">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-brand-pink">
                  Keep Exploring
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-brand-blue mt-1">
                  Các bộ sưu tập khác tại <span className="whitespace-nowrap">Cake Crush</span>
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/bo-suu-tap')}
                className="text-xs sm:text-sm font-bold text-brand-blue hover:text-brand-pink transition-colors"
              >
                Xem tất cả bộ sưu tập →
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {otherCollections.map((other) => (
                <button
                  key={other.id}
                  type="button"
                  onClick={() => navigate(`/bo-suu-tap/${other.slug}`)}
                  className="group text-left bg-white p-3.5 border border-brand-blue/12 hover:border-brand-pink transition-all flex flex-col justify-between gap-3"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-brand-cream">
                    <img
                      src={other.coverImage}
                      alt={other.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="space-y-1 px-0.5">
                    <p className="text-[11px] font-bold text-brand-pink">
                      {other.occasion} · {other.seasonYear}
                      {other.status === 'archived' ? ' · Lưu niệm' : ''}
                    </p>
                    <h3 className="font-display text-lg font-extrabold text-brand-blue group-hover:text-brand-pink transition-colors">
                      {other.title}
                    </h3>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Subtle transition to Footer */}
      <BlockRibbonDivider colorA="#000F7F" colorB="#F0547A" colorC="#FFE6EC" />

      {/* Gallery Lightbox Modal */}
      {activeLightbox && (
        <div
          className="fixed inset-0 z-50 bg-brand-blue/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveLightbox(null)}
          role="dialog"
          aria-modal="true"
          aria-label={activeLightbox.caption}
        >
          <div
            className="w-full max-w-xl bg-white p-4 sm:p-5 border border-brand-blue/15 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                {activeLightbox.note && (
                  <p className="text-[11px] font-bold text-brand-pink">{activeLightbox.note}</p>
                )}
                <p className="text-sm font-bold text-brand-blue">{activeLightbox.caption}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveLightbox(null)}
                className="p-1.5 rounded-full text-text-muted hover:bg-brand-pink-soft shrink-0"
                aria-label="Đóng ảnh"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="relative aspect-[4/3.4] overflow-hidden bg-brand-cream border border-brand-blue/8">
              <img
                src={activeLightbox.image}
                alt={activeLightbox.caption}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
            </div>
            {!isArchived && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setActiveLightbox(null);
                    navigate('/tu-thiet-ke');
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-brand-blue text-white text-xs font-semibold hover:bg-brand-pink transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5 text-brand-lime" />
                  <span>Đặt mẫu tương tự</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
