import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Layers,
  MessageSquare,
  Package,
  Sparkles,
  Store,
} from 'lucide-react';
import {
  BranchInventoryItem,
  BranchRecord,
  ProductMasterRecord,
  StaffAccount,
  TagConfigDocument,
} from '../../types/admin';
import { OrderRequest } from '../../types/cake';
import { EditorialCollection } from '../../types/collections';
import { hasPermission } from '../../config/permissions';
import { validateProductForPublish } from '../../services/firestoreSync';
import { REVIEW_STATUS_META } from '../../services/requestStore';

export type AdminTabKey =
  | 'dashboard'
  | 'orders'
  | 'events'
  | 'inventory'
  | 'products'
  | 'tags'
  | 'collections'
  | 'config'
  | 'content'
  | 'media'
  | 'blog'
  | 'users';

interface AdminDashboardViewProps {
  staff: StaffAccount;
  branches: BranchRecord[];
  orders: OrderRequest[];
  inventory: BranchInventoryItem[];
  products: ProductMasterRecord[];
  tagConfig: TagConfigDocument;
  collections: EditorialCollection[];
  onNavigateTab: (tab: AdminTabKey, extra?: { code?: string; branchId?: string }) => void;
}

type TimeRangeKey = 'today' | '7d' | '30d' | 'all';

export function AdminDashboardView({
  staff,
  branches,
  orders,
  inventory,
  products,
  tagConfig,
  collections,
  onNavigateTab,
}: AdminDashboardViewProps) {
  const allowedBranches = useMemo(() => {
    if (staff.role === 'central_admin') return branches;
    return branches.filter((b) => staff.branchIds.includes(b.id));
  }, [branches, staff]);

  const [selectedBranchId, setSelectedBranchId] = useState<string>('all');
  const [timeRange, setTimeRange] = useState<TimeRangeKey>('30d');

  const filteredOrders = useMemo(() => {
    const nowMs = Date.now();
    const cutoffMs =
      timeRange === 'today'
        ? nowMs - 24 * 60 * 60 * 1000
        : timeRange === '7d'
          ? nowMs - 7 * 24 * 60 * 60 * 1000
          : timeRange === '30d'
            ? nowMs - 30 * 24 * 60 * 60 * 1000
            : 0;

    return orders.filter((req) => {
      if (cutoffMs > 0) {
        const ts = Date.parse(req.submittedAt);
        if (!Number.isNaN(ts) && ts < cutoffMs) return false;
      }
      if (selectedBranchId !== 'all') {
        if (selectedBranchId === 'unassigned') {
          return !req.assignedBranchId;
        }
        return req.assignedBranchId === selectedBranchId;
      }
      return true;
    });
  }, [orders, selectedBranchId, timeRange]);

  const scopedInventory = useMemo(() => {
    const allowedSet = new Set(allowedBranches.map((b) => b.id));
    return inventory.filter((item) => {
      if (!allowedSet.has(item.branchId)) return false;
      if (selectedBranchId !== 'all' && selectedBranchId !== 'unassigned') {
        return item.branchId === selectedBranchId;
      }
      return true;
    });
  }, [inventory, allowedBranches, selectedBranchId]);

  const kpis = useMemo(() => {
    const standardOrders = filteredOrders.filter((r) => r.requestType !== 'event_consultation');
    const eventOrders = filteredOrders.filter((r) => r.requestType === 'event_consultation');

    const newPending = standardOrders.filter(
      (r) => r.reviewStatus === 'awaiting_sales_review' || r.reviewStatus === 'submitted'
    ).length;

    const consultingOrWaiting = standardOrders.filter(
      (r) =>
        r.reviewStatus === 'in_consultation' ||
        r.reviewStatus === 'awaiting_customer_confirmation' ||
        r.reviewStatus === 'needs_changes'
    ).length;

    const confirmedCount = standardOrders.filter(
      (r) =>
        r.reviewStatus === 'confirmed_by_sales' ||
        r.reviewStatus === 'in_production' ||
        r.reviewStatus === 'ready' ||
        r.reviewStatus === 'completed'
    ).length;

    const pendingEvents = eventOrders.filter(
      (r) =>
        r.reviewStatus === 'awaiting_sales_review' ||
        r.reviewStatus === 'in_consultation' ||
        r.reviewStatus === 'awaiting_customer_confirmation'
    ).length;

    let readyAvailableUnits = 0;
    let readyAvailableSkus = 0;
    let lowStockSkus = 0;
    let outOfStockSkus = 0;

    for (const row of scopedInventory) {
      const avail = Math.max(0, row.onHandQty - row.reservedQty);
      if (row.isActive && row.syncStatus === 'confirmed' && avail > 0) {
        readyAvailableUnits += avail;
        readyAvailableSkus += 1;
        if (avail <= 2) lowStockSkus += 1;
      } else if (!row.isActive || avail === 0) {
        outOfStockSkus += 1;
      }
    }

    const incompleteProducts = products.filter(
      (p) => validateProductForPublish(p, tagConfig).length > 0
    );

    const visibleCollections = collections.filter((c) => c.enabled);

    return {
      newPending,
      consultingOrWaiting,
      confirmedCount,
      pendingEvents,
      readyAvailableUnits,
      readyAvailableSkus,
      lowStockSkus,
      outOfStockSkus,
      incompleteProductsCount: incompleteProducts.length,
      visibleCollectionsCount: visibleCollections.length,
      acceptingCollectionsCount: visibleCollections.filter((c) => c.acceptingOrders).length,
    };
  }, [filteredOrders, scopedInventory, products, tagConfig, collections]);

  const urgentOrders = useMemo(
    () =>
      filteredOrders
        .filter(
          (r) =>
            r.reviewStatus === 'awaiting_sales_review' ||
            r.reviewStatus === 'in_consultation' ||
            r.reviewStatus === 'awaiting_customer_confirmation'
        )
        .slice(0, 6),
    [filteredOrders]
  );

  const lowStockRows = useMemo(
    () =>
      scopedInventory
        .filter((row) => {
          const avail = Math.max(0, row.onHandQty - row.reservedQty);
          return row.isActive && avail <= 2;
        })
        .sort((a, b) => a.onHandQty - a.reservedQty - (b.onHandQty - b.reservedQty))
        .slice(0, 6),
    [scopedInventory]
  );

  const branchNameMap = useMemo(
    () => new Map(branches.map((b) => [b.id, b.shortName])),
    [branches]
  );

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#000F7F] tracking-tight">
            Tổng quan vận hành
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Dữ liệu trực tiếp theo phạm vi{' '}
            <span className="font-semibold text-[#000F7F]">
              {staff.role === 'central_admin'
                ? 'toàn hệ thống'
                : `${allowedBranches.length} chi nhánh được cấp quyền`}
            </span>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-3 py-2">
            <Store className="w-4 h-4 text-[#F0547A]" />
            <select
              value={selectedBranchId}
              onChange={(e) => setSelectedBranchId(e.target.value)}
              aria-label="Lọc theo chi nhánh"
              className="text-xs font-semibold text-slate-700 bg-transparent focus:outline-none"
            >
              <option value="all">
                {staff.role === 'central_admin'
                  ? 'Tất cả chi nhánh'
                  : 'Tất cả chi nhánh của tôi'}
              </option>
              {hasPermission(staff, 'viewUnassignedOrders') && (
                <option value="unassigned">Hàng chờ chưa gán chi nhánh</option>
              )}
              {allowedBranches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.shortName}
                </option>
              ))}
            </select>
          </div>

          <div className="inline-flex items-center bg-white border border-slate-200 rounded-xl p-1 text-xs font-semibold">
            {(
              [
                ['today', 'Hôm nay'],
                ['7d', '7 ngày'],
                ['30d', '30 ngày'],
                ['all', 'Tất cả'],
              ] as Array<[TimeRangeKey, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTimeRange(key)}
                className={`px-2.5 py-1.5 rounded-lg transition-colors ${
                  timeRange === key
                    ? 'bg-[#000F7F] text-white'
                    : 'text-slate-600 hover:text-[#000F7F]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* KPI Strip — 4 Primary Operational Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigateTab('orders')}
          className="text-left bg-white border border-slate-200/90 hover:border-[#F0547A] rounded-2xl p-5 transition-colors space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Yêu cầu mới / chờ tiếp nhận
            </span>
            <ClipboardList className="w-4 h-4 text-[#F0547A]" />
          </div>
          <p className="text-3xl font-extrabold text-[#000F7F] tabular-nums">
            {kpis.newPending}
          </p>
          <p className="text-xs text-slate-500">
            Đang tư vấn / chờ khách chốt:{' '}
            <span className="font-bold text-slate-800 tabular-nums">
              {kpis.consultingOrWaiting}
            </span>
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('orders')}
          className="text-left bg-white border border-slate-200/90 hover:border-emerald-400 rounded-2xl p-5 transition-colors space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Đơn đã chốt với khách</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-3xl font-extrabold text-[#000F7F] tabular-nums">
            {kpis.confirmedCount}
          </p>
          <p className="text-xs text-slate-500">
            Yêu cầu Cake Events đang mở:{' '}
            <span className="font-bold text-[#F0547A] tabular-nums">{kpis.pendingEvents}</span>
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('inventory')}
          className="text-left bg-white border border-slate-200/90 hover:border-[#000F7F] rounded-2xl p-5 transition-colors space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Bánh có sẵn hôm nay
            </span>
            <Package className="w-4 h-4 text-[#000F7F]" />
          </div>
          <p className="text-3xl font-extrabold text-[#000F7F] tabular-nums">
            {kpis.readyAvailableUnits}
          </p>
          <p className="text-xs text-slate-500">
            <span className="font-bold text-slate-800 tabular-nums">{kpis.readyAvailableSkus}</span>{' '}
            mã còn hàng ·{' '}
            <span className="font-bold text-amber-700 tabular-nums">{kpis.lowStockSkus}</span> sắp
            hết ·{' '}
            <span className="font-bold text-slate-500 tabular-nums">{kpis.outOfStockSkus}</span> hết
          </p>
        </button>

        {hasPermission(staff, 'manageProducts') ? (
          <button
            type="button"
            onClick={() => onNavigateTab('products')}
            className="text-left bg-white border border-slate-200/90 hover:border-[#000F7F] rounded-2xl p-5 transition-colors space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Danh mục & Bộ sưu tập
              </span>
              <Layers className="w-4 h-4 text-[#F0547A]" />
            </div>
            <p className="text-3xl font-extrabold text-[#000F7F] tabular-nums">
              {kpis.visibleCollectionsCount}
            </p>
            <p className="text-xs text-slate-500">
              Đang mở đặt: <span className="font-bold text-emerald-700">{kpis.acceptingCollectionsCount}</span> · Thiếu tag/trường:{' '}
              <span
                className={`font-bold tabular-nums ${
                  kpis.incompleteProductsCount > 0 ? 'text-amber-700' : 'text-slate-700'
                }`}
              >
                {kpis.incompleteProductsCount}
              </span>
            </p>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigateTab('events')}
            className="text-left bg-white border border-slate-200/90 hover:border-[#F0547A] rounded-2xl p-5 transition-colors space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Yêu cầu Cake Events
              </span>
              <Sparkles className="w-4 h-4 text-[#F0547A]" />
            </div>
            <p className="text-3xl font-extrabold text-[#000F7F] tabular-nums">
              {kpis.pendingEvents}
            </p>
            <p className="text-xs text-slate-500">
              Hồ sơ tiệc & tea break cần tư vấn riêng
            </p>
          </button>
        )}
      </div>

      {/* Main Operational Split: Action Queue + Stock Watchlist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Urgent Order & Event Requests */}
        <section className="lg:col-span-7 bg-white border border-slate-200/90 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-extrabold text-[#000F7F]">
                Yêu cầu cần xử lý ngay
              </h2>
              <p className="text-xs text-slate-500">
                Ưu tiên các hồ sơ mới gửi và đang chờ báo giá / xác nhận.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#000F7F] hover:text-[#F0547A]"
            >
              <span>Xem tất cả</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {urgentOrders.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Hiện chưa có yêu cầu nào đang chờ xử lý trong bộ lọc này.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {urgentOrders.map((req) => {
                const meta = REVIEW_STATUS_META[req.reviewStatus];
                const isEvent = req.requestType === 'event_consultation';
                return (
                  <button
                    key={req.requestCode}
                    type="button"
                    onClick={() =>
                      onNavigateTab(isEvent ? 'events' : 'orders', { code: req.requestCode })
                    }
                    className="w-full text-left px-5 py-3.5 hover:bg-[#FAF8F5] transition-colors flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#000F7F] tabular-nums">
                          {req.requestCode}
                        </span>
                        <span className="text-xs font-semibold text-slate-800 truncate">
                          {req.customer.name}
                        </span>
                        {isEvent && (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#F0547A]">
                            · Sự kiện
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        {req.assignedBranchId
                          ? branchNameMap.get(req.assignedBranchId) || req.assignedBranchId
                          : 'Chưa gán chi nhánh'}{' '}
                        · Nhận {req.fulfillment.requestedDate} ({req.fulfillment.requestedTimeSlot})
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <span
                        className={`inline-block text-[11px] font-bold ${
                          req.reviewStatus === 'awaiting_sales_review'
                            ? 'text-amber-700'
                            : req.reviewStatus === 'awaiting_customer_confirmation'
                              ? 'text-[#F0547A]'
                              : 'text-[#000F7F]'
                        }`}
                      >
                        {meta.label}
                      </span>
                      <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                        {req.estimatedTotalVnd
                          ? `${req.estimatedTotalVnd.toLocaleString('vi-VN')}đ`
                          : 'Cần báo giá'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Right: Low-Stock & Out-of-Stock Alerts */}
        <section className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <h2 className="text-sm font-extrabold text-[#000F7F]">
                Cảnh báo tồn kho bánh sẵn
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('inventory')}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#000F7F] hover:text-[#F0547A]"
            >
              <span>Cập nhật kho</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {lowStockRows.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Tồn kho các mẫu đang mở bán đều ổn định (&gt; 2 ổ).
            </div>
          ) : (
            <div className="divide-y divide-slate-100 flex-1">
              {lowStockRows.map((row) => {
                const avail = Math.max(0, row.onHandQty - row.reservedQty);
                return (
                  <div
                    key={row.id}
                    className="px-5 py-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800 truncate">{row.productId}</p>
                      <p className="text-slate-500 mt-0.5">
                        {branchNameMap.get(row.branchId) || row.branchId}
                      </p>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <span
                        className={`font-extrabold ${
                          avail === 0 ? 'text-red-600' : 'text-amber-700'
                        }`}
                      >
                        Còn {avail}
                      </span>
                      <p className="text-[11px] text-slate-400">
                        Quầy {row.onHandQty} · Giữ {row.reservedQty}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Quick Operational Tips */}
          <div className="px-5 py-3.5 bg-[#FAF8F5] border-t border-slate-100 text-[11px] text-slate-600 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-[#F0547A]" />
              <span>Yêu cầu khách gửi không tự trừ kho hay tự chốt đơn.</span>
            </span>
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          </div>
        </section>
      </div>
    </div>
  );
}
