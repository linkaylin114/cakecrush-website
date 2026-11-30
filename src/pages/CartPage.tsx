import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  CalendarClock,
  Info,
  ShoppingBag,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatVnd } from '../services/pricingAdapter';
import { summarizeCartPricing } from '../services/requestStore';
import { PriceDisplay } from '../components/PriceDisplay';
import {
  EDITORIAL_EASE,
  EditorialReveal,
  ScallopLip,
  WaveDivider,
} from '../components/EditorialMotion';

export function CartPage() {
  const { cart, updateCartQty, removeFromCart, navigate } = useApp();
  const summary = summarizeCartPricing(cart);
  const totalQty = cart.reduce((sum, i) => sum + i.qty, 0);

  if (cart.length === 0) {
    return (
      <div className="-mb-20 overflow-x-clip">
        <section className="relative bg-brand-cream pt-16 pb-24">
          <ScallopLip />
          <div className="max-w-2xl mx-auto px-4 sm:px-6 text-center">
            <EditorialReveal>
              <div className="rounded-[2.5rem] bg-white border border-brand-blue/10 p-10 sm:p-14 shadow-sm space-y-6">
                <div className="w-16 h-16 rounded-3xl bg-brand-pink-soft text-brand-blue mx-auto flex items-center justify-center rotate-[-4deg]">
                  <ShoppingBag className="w-7 h-7" />
                </div>
                <div className="space-y-2.5">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-pink">
                    Giỏ bánh Cake Crush
                  </p>
                  <h1 className="text-3xl sm:text-4xl font-extrabold text-brand-blue tracking-tight">
                    Giỏ bánh của bạn đang trống
                  </h1>
                  <p className="text-sm text-text-muted max-w-md mx-auto leading-relaxed">
                    Khám phá các mẫu bánh đặt trước, chọn nhanh bánh có sẵn hôm nay hoặc tự phác thảo chiếc bánh mang dấu ấn riêng của bạn.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => navigate('/banh')}
                    className="px-6 py-3.5 rounded-full bg-brand-blue text-white text-sm font-bold hover:bg-brand-pink transition-colors"
                  >
                    Đặt bánh trước
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => navigate('/banh-san')}
                    className="px-6 py-3.5 rounded-full bg-brand-lime text-brand-blue text-sm font-extrabold hover:bg-brand-lime-hover transition-colors"
                  >
                    Có sẵn hôm nay
                  </motion.button>
                  <button
                    type="button"
                    onClick={() => navigate('/tu-thiet-ke')}
                    className="px-6 py-3.5 rounded-full border border-brand-blue/25 bg-white text-brand-blue text-sm font-bold hover:border-brand-blue transition-colors"
                  >
                    Tự thiết kế
                  </button>
                </div>
              </div>
            </EditorialReveal>
          </div>
        </section>
        <WaveDivider topBgClass="bg-brand-cream" fillColor="#FFE6EC" />
      </div>
    );
  }

  return (
    <div className="-mb-20 overflow-x-clip">
      {/* Editorial Grid Opener */}
      <section className="relative bg-editorial-grid pt-10 pb-10 sm:pt-14 sm:pb-12 border-b border-brand-blue/10">
        <ScallopLip />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-pink">
              Bước 1 / 2 · Kiểm tra đơn yêu cầu
            </p>
            <h1 className="text-4xl sm:text-5xl font-extrabold text-brand-blue tracking-tight leading-[1.05]">
              Giỏ bánh của bạn
            </h1>
            <p className="text-sm text-text-muted max-w-xl leading-relaxed">
              Kiểm tra lại mẫu bánh, kích thước, lịch nhận và ghi chú trước khi điền thông tin liên hệ để gửi sang chat cùng Cake Crush.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 self-start md:self-auto px-4 py-2 rounded-full bg-white border border-brand-blue/15 text-xs font-bold text-brand-blue shadow-xs">
            <ShoppingBag className="w-3.5 h-3.5 text-brand-pink" />
            <span className="tabular-nums">{totalQty} chiếc bánh đang chọn</span>
          </div>
        </div>
      </section>

      {/* Main Warm Cream Workspace */}
      <section className="bg-brand-cream py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Animated Cart Items */}
          <div className="lg:col-span-8 space-y-4">
            <AnimatePresence initial={false}>
              {cart.map((item) => (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -24, transition: { duration: 0.2 } }}
                  transition={{ duration: 0.35, ease: EDITORIAL_EASE }}
                  className="rounded-[2rem] border border-brand-blue/10 bg-white p-5 sm:p-6 flex flex-col sm:flex-row gap-5 shadow-xs hover:shadow-md transition-shadow"
                >
                  <div className="relative shrink-0">
                    <img
                      src={item.image}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full sm:w-36 h-44 sm:h-36 rounded-2xl object-contain p-2.5 bg-brand-pink-soft/80 border border-brand-pink/20"
                    />
                    {item.config.isReadyMade && (
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-brand-lime text-brand-blue text-[10px] font-extrabold shadow-xs">
                        Có sẵn hôm nay
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h2 className="text-lg font-extrabold text-brand-blue leading-snug">
                            {item.title}
                          </h2>
                          <p className="text-xs font-semibold text-text-muted mt-0.5">
                            {item.config.variantLabel} · Size {item.config.size}
                            {/^\d+$/.test(item.config.size) ? 'cm' : ''}
                            {item.config.flavor ? ` · ${item.config.flavor}` : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          className="p-2 rounded-full text-text-muted hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
                          aria-label={`Xóa ${item.title}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Configuration Details */}
                      <div className="space-y-1.5 text-xs text-text-muted">
                        {item.config.desiredDate && (
                          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-cream text-brand-blue font-semibold">
                            <CalendarClock className="w-3.5 h-3.5 text-brand-pink shrink-0" />
                            <span className="tabular-nums">
                              {item.config.desiredDate}
                              {item.config.desiredTimeSlot ? ` · ${item.config.desiredTimeSlot}` : ''}
                              {item.config.desiredFulfillment
                                ? ` (${item.config.desiredFulfillment === 'delivery' ? 'Giao tận nơi' : 'Ghé lấy tại tiệm'})`
                                : ''}
                            </span>
                          </div>
                        )}

                        <div className="space-y-0.5 pt-0.5 leading-relaxed">
                          {item.config.colorTone && <p>Tông màu: {item.config.colorTone}</p>}
                          {item.quote.derivedDecorLevel && item.quote.derivedDecorLevel.itemCount > 0 ? (
                            <p>
                              Mức trang trí tự xác định:{' '}
                              <span className="font-semibold text-brand-blue">
                                {item.quote.derivedDecorLevel.levelName}
                              </span>
                              {item.quote.derivedDecorLevel.feeVnd
                                ? ` (+${formatVnd(item.quote.derivedDecorLevel.feeVnd)})`
                                : ''}
                            </p>
                          ) : item.config.decorTierLabel ? (
                            <p>Trang trí: {item.config.decorTierLabel}</p>
                          ) : null}
                          {item.config.extraJam && <p>Thêm nhân mứt trái cây</p>}
                          {item.config.writingText && (
                            <p>
                              Chữ viết: <span className="italic text-brand-blue">"{item.config.writingText}"</span>
                            </p>
                          )}
                          {item.config.includedAccessoryKit === 'bento' ? (
                            <p>Phụ kiện kèm bánh: 1 nến ngắn nhỏ & 1 muỗng nhỏ</p>
                          ) : item.config.includedAccessoryKit === 'standard' ? (
                            <p>
                              Phụ kiện kèm bánh: Bộ nĩa, dĩa giấy, dao, diêm, thiệp &{' '}
                              {item.config.includedCandleChoice === 'number'
                                ? `nến số${item.config.includedCandleNumbers ? ` (${item.config.includedCandleNumbers})` : ''}`
                                : 'nến que nhiều màu'}
                            </p>
                          ) : null}
                          {item.config.extraAccessories && item.config.extraAccessories.length > 0 && (
                            <p className="text-brand-blue font-semibold">
                              Phụ kiện mua thêm:{' '}
                              {item.config.extraAccessories
                                .map((acc) =>
                                  acc.qty > 1 && !acc.detail ? `${acc.label} × ${acc.qty}` : acc.label
                                )
                                .join(', ')}
                            </p>
                          )}
                          {item.config.note && <p>Ghi chú: {item.config.note}</p>}
                          {item.config.referenceImageUrl && (
                            <p className="inline-flex items-center gap-1 text-brand-pink font-semibold pt-0.5">
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>
                                Đính kèm{' '}
                                {item.config.referenceImageSource === 'ai_preview'
                                  ? 'ảnh minh họa ý tưởng'
                                  : 'ảnh mẫu tham khảo'}
                              </span>
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Quantity Stepper & Price */}
                    <div className="pt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-brand-blue/10">
                      <div className="inline-flex items-center rounded-full border border-brand-blue/15 bg-brand-cream/60">
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.9 }}
                          onClick={() => updateCartQty(item.id, item.qty - 1)}
                          className="px-3.5 py-1.5 text-sm font-bold text-brand-blue hover:bg-brand-pink-soft rounded-l-full transition-colors"
                          aria-label="Giảm số lượng"
                        >
                          −
                        </motion.button>
                        <span className="px-3 text-xs font-extrabold tabular-nums text-brand-blue">
                          {item.qty}
                        </span>
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.9 }}
                          onClick={() => updateCartQty(item.id, item.qty + 1)}
                          className="px-3.5 py-1.5 text-sm font-bold text-brand-blue hover:bg-brand-pink-soft rounded-r-full transition-colors"
                          aria-label="Tăng số lượng"
                        >
                          +
                        </motion.button>
                      </div>

                      <div className="text-right">
                        <PriceDisplay quote={item.quote} qty={item.qty} size="sm" showSublabel={false} />
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* Right: Sticky Dark Imperial Blue Summary Ticket */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24">
            <EditorialReveal delay={0.08}>
              <div className="rounded-[2.25rem] bg-brand-blue text-white p-6 sm:p-7 space-y-5 shadow-lg">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-extrabold text-white">Tóm tắt yêu cầu</h2>
                  <span className="px-2.5 py-1 rounded-full bg-white/10 text-brand-lime text-[11px] font-bold tabular-nums">
                    {totalQty} chiếc
                  </span>
                </div>

                <div className="space-y-3 border-y border-white/15 py-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-white/70">Số lượng sản phẩm</span>
                    <span className="font-bold text-white tabular-nums">{totalQty} chiếc</span>
                  </div>
                  <div className="flex justify-between items-baseline gap-3 pt-1">
                    <span className="text-white/70">Tổng giá dự kiến</span>
                    {summary.status === 'consultation_required' ? (
                      <span className="font-extrabold text-brand-lime text-right">
                        Cần tư vấn báo giá
                      </span>
                    ) : summary.status === 'from_price' && summary.fromTotalVnd !== undefined ? (
                      <span className="text-2xl font-extrabold text-brand-lime tabular-nums">
                        Từ {formatVnd(summary.fromTotalVnd)}
                      </span>
                    ) : (
                      <span className="text-2xl font-extrabold text-brand-lime tabular-nums">
                        {formatVnd(summary.estimatedTotalVnd ?? 0)}
                      </span>
                    )}
                  </div>
                  {summary.status === 'consultation_required' && summary.fromTotalVnd ? (
                    <p className="text-xs text-white/65 tabular-nums text-right">
                      Phần giá nền tham khảo: {formatVnd(summary.fromTotalVnd)}
                    </p>
                  ) : null}
                </div>

                <div className="rounded-2xl bg-white/10 p-3.5 flex items-start gap-2.5 text-xs text-white/85 leading-relaxed">
                  <Info className="w-4 h-4 text-brand-lime shrink-0 mt-0.5" />
                  <p>
                    Giá cuối và khả năng nhận bánh sẽ được sale Cake Crush xác nhận qua chat. Website không thu tiền hay tự động chốt đơn.
                  </p>
                </div>

                <div className="space-y-2.5 pt-1">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => navigate('/gui-yeu-cau')}
                    className="w-full inline-flex items-center justify-center gap-2 px-6 py-4 rounded-full bg-brand-lime text-brand-blue text-sm font-extrabold hover:bg-brand-lime-hover transition-colors shadow-sm"
                  >
                    <span>Tiếp tục gửi yêu cầu</span>
                    <ArrowRight className="w-4 h-4" />
                  </motion.button>
                  <button
                    type="button"
                    onClick={() => navigate('/banh')}
                    className="w-full px-6 py-3 rounded-full border border-white/25 bg-white/5 text-white text-sm font-bold hover:bg-white/15 transition-colors"
                  >
                    Chọn thêm bánh
                  </button>
                </div>
              </div>
            </EditorialReveal>
          </aside>
        </div>
      </section>

      <WaveDivider topBgClass="bg-brand-cream" fillColor="#FFE6EC" />
    </div>
  );
}
