import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Loader2,
  MapPin,
  MessageCircle,
  RefreshCw,
  Truck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ContactChannel, FulfillmentType } from '../types/cake';
import { formatVnd } from '../services/pricingAdapter';
import {
  CONTACT_CHANNEL_LABELS,
  generateIdempotencyKey,
  generateRequestCode,
  summarizeCartPricing,
} from '../services/requestStore';
import { OrderSubmissionError } from '../services/firestoreSync';
import { STORE_BRANCHES } from '../data/readyCakes';
import {
  EditorialReveal,
  ScallopLip,
  WaveDivider,
} from '../components/EditorialMotion';

const TIME_SLOTS = [
  '09:00 – 11:00',
  '11:00 – 13:00',
  '14:00 – 16:00',
  '16:00 – 18:00',
  '18:00 – 20:00',
];

function getTomorrowDateStr(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}

function getTodayDateStr(): string {
  return new Date().toISOString().split('T')[0];
}

export function SubmitRequestPage() {
  const { cart, navigate, submitOrderRequest, showToast } = useApp();

  const readyItemInCart = cart.find(
    (item) => item.config.isReadyMade && item.config.readyBranchName
  );
  const scheduledItemInCart = cart.find(
    (item) =>
      item.config.desiredDate ||
      item.config.desiredTimeSlot ||
      item.config.desiredFulfillment
  );

  // Track logical attempt so retrying the same failed submission keeps the exact same idempotencyKey & requestCode,
  // while editing the payload mints a fresh attempt identity.
  const pendingAttemptRef = useRef<{
    signature: string;
    idempotencyKey: string;
    requestCode: string;
  } | null>(null);
  const submittingRef = useRef(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [contactChannel, setContactChannel] = useState<ContactChannel>('zalo');
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>(
    () => scheduledItemInCart?.config.desiredFulfillment || 'pickup'
  );
  const [branch, setBranch] = useState(
    readyItemInCart?.config.readyBranchName || STORE_BRANCHES[0].address
  );
  const [address, setAddress] = useState('');
  const [requestedDate, setRequestedDate] = useState(
    () =>
      scheduledItemInCart?.config.desiredDate ||
      (readyItemInCart ? getTodayDateStr() : getTomorrowDateStr())
  );
  const [requestedTimeSlot, setRequestedTimeSlot] = useState(
    () => scheduledItemInCart?.config.desiredTimeSlot || TIME_SLOTS[2]
  );
  const [customerNote, setCustomerNote] = useState('');
  const [agreed, setAgreed] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const submitting = submitStatus === 'submitting';

  const availableTimeSlots = useMemo(() => {
    const base = [...TIME_SLOTS];
    if (requestedTimeSlot && !base.includes(requestedTimeSlot)) {
      return [requestedTimeSlot, ...base];
    }
    return base;
  }, [requestedTimeSlot]);

  const summary = useMemo(() => summarizeCartPricing(cart), [cart]);
  const isSameDaySelected = requestedDate === getTodayDateStr();

  if (cart.length === 0) {
    return (
      <div className="-mb-20 overflow-x-clip">
        <section className="relative bg-brand-cream py-20">
          <ScallopLip />
          <div className="max-w-xl mx-auto px-4 text-center">
            <div className="rounded-[2.5rem] bg-white border border-brand-blue/10 p-10 space-y-5 shadow-sm">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-blue">
                Chưa có bánh trong giỏ yêu cầu
              </h1>
              <p className="text-sm text-text-muted leading-relaxed">
                Hãy chọn mẫu bánh hoặc tự thiết kế bánh trước khi điền thông tin nhận bánh và gửi yêu cầu tới Cake Crush.
              </p>
              <button
                type="button"
                onClick={() => navigate('/banh')}
                className="px-6 py-3.5 rounded-full bg-brand-blue text-white text-sm font-bold hover:bg-brand-pink transition-colors"
              >
                Khám phá bánh ngay
              </button>
            </div>
          </div>
        </section>
        <WaveDivider topBgClass="bg-brand-cream" fillColor="#FFE6EC" />
      </div>
    );
  }

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = 'Vui lòng nhập họ tên của bạn.';
    const cleanPhone = phone.replace(/[\s.-]/g, '');
    if (!/^(0|\+84)\d{8,10}$/.test(cleanPhone)) {
      next.phone = 'Số điện thoại chưa hợp lệ (VD: 0908 123 456).';
    }
    if (!requestedDate) next.requestedDate = 'Vui lòng chọn ngày nhận bánh.';
    if (fulfillmentType === 'delivery' && !address.trim()) {
      next.address = 'Vui lòng nhập địa chỉ giao bánh.';
    }
    if (!agreed) next.agreed = 'Vui lòng xác nhận đồng ý để Cake Crush liên hệ tư vấn.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const buildDraftSignature = (): string =>
    JSON.stringify({
      name: name.trim(),
      phone: phone.trim(),
      contactChannel,
      fulfillmentType,
      branch: fulfillmentType === 'pickup' ? branch : '',
      address: fulfillmentType === 'delivery' ? address.trim() : '',
      requestedDate,
      requestedTimeSlot,
      customerNote: customerNote.trim(),
      items: cart.map((item) => ({
        id: item.id,
        qty: item.qty,
        config: item.config,
        quote: item.quote,
      })),
    });

  const executeSubmission = async () => {
    if (submittingRef.current) return;
    if (!validate()) {
      showToast('Vui lòng kiểm tra lại các thông tin còn thiếu.', 'error');
      return;
    }

    const signature = buildDraftSignature();
    const attempt =
      pendingAttemptRef.current && pendingAttemptRef.current.signature === signature
        ? pendingAttemptRef.current
        : {
            signature,
            idempotencyKey: generateIdempotencyKey('req'),
            requestCode: generateRequestCode(),
          };
    pendingAttemptRef.current = attempt;

    submittingRef.current = true;
    setSubmitStatus('submitting');
    setSubmitError(null);

    try {
      const record = await submitOrderRequest({
        idempotencyKey: attempt.idempotencyKey,
        requestCode: attempt.requestCode,
        requestType: 'standard',
        customer: { name: name.trim(), phone: phone.trim() },
        contactChannel,
        fulfillment: {
          type: fulfillmentType,
          branch: fulfillmentType === 'pickup' ? branch : undefined,
          address: fulfillmentType === 'delivery' ? address.trim() : undefined,
          requestedDate,
          requestedTimeSlot,
        },
        customerNote: customerNote.trim() || undefined,
        items: cart,
      });

      pendingAttemptRef.current = null;
      setSubmitStatus('success');
      showToast(`Đã ghi nhận yêu cầu mã ${record.requestCode}!`, 'success');
      navigate(`/yeu-cau/${record.requestCode}`);
    } catch (err) {
      const message =
        err instanceof OrderSubmissionError
          ? err.userMessage
          : 'Chưa thể lưu yêu cầu đặt bánh vào hệ thống. Giỏ bánh và thông tin của bạn vẫn được giữ nguyên — vui lòng bấm Thử gửi lại.';
      setSubmitStatus('error');
      setSubmitError(message);
      showToast(message, 'error');
    } finally {
      submittingRef.current = false;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void executeSubmission();
  };

  return (
    <div className="-mb-20 overflow-x-clip">
      {/* Editorial Grid Opener */}
      <section className="relative bg-editorial-grid pt-8 pb-10 sm:pt-12 sm:pb-12 border-b border-brand-blue/10">
        <ScallopLip />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <button
            type="button"
            onClick={() => navigate('/gio-hang')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-blue/75 hover:text-brand-pink transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại giỏ bánh</span>
          </button>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-pink">
              Bước 2 / 2 · Thông tin nhận bánh & Liên hệ
            </p>
            <h1 className="text-4xl sm:text-5xl font-extrabold text-brand-blue tracking-tight leading-[1.05]">
              Gửi yêu cầu đặt bánh
            </h1>
            <p className="text-sm text-text-muted max-w-2xl leading-relaxed">
              Không cần thanh toán trực tuyến. Ngay sau khi gửi, bạn sẽ nhận mã hồ sơ <span className="font-mono font-bold text-brand-blue">CC-...</span> để chuyển sang chat chốt mẫu và giá cuối cùng sale Cake Crush.
            </p>
          </div>
        </div>
      </section>

      {/* Main Warm Cream Form Workspace */}
      <section className="bg-brand-cream py-10 sm:py-14">
        <form
          onSubmit={handleSubmit}
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          {/* Left: Grouped Crisp White Form Sections */}
          <div className="lg:col-span-7 space-y-6">
            {/* Section 1: Customer Contact */}
            <EditorialReveal>
              <div className="rounded-[2rem] border border-brand-blue/10 bg-white p-6 sm:p-8 space-y-5 shadow-xs">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-brand-pink-soft text-brand-blue font-display font-extrabold text-xs flex items-center justify-center">
                    01
                  </span>
                  <h2 className="text-lg font-extrabold text-brand-blue">Thông tin liên hệ</h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="req-name" className="block text-xs font-bold text-brand-blue mb-1.5">
                      Họ và tên *
                    </label>
                    <input
                      id="req-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="VD: Nguyễn Minh Anh"
                      className="w-full rounded-xl border border-brand-blue/15 bg-brand-cream/40 px-4 py-3 text-sm text-text-body focus:bg-white focus:border-brand-blue focus:outline-none transition-colors"
                    />
                    {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name}</p>}
                  </div>

                  <div>
                    <label htmlFor="req-phone" className="block text-xs font-bold text-brand-blue mb-1.5">
                      Số điện thoại *
                    </label>
                    <input
                      id="req-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="VD: 0908 123 456"
                      className="w-full rounded-xl border border-brand-blue/15 bg-brand-cream/40 px-4 py-3 text-sm text-text-body focus:bg-white focus:border-brand-blue focus:outline-none transition-colors"
                    />
                    {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone}</p>}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-bold text-brand-blue mb-2">
                    Kênh chat ưu tiên với Cake Crush *
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(['zalo', 'messenger', 'instagram'] as ContactChannel[]).map((channel) => {
                      const selected = contactChannel === channel;
                      return (
                        <motion.button
                          key={channel}
                          type="button"
                          whileTap={{ scale: 0.97 }}
                          onClick={() => setContactChannel(channel)}
                          className={`px-4 py-3 rounded-2xl border text-sm font-bold text-left flex items-center gap-2 transition-colors ${
                            selected
                              ? 'border-brand-blue bg-brand-blue text-white shadow-xs'
                              : 'border-brand-blue/15 bg-white text-brand-blue hover:border-brand-pink'
                          }`}
                        >
                          <MessageCircle
                            className={`w-4 h-4 shrink-0 ${
                              selected ? 'text-brand-lime' : 'text-brand-pink'
                            }`}
                          />
                          <span>{CONTACT_CHANNEL_LABELS[channel]}</span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </EditorialReveal>

            {/* Section 2: Fulfillment & Timing */}
            <EditorialReveal delay={0.08}>
              <div className="rounded-[2rem] border border-brand-blue/10 bg-white p-6 sm:p-8 space-y-5 shadow-xs">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-brand-lime text-brand-blue font-display font-extrabold text-xs flex items-center justify-center">
                    02
                  </span>
                  <h2 className="text-lg font-extrabold text-brand-blue">
                    Thời gian & Hình thức nhận bánh
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="req-date" className="block text-xs font-bold text-brand-blue mb-1.5">
                      Ngày nhận bánh dự kiến *
                    </label>
                    <input
                      id="req-date"
                      type="date"
                      min={getTodayDateStr()}
                      value={requestedDate}
                      onChange={(e) => setRequestedDate(e.target.value)}
                      className="w-full rounded-xl border border-brand-blue/15 bg-brand-cream/40 px-4 py-3 text-sm text-text-body focus:bg-white focus:border-brand-blue focus:outline-none transition-colors"
                    />
                    {errors.requestedDate && (
                      <p className="text-xs text-red-600 mt-1">{errors.requestedDate}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="req-slot" className="block text-xs font-bold text-brand-blue mb-1.5">
                      Khung giờ nhận *
                    </label>
                    <select
                      id="req-slot"
                      value={requestedTimeSlot}
                      onChange={(e) => setRequestedTimeSlot(e.target.value)}
                      className="w-full rounded-xl border border-brand-blue/15 bg-brand-cream/40 px-4 py-3 text-sm text-text-body focus:bg-white focus:border-brand-blue focus:outline-none transition-colors"
                    >
                      {availableTimeSlots.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {isSameDaySelected && (
                  <div className="flex items-start gap-2.5 rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900 leading-relaxed">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                    <span>
                      Lưu ý đơn trong ngày: Cake Crush chỉ tiếp nhận mẫu trang trí đơn giản (tối đa 2 chi tiết nhỏ) tùy theo lịch bếp. Sale sẽ xác nhận khả năng nhận bánh ngay trong chat.
                    </span>
                  </div>
                )}

                <div className="space-y-3">
                  <span className="block text-xs font-bold text-brand-blue">Hình thức nhận bánh</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => setFulfillmentType('pickup')}
                      className={`py-3.5 px-4 rounded-2xl border text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
                        fulfillmentType === 'pickup'
                          ? 'border-brand-pink bg-brand-pink-soft text-brand-blue'
                          : 'border-brand-blue/15 bg-white text-text-body hover:border-brand-blue/40'
                      }`}
                    >
                      <MapPin className="w-4 h-4 text-brand-pink" />
                      <span>Nhận tại cửa hàng</span>
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => setFulfillmentType('delivery')}
                      className={`py-3.5 px-4 rounded-2xl border text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
                        fulfillmentType === 'delivery'
                          ? 'border-brand-pink bg-brand-pink-soft text-brand-blue'
                          : 'border-brand-blue/15 bg-white text-text-body hover:border-brand-blue/40'
                      }`}
                    >
                      <Truck className="w-4 h-4 text-brand-pink" />
                      <span>Giao tận nơi</span>
                    </motion.button>
                  </div>

                  {fulfillmentType === 'pickup' ? (
                    <div>
                      <label
                        htmlFor="req-branch"
                        className="block text-xs font-semibold text-text-muted mb-1.5"
                      >
                        Chọn chi nhánh Cake Crush Đà Nẵng
                      </label>
                      <select
                        id="req-branch"
                        value={branch}
                        onChange={(e) => setBranch(e.target.value)}
                        className="w-full rounded-xl border border-brand-blue/15 bg-brand-cream/40 px-4 py-3 text-sm text-text-body focus:bg-white focus:border-brand-blue focus:outline-none"
                      >
                        {STORE_BRANCHES.map((b) => (
                          <option key={b.id} value={b.address}>
                            {b.address}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div>
                      <label
                        htmlFor="req-address"
                        className="block text-xs font-semibold text-text-muted mb-1.5"
                      >
                        Địa chỉ giao bánh *
                      </label>
                      <input
                        id="req-address"
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Số nhà, tên đường, phường/xã, quận/huyện..."
                        className="w-full rounded-xl border border-brand-blue/15 bg-brand-cream/40 px-4 py-3 text-sm text-text-body focus:bg-white focus:border-brand-blue focus:outline-none"
                      />
                      {errors.address && (
                        <p className="text-xs text-red-600 mt-1">{errors.address}</p>
                      )}
                      <p className="text-[11px] text-text-muted mt-1.5">
                        Phí giao bánh sẽ được sale báo theo khoảng cách thực tế khi xác nhận.
                      </p>
                    </div>
                  )}
                </div>

                <div>
                  <label htmlFor="req-note" className="block text-xs font-bold text-brand-blue mb-1.5">
                    Ghi chú chung cho đơn (không bắt buộc)
                  </label>
                  <textarea
                    id="req-note"
                    rows={3}
                    value={customerNote}
                    onChange={(e) => setCustomerNote(e.target.value)}
                    placeholder="VD: Gọi trước 15 phút khi giao, kèm nến số, yêu cầu viết thiệp..."
                    className="w-full rounded-xl border border-brand-blue/15 bg-brand-cream/40 px-4 py-3 text-sm text-text-body focus:bg-white focus:border-brand-blue focus:outline-none"
                  />
                </div>

                <label className="flex items-start gap-3 rounded-2xl bg-brand-cream/70 p-4 text-xs text-text-body cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    className="mt-0.5 accent-brand-blue"
                  />
                  <span className="leading-relaxed">
                    Tôi hiểu rằng yêu cầu này chưa phải đơn hàng đã xác nhận và đồng ý để Cake Crush liên hệ qua kênh chat đã chọn để chốt giá cuối cùng và lịch nhận bánh.
                  </span>
                </label>
                {errors.agreed && <p className="text-xs text-red-600">{errors.agreed}</p>}
              </div>
            </EditorialReveal>
          </div>

          {/* Right: Sticky Dark Imperial Blue Itemized Ticket */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24">
            <EditorialReveal delay={0.12}>
              <div className="rounded-[2.25rem] bg-brand-blue text-white p-6 sm:p-7 space-y-5 shadow-lg">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-extrabold text-white">Chi tiết bánh trong yêu cầu</h2>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-lime">
                    <CalendarClock className="w-3.5 h-3.5" />
                    <span className="tabular-nums">{requestedDate}</span>
                  </span>
                </div>

                <ul className="divide-y divide-white/15">
                  {cart.map((item) => (
                    <li
                      key={item.id}
                      className="py-3.5 first:pt-0 flex items-start justify-between gap-3 text-sm"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <img
                          src={item.image}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-xl object-contain p-1 shrink-0 border border-white/20 bg-brand-pink-soft"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-white leading-snug">
                            {item.qty}× {item.title}
                          </p>
                          <p className="text-xs text-white/70 mt-0.5">
                            {item.config.variantLabel} · Size {item.config.size}
                            {/^\d+$/.test(item.config.size) ? 'cm' : ''}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-extrabold tabular-nums shrink-0 text-brand-lime pt-0.5">
                        {item.quote.status === 'consultation_required'
                          ? 'Cần tư vấn'
                          : item.quote.status === 'from_price' && item.quote.fromPriceVnd
                            ? `Từ ${formatVnd(item.quote.fromPriceVnd * item.qty)}`
                            : formatVnd((item.quote.totalVnd ?? 0) * item.qty)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="border-t border-white/15 pt-4 flex items-baseline justify-between gap-3">
                  <span className="text-sm text-white/75">Tổng giá dự kiến</span>
                  {summary.status === 'consultation_required' ? (
                    <span className="text-base font-extrabold text-brand-lime">
                      Cần tư vấn báo giá
                    </span>
                  ) : summary.status === 'from_price' && summary.fromTotalVnd ? (
                    <span className="text-2xl font-extrabold text-brand-lime tabular-nums">
                      Từ {formatVnd(summary.fromTotalVnd)}
                    </span>
                  ) : (
                    <span className="text-2xl font-extrabold text-brand-lime tabular-nums">
                      {formatVnd(summary.estimatedTotalVnd ?? 0)}
                    </span>
                  )}
                </div>

                {submitStatus === 'error' && submitError && (
                  <div
                    role="alert"
                    className="rounded-2xl bg-red-500/20 border border-red-300/45 p-4 text-xs text-white space-y-2.5"
                  >
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-brand-lime shrink-0 mt-0.5" />
                      <p className="leading-relaxed">{submitError}</p>
                    </div>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void executeSubmission()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white text-brand-blue text-xs font-extrabold hover:bg-brand-lime transition-colors disabled:opacity-60"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Thử gửi lại</span>
                    </button>
                  </div>
                )}

                <motion.button
                  type="submit"
                  disabled={submitting}
                  aria-busy={submitting}
                  whileTap={submitting ? undefined : { scale: 0.98 }}
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-4 rounded-full bg-brand-lime text-brand-blue text-sm font-extrabold hover:bg-brand-lime-hover disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-sm"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang gửi yêu cầu...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Gửi yêu cầu đặt bánh</span>
                    </>
                  )}
                </motion.button>

                <p className="text-[11px] text-white/70 text-center leading-relaxed">
                  Không thanh toán trực tuyến · Nhận ngay mã yêu cầu (CC-...) để chuyển sang chat với Cake Crush.
                </p>
              </div>
            </EditorialReveal>
          </aside>
        </form>
      </section>

      <WaveDivider topBgClass="bg-brand-cream" fillColor="#FFE6EC" />
    </div>
  );
}
