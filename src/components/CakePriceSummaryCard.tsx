import React from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, CalendarClock, ChevronUp, Info, ShoppingBag } from 'lucide-react';
import { CakeConfiguration, PricingQuote } from '../types/cake';
import { formatVnd } from '../services/pricingAdapter';

function formatDateVi(isoDate?: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

interface CakePriceSummaryCardProps {
  config: CakeConfiguration;
  quote: PricingQuote;
  qty: number;
  onChangeQty: (nextQty: number) => void;
  isBentoKit: boolean;
  includedSummaryText: string;
  onAddToCart: () => void;
  onBuyNowRequest: () => void;
  onEditSchedule?: () => void;
}

export function CakePriceSummaryCard({
  config,
  quote,
  qty,
  onChangeQty,
  isBentoKit,
  includedSummaryText,
  onAddToCart,
  onBuyNowRequest,
  onEditSchedule,
}: CakePriceSummaryCardProps) {
  const isConsultation = quote.status === 'consultation_required';
  const isFromPrice = quote.status === 'from_price' && quote.fromPriceVnd !== undefined;
  const totalEstimatedVnd = (quote.totalVnd ?? quote.fromPriceVnd ?? 0) * qty;

  return (
    <aside
      id="pdp-price-summary"
      className="rounded-[2rem] border-2 border-brand-blue/20 bg-white overflow-hidden shadow-md"
    >
      {/* Top Highlighted Brand Header */}
      <div
        className={`px-5 py-5 space-y-2 ${
          isConsultation ? 'bg-brand-pink-soft text-brand-blue' : 'bg-brand-blue text-white'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className={`text-xs font-bold ${
              isConsultation ? 'text-brand-pink' : 'text-brand-lime'
            }`}
          >
            {isConsultation
              ? 'Cần Cake Crush tư vấn'
              : isFromPrice
                ? 'Giá dự kiến khởi điểm'
                : 'Giá dự kiến'}
          </span>
          <span
            className={`text-[11px] font-semibold tabular-nums ${
              isConsultation ? 'text-brand-blue/70' : 'text-white/75'
            }`}
          >
            {qty} bánh
          </span>
        </div>

        {isConsultation ? (
          <div className="space-y-1">
            <p className="font-display text-xl sm:text-2xl font-extrabold text-brand-pink leading-tight">
              Tư vấn báo giá
            </p>
            {quote.fromPriceVnd ? (
              <p className="text-xs text-brand-blue/80 tabular-nums">
                Giá nền tham khảo:{' '}
                <strong className="text-brand-blue">
                  {formatVnd(quote.fromPriceVnd * qty)}
                </strong>
              </p>
            ) : (
              <p className="text-xs text-brand-blue/80 leading-relaxed">
                Mẫu có chi tiết riêng — Cake Crush sẽ báo giá chính xác qua chat.
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-0.5">
            <p className="font-display text-2xl sm:text-3xl font-extrabold text-brand-lime tabular-nums tracking-tight leading-none">
              {isFromPrice ? `Từ ${formatVnd(totalEstimatedVnd)}` : formatVnd(totalEstimatedVnd)}
            </p>
            <p className="text-[11px] text-white/75 leading-relaxed pt-1">
              {isFromPrice
                ? 'Giá tham khảo ban đầu · Xác nhận cuối cùng qua chat'
                : 'Cập nhật tức thì theo cấu hình & phụ kiện bạn chọn'}
            </p>
          </div>
        )}
      </div>

      {/* Body: Config Snapshot + Breakdown + Quantity + CTAs */}
      <div className="p-5 space-y-4">
        {/* Compact Selected Config Snapshot */}
        <div className="rounded-2xl bg-brand-cream/85 px-3.5 py-2.5 text-xs text-text-muted leading-relaxed">
          <p className="font-bold text-brand-blue truncate">{config.productName}</p>
          <p className="mt-0.5">
            {config.variantLabel}
            {config.size ? ` · ${config.size}${/^\d+$/.test(config.size) ? 'cm' : ''}` : ''}
            {config.flavor ? ` · ${config.flavor}` : ''}
          </p>
        </div>

        {/* Dedicated Pickup Date & Time Block */}
        <div className="rounded-2xl border border-brand-pink/25 bg-brand-pink-soft/45 px-3.5 py-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-brand-blue">
              <CalendarClock className="w-3.5 h-3.5 text-brand-pink shrink-0" />
              <span>Thời gian nhận dự kiến</span>
            </span>
            {onEditSchedule && (
              <button
                type="button"
                onClick={onEditSchedule}
                className="text-[11px] font-bold text-brand-pink hover:text-brand-blue underline underline-offset-2 transition-colors"
              >
                Đổi lịch
              </button>
            )}
          </div>

          <div className="space-y-1 text-xs border-t border-brand-pink/15 pt-2">
            <div className="flex items-center justify-between gap-3">
              <span className="text-text-muted">Ngày nhận</span>
              <span className="font-bold text-brand-blue tabular-nums">
                {config.desiredDate ? formatDateVi(config.desiredDate) : 'Chưa chọn'}
                {config.isSameDay && config.desiredDate ? (
                  <span className="ml-1.5 text-[11px] font-extrabold text-brand-pink">
                    (Hôm nay)
                  </span>
                ) : null}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-text-muted">Khung giờ</span>
              <span className="font-bold text-brand-blue tabular-nums">
                {config.desiredTimeSlot || 'Chưa chọn'}
              </span>
            </div>
          </div>
        </div>

        {/* Itemized Price Breakdown */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-extrabold text-brand-blue">
            <span>Chi tiết tạm tính</span>
            {qty > 1 && <span className="text-[11px] font-medium text-text-muted">Đơn giá / bánh</span>}
          </div>

          <ul className="space-y-1.5 text-xs border-t border-brand-blue/10 pt-2.5">
            {quote.breakdown.map((line, i) => (
              <li key={i} className="flex items-start justify-between gap-3">
                <span className="text-text-muted leading-snug">{line.label}</span>
                <span
                  className={`font-bold tabular-nums shrink-0 ${
                    line.amountVnd === null ? 'text-brand-pink' : 'text-brand-blue'
                  }`}
                >
                  {line.amountVnd !== null ? formatVnd(line.amountVnd) : line.note || 'Cần tư vấn'}
                </span>
              </li>
            ))}

            <li className="flex items-start justify-between gap-3 pt-1.5 border-t border-dashed border-brand-blue/10">
              <span className="text-text-muted leading-snug">
                {isBentoKit ? 'Phụ kiện Bento đi kèm' : 'Phụ kiện tặng kèm'}
                <span className="block text-[11px] text-text-muted/85">{includedSummaryText}</span>
              </span>
              <span className="font-bold text-emerald-700 shrink-0">Miễn phí</span>
            </li>
          </ul>
        </div>

        {/* Consultation Reasons (Distinct Visual Callout) */}
        {quote.consultationReasons.length > 0 && (
          <div className="rounded-2xl bg-brand-pink-soft/75 border border-brand-pink/30 p-3.5 space-y-1.5">
            {quote.consultationReasons.map((reason, idx) => (
              <p key={idx} className="text-xs text-brand-blue flex items-start gap-2 leading-relaxed">
                <AlertTriangle className="w-3.5 h-3.5 text-brand-pink shrink-0 mt-0.5" />
                <span>{reason}</span>
              </p>
            ))}
          </div>
        )}

        {/* Warnings */}
        {quote.warnings.length > 0 && (
          <div className="rounded-2xl bg-amber-50/90 border border-amber-200 p-3 space-y-1.5">
            {quote.warnings.map((w, idx) => (
              <p key={idx} className="text-[11px] text-amber-900 flex items-start gap-2 leading-relaxed">
                <Info className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                <span>{w}</span>
              </p>
            ))}
          </div>
        )}

        {/* Quantity Stepper */}
        <div className="flex items-center justify-between pt-2 border-t border-brand-blue/10">
          <span className="text-xs font-bold text-brand-blue">Số lượng</span>
          <div className="inline-flex items-center rounded-full border border-brand-blue/15 bg-brand-cream/70">
            <button
              type="button"
              onClick={() => onChangeQty(Math.max(1, qty - 1))}
              className="w-9 h-8 flex items-center justify-center text-sm font-bold text-brand-blue hover:bg-brand-pink-soft rounded-l-full transition-colors"
              aria-label="Giảm số lượng"
            >
              −
            </button>
            <span className="w-8 text-center text-xs font-extrabold tabular-nums text-brand-blue">
              {qty}
            </span>
            <button
              type="button"
              onClick={() => onChangeQty(qty + 1)}
              className="w-9 h-8 flex items-center justify-center text-sm font-bold text-brand-blue hover:bg-brand-pink-soft rounded-r-full transition-colors"
              aria-label="Tăng số lượng"
            >
              +
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2.5 pt-1">
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={onAddToCart}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-brand-blue text-white text-sm font-bold hover:bg-brand-pink transition-colors whitespace-nowrap"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span>
              {isConsultation ? 'Thêm vào giỏ tư vấn' : 'Thêm vào giỏ bánh'}
            </span>
          </motion.button>

          <button
            type="button"
            onClick={onBuyNowRequest}
            className="w-full px-5 py-3 rounded-full bg-brand-lime text-brand-blue text-sm font-extrabold hover:bg-brand-lime-hover transition-colors whitespace-nowrap"
          >
            Gửi yêu cầu đặt bánh
          </button>
        </div>

        <p className="text-[11px] text-text-muted text-center leading-relaxed">
          Không thanh toán trên web. Cake Crush sẽ xác nhận mẫu, giá cuối và lịch nhận cùng bạn qua chat.
        </p>
      </div>
    </aside>
  );
}

interface MobileStickyPriceBarProps {
  quote: PricingQuote;
  qty: number;
  onAddToCart: () => void;
  onJumpToSummary: () => void;
}

export function MobileStickyPriceBar({
  quote,
  qty,
  onAddToCart,
  onJumpToSummary,
}: MobileStickyPriceBarProps) {
  const isConsultation = quote.status === 'consultation_required';
  const isFromPrice = quote.status === 'from_price' && quote.fromPriceVnd !== undefined;
  const totalEstimatedVnd = (quote.totalVnd ?? quote.fromPriceVnd ?? 0) * qty;

  return (
    <div className="xl:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-xs border-t border-brand-blue/15 px-4 py-2.5 shadow-[0_-6px_20px_rgba(0,15,127,0.08)]">
      <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onJumpToSummary}
          className="min-w-0 text-left flex items-center gap-2 group"
        >
          <div className="min-w-0">
            <span className="block text-[11px] font-semibold text-text-muted leading-none">
              {isConsultation ? 'Báo giá qua chat' : isFromPrice ? 'Giá dự kiến từ' : 'Giá dự kiến'}
            </span>
            <span
              className={`block text-base font-extrabold tabular-nums truncate mt-0.5 ${
                isConsultation ? 'text-brand-pink' : 'text-brand-blue'
              }`}
            >
              {isConsultation ? 'Cần tư vấn báo giá' : formatVnd(totalEstimatedVnd)}
            </span>
          </div>
          <ChevronUp className="w-4 h-4 text-brand-blue/60 group-hover:text-brand-pink shrink-0" />
        </button>

        <button
          type="button"
          onClick={onAddToCart}
          className="shrink-0 px-5 py-2.5 min-h-[44px] rounded-full bg-brand-blue text-white text-sm font-bold hover:bg-brand-pink transition-colors whitespace-nowrap"
        >
          {isConsultation ? 'Yêu cầu tư vấn' : 'Thêm vào giỏ'}
        </button>
      </div>
    </div>
  );
}
