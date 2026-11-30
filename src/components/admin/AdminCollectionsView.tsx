import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Eye,
  EyeOff,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { ProductMasterRecord, StaffAccount } from '../../types/admin';
import { CollectionProductLink, EditorialCollection } from '../../types/collections';
import {
  deleteCollectionDoc,
  reorderCollectionDocs,
  saveCollectionDoc,
  slugifyId,
} from '../../services/firestoreSync';

interface AdminCollectionsViewProps {
  staff: StaffAccount;
  collections: EditorialCollection[];
  products: ProductMasterRecord[];
  onToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

function createBlankCollection(nextOrder: number): EditorialCollection {
  const slug = `bo-suu-tap-${Date.now().toString().slice(-4)}`;
  return {
    id: `col-${slug}`,
    slug,
    tabLabel: '',
    occasion: 'Mùa lễ đặc biệt',
    seasonYear: String(new Date().getFullYear()),
    title: '',
    subtitle: '',
    story: '',
    coverImage: '/assets/aistudio/image_d2b4ca1b.png',
    accentTone: 'pink',
    status: 'active',
    enabled: true,
    acceptingOrders: true,
    sortOrder: nextOrder,
    gallery: [],
    relatedProducts: [],
  };
}

export function AdminCollectionsView({
  staff,
  collections,
  products,
  onToast,
}: AdminCollectionsViewProps) {
  const sorted = useMemo(
    () => [...collections].sort((a, b) => a.sortOrder - b.sortOrder),
    [collections]
  );

  const [editing, setEditing] = useState<EditorialCollection | null>(null);
  const [saving, setSaving] = useState(false);

  const handleToggle = async (col: EditorialCollection, field: 'enabled' | 'acceptingOrders') => {
    setSaving(true);
    try {
      const next: EditorialCollection = {
        ...col,
        [field]: !col[field],
        status:
          field === 'acceptingOrders'
            ? !col.acceptingOrders
              ? 'active'
              : 'archived'
            : col.status,
      };
      await saveCollectionDoc(staff, next);
      onToast(`Đã cập nhật bộ sưu tập "${col.tabLabel || col.title}".`, 'success');
    } catch {
      onToast('Không thể cập nhật bộ sưu tập.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= sorted.length) return;
    const copy = [...sorted];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    setSaving(true);
    try {
      await reorderCollectionDocs(staff, copy);
      onToast('Đã cập nhật thứ tự hàng tab Bộ sưu tập.', 'success');
    } catch {
      onToast('Lỗi khi sắp xếp thứ tự.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEditing = async () => {
    if (!editing) return;
    const tabLabel = editing.tabLabel.trim() || editing.title.trim();
    const title = editing.title.trim() || tabLabel;
    if (!tabLabel) {
      onToast('Vui lòng nhập tên tab hoặc tiêu đề bộ sưu tập.', 'error');
      return;
    }
    const slug = editing.slug.trim() || slugifyId(tabLabel);
    const next: EditorialCollection = {
      ...editing,
      tabLabel,
      title,
      occasion: editing.occasion.trim() || tabLabel,
      slug,
      id: editing.id || `col-${slug}`,
      status: editing.acceptingOrders ? 'active' : 'archived',
      relatedProducts: (editing.relatedProducts || []).map((link, idx) => ({
        ...link,
        sortOrder: idx + 1,
      })),
    };
    setSaving(true);
    try {
      await saveCollectionDoc(staff, next);
      setEditing(null);
      onToast(`Đã lưu bộ sưu tập "${next.tabLabel}".`, 'success');
    } catch {
      onToast('Không thể lưu bộ sưu tập.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (col: EditorialCollection) => {
    setSaving(true);
    try {
      await deleteCollectionDoc(staff, col);
      setEditing(null);
      onToast(`Đã xóa bộ sưu tập "${col.tabLabel || col.title}".`, 'info');
    } catch {
      onToast('Không thể xóa bộ sưu tập.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleProductInCollection = (prod: ProductMasterRecord) => {
    if (!editing) return;
    const links = editing.relatedProducts || [];
    const exists = links.some((l) => l.productSlug === prod.slug);
    if (exists) {
      setEditing({
        ...editing,
        relatedProducts: links.filter((l) => l.productSlug !== prod.slug),
      });
    } else {
      const nextLink: CollectionProductLink = {
        id: `cpl-${prod.slug}-${Date.now().toString(36).slice(-4)}`,
        productSlug: prod.slug,
        isOrderable: true,
        sortOrder: links.length + 1,
      };
      setEditing({
        ...editing,
        relatedProducts: [...links, nextLink],
      });
    }
  };

  const updateProductLink = (
    productSlug: string,
    patch: Partial<CollectionProductLink>
  ) => {
    if (!editing) return;
    setEditing({
      ...editing,
      relatedProducts: (editing.relatedProducts || []).map((link) =>
        link.productSlug === productSlug ? { ...link, ...patch } : link
      ),
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#000F7F] tracking-tight">
            Quản lý Bộ sưu tập (Single-Level Tabs)
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Đồng bộ trực tiếp với hàng tab đơn cấp trên{' '}
            <span className="font-mono text-xs text-[#000F7F]">/bo-suu-tap</span>. Tách biệt trạng thái hiển thị tab và mở nhận đặt.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setEditing(createBlankCollection(sorted.length + 1))}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#000F7F] text-white text-xs font-bold hover:bg-[#F0547A] transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Tạo bộ sưu tập mới</span>
        </button>
      </div>

      {/* Collections List */}
      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden divide-y divide-slate-100">
        {sorted.map((col, idx) => (
          <div
            key={col.id}
            className="p-4 sm:px-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#FAF8F5]/70"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex flex-col gap-1 shrink-0">
                <button
                  type="button"
                  disabled={saving || idx === 0}
                  onClick={() => handleMove(idx, -1)}
                  className="p-1 rounded border border-slate-200 text-slate-500 hover:text-[#000F7F] disabled:opacity-30"
                  aria-label="Lên trên"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  disabled={saving || idx === sorted.length - 1}
                  onClick={() => handleMove(idx, 1)}
                  className="p-1 rounded border border-slate-200 text-slate-500 hover:text-[#000F7F] disabled:opacity-30"
                  aria-label="Xuống dưới"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
              </div>

              <img
                src={col.coverImage}
                alt={col.title}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0"
              />

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    #{col.sortOrder}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-[#FFE6EC] text-[#000F7F] text-[10px] font-extrabold">
                    {col.tabLabel}
                  </span>
                  <h2 className="text-sm font-extrabold text-[#000F7F] truncate">{col.title}</h2>
                </div>
                <p className="text-xs text-slate-500 truncate mt-0.5">
                  {(col.relatedProducts || []).length} mẫu bánh · /{col.slug}
                  {col.displayStartDate || col.displayEndDate
                    ? ` · Hiển thị ${col.displayStartDate || '…'} → ${col.displayEndDate || '…'}`
                    : ''}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleToggle(col, 'enabled')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-bold transition-colors ${
                  col.enabled
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-slate-100 text-slate-500'
                }`}
              >
                {col.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>{col.enabled ? 'Đang hiển thị' : 'Đang ẩn'}</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => handleToggle(col, 'acceptingOrders')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-bold transition-colors ${
                  col.acceptingOrders
                    ? 'border-[#F0547A]/30 bg-[#FFE6EC] text-[#000F7F]'
                    : 'border-slate-200 bg-white text-slate-500'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>{col.acceptingOrders ? 'Đang nhận đặt' : 'Lưu trữ (Chỉ xem)'}</span>
              </button>

              <button
                type="button"
                onClick={() => setEditing(JSON.parse(JSON.stringify(col)))}
                className="px-3.5 py-1.5 rounded-lg bg-[#000F7F] text-white font-bold hover:bg-[#F0547A] transition-colors"
              >
                Chỉnh sửa
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Collection Editor Slide-Over */}
      {editing && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex justify-end"
          onClick={() => setEditing(null)}
        >
          <div
            className="w-full max-w-2xl bg-white h-full overflow-y-auto shadow-2xl border-l border-slate-200 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#000F7F]">
                {editing.tabLabel || editing.title || 'Tạo bộ sưu tập mới'}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 flex-1 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Nhãn tab hiển thị *
                  </label>
                  <input
                    type="text"
                    value={editing.tabLabel}
                    onChange={(e) => setEditing({ ...editing, tabLabel: e.target.value })}
                    placeholder="VD: Giáng sinh, Tết, Hot Trend..."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Slug URL *</label>
                  <input
                    type="text"
                    value={editing.slug}
                    onChange={(e) => setEditing({ ...editing, slug: slugifyId(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 font-mono text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Tiêu đề hiển thị trong bảng bộ sưu tập *
                  </label>
                  <input
                    type="text"
                    value={editing.title}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    placeholder="VD: Giáng sinh ngọt ngào 2025"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Mô tả ngắn 1 câu (Subtitle)
                  </label>
                  <input
                    type="text"
                    value={editing.subtitle}
                    onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">URL ảnh bìa</label>
                  <input
                    type="text"
                    value={editing.coverImage}
                    onChange={(e) => setEditing({ ...editing, coverImage: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs"
                  />
                </div>
              </div>

              {/* Date Windows */}
              <div className="rounded-xl bg-[#FAF8F5] border border-slate-200/80 p-4 space-y-3">
                <p className="font-bold text-[#000F7F] flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#F0547A]" />
                  <span>Lịch hiển thị & mở nhận đặt (tuỳ chọn)</span>
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-500 mb-1">Hiển thị từ ngày</label>
                    <input
                      type="date"
                      value={editing.displayStartDate || ''}
                      onChange={(e) =>
                        setEditing({ ...editing, displayStartDate: e.target.value || undefined })
                      }
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">Hiển thị đến ngày</label>
                    <input
                      type="date"
                      value={editing.displayEndDate || ''}
                      onChange={(e) =>
                        setEditing({ ...editing, displayEndDate: e.target.value || undefined })
                      }
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">Nhận đặt từ ngày</label>
                    <input
                      type="date"
                      value={editing.orderStartDate || ''}
                      onChange={(e) =>
                        setEditing({ ...editing, orderStartDate: e.target.value || undefined })
                      }
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">Ngừng nhận đặt sau ngày</label>
                    <input
                      type="date"
                      value={editing.orderEndDate || ''}
                      onChange={(e) =>
                        setEditing({ ...editing, orderEndDate: e.target.value || undefined })
                      }
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* Assign Products + Seasonal Overrides */}
              <div className="space-y-3 border-t border-slate-100 pt-4">
                <p className="font-bold text-[#000F7F]">
                  Gán mẫu bánh vào bộ sưu tập ({(editing.relatedProducts || []).length} mẫu)
                </p>
                <div className="max-h-80 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {products.map((prod) => {
                    const link = (editing.relatedProducts || []).find(
                      (l) => l.productSlug === prod.slug
                    );
                    const checked = Boolean(link);
                    return (
                      <div key={prod.id} className="p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <label className="flex items-center gap-2.5 cursor-pointer min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleProductInCollection(prod)}
                              className="accent-[#000F7F]"
                            />
                            <img
                              src={prod.photos[0]}
                              alt=""
                              className="w-8 h-8 rounded object-contain bg-[#FFE6EC]/50 p-0.5 shrink-0"
                            />
                            <span className="font-semibold text-slate-800 truncate">
                              {prod.name}
                            </span>
                          </label>

                          {checked && link && (
                            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 shrink-0">
                              <input
                                type="checkbox"
                                checked={link.isOrderable}
                                onChange={(e) =>
                                  updateProductLink(prod.slug, { isOrderable: e.target.checked })
                                }
                                className="accent-[#F0547A]"
                              />
                              <span>Cho đặt mẫu này</span>
                            </label>
                          )}
                        </div>

                        {checked && link && (
                          <div className="pl-6 grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={link.seasonalTitle || ''}
                              onChange={(e) =>
                                updateProductLink(prod.slug, {
                                  seasonalTitle: e.target.value || undefined,
                                })
                              }
                              placeholder="Tên hiển thị riêng theo mùa (tuỳ chọn)"
                              className="rounded-lg border border-slate-200 px-2.5 py-1.5"
                            />
                            <input
                              type="number"
                              min={0}
                              step={10000}
                              value={link.seasonalPriceVnd ?? ''}
                              onChange={(e) =>
                                updateProductLink(prod.slug, {
                                  seasonalPriceVnd: e.target.value
                                    ? Number(e.target.value)
                                    : null,
                                })
                              }
                              placeholder="Giá riêng theo mùa (VND, bỏ trống = tự tính)"
                              className="rounded-lg border border-slate-200 px-2.5 py-1.5 tabular-nums"
                            />
                            <input
                              type="text"
                              value={link.customNote || ''}
                              onChange={(e) =>
                                updateProductLink(prod.slug, {
                                  customNote: e.target.value || undefined,
                                })
                              }
                              placeholder="Mô tả ngắn cho phiên bản mùa lễ..."
                              className="sm:col-span-2 rounded-lg border border-slate-200 px-2.5 py-1.5"
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="sticky bottom-0 bg-white border-t border-slate-200 px-6 py-4 flex items-center justify-between">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleDelete(editing)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-bold hover:bg-red-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={handleSaveEditing}
                className="px-5 py-2.5 rounded-xl bg-[#000F7F] text-white text-xs font-bold hover:bg-[#F0547A] transition-colors"
              >
                {saving ? 'Đang lưu...' : 'Lưu bộ sưu tập'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
