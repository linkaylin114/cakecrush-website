import React from 'react';
import { PricingQuote } from '../types/cake';
import { formatVnd } from '../services/pricingAdapter';

interface PriceDisplayProps {
  quote: PricingQuote;
  qty?: number;
  size?: 'sm' | 'md' | 'lg';
  showSublabel?: boolean;
}

export function PriceDisplay({
  quote,
  qty = 1,
  size = 'md',
  showSublabel = true,
}: PriceDisplayProps) {
  const sizeClasses = {
    sm: 'text-sm font-semibold',
    md: 'text-lg font-semibold',
    lg: 'text-2xl sm:text-3xl font-bold',
  }[size];

  if (quote.status === 'consultation_required') {
    return (
      <div className="flex flex-col">
        <span className={`${sizeClasses} text-brand-pink leading-snug`}>
          Cần tư vấn báo giá
        </span>
        {showSublabel && quote.fromPriceVnd ? (
          <span className="text-xs text-text-muted tabular-nums mt-0.5">
            Phần giá nền tham khảo từ {formatVnd(quote.fromPriceVnd * qty)} · Sale xác nhận giá cuối qua chat
          </span>
        ) : showSublabel ? (
          <span className="text-xs text-text-muted mt-0.5">
            Sale sẽ kiểm tra mẫu và báo giá chính xác qua chat
          </span>
        ) : null}
      </div>
    );
  }

  if (quote.status === 'from_price' && quote.fromPriceVnd !== undefined) {
    return (
      <div className="flex flex-col">
        <div className="flex items-baseline gap-1.5 flex-wrap">
          <span className="text-xs font-medium text-text-muted">Từ</span>
          <span className={`${sizeClasses} text-brand-blue tabular-nums leading-snug`}>
            {formatVnd(quote.fromPriceVnd * qty)}
          </span>
        </div>
        {showSublabel && (
          <span className="text-xs text-text-muted mt-0.5">
            Giá tham khảo khởi điểm · Xác nhận cuối cùng qua chat
          </span>
        )}
      </div>
    );
  }

  const total = (quote.totalVnd ?? 0) * qty;
  return (
    <div className="flex flex-col">
      <div className="flex items-baseline gap-2 flex-wrap">
        {size !== 'sm' && (
          <span className="text-xs font-medium text-text-muted">Giá dự kiến</span>
        )}
        <span className={`${sizeClasses} text-brand-blue tabular-nums leading-snug`}>
          {formatVnd(total)}
        </span>
      </div>
      {showSublabel && (
        <span className="text-xs text-text-muted mt-0.5">
          Giá dự kiến tham khảo · Sale chốt giá cuối qua chat
        </span>
      )}
    </div>
  );
}
