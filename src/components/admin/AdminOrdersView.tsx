import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Copy,
  ExternalLink,
  MessageCircle,
  Search,
  Sparkles,
  Store,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { BranchRecord, StaffAccount } from '../../types/admin';
import { OrderRequest, ReviewStatus } from '../../types/cake';
import {
  CONTACT_CHANNEL_LABELS,
  REVIEW_STATUS_META,
} from '../../services/requestStore';
import { hasPermission } from '../../config/permissions';
import { deleteOrderRequest, updateOrderRequestByStaff } from '../../services/firestoreSync';
import { formatVnd } from '../../services/pricingAdapter';

interface AdminOrdersViewProps {
  mode: 'orders' | 'events';
  staff: StaffAccount;
  branches: BranchRecord[];
  orders: OrderRequest[];
  initialSelectedCode?: string;
  onToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

const STATUS_OPTIONS: ReviewStatus[] = [
  'awaiting_sales_review',
  'in_consultation',
  'awaiting_customer_confirmation',
  'needs_changes',
  'confirmed_by_sales',
  'in_production',
  'ready',
  'completed',
  'declined',
  'cancelled',
];

export function AdminOrdersView({
  mode,
  staff,
  branches,
  orders,
  initialSelectedCode,
  onToast,
}: AdminOrdersViewProps) {
  const isEventMode = mode === 'events';
  const canEditQuote = hasPermission(staff, 'quoteOrders');
  const canUpdate = hasPermission(staff, 'updateOrders');
  const canDelete = hasPermission(staff, 'deleteOrders');
  const canSeeUnassigned = hasPermission(staff, 'viewUnassignedOrders');

  const allowedBranches = useMemo(
    () =>
      staff.role === 'central_admin'
        ? branches
        : branches.filter((b) => staff.branchIds.includes(b.id)),
    [branches, staff]
  );

  const branchNameMap = useMemo(
    () => new Map(branches.map((b) => [b.id, b.shortName])),
    [branches]
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedCode, setSelectedCode] = useState<string | null>(initialSelectedCode || null);

  // Drawer editable fields; draftCode is the order they were loaded from
  const [draftCode, setDraftCode] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [draftStatus, setDraftStatus] = useState<ReviewStatus>('awaiting_sales_review');
  const [draftBranchId, setDraftBranchId] = useState<string>('');
  const [draftSaleName, setDraftSaleName] = useState<string>('');
  const [draftInternalNote, setDraftInternalNote] = useState<string>('');
  const [draftStatusNote, setDraftStatusNote] = useState<string>('');
  const [draftFinalPrice, setDraftFinalPrice] = useState<string>('');
  const [draftQuoteReason, setDraftQuoteReason] = useState<string>('');
  const [copiedCode, setCopiedCode] = useState(false);

  const scopedRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((req) => {
      const matchesType = isEventMode
        ? req.requestType === 'event_consultation'
        : req.requestType !== 'event_consultation';
      if (!matchesType) return false;

      if (branchFilter === 'unassigned' && req.assignedBranchId) return false;
      if (
        branchFilter !== 'all' &&
        branchFilter !== 'unassigned' &&
        req.assignedBranchId !== branchFilter
      ) {
        return false;
      }

      if (statusFilter !== 'all' && req.reviewStatus !== statusFilter) return false;

      if (q) {
        const hay = [
          req.requestCode,
          req.confirmedOrderCode || '',
          req.customer.name,
          req.customer.phone,
          req.assignedSaleName || '',
          req.customerNote || '',
          req.eventDetails?.eventType || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, isEventMode, branchFilter, statusFilter, searchQuery]);

  const unassignedCount = useMemo(
    () =>
      orders.filter(
        (r) =>
          (isEventMode
            ? r.requestType === 'event_consultation'
            : r.requestType !== 'event_consultation') && !r.assignedBranchId
      ).length,
    [orders, isEventMode]
  );

  const selectedRequest = useMemo(
    () => orders.find((r) => r.requestCode === selectedCode) || null,
    [orders, selectedCode]
  );

  const loadDrafts = (req: OrderRequest) => {
    setDraftCode(req.requestCode);
    setDraftStatus(req.reviewStatus);
    setDraftBranchId(req.assignedBranchId || '');
    setDraftSaleName(req.assignedSaleName || staff.displayName);
    setDraftInternalNote(req.internalNote || '');
    setDraftStatusNote('');
    const latestQuotePrice =
      req.quoteHistory.length > 0
        ? req.quoteHistory[req.quoteHistory.length - 1].finalPriceVnd
        : req.finalConfirmedPriceVnd ?? req.estimatedTotalVnd;
    setDraftFinalPrice(latestQuotePrice ? String(latestQuotePrice) : '');
    setDraftQuoteReason('');
  };

  const openDrawer = (req: OrderRequest) => {
    setSelectedCode(req.requestCode);
    loadDrafts(req);
  };

  // Orders opened from the Dashboard or a ?code= link skip openDrawer, and may arrive
  // from Firestore later. Load their values before the drawer renders, otherwise
  // saving would overwrite the order with the form defaults.
  if (selectedRequest && draftCode !== selectedRequest.requestCode) {
    loadDrafts(selectedRequest);
  }

  const handleSaveOperationalUpdate = async () => {
    if (!selectedRequest) return;
    setSaving(true);
    try {
      await updateOrderRequestByStaff(staff, selectedRequest, {
        reviewStatus: draftStatus,
        assignedBranchId: draftBranchId,
        assignedSaleName: draftSaleName.trim() || staff.displayName,
        internalNote: draftInternalNote.trim(),
        statusNote: draftStatusNote.trim() || undefined,
        generateConfirmedCode: draftStatus === 'confirmed_by_sales',
      });
      setDraftStatusNote('');
      onToast(`Đã cập nhật hồ sơ ${selectedRequest.requestCode}.`, 'success');
    } catch (err) {
      onToast(
        err instanceof Error ? 'Không đủ quyền hoặc dữ liệu chưa hợp lệ.' : 'Lỗi khi lưu hồ sơ.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveFinalQuote = async () => {
    if (!selectedRequest || !canEditQuote) return;
    const parsed = Number(draftFinalPrice.replace(/[^\d]/g, ''));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      onToast('Vui lòng nhập giá chốt hợp lệ (> 0đ).', 'error');
      return;
    }
    setSaving(true);
    try {
      await updateOrderRequestByStaff(staff, selectedRequest, {
        assignedBranchId: draftBranchId,
        assignedSaleName: draftSaleName.trim() || staff.displayName,
        internalNote: draftInternalNote.trim(),
        newQuote: {
          finalPriceVnd: parsed,
          adjustmentReason:
            draftQuoteReason.trim() || 'Xác nhận giá cuối cùng sau khi kiểm tra mẫu & phụ kiện.',
          notes: draftInternalNote.trim(),
          quotedBy: staff.displayName,
        },
      });
      setDraftQuoteReason('');
      onToast(
        `Đã lưu báo giá chốt ${formatVnd(parsed)} cho ${selectedRequest.requestCode}.`,
        'success'
      );
    } catch {
      onToast('Không thể cập nhật giá chốt. Vui lòng kiểm tra phân quyền.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRequest = async () => {
    if (!selectedRequest || !canDelete) return;
    const { requestCode, customer } = selectedRequest;
    if (
      !window.confirm(
        `Xoá vĩnh viễn yêu cầu ${requestCode} của ${customer.name}?\nPhiếu theo dõi của khách cũng mất và không khôi phục được.`
      )
    ) {
      return;
    }
    setSaving(true);
    try {
      await deleteOrderRequest(staff, selectedRequest);
      setSelectedCode(null);
      onToast(`Đã xoá yêu cầu ${requestCode}.`, 'success');
    } catch {
      onToast('Không thể xoá yêu cầu này. Vui lòng kiểm tra phân quyền.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Ignore clipboard restriction
    }
    setCopiedCode(true);
    onToast(`Đã sao chép mã ${code}.`, 'success');
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#000F7F] tracking-tight">
            {isEventMode ? 'Yêu cầu Cake Events & Tea Break' : 'Quản lý yêu cầu đặt bánh'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {isEventMode
              ? 'Hồ sơ tư vấn tiệc cưới, sinh nhật, workshop và tea break (tách biệt với bảng giá bánh thường).'
              : 'Đơn gửi từ website luôn vào trạng thái chờ tư vấn — không tự chốt đơn hay tự trừ tồn kho.'}
          </p>
        </div>

        {canSeeUnassigned && <button
          type="button"
          onClick={() =>
            setBranchFilter((prev) => (prev === 'unassigned' ? 'all' : 'unassigned'))
          }
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors ${
            branchFilter === 'unassigned'
              ? 'bg-[#000F7F] text-white border-[#000F7F]'
              : 'bg-white text-[#000F7F] border-slate-200 hover:border-[#F0547A]'
          }`}
        >
          <span>Hàng chờ chưa gán chi nhánh</span>
          <span className="font-mono tabular-nums px-1.5 py-0.5 rounded bg-[#FFE6EC] text-[#000F7F]">
            {unassignedCount}
          </span>
        </button>}
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm mã CC-..., tên khách, số điện thoại, ghi chú..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#000F7F]"
          />
        </div>

        <div className="flex flex-wrap gap-2.5">
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            aria-label="Lọc chi nhánh"
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:border-[#000F7F]"
          >
            <option value="all">Tất cả chi nhánh trong quyền</option>
            {canSeeUnassigned && <option value="unassigned">Chưa gán chi nhánh</option>}
            {allowedBranches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.shortName}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Lọc trạng thái"
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:border-[#000F7F]"
          >
            <option value="all">Tất cả trạng thái</option>
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {REVIEW_STATUS_META[st].label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Requests Table */}
      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-[#FAF8F5] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Mã yêu cầu</th>
                <th className="px-4 py-3">Khách hàng</th>
                <th className="px-4 py-3">
                  {isEventMode ? 'Sự kiện & Quy mô' : 'Sản phẩm / Ghi chú'}
                </th>
                <th className="px-4 py-3">Chi nhánh & Thời gian</th>
                <th className="px-4 py-3 text-right">
                  {isEventMode ? 'Ngân sách / Giá chốt' : 'Dự kiến / Giá chốt'}
                </th>
                <th className="px-4 py-3">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {scopedRequests.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm text-slate-500">
                    Không tìm thấy yêu cầu nào phù hợp với bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                scopedRequests.map((req) => {
                  const meta = REVIEW_STATUS_META[req.reviewStatus];
                  const latestQuote =
                    req.quoteHistory.length > 0
                      ? req.quoteHistory[req.quoteHistory.length - 1]
                      : undefined;
                  return (
                    <tr
                      key={req.requestCode}
                      onClick={() => openDrawer(req)}
                      className={`cursor-pointer transition-colors hover:bg-[#FAF8F5] ${
                        selectedCode === req.requestCode ? 'bg-[#FFE6EC]/35' : ''
                      }`}
                    >
                      <td className="px-4 py-3.5 align-top whitespace-nowrap">
                        <p className="font-mono text-xs font-extrabold text-[#000F7F] tabular-nums">
                          {req.requestCode}
                        </p>
                        {req.confirmedOrderCode && (
                          <p className="font-mono text-[11px] text-emerald-700 mt-0.5 tabular-nums">
                            {req.confirmedOrderCode}
                          </p>
                        )}
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {CONTACT_CHANNEL_LABELS[req.contactChannel]}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <p className="font-semibold text-slate-800">{req.customer.name}</p>
                        <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                          {req.customer.phone}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 align-top max-w-xs">
                        {isEventMode ? (
                          <div className="space-y-0.5">
                            <p className="font-semibold text-slate-800">
                              {req.eventDetails?.eventType || 'Sự kiện / Tiệc'} ·{' '}
                              {req.eventDetails?.guestCount || 'Chưa rõ quy mô'}
                            </p>
                            <p className="text-xs text-slate-500 line-clamp-1">
                              {req.eventDetails?.cakeNeeds?.join(', ') || req.customerNote || '—'}
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-0.5">
                            <p className="font-semibold text-slate-800 line-clamp-1">
                              {req.items.length > 0
                                ? req.items.map((i) => `${i.qty}× ${i.title}`).join(', ')
                                : 'Yêu cầu tùy chỉnh'}
                            </p>
                            <p className="text-xs text-slate-500 line-clamp-1">
                              {req.items[0]
                                ? `${req.items[0].config.variantLabel} · Size ${req.items[0].config.size}`
                                : req.customerNote || '—'}
                            </p>
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3.5 align-top whitespace-nowrap text-xs">
                        <p
                          className={`font-semibold ${
                            req.assignedBranchId ? 'text-slate-700' : 'text-amber-700'
                          }`}
                        >
                          {req.assignedBranchId
                            ? branchNameMap.get(req.assignedBranchId) || req.assignedBranchId
                            : 'Chưa gán chi nhánh'}
                        </p>
                        <p className="text-slate-500 mt-0.5 tabular-nums">
                          {req.fulfillment.requestedDate} · {req.fulfillment.requestedTimeSlot}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 align-top text-right whitespace-nowrap tabular-nums">
                        {latestQuote ? (
                          <>
                            <p className="text-xs font-extrabold text-emerald-700">
                              {formatVnd(latestQuote.finalPriceVnd)}
                            </p>
                            <p className="text-[11px] text-slate-400">Giá chốt (Lần {latestQuote.revision})</p>
                          </>
                        ) : isEventMode ? (
                          <p className="text-xs font-semibold text-[#F0547A]">
                            {req.eventDetails?.budgetNote || 'Tư vấn riêng'}
                          </p>
                        ) : req.estimatedTotalVnd ? (
                          <>
                            <p className="text-xs font-bold text-[#000F7F]">
                              {formatVnd(req.estimatedTotalVnd)}
                            </p>
                            <p className="text-[11px] text-slate-400">Dự kiến web</p>
                          </>
                        ) : (
                          <p className="text-xs font-semibold text-[#F0547A]">Cần tư vấn</p>
                        )}
                      </td>

                      <td className="px-4 py-3.5 align-top whitespace-nowrap">
                        <span
                          className={`inline-flex items-center text-xs font-bold ${
                            meta.tone === 'green'
                              ? 'text-emerald-700'
                              : meta.tone === 'amber'
                                ? 'text-amber-700'
                                : meta.tone === 'pink'
                                  ? 'text-[#F0547A]'
                                  : meta.tone === 'red'
                                    ? 'text-red-600'
                                    : 'text-[#000F7F]'
                          }`}
                        >
                          {meta.label}
                        </span>
                        {req.assignedSaleName && (
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Phụ trách: {req.assignedSaleName}
                          </p>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Slide-over Detail & Processing Drawer */}
      {selectedRequest && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex justify-end"
          onClick={() => setSelectedCode(null)}
        >
          <div
            className="w-full max-w-2xl bg-white h-full overflow-y-auto shadow-2xl border-l border-slate-200 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-base font-extrabold text-[#000F7F] tabular-nums">
                    {selectedRequest.requestCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(selectedRequest.requestCode)}
                    className="p-1 rounded hover:bg-slate-100 text-slate-500"
                    title="Sao chép mã"
                  >
                    {copiedCode ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                  {selectedRequest.requestType === 'event_consultation' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#F0547A]">
                      <Sparkles className="w-3.5 h-3.5" />
                      Cake Events
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  Gửi lúc {new Date(selectedRequest.submittedAt).toLocaleString('vi-VN')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCode(null)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Đóng chi tiết"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="p-6 space-y-6 flex-1">
              {/* Customer & Fulfillment Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#FAF8F5] border border-slate-200/80 rounded-xl p-4 text-xs">
                <div className="space-y-1">
                  <p className="font-bold uppercase tracking-wider text-slate-400">Khách hàng</p>
                  <p className="text-sm font-bold text-[#000F7F]">{selectedRequest.customer.name}</p>
                  <p className="text-slate-700 font-semibold tabular-nums">
                    {selectedRequest.customer.phone}
                  </p>
                  <p className="text-slate-500">
                    Kênh chat: {CONTACT_CHANNEL_LABELS[selectedRequest.contactChannel]}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="font-bold uppercase tracking-wider text-slate-400">
                    Nhận bánh / Địa điểm
                  </p>
                  <p className="text-sm font-bold text-slate-800 tabular-nums">
                    {selectedRequest.fulfillment.requestedDate} ·{' '}
                    {selectedRequest.fulfillment.requestedTimeSlot}
                  </p>
                  <p className="text-slate-600">
                    {selectedRequest.fulfillment.type === 'pickup'
                      ? `Nhận tại: ${selectedRequest.fulfillment.branch || 'Cửa hàng'}`
                      : `Giao tận nơi: ${selectedRequest.fulfillment.address || 'Chưa ghi địa chỉ'}`}
                  </p>
                </div>
              </div>

              {/* Event Consultation Structured Details */}
              {selectedRequest.requestType === 'event_consultation' && (
                <div className="rounded-xl border border-[#F0547A]/25 bg-[#FFE6EC]/25 p-4 space-y-2.5 text-xs">
                  <div className="flex items-center gap-2 font-bold text-[#000F7F]">
                    <Calendar className="w-4 h-4 text-[#F0547A]" />
                    <span>Thông tin sự kiện & Tea Break</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <span className="text-slate-500">Loại sự kiện:</span>{' '}
                      <span className="font-bold text-slate-800">
                        {selectedRequest.eventDetails?.eventType || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Số khách dự kiến:</span>{' '}
                      <span className="font-bold text-slate-800">
                        {selectedRequest.eventDetails?.guestCount || '—'}
                      </span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-slate-500">Nhu cầu bánh:</span>{' '}
                      <span className="font-bold text-slate-800">
                        {selectedRequest.eventDetails?.cakeNeeds?.join(', ') || '—'}
                      </span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-slate-500">Ngân sách dự kiến:</span>{' '}
                      <span className="font-bold text-[#F0547A]">
                        {selectedRequest.eventDetails?.budgetNote || 'Trao đổi tư vấn'}
                      </span>
                    </div>
                  </div>
                  {selectedRequest.eventDetails?.referenceImageUrl && (
                    <div className="pt-2">
                      <p className="text-slate-500 mb-1.5">Ảnh tham khảo khách gửi:</p>
                      <img
                        src={selectedRequest.eventDetails.referenceImageUrl}
                        alt="Ảnh tham khảo sự kiện"
                        className="max-h-48 rounded-lg border border-slate-200 object-contain bg-white"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Standard Cake Items */}
              {selectedRequest.items.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Chi tiết mẫu bánh & phụ kiện ({selectedRequest.items.length})
                  </h3>
                  <div className="space-y-2.5">
                    {selectedRequest.items.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-slate-200 p-3.5 flex items-start gap-3 text-xs"
                      >
                        <img
                          src={item.image}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-14 h-14 rounded-lg object-contain bg-[#FFE6EC]/50 p-1 shrink-0"
                        />
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-bold text-[#000F7F] text-sm">
                              {item.qty}× {item.title}
                            </p>
                            <span className="font-bold text-slate-800 tabular-nums shrink-0">
                              {item.quote.status === 'consultation_required'
                                ? 'Cần tư vấn'
                                : item.quote.totalVnd !== undefined
                                  ? formatVnd(item.quote.totalVnd * item.qty)
                                  : item.quote.fromPriceVnd !== undefined
                                    ? `Từ ${formatVnd(item.quote.fromPriceVnd * item.qty)}`
                                    : 'Cần tư vấn'}
                            </span>
                          </div>
                          <p className="text-slate-600">
                            {item.config.variantLabel} · Size {item.config.size}
                            {item.config.flavor ? ` · Vị ${item.config.flavor}` : ''}
                            {item.config.colorTone ? ` · Màu ${item.config.colorTone}` : ''}
                            {item.config.decorTierLabel ? ` · ${item.config.decorTierLabel}` : ''}
                          </p>
                          {item.config.writingText && (
                            <p className="text-slate-700">
                              Chữ trên bánh: <span className="font-semibold">"{item.config.writingText}"</span>
                            </p>
                          )}
                          {item.config.greetingCardMessage && (
                            <p className="text-slate-700">
                              Lời chúc thiệp: <span className="font-semibold">"{item.config.greetingCardMessage}"</span>
                            </p>
                          )}
                          {item.config.includedAccessoryKit && (
                            <p className="text-slate-500">
                              Bộ tặng kèm: {item.config.includedAccessoryKit === 'bento' ? 'Bento Kit' : 'Standard Kit'}
                              {item.config.includedCandleChoice === 'number' &&
                              item.config.includedCandleNumbers
                                ? ` (Nến số ${item.config.includedCandleNumbers})`
                                : ' (Nến que)'}
                            </p>
                          )}
                          {item.config.extraAccessories && item.config.extraAccessories.length > 0 && (
                            <p className="text-[#F0547A] font-medium">
                              Phụ kiện mua thêm:{' '}
                              {item.config.extraAccessories
                                .map((a) => `${a.label} x${a.qty}`)
                                .join(', ')}
                            </p>
                          )}
                          {item.config.note && (
                            <p className="text-slate-600">
                              Ghi chú riêng mẫu bánh: <span className="font-medium">{item.config.note}</span>
                            </p>
                          )}
                          {item.config.referenceImageUrl && (
                            <img
                              src={item.config.referenceImageUrl}
                              alt="Ảnh mẫu khách gửi"
                              className="mt-2 max-h-32 rounded-lg border border-slate-200 object-contain bg-white"
                            />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedRequest.customerNote && (
                <div className="rounded-xl bg-amber-50/70 border border-amber-200/80 p-3.5 text-xs text-amber-950">
                  <p className="font-bold mb-1">Ghi chú của khách hàng:</p>
                  <p className="leading-relaxed">{selectedRequest.customerNote}</p>
                </div>
              )}

              {/* Operational Assignment & Status Controls */}
              <div className="rounded-xl border border-slate-200 p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-[#000F7F]">
                    Xử lý & Phân công chi nhánh
                  </h3>
                  <a
                    href={`/yeu-cau/${selectedRequest.requestCode}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#F0547A] hover:underline"
                  >
                    <span>Trang theo dõi khách</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <fieldset
                  disabled={!canUpdate}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs disabled:opacity-70"
                >
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">
                      <Store className="w-3.5 h-3.5 inline mr-1" />
                      Chi nhánh phụ trách
                    </label>
                    <select
                      value={draftBranchId}
                      onChange={(e) => setDraftBranchId(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold focus:outline-none focus:border-[#000F7F]"
                    >
                      {canSeeUnassigned && <option value="">-- Hàng chờ chưa gán --</option>}
                      {allowedBranches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.shortName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-600 mb-1">
                      <UserCheck className="w-3.5 h-3.5 inline mr-1" />
                      Nhân viên phụ trách
                    </label>
                    <input
                      type="text"
                      value={draftSaleName}
                      onChange={(e) => setDraftSaleName(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:border-[#000F7F]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-600 mb-1">
                      Trạng thái xử lý
                    </label>
                    <select
                      value={draftStatus}
                      onChange={(e) => setDraftStatus(e.target.value as ReviewStatus)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold focus:outline-none focus:border-[#000F7F]"
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {REVIEW_STATUS_META[st].label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-600 mb-1">
                      Ghi chú chuyển trạng thái (hiển thị trong lịch sử)
                    </label>
                    <input
                      type="text"
                      value={draftStatusNote}
                      onChange={(e) => setDraftStatusNote(e.target.value)}
                      placeholder="VD: Đã trao đổi Zalo, khách chọn thêm hoa tươi..."
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:border-[#000F7F]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-600 mb-1">
                      Ghi chú nội bộ bếp / chi nhánh
                    </label>
                    <textarea
                      rows={2}
                      value={draftInternalNote}
                      onChange={(e) => setDraftInternalNote(e.target.value)}
                      placeholder="Ghi chú nội bộ không hiển thị cho khách..."
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:border-[#000F7F]"
                    />
                  </div>
                </fieldset>

                <div className="flex items-center justify-end gap-2">
                  {!canUpdate && (
                    <p className="text-xs text-slate-500 mr-auto">
                      Vai trò của bạn chưa có quyền cập nhật đơn.
                    </p>
                  )}
                  <button
                    type="button"
                    disabled={saving || !canUpdate}
                    onClick={handleSaveOperationalUpdate}
                    className="px-4 py-2.5 rounded-xl bg-[#000F7F] text-white text-xs font-bold hover:bg-[#F0547A] disabled:opacity-50 transition-colors"
                  >
                    {saving ? 'Đang lưu...' : 'Lưu trạng thái & phân công'}
                  </button>
                </div>
              </div>

              {/* Final Confirmed Price Box (quoteOrders permission) */}
              <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-[#000F7F]">
                    Báo giá chốt cùng khách
                  </h3>
                  <span className="text-xs text-slate-500 tabular-nums">
                    Dự kiến web:{' '}
                    <strong className="text-slate-800">
                      {selectedRequest.estimatedTotalVnd !== undefined
                        ? formatVnd(selectedRequest.estimatedTotalVnd)
                        : selectedRequest.fromTotalVnd !== undefined
                          ? `Từ ${formatVnd(selectedRequest.fromTotalVnd)}`
                          : 'Cần tư vấn'}
                    </strong>
                  </span>
                </div>

                {canEditQuote ? (
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 text-xs">
                    <div className="sm:col-span-5">
                      <label className="block font-semibold text-slate-600 mb-1">
                        Giá chốt cuối cùng (VNĐ)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={5000}
                        value={draftFinalPrice}
                        onChange={(e) => setDraftFinalPrice(e.target.value)}
                        placeholder="VD: 350000"
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono font-bold tabular-nums focus:outline-none focus:border-[#000F7F]"
                      />
                    </div>
                    <div className="sm:col-span-7">
                      <label className="block font-semibold text-slate-600 mb-1">
                        Lý do điều chỉnh / ghi chú giá
                      </label>
                      <input
                        type="text"
                        value={draftQuoteReason}
                        onChange={(e) => setDraftQuoteReason(e.target.value)}
                        placeholder="VD: Cộng phí giao 25k & hoa tươi theo mùa"
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 focus:outline-none focus:border-[#000F7F]"
                      />
                    </div>
                    <div className="sm:col-span-12 flex justify-end">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleSaveFinalQuote}
                        className="px-4 py-2 rounded-xl bg-[#F0547A] text-white text-xs font-bold hover:bg-[#000F7F] disabled:opacity-50 transition-colors"
                      >
                        Lưu báo giá chốt mới
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 bg-[#FAF8F5] rounded-lg p-3">
                    Vai trò của bạn chưa có quyền báo giá và chốt giá. Liên hệ quản lý để chốt giá cuối.
                  </p>
                )}

                {selectedRequest.quoteHistory.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
                    <p className="font-bold text-slate-500">Lịch sử báo giá:</p>
                    {selectedRequest.quoteHistory.map((q) => (
                      <div
                        key={q.revision}
                        className="flex items-start justify-between gap-2 bg-[#FAF8F5] rounded-lg px-3 py-2"
                      >
                        <div>
                          <p className="font-semibold text-slate-800">
                            Lần {q.revision}: {q.adjustmentReason}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Bởi {q.quotedBy} · {new Date(q.quotedAt).toLocaleString('vi-VN')}
                          </p>
                        </div>
                        <span className="font-extrabold text-emerald-700 tabular-nums shrink-0">
                          {formatVnd(q.finalPriceVnd)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Chat Handoff Helper */}
              <div className="rounded-xl bg-[#FAF8F5] border border-slate-200/80 p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#000F7F] inline-flex items-center gap-1.5">
                    <MessageCircle className="w-3.5 h-3.5 text-[#F0547A]" />
                    Tin nhắn chuyển tiếp chat ({CONTACT_CHANNEL_LABELS[selectedRequest.contactChannel]})
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(selectedRequest.handoff.messagePreview)}
                    className="text-[#000F7F] font-bold hover:text-[#F0547A]"
                  >
                    Sao chép nội dung
                  </button>
                </div>
                <pre className="whitespace-pre-wrap font-sans text-slate-600 leading-relaxed">
                  {selectedRequest.handoff.messagePreview}
                </pre>
              </div>

              {/* Status History */}
              {selectedRequest.statusHistory.length > 0 && (
                <div className="space-y-2 text-xs">
                  <p className="font-bold uppercase tracking-wider text-slate-400">
                    Lịch sử trạng thái
                  </p>
                  <div className="space-y-1.5 border-l-2 border-slate-200 pl-3.5">
                    {selectedRequest.statusHistory.map((h, i) => (
                      <div key={`${h.at}-${i}`} className="py-0.5">
                        <p className="font-semibold text-slate-800">
                          {REVIEW_STATUS_META[h.status]?.label || h.status}
                          <span className="font-normal text-slate-400 ml-1.5">
                            · {h.by} · {new Date(h.at).toLocaleString('vi-VN')}
                          </span>
                        </p>
                        {h.note && <p className="text-slate-500 mt-0.5">{h.note}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {canDelete && (
                <div className="pt-4 border-t border-slate-200 flex justify-end">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleDeleteRequest}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-red-300 bg-white text-red-700 text-xs font-bold hover:bg-red-50 disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Xoá đơn</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
