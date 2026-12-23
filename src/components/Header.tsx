import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Menu, Search, ShoppingBag, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATEGORIES, OFFICIAL_LOGO_URL, PRODUCTS } from '../data/catalog';
import { formatVnd, getProductStartingQuote } from '../services/pricingAdapter';
import { EDITORIAL_EASE } from './EditorialMotion';

const LEFT_NAV_ITEMS = [
  { label: 'Đặt bánh trước', path: '/banh' },
  { label: 'Có sẵn hôm nay', path: '/banh-san' },
  { label: 'Tự thiết kế', path: '/tu-thiet-ke' },
  { label: 'Bộ sưu tập', path: '/bo-suu-tap' },
];

const RIGHT_NAV_ITEMS = [
  { label: 'Tin tức', path: '/tin-tuc' },
  { label: 'Cách đặt bánh', path: '/chinh-sach-dat-banh' },
];

const ALL_NAV_ITEMS = [...LEFT_NAV_ITEMS, ...RIGHT_NAV_ITEMS];

export function Header() {
  const { pathname, navigate, cartCount, isSearchOpen, setIsSearchOpen } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return {
        categories: CATEGORIES.slice(0, 6),
        products: PRODUCTS.filter((p) => p.featured).slice(0, 4),
      };
    }
    const categories = CATEGORIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.subtypesLabel.toLowerCase().includes(q) ||
        c.shortDescription.toLowerCase().includes(q)
    ).slice(0, 6);

    const products = PRODUCTS.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        (p.flavors && p.flavors.some((f) => f.toLowerCase().includes(q)))
    ).slice(0, 6);

    return { categories, products };
  }, [searchQuery]);

  const isNavActive = (path: string) => {
    if (path === '/banh') return pathname === '/banh' || pathname.startsWith('/banh/');
    if (path === '/tu-thiet-ke')
      return pathname === '/tu-thiet-ke' || pathname.startsWith('/tu-thiet-ke/');
    if (path === '/chinh-sach-dat-banh')
      return pathname === '/chinh-sach-dat-banh' || pathname === '/lien-he';
    return pathname === path || pathname.startsWith(`${path}/`);
  };

  const renderDesktopNavLink = (item: { label: string; path: string }) => {
    const active = isNavActive(item.path);
    return (
      <button
        key={item.path}
        type="button"
        onClick={() => navigate(item.path)}
        className={`relative whitespace-nowrap shrink-0 font-display text-[14px] xl:text-[15px] font-bold tracking-[-0.01em] py-2 transition-colors ${
          active ? 'text-brand-blue' : 'text-brand-blue/80 hover:text-brand-pink'
        }`}
      >
        <span>{item.label}</span>
        {active && (
          <motion.span
            layoutId="header-nav-indicator"
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="absolute inset-x-0 -bottom-0.5 h-[3px] rounded-full bg-brand-pink"
          />
        )}
      </button>
    );
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-brand-pink-soft/95 backdrop-blur-md border-b border-brand-pink/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18">
          {/* Desktop Editorial Centered-Logo Split Navigation (inspired by Nectar & Homebody) */}
          <div className="hidden lg:grid lg:grid-cols-[1fr_auto_1fr] items-center h-full gap-6">
            {/* Left Nav Links */}
            <nav
              className="flex items-center gap-5 xl:gap-7 justify-start"
              aria-label="Điều hướng trái"
            >
              {LEFT_NAV_ITEMS.map(renderDesktopNavLink)}
            </nav>

            {/* Centered Brand Wordmark */}
            <motion.button
              type="button"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              transition={{ duration: 0.18, ease: EDITORIAL_EASE }}
              onClick={() => navigate('/')}
              className="shrink-0 flex items-center justify-center px-3 py-1 focus-visible:outline-2"
              aria-label="Cake Crush — Về trang chủ"
            >
              <img
                src={OFFICIAL_LOGO_URL}
                alt="Cake Crush"
                className="h-9 xl:h-10 w-auto object-contain"
                referrerPolicy="no-referrer"
              />
            </motion.button>

            {/* Right Nav Links + Search & Giỏ bánh */}
            <div className="flex items-center justify-end gap-5 xl:gap-6">
              <nav className="flex items-center gap-5 xl:gap-7" aria-label="Điều hướng phải">
                {RIGHT_NAV_ITEMS.map(renderDesktopNavLink)}
              </nav>

              <div className="flex items-center gap-2 shrink-0 pl-2 border-l border-brand-blue/12">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.06 }}
                  whileTap={{ scale: 0.94 }}
                  onClick={() => setIsSearchOpen(true)}
                  className="w-9 h-9 rounded-full bg-white/85 border border-brand-blue/10 flex items-center justify-center text-brand-blue hover:bg-white hover:border-brand-pink/40 hover:text-brand-pink transition-colors"
                  aria-label="Tìm kiếm bánh"
                >
                  <Search className="w-4 h-4" />
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => navigate('/gio-hang')}
                  className="whitespace-nowrap shrink-0 inline-flex items-center gap-2 pl-3.5 pr-2.5 py-1.5 rounded-full bg-brand-blue text-white text-sm font-semibold hover:bg-brand-pink transition-colors shadow-xs"
                >
                  <ShoppingBag className="w-4 h-4 shrink-0" />
                  <span className="font-display">Giỏ bánh</span>
                  <motion.span
                    key={cartCount}
                    initial={{ scale: 0.72 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 24 }}
                    className={`tabular-nums font-extrabold text-xs min-w-6 h-6 px-1.5 rounded-full inline-flex items-center justify-center ${
                      cartCount > 0 ? 'bg-brand-lime text-brand-blue' : 'bg-white/15 text-white'
                    }`}
                  >
                    {cartCount}
                  </motion.span>
                </motion.button>
              </div>
            </div>
          </div>

          {/* Mobile & Tablet Bar (< lg) */}
          <div className="flex lg:hidden items-center justify-between h-full gap-4">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="shrink-0 flex items-center py-1"
              aria-label="Cake Crush — Về trang chủ"
            >
              <img
                src={OFFICIAL_LOGO_URL}
                alt="Cake Crush"
                className="h-8 w-auto object-contain"
                referrerPolicy="no-referrer"
              />
            </button>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsSearchOpen(true)}
                className="w-10 h-10 rounded-full bg-white/80 border border-brand-blue/10 flex items-center justify-center text-brand-blue hover:bg-white transition-colors"
                aria-label="Tìm kiếm bánh"
              >
                <Search className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => navigate('/gio-hang')}
                className="whitespace-nowrap shrink-0 inline-flex items-center gap-2 pl-3.5 pr-2.5 py-2 rounded-full bg-brand-blue text-white text-sm font-semibold"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline font-display">Giỏ bánh</span>
                <span
                  className={`tabular-nums font-extrabold text-xs min-w-6 h-6 px-1.5 rounded-full inline-flex items-center justify-center ${
                    cartCount > 0 ? 'bg-brand-lime text-brand-blue' : 'bg-white/15 text-white'
                  }`}
                >
                  {cartCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="w-10 h-10 rounded-full bg-white/80 border border-brand-blue/10 flex items-center justify-center text-brand-blue hover:bg-white transition-colors"
                aria-label={mobileMenuOpen ? 'Đóng menu' : 'Mở menu'}
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Animated Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
              className="lg:hidden overflow-hidden border-t border-brand-pink/15 bg-brand-cream"
            >
              <div className="px-4 py-4 space-y-1.5">
                {ALL_NAV_ITEMS.map((item) => {
                  const active = isNavActive(item.path);
                  return (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        navigate(item.path);
                      }}
                      className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl font-display text-base font-bold transition-colors ${
                        active
                          ? 'bg-brand-blue text-white'
                          : 'text-brand-blue hover:bg-brand-pink-soft/70'
                      }`}
                    >
                      <span>{item.label}</span>
                      <ArrowUpRight className="w-4 h-4 opacity-75" />
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/lien-he?topic=event');
                  }}
                  className="w-full flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-semibold text-brand-pink hover:bg-brand-pink-soft/60 transition-colors"
                >
                  <span>Liên hệ & Đặt bánh tiệc / cưới</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Editorial Search Overlay Modal */}
      <AnimatePresence>
        {isSearchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-brand-blue/40 backdrop-blur-xs flex items-start justify-center pt-14 sm:pt-20 px-4"
            onClick={() => setIsSearchOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Tìm kiếm bánh"
          >
            <motion.div
              initial={{ opacity: 0, y: -14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
              className="w-full max-w-2xl bg-brand-cream rounded-3xl border border-brand-blue/15 shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 px-5 py-4 bg-white border-b border-border-subtle">
                <Search className="w-5 h-5 text-brand-pink shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm bánh kem, Bento, Mousse, Tiramisu, Bông lan trứng muối..."
                  className="w-full text-sm sm:text-base text-brand-blue placeholder:text-text-muted focus:outline-none bg-transparent"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-xs font-semibold text-text-muted hover:text-brand-pink px-2 py-1"
                  >
                    Xóa
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsSearchOpen(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-brand-blue hover:bg-brand-pink-soft transition-colors"
                  aria-label="Đóng tìm kiếm"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="max-h-[65vh] overflow-y-auto p-5 space-y-6">
                {searchResults.categories.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-brand-pink mb-2.5">
                      {searchQuery ? 'Dòng bánh phù hợp' : 'Khám phá nhanh dòng bánh'}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {searchResults.categories.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => navigate(`/banh?category=${cat.slug}`)}
                          className="px-3.5 py-1.5 rounded-full bg-white border border-brand-blue/15 text-xs sm:text-sm font-semibold text-brand-blue hover:bg-brand-blue hover:text-white hover:border-brand-blue transition-colors"
                        >
                          {cat.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {searchResults.products.length > 0 ? (
                  <div>
                    <p className="text-xs font-semibold text-brand-pink mb-2.5">
                      {searchQuery ? 'Mẫu bánh tìm thấy' : 'Gợi ý nổi bật'}
                    </p>
                    <div className="space-y-2">
                      {searchResults.products.map((product) => {
                        const starting = getProductStartingQuote(product);
                        return (
                          <button
                            key={product.id}
                            type="button"
                            onClick={() => navigate(`/banh/${product.slug}`)}
                            className="w-full flex items-center gap-4 p-2.5 rounded-2xl bg-white border border-transparent hover:border-brand-pink/50 text-left transition-colors group"
                          >
                            <img
                              src={product.photos[0]}
                              alt={product.name}
                              referrerPolicy="no-referrer"
                              className="w-14 h-14 rounded-xl object-contain p-1.5 shrink-0 bg-brand-pink-soft/80"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="font-display text-sm font-bold text-brand-blue group-hover:text-brand-pink transition-colors truncate">
                                {product.name}
                              </p>
                              <p className="text-xs text-text-muted line-clamp-1 mt-0.5">
                                {product.shortDescription}
                              </p>
                            </div>
                            <div className="shrink-0 text-right">
                              {starting.fromPriceVnd ? (
                                <span className="text-xs font-extrabold text-brand-blue tabular-nums">
                                  Từ {formatVnd(starting.fromPriceVnd)}
                                </span>
                              ) : (
                                <span className="text-xs font-semibold text-brand-pink">
                                  Tư vấn giá
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="py-8 text-center space-y-3">
                    <p className="text-sm text-text-muted">
                      Không tìm thấy mẫu bánh phù hợp với "{searchQuery}".
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate('/tu-thiet-ke')}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-brand-lime text-brand-blue text-xs font-bold hover:bg-brand-lime-hover transition-colors"
                    >
                      <span>Mở Studio Tự thiết kế theo ý riêng</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
