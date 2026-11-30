import React, { useState } from 'react';
import { Plus, Save, Tag, Trash2 } from 'lucide-react';
import { StaffAccount, TagConfigDocument, TagGroupKey } from '../../types/admin';
import { CATEGORIES } from '../../data/catalog';
import { saveTagConfig } from '../../services/firestoreSync';

interface AdminTagsViewProps {
  staff: StaffAccount;
  tagConfig: TagConfigDocument;
  onToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

export function AdminTagsView({ staff, tagConfig, onToast }: AdminTagsViewProps) {
  const [draft, setDraft] = useState<TagConfigDocument>(() =>
    JSON.parse(JSON.stringify(tagConfig))
  );
  const [newOptionByGroup, setNewOptionByGroup] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const handleAddOption = (groupKey: TagGroupKey) => {
    const label = (newOptionByGroup[groupKey] || '').trim();
    if (!label) return;
    setDraft((prev) => ({
      ...prev,
      groups: prev.groups.map((g) => {
        if (g.key !== groupKey) return g;
        if (g.options.some((o) => o.label.toLowerCase() === label.toLowerCase())) return g;
        return {
          ...g,
          options: [...g.options, { value: label, label, active: true }],
        };
      }),
    }));
    setNewOptionByGroup((prev) => ({ ...prev, [groupKey]: '' }));
  };

  const handleToggleOption = (groupKey: TagGroupKey, value: string) => {
    setDraft((prev) => ({
      ...prev,
      groups: prev.groups.map((g) =>
        g.key === groupKey
          ? {
              ...g,
              options: g.options.map((o) =>
                o.value === value ? { ...o, active: !o.active } : o
              ),
            }
          : g
      ),
    }));
  };

  const handleRemoveOption = (groupKey: TagGroupKey, value: string) => {
    setDraft((prev) => ({
      ...prev,
      groups: prev.groups.map((g) =>
        g.key === groupKey
          ? { ...g, options: g.options.filter((o) => o.value !== value) }
          : g
      ),
    }));
  };

  const handleToggleRequired = (categoryKey: string, groupKey: TagGroupKey) => {
    setDraft((prev) => {
      const current = prev.requiredByCategory[categoryKey] || prev.requiredByCategory.DEFAULT || [];
      const exists = current.includes(groupKey);
      const nextList = exists ? current.filter((k) => k !== groupKey) : [...current, groupKey];
      return {
        ...prev,
        requiredByCategory: {
          ...prev.requiredByCategory,
          [categoryKey]: nextList,
        },
      };
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveTagConfig(staff, draft);
      onToast('Đã lưu cấu hình Product Tags & quy tắc bắt buộc.', 'success');
    } catch {
      onToast('Không thể lưu cấu hình tag. Kiểm tra quyền Central Admin.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const trackedCategories = [
    { id: 'DEFAULT', name: 'Mặc định chung (tất cả dòng bánh)' },
    ...CATEGORIES.slice(0, 8).map((c) => ({ id: c.id, name: c.name })),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#000F7F] tracking-tight">
            Product Tags & Bộ lọc thông minh
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Quản lý 7 nhóm thuộc tính chuẩn hoá dùng chung cho Quick Picks, Có sẵn hôm nay và Find My Cake.
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#000F7F] text-white text-xs font-bold hover:bg-[#F0547A] disabled:opacity-50 transition-colors"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Đang lưu...' : 'Lưu cấu hình Tags'}</span>
        </button>
      </div>

      {/* 7 Structured Tag Groups */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {draft.groups.map((group) => (
          <div
            key={group.key}
            className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-3.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-extrabold text-[#000F7F] flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#F0547A]" />
                  <span>{group.label}</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">{group.description}</p>
              </div>
              <span className="text-[11px] font-semibold text-slate-400 shrink-0">
                {group.multiSelect ? 'Chọn nhiều' : 'Chọn một'}
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {group.options.map((opt) => (
                <div
                  key={opt.value}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${
                    opt.active
                      ? 'bg-[#FAF8F5] border-slate-200 text-slate-800'
                      : 'bg-slate-50 border-slate-200/70 text-slate-400 line-through'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleToggleOption(group.key, opt.value)}
                    title="Bật/tắt tag"
                  >
                    {opt.label}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveOption(group.key, opt.value)}
                    className="text-slate-400 hover:text-red-600"
                    title="Xóa tag"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-1">
              <input
                type="text"
                value={newOptionByGroup[group.key] || ''}
                onChange={(e) =>
                  setNewOptionByGroup((prev) => ({ ...prev, [group.key]: e.target.value }))
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddOption(group.key);
                  }
                }}
                placeholder={`Thêm giá trị cho ${group.label}...`}
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:border-[#000F7F]"
              />
              <button
                type="button"
                onClick={() => handleAddOption(group.key)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#FFE6EC] text-[#000F7F] text-xs font-bold hover:bg-[#F0547A] hover:text-white transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Required Tag Matrix per Category */}
      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-sm font-extrabold text-[#000F7F]">
            Quy tắc Tag bắt buộc trước khi Xuất bản sản phẩm
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Sản phẩm lưu nháp có thể bỏ trống, nhưng khi bấm Xuất bản hệ thống sẽ kiểm tra các nhóm đã tích bên dưới.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF8F5] border-b border-slate-100 text-[11px] font-bold text-slate-500">
                <th className="px-4 py-3">Dòng bánh</th>
                {draft.groups.map((g) => (
                  <th key={g.key} className="px-3 py-3 text-center">
                    {g.label.split(' (')[0]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {trackedCategories.map((cat) => {
                const reqList =
                  draft.requiredByCategory[cat.id] || draft.requiredByCategory.DEFAULT || [];
                return (
                  <tr key={cat.id}>
                    <td className="px-4 py-3 font-bold text-slate-700">{cat.name}</td>
                    {draft.groups.map((g) => (
                      <td key={g.key} className="px-3 py-3 text-center">
                        <input
                          type="checkbox"
                          checked={reqList.includes(g.key)}
                          onChange={() => handleToggleRequired(cat.id, g.key)}
                          className="accent-[#000F7F] w-4 h-4 cursor-pointer"
                        />
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Auto-derived Price Range Brackets */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-3">
        <h2 className="text-sm font-extrabold text-[#000F7F]">
          Khoảng giá tự động suy ra từ bảng giá sản phẩm (Price Range)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {draft.priceRanges.map((pr, idx) => (
            <div key={pr.id} className="rounded-xl border border-slate-200 p-3 space-y-2">
              <input
                type="text"
                value={pr.label}
                onChange={(e) => {
                  const next = [...draft.priceRanges];
                  next[idx] = { ...pr, label: e.target.value };
                  setDraft({ ...draft, priceRanges: next });
                }}
                className="w-full font-bold text-[#000F7F] border-b border-slate-200 pb-1 focus:outline-none"
              />
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 tabular-nums">
                <span>Từ {pr.minVnd.toLocaleString('vi-VN')}đ</span>
                <span>→</span>
                <span>{pr.maxVnd ? `${pr.maxVnd.toLocaleString('vi-VN')}đ` : 'Không giới hạn'}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
