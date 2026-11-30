import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Delete,
  Flame,
  Gift,
  Glasses,
  PartyPopper,
  Plus,
  Ribbon,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import {
  ACCESSORY_CATEGORIES,
  AccessoryCategoryId,
  BENTO_INCLUDED_ACCESSORIES,
  EXTRA_PARTY_ACCESSORIES,
  ExtraPartyAccessoryOption,
  NUMBER_CANDLE_PRICE_VND,
} from '../data/accessories';
import { formatVnd } from '../services/pricingAdapter';
import { EDITORIAL_EASE } from './EditorialMotion';

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

export interface CakeAccessoriesSectionProps {
  isBento: boolean;
  includedCandleChoice: 'stick' | 'number';
  onChangeIncludedCandleChoice: (choice: 'stick' | 'number') => void;
  includedCandleNumbers: string;
  onChangeIncludedCandleNumbers: (value: string) => void;
  greetingCardMessage?: string;
  onChangeGreetingCardMessage?: (value: string) => void;
  extraNumberDigits: string[];
  onChangeExtraNumberDigits: (digits: string[]) => void;
  extraItemQuantities: Record<string, number>;
  onChangeExtraItemQuantity: (itemId: string, qty: number) => void;
  /** Compact density for quick-reserve modal */
  compact?: boolean;
}

function AccessoryMotifIcon({
  iconKey,
  className = 'w-6 h-6',
}: {
  iconKey: ExtraPartyAccessoryOption['iconKey'];
  className?: string;
}) {
  switch (iconKey) {
    case 'hat':
      return <PartyPopper className={className} />;
    case 'glasses':
      return <Glasses className={className} />;
    case 'sash':
      return <Ribbon className={className} />;
    case 'sparkler':
      return <Sparkles className={className} />;
    case 'candle':
      return <Flame className={className} />;
    case 'plates':
      return <Utensils className={className} />;
  }
}

function AccessoryVisualThumb({ option }: { option: ExtraPartyAccessoryOption }) {
  const [imgFailed, setImgFailed] = useState(false);

  const tintClasses: Record<NonNullable<ExtraPartyAccessoryOption['previewTint']>, string> = {
    pink: 'bg-brand-pink-soft/85 text-brand-pink',
    blue: 'bg-brand-blue/8 text-brand-blue',
    cream: 'bg-brand-cream text-brand-blue',
    lime: 'bg-brand-lime/45 text-brand-blue',
  };

  const tint = tintClasses[option.previewTint ?? 'cream'];

  if (option.imageUrl && !imgFailed) {
    return (
      <div className="relative w-full aspect-[16/10] rounded-2xl overflow-hidden bg-brand-pink-soft/60 border border-brand-blue/8">
        <img
          src={option.imageUrl}
          alt={option.title}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative w-full aspect-[16/10] rounded-2xl border border-brand-blue/8 flex items-center justify-center ${tint}`}
    >
      <div className="w-11 h-11 rounded-2xl bg-white/75 border border-brand-blue/8 flex items-center justify-center shadow-xs">
        <AccessoryMotifIcon iconKey={option.iconKey} className="w-5 h-5" />
      </div>
    </div>
  );
}

export function CakeAccessoriesSection({
  isBento,
  includedCandleChoice,
  onChangeIncludedCandleChoice,
  includedCandleNumbers,
  onChangeIncludedCandleNumbers,
  greetingCardMessage,
  onChangeGreetingCardMessage,
  extraNumberDigits,
  onChangeExtraNumberDigits,
  extraItemQuantities,
  onChangeExtraItemQuantity,
  compact = false,
}: CakeAccessoriesSectionProps) {
  const [addOnOpen, setAddOnOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<AccessoryCategoryId>('candles');
  const [localCardMessage, setLocalCardMessage] = useState('');

  const effectiveCardMessage = greetingCardMessage ?? localCardMessage;
  const handleCardMessageChange = (val: string) => {
    if (onChangeGreetingCardMessage) {
      onChangeGreetingCardMessage(val);
    } else {
      setLocalCardMessage(val);
    }
  };

  const extraCount =
    extraNumberDigits.length +
    Object.values(extraItemQuantities).reduce((sum, q) => sum + (q > 0 ? q : 0), 0);

  const extraTotalVnd =
    extraNumberDigits.length * NUMBER_CANDLE_PRICE_VND +
    EXTRA_PARTY_ACCESSORIES.reduce(
      (sum, opt) => sum + (extraItemQuantities[opt.id] ?? 0) * opt.priceVnd,
      0
    );

  const categoryCounts = useMemo(() => {
    const counts: Record<AccessoryCategoryId, number> = {
      candles: extraNumberDigits.length > 0 ? 1 : 0,
      plates: 0,
      hats: 0,
      glasses: 0,
      sashes: 0,
    };
    for (const opt of EXTRA_PARTY_ACCESSORIES) {
      const q = extraItemQuantities[opt.id] ?? 0;
      if (q > 0) {
        counts[opt.category] += q;
      }
    }
    return counts;
  }, [extraItemQuantities, extraNumberDigits.length]);

  const activeCategoryItems = useMemo(
    () => EXTRA_PARTY_ACCESSORIES.filter((item) => item.category === activeCategory),
    [activeCategory]
  );

  const selectedExtraSummary = useMemo(() => {
    const items: Array<{ id: string; label: string; totalVnd: number; onRemove: () => void }> = [];
    if (extraNumberDigits.length > 0) {
      items.push({
        id: 'extra-number-candles',
        label: `Nến số ${extraNumberDigits.join('')} (${extraNumberDigits.length} số)`,
        totalVnd: extraNumberDigits.length * NUMBER_CANDLE_PRICE_VND,
        onRemove: () => onChangeExtraNumberDigits([]),
      });
    }
    for (const opt of EXTRA_PARTY_ACCESSORIES) {
      const q = extraItemQuantities[opt.id] ?? 0;
      if (q > 0) {
        items.push({
          id: opt.id,
          label: q > 1 ? `${opt.title} ×${q}` : opt.title,
          totalVnd: opt.priceVnd * q,
          onRemove: () => onChangeExtraItemQuantity(opt.id, 0),
        });
      }
    }
    return items;
  }, [
    extraItemQuantities,
    extraNumberDigits,
    onChangeExtraItemQuantity,
    onChangeExtraNumberDigits,
  ]);

  const handleAppendDigit = (digit: string) => {
    if (extraNumberDigits.length >= 4) return;
    onChangeExtraNumberDigits([...extraNumberDigits, digit]);
  };

  const handleBackspaceDigit = () => {
    if (extraNumberDigits.length === 0) return;
    onChangeExtraNumberDigits(extraNumberDigits.slice(0, -1));
  };

  return (
    <div className="space-y-3.5">
      {/* =====================================================================
          1. MINIMAL INCLUDED ACCESSORIES ("Phụ kiện tặng kèm")
         ===================================================================== */}
      <div
        className={`rounded-3xl border border-brand-blue/12 bg-white ${
          compact ? 'p-4 space-y-2.5' : 'p-5 space-y-3'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-extrabold text-brand-blue flex items-center gap-1.5">
            <Gift className="w-3.5 h-3.5 text-brand-pink shrink-0" />
            <span>{isBento ? 'Phụ kiện tặng kèm (Bento)' : 'Phụ kiện tặng kèm'}</span>
          </h3>
          <span className="text-[11px] font-bold text-emerald-700">Đã gồm trong giá bánh</span>
        </div>

        {isBento ? (
          <ul className="divide-y divide-brand-blue/8 text-xs">
            {BENTO_INCLUDED_ACCESSORIES.map((item) => (
              <li key={item.id} className="py-2 first:pt-0.5 last:pb-0 flex items-center justify-between gap-3">
                <span className="font-semibold text-brand-blue">{item.title}</span>
                <span className="text-[11px] font-bold text-emerald-700 shrink-0">Miễn phí</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="divide-y divide-brand-blue/8 text-xs">
            {/* Static complimentary basics — clean 1-line rows */}
            <div className="py-2 first:pt-0.5 flex items-center justify-between gap-3">
              <span className="font-semibold text-brand-blue">Nĩa & dĩa giấy</span>
              <span className="text-[11px] font-bold text-emerald-700 shrink-0">Miễn phí</span>
            </div>
            <div className="py-2 flex items-center justify-between gap-3">
              <span className="font-semibold text-brand-blue">Dao cắt bánh</span>
              <span className="text-[11px] font-bold text-emerald-700 shrink-0">Miễn phí</span>
            </div>
            <div className="py-2 flex items-center justify-between gap-3">
              <span className="font-semibold text-brand-blue">Hộp diêm</span>
              <span className="text-[11px] font-bold text-emerald-700 shrink-0">Miễn phí</span>
            </div>

            {/* Complimentary Candle Row: inline Nến que | Nến số + inline age input */}
            <div className="py-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-brand-blue">Nến tặng kèm</span>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-full bg-brand-cream border border-brand-blue/12 p-0.5">
                  <button
                    type="button"
                    onClick={() => onChangeIncludedCandleChoice('stick')}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors whitespace-nowrap ${
                      includedCandleChoice === 'stick'
                        ? 'bg-brand-blue text-white'
                        : 'text-text-muted hover:text-brand-blue'
                    }`}
                  >
                    Nến que
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeIncludedCandleChoice('number')}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors whitespace-nowrap ${
                      includedCandleChoice === 'number'
                        ? 'bg-brand-blue text-white'
                        : 'text-text-muted hover:text-brand-blue'
                    }`}
                  >
                    Nến số
                  </button>
                </div>

                {includedCandleChoice === 'number' && (
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={3}
                    value={includedCandleNumbers}
                    onChange={(e) =>
                      onChangeIncludedCandleNumbers(
                        e.target.value.replace(/[^0-9]/g, '').slice(0, 3)
                      )
                    }
                    placeholder="Số tuổi (VD: 25)"
                    aria-label="Nhập số tuổi nến tặng kèm"
                    className="w-28 rounded-xl border border-brand-pink/40 bg-brand-pink-soft/35 px-2.5 py-1 text-xs font-bold text-brand-blue placeholder:font-normal placeholder:text-text-muted focus:border-brand-pink focus:bg-white focus:outline-none tabular-nums"
                  />
                )}
              </div>
            </div>

            {/* Complimentary Greeting Card + Direct Optional Message Input */}
            <div className="pt-2.5 space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <span className="font-semibold text-brand-blue">Thiệp chúc mừng</span>
                <span className="text-[11px] font-bold text-emerald-700 shrink-0">Miễn phí</span>
              </div>
              <input
                type="text"
                maxLength={140}
                value={effectiveCardMessage}
                onChange={(e) => handleCardMessageChange(e.target.value)}
                placeholder="Nhập lời chúc trên thiệp (không bắt buộc)..."
                aria-label="Lời chúc trên thiệp chúc mừng miễn phí"
                className="w-full rounded-xl border border-brand-blue/12 bg-brand-cream/55 px-3 py-2 text-xs text-brand-blue placeholder:text-text-muted focus:border-brand-pink focus:bg-white focus:outline-none transition-colors"
              />
            </div>
          </div>
        )}
      </div>

      {/* =====================================================================
          2. CATEGORIZED EXTRA ACCESSORIES ("Mua thêm phụ kiện" — 5 Groups)
         ===================================================================== */}
      <div className="rounded-3xl border border-brand-blue/15 bg-white overflow-hidden">
        <button
          type="button"
          onClick={() => setAddOnOpen((prev) => !prev)}
          aria-expanded={addOnOpen}
          className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-brand-cream/40 transition-colors"
        >
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="text-sm font-extrabold text-brand-blue">Mua thêm phụ kiện</span>
              {extraCount > 0 && (
                <span className="text-xs font-extrabold text-brand-pink tabular-nums">
                  +{formatVnd(extraTotalVnd)}
                </span>
              )}
            </div>
            <p className="text-xs text-text-muted truncate">
              {extraCount > 0
                ? `Đã chọn ${extraCount} phụ kiện thêm · Chạm để xem hoặc điều chỉnh`
                : 'Nến, bộ dĩa & nĩa, nón sinh nhật, kính, sash'}
            </p>
          </div>

          <span
            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors ${
              addOnOpen ? 'bg-brand-blue text-white' : 'bg-brand-lime text-brand-blue'
            }`}
          >
            {addOnOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          </span>
        </button>

        <AnimatePresence initial={false}>
          {addOnOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
              className="overflow-hidden border-t border-brand-blue/10"
            >
              <div className={compact ? 'p-4 space-y-4' : 'p-5 space-y-4'}>
                {/* 5-Group Category Tabs */}
                <div
                  className="flex flex-wrap items-center gap-1.5"
                  role="tablist"
                  aria-label="Nhóm phụ kiện mua thêm"
                >
                  {ACCESSORY_CATEGORIES.map((cat) => {
                    const active = activeCategory === cat.id;
                    const countInTab = categoryCounts[cat.id];
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveCategory(cat.id)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                          active
                            ? 'bg-brand-blue text-white shadow-xs'
                            : 'bg-brand-cream text-brand-blue hover:bg-brand-pink-soft/75'
                        }`}
                      >
                        <span>{cat.label}</span>
                        {countInTab > 0 && (
                          <span
                            className={`text-[10px] font-extrabold tabular-nums ${
                              active ? 'text-brand-lime' : 'text-brand-pink'
                            }`}
                          >
                            ({countInTab})
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Special Number Candles Picker inside "Nến" Tab */}
                {activeCategory === 'candles' && (
                  <div className="rounded-2xl border border-brand-blue/10 bg-brand-cream/40 p-3.5 space-y-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="flex items-baseline gap-2">
                        <span className="text-xs font-extrabold text-brand-blue">
                          Nến số mua thêm (0–9)
                        </span>
                        <span className="text-xs font-bold text-brand-pink tabular-nums">
                          {formatVnd(NUMBER_CANDLE_PRICE_VND)} / số
                        </span>
                      </div>

                      {extraNumberDigits.length > 0 && (
                        <div className="inline-flex items-center gap-1.5">
                          <span className="text-xs font-extrabold text-brand-blue tabular-nums">
                            Đã chọn:{' '}
                            <span className="text-brand-pink">{extraNumberDigits.join('')}</span>
                          </span>
                          <button
                            type="button"
                            onClick={handleBackspaceDigit}
                            className="p-1 rounded-full text-text-muted hover:text-brand-blue hover:bg-white transition-colors"
                            aria-label="Xóa số vừa bấm"
                          >
                            <Delete className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onChangeExtraNumberDigits([])}
                            className="text-[11px] font-semibold text-text-muted hover:text-brand-pink underline"
                          >
                            Xóa
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-5 gap-1.5">
                      {DIGITS.map((digit) => {
                        const countOfDigit = extraNumberDigits.filter((d) => d === digit).length;
                        return (
                          <motion.button
                            key={digit}
                            type="button"
                            whileTap={{ scale: 0.94 }}
                            onClick={() => handleAppendDigit(digit)}
                            disabled={extraNumberDigits.length >= 4}
                            className={`relative h-10 rounded-full border font-display text-sm font-extrabold tabular-nums transition-colors disabled:opacity-45 ${
                              countOfDigit > 0
                                ? 'border-brand-pink bg-brand-pink-soft text-brand-blue'
                                : 'border-brand-blue/15 bg-white text-brand-blue hover:border-brand-pink'
                            }`}
                          >
                            {digit}
                            {countOfDigit > 0 && (
                              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-brand-pink text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                                {countOfDigit}
                              </span>
                            )}
                          </motion.button>
                        );
                      })}
                    </div>

                    <p className="text-[11px] text-text-muted">
                      Bấm lần lượt từng số, ví dụ bấm 2 rồi 6 để chọn nến số 26 (tối đa 4 số).
                    </p>
                  </div>
                )}

                {/* Product Model Cards Grid for Current Category */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeCategoryItems.map((opt) => {
                    const qty = extraItemQuantities[opt.id] ?? 0;
                    const active = qty > 0;

                    return (
                      <div
                        key={opt.id}
                        className={`rounded-2xl border p-3 flex flex-col gap-2.5 transition-colors ${
                          active
                            ? 'border-brand-pink bg-brand-pink-soft/25'
                            : 'border-brand-blue/12 bg-white hover:border-brand-blue/30'
                        }`}
                      >
                        <AccessoryVisualThumb option={opt} />

                        <div className="flex-1 space-y-0.5">
                          <p className="text-xs font-extrabold text-brand-blue leading-snug">
                            {opt.title}
                          </p>
                          <p className="text-[11px] text-text-muted leading-snug">{opt.subtitle}</p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-brand-blue/8">
                          <span className="text-xs font-extrabold text-brand-pink tabular-nums">
                            {formatVnd(opt.priceVnd)}
                          </span>

                          {active ? (
                            <div className="inline-flex items-center rounded-full border border-brand-blue/15 bg-white">
                              <button
                                type="button"
                                onClick={() => onChangeExtraItemQuantity(opt.id, Math.max(0, qty - 1))}
                                className="w-7 h-7 flex items-center justify-center text-xs font-bold text-brand-blue hover:bg-brand-pink-soft rounded-l-full"
                                aria-label={`Giảm ${opt.title}`}
                              >
                                −
                              </button>
                              <span className="w-6 text-center text-xs font-extrabold tabular-nums text-brand-blue">
                                {qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => onChangeExtraItemQuantity(opt.id, Math.min(10, qty + 1))}
                                className="w-7 h-7 flex items-center justify-center text-xs font-bold text-brand-blue hover:bg-brand-pink-soft rounded-r-full"
                                aria-label={`Tăng ${opt.title}`}
                              >
                                +
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onChangeExtraItemQuantity(opt.id, 1)}
                              className="px-3 py-1.5 rounded-full bg-brand-blue text-white text-[11px] font-bold hover:bg-brand-pink transition-colors whitespace-nowrap"
                            >
                              + Thêm
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Selected Extra Accessories Summary Bar */}
                {selectedExtraSummary.length > 0 && (
                  <div className="rounded-2xl bg-brand-pink-soft/55 border border-brand-pink/25 p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-brand-blue flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-brand-pink shrink-0" />
                        <span>Phụ kiện đã chọn ({extraCount})</span>
                      </span>
                      <span className="text-xs font-extrabold text-brand-pink tabular-nums">
                        +{formatVnd(extraTotalVnd)}
                      </span>
                    </div>

                    <ul className="space-y-1 text-xs">
                      {selectedExtraSummary.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-2 text-brand-blue"
                        >
                          <span className="truncate">{item.label}</span>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-bold tabular-nums">
                              {formatVnd(item.totalVnd)}
                            </span>
                            <button
                              type="button"
                              onClick={item.onRemove}
                              className="p-0.5 text-text-muted hover:text-brand-pink transition-colors"
                              aria-label={`Bỏ ${item.label}`}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
