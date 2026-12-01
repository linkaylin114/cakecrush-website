import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  MessageCircle,
  RefreshCw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatVnd } from '../services/pricingAdapter';
import {
  CONTACT_CHANNEL_LABELS,
  HANDOFF_STATUS_LABELS,
  maskPhoneNumber,
  REVIEW_STATUS_META,
} from '../services/requestStore';
import { fetchSanitizedReceiptWithStatus } from '../services/firestoreSync';
import { SanitizedOrderReceipt } from '../types/admin';
import {
  EDITORIAL_EASE,
  EditorialReveal,
  ScallopLip,
  WaveDivider,
} from '../components/EditorialMotion';

interface RequestReceiptPageProps {
  orderCode: string;
}

const NEXT_STEPS = [
  {
    num: '01',
    title: 'Mở chat & gửi mã',
    desc: 'Bấm nút Mở chat hoặc dán mã CC-... vào Zalo / Messenger / Instagram.',
  },
  {
    num: '02',
    title: 'Sale kiểm tra & báo giá cuối',
    desc: 'Đội ngũ kiểm tra lịch bếp, ảnh mẫu và báo giá chính xác gồm phí giao (nếu có).',
  },
  {
    num: '03',
    title: 'Chốt mẫu & hẹn giờ nhận',
    desc: 'Đơn chỉ chính thức xác nhận sau khi bạn và sale thống nhất qua chat.',
  },
];

export function RequestReceiptPage({ orderCode }: RequestReceiptPageProps) {
  const { getRequestByCode, updateRequestHandoff, navigate, showToast } = useApp();
  const localRequest = getRequestByCode(orderCode);
  const hasLocalRequest = Boolean(localRequest);
  const [remoteReceipt, setRemoteReceipt] = useState<SanitizedOrderReceipt | null>(null);
  const [loadingRemote, setLoadingRemote] = useState(!hasLocalRequest);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    let active = true;
    setLoadingRemote(!hasLocalRequest);
    setFetchError(null);
    void fetchSanitizedReceiptWithStatus(orderCode).then((result) => {
      if (!active) return;
      if (result.status === 'found') {
        setRemoteReceipt(result.receipt);
        setFetchError(null);
      } else if (result.status === 'error') {
        setRemoteReceipt(null);
        setFetchError(result.message);
      } else {
        setRemoteReceipt(null);
        setFetchError(null);
      }
      setLoadingRemote(false);
    });
    return () => {
      active = false;
    };
  }, [orderCode, hasLocalRequest, retryTick]);

  // Build unified sanitized view from remote Firestore receipt (authoritative live status) or local session
  const request = localRequest
    ? {
        ...localRequest,
        reviewStatus: remoteReceipt?.reviewStatus ?? localRequest.reviewStatus,
        confirmedOrderCode: remoteReceipt?.confirmedOrderCode || localRequest.confirmedOrderCode,
        fromTotalVnd: remoteReceipt?.fromTotalVnd ?? localRequest.fromTotalVnd,
        quoteHistory:
          remoteReceipt?.latestQuote &&
          !localRequest.quoteHistory.some((q) => q.revision === remoteReceipt.latestQuote?.revision)
            ? [...localRequest.quoteHistory, remoteReceipt.latestQuote]
            : localRequest.quoteHistory,
      }
    : remoteReceipt
      ? {
          requestCode: remoteReceipt.requestCode,
          confirmedOrderCode: remoteReceipt.confirmedOrderCode,
          idempotencyKey: remoteReceipt.idempotencyKey || remoteReceipt.requestCode,
          requestType: remoteReceipt.requestType,
          customer: {
            name: remoteReceipt.customerDisplayName,
            phone: remoteReceipt.maskedPhone,
          },
          contactChannel: remoteReceipt.contactChannel,
          fulfillment: {
            type: remoteReceipt.fulfillmentType,
            branch: remoteReceipt.branchLabel,
            requestedDate: remoteReceipt.requestedDate,
            requestedTimeSlot: remoteReceipt.requestedTimeSlot,
          },
          items: remoteReceipt.items || [],
          estimatedTotalVnd: remoteReceipt.estimatedTotalVnd,
          fromTotalVnd: remoteReceipt.fromTotalVnd,
          pricingStatus: remoteReceipt.pricingStatus,
          reviewStatus: remoteReceipt.reviewStatus,
          submittedAt: remoteReceipt.submittedAt,
          quoteHistory: remoteReceipt.latestQuote ? [remoteReceipt.latestQuote] : [],
          handoff: remoteReceipt.handoff,
          statusHistory: [],
        }
      : undefined;

  const [copiedCode, setCopiedCode] = useState(false);
  const [chatDrawerOpen, setChatDrawerOpen] = useState(false);

  if (loadingRemote && !request) {
    return (
      <div className="-mb-20 overflow-x-clip">
        <section className="relative bg-brand-cream py-24">
          <ScallopLip />
          <div className="max-w-xl mx-auto px-4 text-center">
            <div className="rounded-[2.5rem] bg-white border border-brand-blue/10 p-10 space-y-3 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-pink">
                Đang tra cứu hồ sơ
              </p>
              <p className="text-sm text-text-muted">Đang tải thông tin mã {orderCode}...</p>
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (!request && fetchError) {
    return (
      <div className="-mb-20 overflow-x-clip">
        <section className="relative bg-brand-cream py-20">
          <ScallopLip />
          <div className="max-w-xl mx-auto px-4 text-center">
            <div className="rounded-[2.5rem] bg-white border border-brand-blue/10 p-10 space-y-5 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-pink">
                Không thể kết nối hệ thống
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-blue">
                Chưa tải được phiếu yêu cầu {orderCode}
              </h1>
              <p className="text-sm text-text-muted leading-relaxed">{fetchError}</p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setRetryTick((prev) => prev + 1)}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brand-blue text-white text-sm font-bold hover:bg-brand-pink transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Thử tải lại</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/banh')}
                  className="px-6 py-3 rounded-full border border-brand-blue/25 bg-white text-brand-blue text-sm font-bold hover:border-brand-blue transition-colors"
                >
                  Xem mẫu bánh
                </button>
              </div>
            </div>
          </div>
        </section>
        <WaveDivider topBgClass="bg-brand-cream" fillColor="#FFE6EC" />
      </div>
    );
  }

  if (!request) {
    return (
      <div className="-mb-20 overflow-x-clip">
        <section className="relative bg-brand-cream py-20">
          <ScallopLip />
          <div className="max-w-xl mx-auto px-4 text-center">
            <div className="rounded-[2.5rem] bg-white border border-brand-blue/10 p-10 space-y-5 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-pink">
                Tra cứu mã yêu cầu
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-blue">
                Không tìm thấy mã yêu cầu
              </h1>
              <p className="text-sm text-text-muted leading-relaxed">
                Mã yêu cầu <span className="font-mono font-bold text-brand-blue">{orderCode}</span> không tồn tại hoặc chưa được lưu. Bạn có thể kiểm tra lại hoặc tạo yêu cầu đặt bánh mới cùng Cake Crush.
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/banh')}
                  className="px-6 py-3 rounded-full bg-brand-blue text-white text-sm font-bold hover:bg-brand-pink transition-colors"
                >
                  Đặt bánh trước
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/tu-thiet-ke')}
                  className="px-6 py-3 rounded-full border border-brand-blue/25 bg-white text-brand-blue text-sm font-bold hover:border-brand-blue transition-colors"
                >
                  Tự thiết kế bánh
                </button>
              </div>
            </div>
          </div>
        </section>
        <WaveDivider topBgClass="bg-brand-cream" fillColor="#FFE6EC" />
      </div>
    );
  }

  const statusMeta = REVIEW_STATUS_META[request.reviewStatus];
  const latestQuote =
    request.quoteHistory.length > 0
      ? request.quoteHistory[request.quoteHistory.length - 1]
      : undefined;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(request.requestCode);
    } catch {
      // Fallback ignored in sandboxed iframes
    }
    setCopiedCode(true);
    showToast(`Đã sao chép mã ${request.requestCode}.`, 'success');
    window.setTimeout(() => setCopiedCode(false), 2200);
  };

  const handleCopyChatMessage = async () => {
    try {
      await navigator.clipboard.writeText(request.handoff.messagePreview);
    } catch {
      // Ignore clipboard restriction
    }
    showToast('Đã sao chép tin nhắn mẫu để dán vào chat.', 'success');
  };

  const handleConfirmChatSend = () => {
    const nowIso = new Date().toISOString();
    updateRequestHandoff(request.requestCode, 'chat_handoff_sent', undefined, request.handoff);
    setRemoteReceipt((prev) =>
      prev
        ? {
            ...prev,
            handoff: {
              ...prev.handoff,
              handoffStatus: 'chat_handoff_sent',
              lastAttemptAt: nowIso,
              error: undefined,
            },
          }
        : prev
    );
    showToast('Đã chuyển mã yêu cầu sang kênh chat (Demo).', 'success');
  };

  const handleSimulateChatFailure = () => {
    const nowIso = new Date().toISOString();
    const errMsg = 'Không mở được ứng dụng chat (mô phỏng lỗi chuyển hướng).';
    updateRequestHandoff(request.requestCode, 'chat_handoff_failed', errMsg, request.handoff);
    setRemoteReceipt((prev) =>
      prev
        ? {
            ...prev,
            handoff: {
              ...prev.handoff,
              handoffStatus: 'chat_handoff_failed',
              lastAttemptAt: nowIso,
              error: errMsg,
            },
          }
        : prev
    );
    setChatDrawerOpen(false);
    showToast('Đã mô phỏng lỗi mở chat — hồ sơ yêu cầu vẫn được lưu an toàn.', 'error');
  };

  return (
    <div className="-mb-20 overflow-x-clip">
      {/* Celebratory Brink Pink Band with Iconic Request Ticket */}
      <section className="relative bg-brand-pink pt-12 pb-16 sm:pt-16 sm:pb-20">
        <ScallopLip />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Main Request Ticket Card */}
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
            className="rounded-[2.5rem] bg-white p-6 sm:p-10 shadow-xl space-y-6"
          >
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-3xl bg-brand-lime text-brand-blue flex items-center justify-center shrink-0 rotate-[-4deg] shadow-xs">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-pink">
                  Đã ghi nhận hồ sơ yêu cầu
                </p>
                <h1 className="text-2xl sm:text-4xl font-extrabold text-brand-blue leading-[1.08] tracking-tight">
                  Cake Crush đã nhận yêu cầu của bạn!
                </h1>
                <p className="text-sm text-text-muted leading-relaxed">
                  Đây là hồ sơ yêu cầu chờ tư vấn — chưa phải đơn hàng đã chốt. Mở chat ngay bên dưới để sale kiểm tra mẫu, báo giá cuối và xác nhận lịch nhận bánh cùng bạn.
                </p>
              </div>
            </div>

            {/* Iconic Code Stub */}
            <div className="rounded-[2rem] bg-brand-cream border-2 border-dashed border-brand-blue/20 p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
              <div className="sm:col-span-7 space-y-1">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-pink">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Mã yêu cầu của bạn</span>
                </span>
                <p className="text-3xl sm:text-4xl font-extrabold text-brand-blue font-mono tracking-tight tabular-nums">
                  {request.requestCode}
                </p>
                {request.confirmedOrderCode && (
                  <p className="text-xs font-bold text-emerald-700 pt-0.5 tabular-nums">
                    Mã đơn đã chốt: {request.confirmedOrderCode}
                  </p>
                )}
              </div>

              <div className="sm:col-span-5 sm:text-right space-y-1.5 sm:border-l sm:border-brand-blue/10 sm:pl-5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
                  Trạng thái hiện tại
                </p>
                <p className="text-sm font-extrabold text-brand-blue">{statusMeta.customerLabel}</p>
                <p className="text-xs text-text-muted">
                  Chuyển chat:{' '}
                  <span className="font-semibold text-brand-pink">
                    {HANDOFF_STATUS_LABELS[request.handoff.handoffStatus]}
                  </span>
                </p>
              </div>
            </div>

            {/* Chat Handoff Failed Recovery Banner (Spec §8.6) */}
            {request.handoff.handoffStatus === 'chat_handoff_failed' && (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 text-xs text-red-900 leading-relaxed">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                  <div>
                    <p className="font-bold">
                      Không thể mở ứng dụng chat tự động — Yêu cầu mã {request.requestCode} vẫn được lưu an toàn.
                    </p>
                    <p className="mt-0.5">
                      Bạn có thể thử mở lại chat hoặc sao chép mã yêu cầu để gửi trực tiếp cho Cake Crush qua{' '}
                      {CONTACT_CHANNEL_LABELS[request.contactChannel]}.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setChatDrawerOpen(true)}
                  className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-brand-blue text-white text-xs font-bold hover:bg-brand-pink transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Thử mở lại chat</span>
                </button>
              </div>
            )}

            {/* Primary & Secondary Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setChatDrawerOpen(true)}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-7 py-4 rounded-full bg-brand-blue text-white text-sm font-extrabold hover:bg-brand-pink transition-colors shadow-sm"
              >
                <MessageCircle className="w-4 h-4 text-brand-lime" />
                <span>Mở chat với Cake Crush ({CONTACT_CHANNEL_LABELS[request.contactChannel]})</span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={handleCopyCode}
                className={`inline-flex items-center gap-2 px-6 py-4 rounded-full border text-sm font-bold transition-colors ${
                  copiedCode
                    ? 'border-brand-lime bg-brand-lime text-brand-blue'
                    : 'border-brand-blue/25 bg-white text-brand-blue hover:border-brand-blue'
                }`}
              >
                {copiedCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedCode ? 'Đã sao chép mã!' : 'Sao chép mã yêu cầu'}</span>
              </motion.button>
            </div>
          </motion.section>

          {/* 3-Step Visual "What Happens Next" Strip */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {NEXT_STEPS.map((step, idx) => (
              <EditorialReveal key={step.num} delay={idx * 0.07}>
                <div className="h-full rounded-[1.75rem] bg-brand-blue text-white p-5 space-y-2 shadow-md">
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-brand-lime text-brand-blue font-display text-xs font-extrabold">
                    Bước {step.num}
                  </span>
                  <h2 className="text-base font-extrabold text-white">{step.title}</h2>
                  <p className="text-xs text-white/80 leading-relaxed">{step.desc}</p>
                </div>
              </EditorialReveal>
            ))}
          </div>
        </div>
      </section>

      <WaveDivider topBgClass="bg-brand-pink" fillColor="#FDF7F0" />

      {/* Warm Cream Section: Sanitized Public Receipt Summary */}
      <section className="bg-brand-cream py-12 sm:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <EditorialReveal>
            <div className="rounded-[2.25rem] border border-brand-blue/10 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-brand-blue/10 pb-4">
                <h2 className="text-xl font-extrabold text-brand-blue">Tóm tắt hồ sơ yêu cầu</h2>
                <span className="text-xs text-text-muted">
                  Số điện thoại đã được che bớt để bảo vệ thông tin
                </span>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="rounded-2xl bg-brand-cream/70 p-4">
                  <dt className="text-xs text-text-muted">Khách hàng</dt>
                  <dd className="font-bold text-brand-blue mt-0.5">
                    {request.customer.name} · {maskPhoneNumber(request.customer.phone)}
                  </dd>
                </div>
                <div className="rounded-2xl bg-brand-cream/70 p-4">
                  <dt className="text-xs text-text-muted">Kênh chat liên hệ</dt>
                  <dd className="font-bold text-brand-blue mt-0.5">
                    {CONTACT_CHANNEL_LABELS[request.contactChannel]}
                  </dd>
                </div>
                <div className="rounded-2xl bg-brand-cream/70 p-4">
                  <dt className="text-xs text-text-muted">Thời gian nhận dự kiến</dt>
                  <dd className="font-bold text-brand-blue mt-0.5 tabular-nums">
                    {request.fulfillment.requestedDate} · {request.fulfillment.requestedTimeSlot}
                  </dd>
                </div>
                <div className="rounded-2xl bg-brand-cream/70 p-4">
                  <dt className="text-xs text-text-muted">Hình thức nhận</dt>
                  <dd className="font-bold text-brand-blue mt-0.5">
                    {request.fulfillment.type === 'pickup'
                      ? `Nhận tại ${request.fulfillment.branch || 'cửa hàng'}`
                      : 'Giao tận nơi (địa chỉ đã gửi riêng tới sale)'}
                  </dd>
                </div>
              </dl>

              {/* Requested Items */}
              <div className="space-y-3 border-t border-brand-blue/10 pt-5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-brand-pink">
                  Sản phẩm yêu cầu
                </h3>
                {request.items.length > 0 ? (
                  <ul className="divide-y divide-brand-blue/10">
                    {request.items.map((item) => (
                      <li key={item.id} className="py-3.5 flex items-start gap-4">
                        <img
                          src={item.image}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-16 h-16 rounded-xl object-contain p-1.5 shrink-0 border border-brand-pink/20 bg-brand-pink-soft/80"
                        />
                        <div className="flex-1 min-w-0 text-sm">
                          <p className="font-extrabold text-brand-blue">
                            {item.qty}× {item.title}
                          </p>
                          <p className="text-xs text-text-muted mt-0.5">
                            {item.config.variantLabel} · Size {item.config.size}
                            {/^\d+$/.test(item.config.size) ? 'cm' : ''}
                            {item.config.flavor ? ` · ${item.config.flavor}` : ''}
                            {item.config.colorTone ? ` · Màu ${item.config.colorTone}` : ''}
                          </p>
                          {item.config.writingText && (
                            <p className="text-xs text-text-muted mt-0.5">
                              Chữ viết: "{item.config.writingText}"
                            </p>
                          )}
                          {item.config.greetingCardMessage && (
                            <p className="text-xs text-text-muted mt-0.5">
                              Lời chúc thiệp: "{item.config.greetingCardMessage}"
                            </p>
                          )}
                          {item.config.includedAccessoryKit && (
                            <p className="text-xs text-text-muted mt-0.5">
                              Bộ tặng kèm: {item.config.includedAccessoryKit === 'bento' ? 'Bento Kit' : 'Standard Kit'}
                              {item.config.includedCandleChoice === 'number' &&
                              item.config.includedCandleNumbers
                                ? ` (Nến số ${item.config.includedCandleNumbers})`
                                : ' (Nến que)'}
                            </p>
                          )}
                          {item.config.extraAccessories && item.config.extraAccessories.length > 0 && (
                            <p className="text-xs text-brand-pink font-semibold mt-0.5">
                              Phụ kiện thêm:{' '}
                              {item.config.extraAccessories
                                .map((a) => `${a.label} x${a.qty}`)
                                .join(', ')}
                            </p>
                          )}
                          {item.config.note && (
                            <p className="text-xs text-text-muted mt-0.5">
                              Ghi chú bánh: {item.config.note}
                            </p>
                          )}
                        </div>
                        <div className="text-right text-xs font-extrabold tabular-nums shrink-0 text-brand-blue">
                          {item.quote.status === 'consultation_required'
                            ? 'Cần tư vấn'
                            : item.quote.totalVnd
                              ? formatVnd(item.quote.totalVnd * item.qty)
                              : item.quote.fromPriceVnd
                                ? `Từ ${formatVnd(item.quote.fromPriceVnd * item.qty)}`
                                : 'Tư vấn'}
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-text-body">
                    Yêu cầu tư vấn bánh tiệc / bánh sự kiện theo ghi chú riêng.
                  </p>
                )}
              </div>

              {/* Pricing / Latest Quote Bar */}
              <div className="rounded-2xl bg-brand-blue text-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-sm text-white/80">
                  {latestQuote
                    ? `Báo giá mới nhất từ Sale (Lần ${latestQuote.revision})`
                    : 'Trạng thái giá trên web'}
                </span>
                {latestQuote ? (
                  <span className="text-2xl font-extrabold text-brand-lime tabular-nums">
                    {formatVnd(latestQuote.finalPriceVnd)}
                  </span>
                ) : request.pricingStatus === 'consultation_required' ? (
                  <span className="text-base font-extrabold text-brand-lime">Cần tư vấn báo giá</span>
                ) : request.pricingStatus === 'from_price' && request.fromTotalVnd !== undefined ? (
                  <span className="text-2xl font-extrabold text-brand-lime tabular-nums">
                    Từ {formatVnd(request.fromTotalVnd)}
                  </span>
                ) : request.estimatedTotalVnd !== undefined ? (
                  <span className="text-2xl font-extrabold text-brand-lime tabular-nums">
                    {formatVnd(request.estimatedTotalVnd)}
                  </span>
                ) : (
                  <span className="text-base font-extrabold text-brand-lime">Giá từ tham khảo</span>
                )}
              </div>
            </div>
          </EditorialReveal>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/banh')}
              className="px-6 py-3 rounded-full bg-white border border-brand-blue/15 text-brand-blue text-xs font-bold hover:border-brand-blue transition-colors"
            >
              Tiếp tục xem mẫu bánh
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-6 py-3 rounded-full bg-brand-blue text-white text-xs font-bold hover:bg-brand-pink transition-colors"
            >
              Về trang chủ Cake Crush
            </button>
          </div>
        </div>
      </section>

      <WaveDivider topBgClass="bg-brand-cream" fillColor="#FFE6EC" />

      {/* Animated Chat Handoff Modal */}
      <AnimatePresence>
        {chatDrawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-brand-blue/45 backdrop-blur-[3px] flex items-center justify-center p-4"
            onClick={() => setChatDrawerOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Chuyển sang chat với Cake Crush"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
              className="w-full max-w-lg rounded-[2rem] bg-white border border-brand-blue/15 shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-6 py-5 bg-brand-blue text-white flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-white">
                    Chat với {CONTACT_CHANNEL_LABELS[request.contactChannel]}
                  </h2>
                  <p className="text-xs text-white/75 mt-0.5">
                    Chuyển tiếp mã yêu cầu {request.requestCode} an toàn tới tư vấn viên
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setChatDrawerOpen(false)}
                  className="p-2 rounded-full text-white/80 hover:bg-white/15 transition-colors"
                  aria-label="Đóng khung chat"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <p className="text-xs text-text-muted leading-relaxed">
                  Tin nhắn dựng sẵn chỉ chứa mã yêu cầu và tóm tắt bánh (không đưa số điện thoại đầy đủ hay địa chỉ nhà vào liên kết chat):
                </p>

                <pre className="whitespace-pre-wrap font-sans text-xs text-text-body bg-brand-cream border border-brand-blue/10 rounded-2xl p-4 leading-relaxed">
                  {request.handoff.messagePreview}
                </pre>

                {request.handoff.handoffStatus === 'chat_handoff_sent' && (
                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-900 space-y-1">
                    <p className="font-bold">Cake Crush (Phản hồi tự động demo):</p>
                    <p>
                      Cảm ơn bạn đã gửi mã {request.requestCode}! Sale Cake Crush đang kiểm tra cấu hình bánh và lịch bếp, sẽ phản hồi xác nhận giá cuối ngay trong ít phút.
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={handleConfirmChatSend}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-brand-blue text-white text-sm font-bold hover:bg-brand-pink transition-colors"
                  >
                    <Send className="w-4 h-4 text-brand-lime" />
                    <span>Gửi tin nhắn sang chat (Demo)</span>
                  </motion.button>
                  <button
                    type="button"
                    onClick={handleCopyChatMessage}
                    className="px-4 py-3.5 rounded-full border border-brand-blue/20 text-brand-blue text-xs font-bold hover:border-brand-blue transition-colors"
                  >
                    Sao chép nội dung
                  </button>
                </div>

                {request.handoff.handoffStatus !== 'chat_handoff_failed' && (
                  <div className="pt-2 border-t border-brand-blue/10 text-center">
                    <button
                      type="button"
                      onClick={handleSimulateChatFailure}
                      className="text-[11px] text-text-muted hover:text-brand-pink underline"
                    >
                      Gặp sự cố khi mở ứng dụng chat? Xem phương án giữ mã an toàn
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
