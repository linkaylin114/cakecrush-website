import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  FileText,
  Lock,
  LogOut,
  Search,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { OrderRequest, ReviewStatus } from '../types/cake';
import { formatVnd } from '../services/pricingAdapter';
import {
  CONTACT_CHANNEL_LABELS,
  HANDOFF_STATUS_LABELS,
  REVIEW_STATUS_META,
} from '../services/requestStore';

const STAFF_SESSION_KEY = 'cakecrush_demo_staff_name';

export function SalesWorkspacePage() {
  const {
    requests,
    search,
    navigate,
    updateRequestStatus,
    addSalesQuoteRevision,
    showToast,
  } = useApp();

  const [staffName, setStaffName] = useState<string>(() => {
    try {
      return sessionStorage.getItem(STAFF_SESSION_KEY) || '';
    } catch {
      return '';
    }
  });
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const initialCode = useMemo(() => {
    const params = new URLSearchParams(search);
    return params.get('code') || '';
  }, [search]);

  const [searchCode, setSearchCode] = useState(initialCode);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedCode, setSelectedCode] = useState<string>(
    initialCode || requests[0]?.requestCode || ''
  );

  // Quote revision form state
  const [finalPriceInput, setFinalPriceInput] = useState('');
  const [adjustmentReason, setAdjustmentReason] = useState('');
  const [quoteNotes, setQuoteNotes] = useState('');
  const [customerAcknowledgedCheck, setCustomerAcknowledgedCheck] = useState(false);

  useEffect(() => {
    if (initialCode) {
      setSearchCode(initialCode);
      setSelectedCode(initialCode);
    }
  }, [initialCode]);

  const filteredRequests = useMemo(() => {
    const q = searchCode.trim().toLowerCase();
    return requests.filter((req) => {
      if (statusFilter !== 'all' && req.reviewStatus !== statusFilter) {
        return false;
      }
      if (q) {
        const hay = `${req.requestCode} ${req.customer.name} ${req.customer.phone}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [requests, searchCode, statusFilter]);

  const activeRequest: OrderRequest | undefined = useMemo(() => {
    return (
      requests.find((r) => r.requestCode.toUpperCase() === selectedCode.toUpperCase()) ||
      filteredRequests[0]
    );
  }, [requests, selectedCode, filteredRequests]);

  // Pre-fill quote form when switching active request
  useEffect(() => {
    if (!activeRequest) return;
    const latestQuote = activeRequest.quoteHistory[activeRequest.quoteHistory.length - 1];
    const suggested =
      latestQuote?.finalPriceVnd ??
      activeRequest.estimatedTotalVnd ??
      activeRequest.items.reduce(
        (sum, i) => sum + (i.quote.totalVnd ?? i.quote.fromPriceVnd ?? 0) * i.qty,
        0
      );
    setFinalPriceInput(suggested > 0 ? String(suggested) : '');
    setAdjustmentReason('');
    setQuoteNotes('');
    setCustomerAcknowledgedCheck(false);
  }, [activeRequest?.requestCode]);

  const handleDemoLogin = (name = 'Minh Anh (Sale)') => {
    try {
      sessionStorage.setItem(STAFF_SESSION_KEY, name);
    } catch {
      // Ignore storage error
    }
    setStaffName(name);
    setPinError('');
  };

  const handlePinLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === '2026') {
      handleDemoLogin('Minh Anh (Sale)');
    } else {
      setPinError('Mã PIN demo là 2026 hoặc bấm nút đăng nhập nhanh bên dưới.');
    }
  };

  const handleLogout = () => {
    try {
      sessionStorage.removeItem(STAFF_SESSION_KEY);
    } catch {
      // Ignore
    }
    setStaffName('');
  };

  // Demo Staff Gate (Spec §8.7)
  if (!staffName) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 sm:py-24">
        <div className="rounded-3xl border border-border-subtle bg-white p-7 sm:p-8 space-y-6">
          <div className="space-y-2 text-center">
            <div className="w-12 h-12 rounded-2xl bg-brand-pink-soft text-brand-blue mx-auto flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold text-brand-blue">Cổng quản lý yêu cầu Sale</h1>
            <p className="text-xs text-text-muted leading-relaxed">
              Khu vực nội bộ dành cho nhân viên Cake Crush tra cứu mã yêu cầu (CC-...), cập nhật báo giá cuối và xác nhận sau khi trao đổi qua chat.
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleDemoLogin('Minh Anh (Sale)')}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-brand-blue text-white text-sm font-medium hover:bg-brand-blue-hover transition-colors"
          >
            <UserCheck className="w-4 h-4" />
            <span>Đăng nhập nhanh Demo — Minh Anh (Sale)</span>
          </button>

          <form onSubmit={handlePinLogin} className="space-y-3 pt-4 border-t border-border-subtle">
            <label htmlFor="sale-pin" className="block text-xs font-medium text-text-muted">
              Hoặc nhập mã PIN nội bộ demo (PIN: <span className="font-mono font-semibold text-brand-blue">2026</span>)
            </label>
            <div className="flex gap-2">
              <input
                id="sale-pin"
                type="password"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Nhập 2026"
                className="flex-1 rounded-xl border border-border-subtle px-3.5 py-2.5 text-sm focus:border-brand-blue focus:outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl border border-brand-blue text-brand-blue text-sm font-medium hover:bg-surface-soft"
              >
                Vào cổng
              </button>
            </div>
            {pinError && <p className="text-xs text-red-600">{pinError}</p>}
          </form>
        </div>
      </div>
    );
  }

  const handleSaveQuote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRequest) return;
    const numeric = Number(finalPriceInput.replace(/[^\d]/g, ''));
    if (!numeric || numeric < 10000) {
      showToast('Vui lòng nhập mức báo giá cuối hợp lệ (VNĐ).', 'error');
      return;
    }

    addSalesQuoteRevision(activeRequest.requestCode, {
      finalPriceVnd: numeric,
      adjustmentReason:
        adjustmentReason.trim() || 'Đã kiểm tra mẫu bánh và chốt giá theo bảng giá hiện hành.',
      notes: quoteNotes.trim() || 'Đã gửi báo giá cho khách qua chat.',
      quotedBy: staffName,
    });
    setAdjustmentReason('');
    setQuoteNotes('');
    showToast(`Đã lưu báo giá ${formatVnd(numeric)} cho mã ${activeRequest.requestCode}.`, 'success');
  };

  const handleTransitionStatus = (nextStatus: ReviewStatus) => {
    if (!activeRequest) return;

    if (nextStatus === 'confirmed_by_sales') {
      if (activeRequest.quoteHistory.length === 0) {
        showToast('Vui lòng lưu ít nhất một báo giá cuối trước khi xác nhận chốt đơn.', 'error');
        return;
      }
      if (!customerAcknowledgedCheck) {
        showToast('Vui lòng tích xác nhận khách đã đồng ý giá cuối và lịch nhận qua chat.', 'error');
        return;
      }
      updateRequestStatus(
        activeRequest.requestCode,
        'confirmed_by_sales',
        staffName,
        'Khách hàng đã xác nhận đồng ý mẫu bánh, giá cuối và thời gian nhận qua chat.',
        true
      );
      showToast(`Đã xác nhận chốt đơn cho ${activeRequest.requestCode}.`, 'success');
      return;
    }

    updateRequestStatus(activeRequest.requestCode, nextStatus, staffName);
    showToast(
      `Đã cập nhật trạng thái sang "${REVIEW_STATUS_META[nextStatus].label}".`,
      'success'
    );
  };

  const handleCopyQuoteReply = async () => {
    if (!activeRequest) return;
    const latestQuote = activeRequest.quoteHistory[activeRequest.quoteHistory.length - 1];
    const priceText = latestQuote
      ? formatVnd(latestQuote.finalPriceVnd)
      : activeRequest.estimatedTotalVnd
        ? formatVnd(activeRequest.estimatedTotalVnd)
        : '(đang cập nhật)';

    const msg = `Chào ${activeRequest.customer.name}, Cake Crush đã kiểm tra hồ sơ yêu cầu mã ${activeRequest.requestCode}:\n- Thời gian nhận: ${activeRequest.fulfillment.requestedDate} (${activeRequest.fulfillment.requestedTimeSlot})\n- Báo giá cuối cùng: ${priceText}${latestQuote?.adjustmentReason ? `\n- Chi tiết: ${latestQuote.adjustmentReason}` : ''}\nBạn xác nhận lại giúp Cake Crush để tiệm lên lịch làm bánh nhé!`;
    try {
      await navigator.clipboard.writeText(msg);
    } catch {
      // Ignore clipboard restriction
    }
    showToast('Đã sao chép mẫu báo giá để dán vào chat.', 'success');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border-subtle">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-brand-blue">
            Cổng quản lý yêu cầu (Sale Workspace)
          </h1>
          <p className="text-xs sm:text-sm text-text-muted mt-1">
            Tra cứu theo mã yêu cầu <span className="font-mono">CC-...</span>, rà soát cảnh báo giá, nhập báo giá cuối và xác nhận sau khi trao đổi với khách.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/admin')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-brand-blue/25 text-xs font-semibold text-brand-blue hover:bg-brand-blue hover:text-white transition-colors"
          >
            <span>Quản trị Bộ sưu tập & Social</span>
          </button>
          <span className="text-xs font-medium text-brand-blue">{staffName}</span>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-border-subtle text-xs text-text-muted hover:text-brand-blue hover:border-brand-blue"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>

      {/* Search & Status Tabs */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative max-w-md w-full">
          <Search className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchCode}
            onChange={(e) => setSearchCode(e.target.value)}
            placeholder="Tra cứu mã CC-..., tên khách hoặc SĐT..."
            className="w-full rounded-xl border border-border-subtle bg-white pl-10 pr-4 py-2.5 text-sm text-text-body focus:border-brand-blue focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[
            { id: 'all', label: `Tất cả (${requests.length})` },
            { id: 'awaiting_sales_review', label: 'Chờ tiếp nhận' },
            { id: 'in_consultation', label: 'Đang tư vấn' },
            { id: 'awaiting_customer_confirmation', label: 'Chờ khách chốt' },
            { id: 'confirmed_by_sales', label: 'Đã chốt đơn' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                statusFilter === tab.id
                  ? 'bg-brand-blue text-white border-brand-blue'
                  : 'bg-white text-text-body border-border-subtle hover:border-brand-blue'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Two-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left List */}
        <div className="lg:col-span-4 space-y-2.5">
          {filteredRequests.length === 0 ? (
            <div className="rounded-2xl border border-border-subtle bg-surface-soft p-6 text-center text-xs text-text-muted">
              Không tìm thấy yêu cầu nào khớp điều kiện tra cứu.
            </div>
          ) : (
            filteredRequests.map((req) => {
              const isSelected = activeRequest?.requestCode === req.requestCode;
              const meta = REVIEW_STATUS_META[req.reviewStatus];
              const latestQuote = req.quoteHistory[req.quoteHistory.length - 1];

              return (
                <button
                  key={req.requestCode}
                  type="button"
                  onClick={() => setSelectedCode(req.requestCode)}
                  className={`w-full text-left rounded-2xl border p-4 space-y-1.5 transition-colors ${
                    isSelected
                      ? 'border-brand-pink bg-brand-pink-soft/40'
                      : 'border-border-subtle bg-white hover:border-brand-blue/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold text-brand-blue tabular-nums">
                      {req.requestCode}
                    </span>
                    <span className="text-[11px] font-medium text-brand-pink">
                      {meta.label}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-text-body">{req.customer.name}</p>
                  <p className="text-xs text-text-muted tabular-nums">
                    Nhận: {req.fulfillment.requestedDate} · {CONTACT_CHANNEL_LABELS[req.contactChannel]}
                  </p>
                  <div className="pt-1 flex items-center justify-between text-xs">
                    <span className="text-text-muted">
                      {req.requestType === 'event_consultation'
                        ? 'Tư vấn bánh tiệc'
                        : `${req.items.length} dòng sản phẩm`}
                    </span>
                    <span className="font-semibold text-brand-blue tabular-nums">
                      {latestQuote
                        ? formatVnd(latestQuote.finalPriceVnd)
                        : req.pricingStatus === 'consultation_required'
                          ? 'Cần báo giá'
                          : req.estimatedTotalVnd
                            ? formatVnd(req.estimatedTotalVnd)
                            : 'Giá từ'}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right Detail Pane */}
        <div className="lg:col-span-8">
          {activeRequest ? (
            <div className="rounded-3xl border border-border-subtle bg-white p-6 sm:p-8 space-y-7">
              {/* Top Metadata */}
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-border-subtle">
                <div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <h2 className="text-2xl font-bold font-mono text-brand-blue tabular-nums">
                      {activeRequest.requestCode}
                    </h2>
                    {activeRequest.confirmedOrderCode && (
                      <span className="text-xs font-mono font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                        Đơn chốt: {activeRequest.confirmedOrderCode}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-text-muted mt-1">
                    Trạng thái: <span className="font-semibold text-brand-blue">{REVIEW_STATUS_META[activeRequest.reviewStatus].label}</span> ·{' '}
                    Chat: {HANDOFF_STATUS_LABELS[activeRequest.handoff.handoffStatus]}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCopyQuoteReply}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-brand-blue text-brand-blue text-xs font-medium hover:bg-surface-soft"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Sao chép tin nhắn báo giá</span>
                </button>
              </div>

              {/* Customer Details */}
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-surface-soft rounded-2xl p-5">
                <div>
                  <dt className="text-xs text-text-muted">Khách hàng</dt>
                  <dd className="font-semibold text-brand-blue mt-0.5">{activeRequest.customer.name}</dd>
                </div>
                <div>
                  <dt className="text-xs text-text-muted">Số điện thoại & Kênh chat</dt>
                  <dd className="font-medium text-text-body mt-0.5 tabular-nums">
                    {activeRequest.customer.phone} · {CONTACT_CHANNEL_LABELS[activeRequest.contactChannel]}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-text-muted">Ngày & khung giờ nhận</dt>
                  <dd className="font-medium text-text-body mt-0.5 tabular-nums">
                    {activeRequest.fulfillment.requestedDate} ({activeRequest.fulfillment.requestedTimeSlot})
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-text-muted">Địa điểm giao / nhận</dt>
                  <dd className="font-medium text-text-body mt-0.5">
                    {activeRequest.fulfillment.type === 'pickup'
                      ? `Nhận tại: ${activeRequest.fulfillment.branch}`
                      : `Giao tới: ${activeRequest.fulfillment.address}`}
                  </dd>
                </div>
                {activeRequest.customerNote && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-text-muted">Ghi chú của khách</dt>
                    <dd className="text-text-body mt-0.5">{activeRequest.customerNote}</dd>
                  </div>
                )}
              </dl>

              {/* Items, Pricing Breakdown & Anomaly Flags */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-brand-blue">
                  Chi tiết bánh & Kiểm tra giá dự kiến web
                </h3>
                {activeRequest.items.length > 0 ? (
                  activeRequest.items.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-border-subtle p-4 space-y-3"
                    >
                      <div className="flex items-start gap-4">
                        <img
                          src={item.image}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-20 h-16 rounded-xl object-cover shrink-0 border border-border-subtle"
                        />
                        <div className="flex-1 min-w-0 text-sm">
                          <p className="font-semibold text-brand-blue">
                            {item.qty}× {item.title}
                          </p>
                          <p className="text-xs text-text-muted mt-0.5">
                            {item.config.variantLabel} · Size {item.config.size}
                            {/^\d+$/.test(item.config.size) ? 'cm' : ''}
                            {item.config.flavor ? ` · ${item.config.flavor}` : ''}
                            {item.config.colorTone ? ` · Màu: ${item.config.colorTone}` : ''}
                          </p>
                          {item.config.writingText && (
                            <p className="text-xs text-text-body mt-1">
                              Chữ viết: "{item.config.writingText}"
                            </p>
                          )}
                          {item.config.note && (
                            <p className="text-xs text-text-muted mt-0.5">Ghi chú: {item.config.note}</p>
                          )}
                        </div>
                      </div>

                      {item.config.referenceImageUrl && (
                        <div className="pt-1">
                          <p className="text-xs font-medium text-brand-blue mb-1.5">
                            Ảnh tham khảo khách đính kèm ({item.config.referenceImageSource === 'ai_preview' ? 'Ảnh minh họa ý tưởng' : 'Ảnh tải lên'}):
                          </p>
                          <img
                            src={item.config.referenceImageUrl}
                            alt="Ảnh tham khảo của khách"
                            className="w-36 h-28 object-cover rounded-xl border border-border-subtle"
                          />
                        </div>
                      )}

                      <ul className="border-t border-border-subtle pt-2.5 space-y-1 text-xs">
                        {item.quote.breakdown.map((b, i) => (
                          <li key={i} className="flex justify-between gap-3">
                            <span className="text-text-muted">{b.label}</span>
                            <span className="font-medium tabular-nums">
                              {b.amountVnd !== null ? formatVnd(b.amountVnd) : b.note || 'Cần tư vấn'}
                            </span>
                          </li>
                        ))}
                      </ul>

                      {(item.quote.consultationReasons.length > 0 ||
                        item.quote.warnings.length > 0) && (
                        <div className="rounded-xl bg-brand-pink-soft/50 p-3 space-y-1">
                          {item.quote.consultationReasons.map((r, i) => (
                            <p key={`cr-${i}`} className="text-xs text-brand-pink flex items-start gap-2">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                              <span>{r}</span>
                            </p>
                          ))}
                          {item.quote.warnings.map((w, i) => (
                            <p key={`w-${i}`} className="text-xs text-amber-800 flex items-start gap-2">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                              <span>{w}</span>
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="rounded-2xl border border-border-subtle p-4 text-sm text-text-body">
                    Yêu cầu tư vấn bánh tiệc / bánh cưới (không chọn sản phẩm tự đặt).
                  </div>
                )}
              </div>

              {/* Quote Revision Form */}
              <form
                onSubmit={handleSaveQuote}
                className="rounded-2xl border border-border-subtle bg-surface-soft p-5 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-brand-blue flex items-center gap-2">
                    <FileText className="w-4 h-4 text-brand-pink" />
                    <span>Nhập / Điều chỉnh báo giá cuối cùng</span>
                  </h3>
                  <span className="text-xs text-text-muted tabular-nums">
                    Lịch sử: {activeRequest.quoteHistory.length} lần báo giá
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="sale-final-price" className="block text-xs font-medium text-brand-blue mb-1">
                      Giá cuối cùng (VNĐ) *
                    </label>
                    <input
                      id="sale-final-price"
                      type="number"
                      min={10000}
                      step={5000}
                      value={finalPriceInput}
                      onChange={(e) => setFinalPriceInput(e.target.value)}
                      placeholder="VD: 350000"
                      className="w-full rounded-xl border border-border-subtle bg-white px-3.5 py-2 text-sm tabular-nums focus:border-brand-blue focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="sale-reason" className="block text-xs font-medium text-brand-blue mb-1">
                      Lý do điều chỉnh / Ghi chú giá
                    </label>
                    <input
                      id="sale-reason"
                      type="text"
                      value={adjustmentReason}
                      onChange={(e) => setAdjustmentReason(e.target.value)}
                      placeholder="VD: Cộng hoa tươi theo mùa +65.000đ"
                      className="w-full rounded-xl border border-border-subtle bg-white px-3.5 py-2 text-sm focus:border-brand-blue focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="sale-notes" className="block text-xs font-medium text-brand-blue mb-1">
                    Ghi chú nội bộ / Trao đổi chat
                  </label>
                  <input
                    id="sale-notes"
                    type="text"
                    value={quoteNotes}
                    onChange={(e) => setQuoteNotes(e.target.value)}
                    placeholder="VD: Đã gửi ảnh hoa mẫu để khách duyệt trong Zalo..."
                    className="w-full rounded-xl border border-border-subtle bg-white px-3.5 py-2 text-sm focus:border-brand-blue focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full bg-brand-blue text-white text-xs font-medium hover:bg-brand-blue-hover transition-colors"
                >
                  Lưu phiên bản báo giá & gửi khách duyệt
                </button>
              </form>

              {/* Status Transitions */}
              <div className="space-y-4 border-t border-border-subtle pt-5">
                <h3 className="text-sm font-semibold text-brand-blue">Cập nhật trạng thái xử lý</h3>

                <label className="flex items-start gap-2.5 text-xs text-text-body bg-surface-soft rounded-xl p-3.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={customerAcknowledgedCheck}
                    onChange={(e) => setCustomerAcknowledgedCheck(e.target.checked)}
                    className="mt-0.5 accent-brand-blue"
                  />
                  <span>
                    Khách hàng đã xác nhận đồng ý mẫu bánh, giá cuối cùng và khung giờ nhận qua chat (bắt buộc trước khi bấm "Chốt đơn cùng khách").
                  </span>
                </label>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleTransitionStatus('in_consultation')}
                    className="px-4 py-2 rounded-full border border-border-subtle text-xs font-medium text-brand-blue hover:border-brand-blue"
                  >
                    Đang tư vấn qua chat
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTransitionStatus('needs_changes')}
                    className="px-4 py-2 rounded-full border border-amber-300 text-xs font-medium text-amber-800 hover:bg-amber-50"
                  >
                    Cần bổ sung / điều chỉnh
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTransitionStatus('confirmed_by_sales')}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-emerald-700 text-white text-xs font-medium hover:bg-emerald-800"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Xác nhận chốt đơn cùng khách</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTransitionStatus('declined')}
                    className="px-4 py-2 rounded-full border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    Từ chối nhận đơn
                  </button>
                </div>
              </div>

              {/* Quote & Status Audit History */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-border-subtle pt-5">
                <div className="space-y-2.5">
                  <h4 className="text-xs font-semibold text-brand-blue">Lịch sử báo giá (Audit)</h4>
                  {activeRequest.quoteHistory.length === 0 ? (
                    <p className="text-xs text-text-muted">Chưa có báo giá cuối từ sale.</p>
                  ) : (
                    <ul className="space-y-2">
                      {activeRequest.quoteHistory.map((q) => (
                        <li
                          key={q.revision}
                          className="rounded-xl border border-border-subtle p-3 text-xs space-y-1"
                        >
                          <div className="flex justify-between font-semibold text-brand-blue">
                            <span>Lần {q.revision} · {q.quotedBy}</span>
                            <span className="tabular-nums">{formatVnd(q.finalPriceVnd)}</span>
                          </div>
                          <p className="text-text-body">{q.adjustmentReason}</p>
                          {q.notes && <p className="text-text-muted">{q.notes}</p>}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="space-y-2.5">
                  <h4 className="text-xs font-semibold text-brand-blue">Nhật ký trạng thái</h4>
                  <ul className="space-y-2">
                    {activeRequest.statusHistory.map((ev, idx) => (
                      <li key={idx} className="text-xs border-b border-border-subtle/60 pb-2 last:border-0">
                        <span className="font-semibold text-brand-blue">
                          {REVIEW_STATUS_META[ev.status].label}
                        </span>
                        <span className="text-text-muted"> · {ev.by}</span>
                        {ev.note && <p className="text-text-muted mt-0.5">{ev.note}</p>}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-3xl border border-border-subtle bg-surface-soft p-12 text-center text-sm text-text-muted">
              Chọn một mã yêu cầu ở danh sách bên trái để xem chi tiết.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
