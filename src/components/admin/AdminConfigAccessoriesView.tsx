import React, { useMemo, useState } from 'react';
import { Gift, ImagePlus, Plus, Save, ShieldCheck, Trash2, X } from 'lucide-react';
import {
  AccessoryMasterItem,
  PricingConfigDocument,
  StaffAccount,
} from '../../types/admin';
import { ACCESSORY_CATEGORIES, AccessoryCategoryId } from '../../data/accessories';
import { BASE_PRICE_MATRIX } from '../../data/masterPricing';
import {
  deleteAccessoryDoc,
  optimizeImageToDataUrl,
  saveAccessoryDoc,
  savePricingConfigDoc,
} from '../../services/firestoreSync';
import { formatVnd } from '../../services/pricingAdapter';

interface AdminConfigAccessoriesViewProps {
  staff: StaffAccount;
  accessories: AccessoryMasterItem[];
  pricingConfig: PricingConfigDocument;
  onToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

export function AdminConfigAccessoriesView({
  staff,
  accessories,
  pricingConfig,
  onToast,
}: AdminConfigAccessoriesViewProps) {
  const [subTab, setSubTab] = useState<'accessories' | 'included_kits' | 'pricing_rules'>(
    'accessories'
  );
  const [catFilter, setCatFilter] = useState<'all' | AccessoryCategoryId>('all');
  const [editingAcc, setEditingAcc] = useState<AccessoryMasterItem | null>(null);
  const [configDraft, setConfigDraft] = useState<PricingConfigDocument>(() =>
    JSON.parse(JSON.stringify(pricingConfig))
  );
  const [newFlavor, setNewFlavor] = useState('');
  const [saving, setSaving] = useState(false);

  const filteredAccessories = useMemo(
    () =>
      accessories
        .filter((a) => catFilter === 'all' || a.categoryId === catFilter)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [accessories, catFilter]
  );

  const handleSaveAccessory = async () => {
    if (!editingAcc || !editingAcc.name.trim()) {
      onToast('Vui lòng nhập tên phụ kiện.', 'error');
      return;
    }
    setSaving(true);
    try {
      await saveAccessoryDoc(staff, editingAcc);
      setEditingAcc(null);
      onToast(`Đã lưu phụ kiện "${editingAcc.name}".`, 'success');
    } catch {
      onToast('Không thể lưu phụ kiện.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccessory = async (acc: AccessoryMasterItem) => {
    setSaving(true);
    try {
      await deleteAccessoryDoc(staff, acc);
      setEditingAcc(null);
      onToast(`Đã xóa phụ kiện "${acc.name}".`, 'info');
    } catch {
      onToast('Không thể xóa phụ kiện.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadAccImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingAcc) return;
    try {
      const opt = await optimizeImageToDataUrl(file, 640, 0.78);
      setEditingAcc({ ...editingAcc, image: opt.dataUrl });
      onToast('Đã tối ưu ảnh phụ kiện.', 'success');
    } catch {
      onToast('Không thể đọc file ảnh.', 'error');
    }
    e.target.value = '';
  };

  const handleSavePricingConfig = async () => {
    setSaving(true);
    try {
      await savePricingConfigDoc(staff, configDraft);
      onToast('Đã lưu cấu hình phụ kiện tặng kèm, hương vị & quy tắc trang trí.', 'success');
    } catch {
      onToast('Không thể lưu cấu hình giá.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[#000F7F] tracking-tight">
          Cấu hình bánh, Bảng giá nền & Phụ kiện
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Quản lý 5 nhóm phụ kiện mua thêm, bộ phụ kiện tặng kèm (không tính phí trùng lặp) và bảo toàn quy tắc tính giá của Pricing Engine.
        </p>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 text-xs font-bold">
        <button
          type="button"
          onClick={() => setSubTab('accessories')}
          className={`px-4 py-2 rounded-xl transition-colors ${
            subTab === 'accessories'
              ? 'bg-[#000F7F] text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:border-[#000F7F]'
          }`}
        >
          Phụ kiện mua thêm (5 nhóm)
        </button>
        <button
          type="button"
          onClick={() => setSubTab('included_kits')}
          className={`px-4 py-2 rounded-xl transition-colors ${
            subTab === 'included_kits'
              ? 'bg-[#000F7F] text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:border-[#000F7F]'
          }`}
        >
          Bộ phụ kiện tặng kèm (Standard / Bento)
        </button>
        <button
          type="button"
          onClick={() => setSubTab('pricing_rules')}
          className={`px-4 py-2 rounded-xl transition-colors ${
            subTab === 'pricing_rules'
              ? 'bg-[#000F7F] text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:border-[#000F7F]'
          }`}
        >
          Hương vị, Phụ phí trang trí & Bảng giá nền
        </button>
      </div>

      {/* SUBTAB 1: 5 ACCESSORY GROUPS */}
      {subTab === 'accessories' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setCatFilter('all')}
                className={`px-3 py-1.5 rounded-lg border ${
                  catFilter === 'all'
                    ? 'bg-[#FFE6EC] border-[#F0547A]/40 text-[#000F7F] font-bold'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                Tất cả ({accessories.length})
              </button>
              {ACCESSORY_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCatFilter(cat.id)}
                  className={`px-3 py-1.5 rounded-lg border ${
                    catFilter === cat.id
                      ? 'bg-[#FFE6EC] border-[#F0547A]/40 text-[#000F7F] font-bold'
                      : 'bg-white border-slate-200 text-slate-600'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                setEditingAcc({
                  id: `acc-${Date.now().toString().slice(-5)}`,
                  code: `PK-${String(accessories.length + 1).padStart(3, '0')}`,
                  categoryId: catFilter === 'all' ? 'candles' : catFilter,
                  name: '',
                  shortDesc: '',
                  priceVnd: 25000,
                  unitLabel: 'cái',
                  image: '',
                  stockQty: 30,
                  active: true,
                  variants: [],
                  sortOrder: accessories.length + 1,
                })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#000F7F] text-white text-xs font-bold hover:bg-[#F0547A]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm phụ kiện</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredAccessories.map((acc) => {
              const catLabel =
                ACCESSORY_CATEGORIES.find((c) => c.id === acc.categoryId)?.label || acc.categoryId;
              return (
                <div
                  key={acc.id}
                  className="bg-white border border-slate-200/90 rounded-2xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={acc.image || '/assets/aistudio/image_8fb4d7ac.png'}
                      alt={acc.name}
                      className="w-14 h-14 rounded-xl object-cover bg-[#FAF8F5] border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold text-[#F0547A]">
                        {catLabel} · {acc.code}
                      </p>
                      <h3 className="text-sm font-extrabold text-[#000F7F] leading-snug">
                        {acc.name}
                      </h3>
                      <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">{acc.shortDesc}</p>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <div className="tabular-nums">
                      <span className="font-extrabold text-[#000F7F]">
                        {formatVnd(acc.priceVnd)}
                      </span>
                      <span className="text-slate-400"> / {acc.unitLabel}</span>
                      {acc.stockQty !== null && (
                        <span className="ml-2 text-slate-500">· Kho: {acc.stockQty}</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingAcc(JSON.parse(JSON.stringify(acc)))}
                      className="font-bold text-[#000F7F] hover:text-[#F0547A]"
                    >
                      Sửa
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUBTAB 2: INCLUDED KITS */}
      {subTab === 'included_kits' && (
        <div className="space-y-5">
          <div className="rounded-xl bg-[#FFE6EC]/50 border border-[#F0547A]/25 p-4 flex items-start gap-3 text-xs text-[#000F7F]">
            <ShieldCheck className="w-4 h-4 text-[#F0547A] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Nguyên tắc chống tính phí trùng:</strong> Các món trong bộ Standard Kit và Bento Kit luôn được tặng miễn phí theo ổ bánh (0đ). Khách chỉ trả thêm khi chọn mua bổ sung ở mục Phụ kiện mua thêm.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2 font-extrabold text-sm text-[#000F7F]">
                <Gift className="w-4 h-4 text-[#F0547A]" />
                <span>Standard Included Kit (Bánh ổ tiêu chuẩn)</span>
              </div>
              {configDraft.standardIncludedKit.map((item, idx) => (
                <div key={item.id} className="grid grid-cols-12 gap-2 text-xs">
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) => {
                      const next = [...configDraft.standardIncludedKit];
                      next[idx] = { ...item, title: e.target.value };
                      setConfigDraft({ ...configDraft, standardIncludedKit: next });
                    }}
                    className="col-span-5 rounded-lg border border-slate-200 px-2.5 py-1.5 font-bold"
                  />
                  <input
                    type="text"
                    value={item.subtitle}
                    onChange={(e) => {
                      const next = [...configDraft.standardIncludedKit];
                      next[idx] = { ...item, subtitle: e.target.value };
                      setConfigDraft({ ...configDraft, standardIncludedKit: next });
                    }}
                    className="col-span-7 rounded-lg border border-slate-200 px-2.5 py-1.5"
                  />
                </div>
              ))}
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2 font-extrabold text-sm text-[#000F7F]">
                <Gift className="w-4 h-4 text-[#000F7F]" />
                <span>Bento Included Kit (Bánh Bento Mini)</span>
              </div>
              {configDraft.bentoIncludedKit.map((item, idx) => (
                <div key={item.id} className="grid grid-cols-12 gap-2 text-xs">
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) => {
                      const next = [...configDraft.bentoIncludedKit];
                      next[idx] = { ...item, title: e.target.value };
                      setConfigDraft({ ...configDraft, bentoIncludedKit: next });
                    }}
                    className="col-span-5 rounded-lg border border-slate-200 px-2.5 py-1.5 font-bold"
                  />
                  <input
                    type="text"
                    value={item.subtitle}
                    onChange={(e) => {
                      const next = [...configDraft.bentoIncludedKit];
                      next[idx] = { ...item, subtitle: e.target.value };
                      setConfigDraft({ ...configDraft, bentoIncludedKit: next });
                    }}
                    className="col-span-7 rounded-lg border border-slate-200 px-2.5 py-1.5"
                  />
                </div>
              ))}

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3 text-xs">
                <span className="font-bold text-slate-700">Đơn giá nến số mua thêm (VNĐ/số):</span>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={configDraft.numberCandlePriceVnd}
                  onChange={(e) =>
                    setConfigDraft({
                      ...configDraft,
                      numberCandlePriceVnd: Math.max(0, Number(e.target.value)),
                    })
                  }
                  className="w-32 rounded-lg border border-slate-200 px-3 py-1.5 font-mono font-bold tabular-nums text-right"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={handleSavePricingConfig}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#000F7F] text-white text-xs font-bold hover:bg-[#F0547A]"
            >
              <Save className="w-4 h-4" />
              <span>Lưu cấu hình bộ phụ kiện tặng kèm</span>
            </button>
          </div>
        </div>
      )}

      {/* SUBTAB 3: FLAVORS, DECOR SURCHARGES & BASE PRICE MATRIX */}
      {subTab === 'pricing_rules' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Flavors Catalog */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-3 text-xs">
              <h2 className="text-sm font-extrabold text-[#000F7F]">
                Danh mục hương vị chuẩn (Flavor Catalog)
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {configDraft.flavorCatalog.map((fl) => (
                  <button
                    key={fl}
                    type="button"
                    onClick={() =>
                      setConfigDraft({
                        ...configDraft,
                        flavorCatalog: configDraft.flavorCatalog.filter((x) => x !== fl),
                      })
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-[#FAF8F5] border border-slate-200 font-semibold text-slate-700 hover:border-red-300"
                  >
                    {fl} ×
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newFlavor}
                  onChange={(e) => setNewFlavor(e.target.value)}
                  placeholder="Thêm hương vị mới..."
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newFlavor.trim()) return;
                    setConfigDraft({
                      ...configDraft,
                      flavorCatalog: Array.from(
                        new Set([...configDraft.flavorCatalog, newFlavor.trim()])
                      ),
                    });
                    setNewFlavor('');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#FFE6EC] text-[#000F7F] font-bold"
                >
                  Thêm
                </button>
              </div>
            </div>

            {/* Consultation Rules */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-3 text-xs">
              <h2 className="text-sm font-extrabold text-[#000F7F]">
                Quy tắc chuyển trạng thái "Cần tư vấn báo giá"
              </h2>
              <ul className="space-y-1.5 text-slate-600 list-disc pl-4 leading-relaxed">
                {configDraft.consultationRules.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Authoritative Base Price Matrix Reference */}
          <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-extrabold text-[#000F7F]">
                  Bảng giá nền Pricing Engine (BASE_PRICE_MATRIX)
                </h2>
                <p className="text-xs text-slate-500">
                  Được bảo toàn theo logic tính giá hiện tại (PricingAdapter) — không bị ghi đè bởi Content Editor.
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={handleSavePricingConfig}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#000F7F] text-white text-xs font-bold hover:bg-[#F0547A]"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Lưu cấu hình</span>
              </button>
            </div>
            <div className="overflow-x-auto max-h-80">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAF8F5] border-b border-slate-100 text-[11px] font-bold text-slate-500">
                    <th className="px-4 py-2.5">Dòng bánh</th>
                    <th className="px-4 py-2.5">Dạng / Biến thể</th>
                    <th className="px-4 py-2.5">Kích thước</th>
                    <th className="px-4 py-2.5 text-right">Giá nền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {Object.values(BASE_PRICE_MATRIX)
                    .flatMap((entry) =>
                      Object.entries(entry.sizes).map(([sizeKey, priceVnd]) => ({
                        categoryId: entry.categoryId,
                        variant: `${entry.variant} (${entry.heightLabel})`,
                        size: sizeKey,
                        priceVnd,
                      }))
                    )
                    .slice(0, 40)
                    .map((row, i) => (
                      <tr key={`${row.categoryId}-${row.variant}-${row.size}-${i}`}>
                        <td className="px-4 py-2 font-bold text-[#000F7F]">{row.categoryId}</td>
                        <td className="px-4 py-2 text-slate-700">{row.variant}</td>
                        <td className="px-4 py-2 text-slate-600">{row.size}</td>
                        <td className="px-4 py-2 text-right font-bold text-slate-800">
                          {formatVnd(row.priceVnd)}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Accessory Editor Modal */}
      {editingAcc && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
          onClick={() => setEditingAcc(null)}
        >
          <div
            className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#000F7F]">
                {editingAcc.name || 'Thêm phụ kiện mới'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingAcc(null)}
                className="p-1 text-slate-500 hover:text-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nhóm phụ kiện</label>
                  <select
                    value={editingAcc.categoryId}
                    onChange={(e) =>
                      setEditingAcc({
                        ...editingAcc,
                        categoryId: e.target.value as AccessoryCategoryId,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 bg-white"
                  >
                    {ACCESSORY_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Mã phụ kiện</label>
                  <input
                    type="text"
                    value={editingAcc.code}
                    onChange={(e) => setEditingAcc({ ...editingAcc, code: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Tên phụ kiện *</label>
                <input
                  type="text"
                  value={editingAcc.name}
                  onChange={(e) => setEditingAcc({ ...editingAcc, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Mô tả ngắn</label>
                <input
                  type="text"
                  value={editingAcc.shortDesc}
                  onChange={(e) => setEditingAcc({ ...editingAcc, shortDesc: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Giá bán (VNĐ)</label>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={editingAcc.priceVnd}
                    onChange={(e) =>
                      setEditingAcc({ ...editingAcc, priceVnd: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Đơn vị</label>
                  <input
                    type="text"
                    value={editingAcc.unitLabel}
                    onChange={(e) => setEditingAcc({ ...editingAcc, unitLabel: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tồn kho</label>
                  <input
                    type="number"
                    min={0}
                    value={editingAcc.stockQty ?? 0}
                    onChange={(e) =>
                      setEditingAcc({ ...editingAcc, stockQty: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono tabular-nums"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FFE6EC] text-[#000F7F] font-bold cursor-pointer">
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>Tải ảnh phụ kiện</span>
                  <input type="file" accept="image/*" onChange={handleUploadAccImage} className="hidden" />
                </label>

                <label className="flex items-center gap-2 font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={editingAcc.active}
                    onChange={(e) => setEditingAcc({ ...editingAcc, active: e.target.checked })}
                  />
                  <span>Đang mở bán</span>
                </label>
              </div>
            </div>

            <div className="px-5 py-4 bg-[#FAF8F5] border-t border-slate-200 flex items-center justify-between">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleDeleteAccessory(editingAcc)}
                className="inline-flex items-center gap-1 text-xs font-bold text-red-600 hover:underline"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveAccessory}
                className="px-5 py-2.5 rounded-xl bg-[#000F7F] text-white text-xs font-bold hover:bg-[#F0547A]"
              >
                {saving ? 'Đang lưu...' : 'Lưu phụ kiện'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
