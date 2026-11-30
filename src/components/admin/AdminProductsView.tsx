import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  ImagePlus,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  MediaAssetRecord,
  ProductMasterRecord,
  ProductStatus,
  StaffAccount,
  TagConfigDocument,
} from '../../types/admin';
import { CATEGORIES } from '../../data/catalog';
import { CategoryId } from '../../types/cake';
import {
  deleteProductMaster,
  optimizeImageToDataUrl,
  saveMediaAsset,
  saveProductMaster,
  slugifyId,
  validateProductForPublish,
} from '../../services/firestoreSync';
import { formatVnd, getProductStartingQuote } from '../../services/pricingAdapter';
import {
  CakeCrushImageStudioModal,
  StudioConfirmedResult,
} from './CakeCrushImageStudioModal';

interface AdminProductsViewProps {
  staff: StaffAccount;
  products: ProductMasterRecord[];
  tagConfig: TagConfigDocument;
  mediaAssets: MediaAssetRecord[];
  onToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

const STATUS_LABEL: Record<ProductStatus, { label: string; cls: string }> = {
  published: { label: 'Đang hiển thị', cls: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  draft: { label: 'Bản nháp', cls: 'text-amber-700 bg-amber-50 border-amber-200' },
  hidden: { label: 'Đang ẩn', cls: 'text-slate-600 bg-slate-100 border-slate-200' },
};

function createBlankProduct(index: number): ProductMasterRecord {
  const slug = `mau-banh-moi-${Date.now().toString().slice(-4)}`;
  return {
    id: `prod-${slug}`,
    code: `CC-${String(index + 1).padStart(3, '0')}`,
    slug,
    categoryId: 'FRESH_CREAM',
    name: '',
    shortDescription: '',
    description: '',
    photos: [],
    featured: false,
    status: 'draft',
    defaultVariantId: 'standard_round',
    variants: [
      {
        id: 'standard_round',
        label: 'Ổ tròn tiêu chuẩn',
        format: 'whole_cake',
        shape: 'ROUND',
        fixedSizes: [
          { size: '14', label: 'Size 14cm', priceVnd: 220000, servings: '2–4 người' },
          { size: '16', label: 'Size 16cm', priceVnd: 280000, servings: '4–6 người' },
          { size: '18', label: 'Size 18cm', priceVnd: 350000, servings: '6–8 người' },
        ],
      },
    ],
    flavors: ['Vani sữa tươi'],
    decorPolicy: 'full_custom',
    leadTimeNote: 'Đặt trước tối thiểu 4–6 giờ',
    restrictionNotes: [],
    allowExtraJam: true,
    allowWriting: true,
    allowColorChoice: true,
    isDemoPhoto: false,
    tags: {
      flavors: [],
      sweetness: undefined,
      textures: [],
      format: undefined,
      servingRange: undefined,
      occasions: [],
      tasteProfiles: [],
    },
    readyCakeMeta: {
      enabledForReadyCakes: false,
    },
  };
}

export function AdminProductsView({
  staff,
  products,
  tagConfig,
  mediaAssets,
  onToast,
}: AdminProductsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [onlyMissingTags, setOnlyMissingTags] = useState(false);

  const [editing, setEditing] = useState<ProductMasterRecord | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [previewProduct, setPreviewProduct] = useState<ProductMasterRecord | null>(null);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [flavorInput, setFlavorInput] = useState('');
  const [studioOpen, setStudioOpen] = useState(false);
  const [studioFile, setStudioFile] = useState<File | null>(null);
  const [studioInitialUrl, setStudioInitialUrl] = useState<string | null>(null);
  const [studioReplaceIdx, setStudioReplaceIdx] = useState<number | null>(null);
  const [isDragOverPhotos, setIsDragOverPhotos] = useState(false);

  const catNameMap = useMemo(() => new Map(CATEGORIES.map((c) => [c.id, c.name])), []);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products
      .filter((p) => {
        if (categoryFilter !== 'all' && p.categoryId !== categoryFilter) return false;
        if (statusFilter !== 'all' && p.status !== statusFilter) return false;
        if (onlyMissingTags && validateProductForPublish(p, tagConfig).length === 0) return false;
        if (q) {
          const hay = `${p.name} ${p.code} ${p.slug} ${p.shortDescription}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (a.code || a.id).localeCompare(b.code || b.id));
  }, [products, categoryFilter, statusFilter, onlyMissingTags, searchQuery, tagConfig]);

  const handleOpenEdit = (prod: ProductMasterRecord) => {
    setEditing(JSON.parse(JSON.stringify(prod)) as ProductMasterRecord);
    setValidationErrors([]);
  };

  const handleCreateNew = () => {
    setEditing(createBlankProduct(products.length));
    setValidationErrors([]);
  };

  const handleOpenStudioForNew = (file?: File | null) => {
    setStudioFile(file || null);
    setStudioInitialUrl(null);
    setStudioReplaceIdx(null);
    setStudioOpen(true);
  };

  const handleOpenStudioForExisting = (url: string, idx: number) => {
    setStudioFile(null);
    setStudioInitialUrl(url);
    setStudioReplaceIdx(idx);
    setStudioOpen(true);
  };

  const handleStudioConfirm = async (result: StudioConfirmedResult) => {
    if (!editing) return;
    try {
      const assetId = `media-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      await saveMediaAsset(staff, {
        id: assetId,
        name: result.fileName || `${editing.slug || 'product'}-studio.png`,
        url: result.dataUrl,
        folder: 'products',
        width: result.width,
        height: result.height,
        sizeBytes: result.sizeBytes,
        uploadedByUid: staff.uid,
        createdAt: new Date().toISOString(),
      });
      setEditing((prev) => {
        if (!prev) return null;
        if (studioReplaceIdx !== null && prev.photos[studioReplaceIdx] !== undefined) {
          const nextPhotos = [...prev.photos];
          nextPhotos[studioReplaceIdx] = result.dataUrl;
          return { ...prev, photos: nextPhotos };
        }
        return { ...prev, photos: [...prev.photos, result.dataUrl] };
      });
      setStudioOpen(false);
      setStudioFile(null);
      setStudioInitialUrl(null);
      setStudioReplaceIdx(null);
      onToast(
        result.bgRemoved
          ? 'Đã tách nền, chuẩn hóa ảnh và lưu vào thư viện sản phẩm.'
          : 'Đã xử lý ảnh qua Image Studio và lưu vào sản phẩm.',
        'success'
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Lỗi lưu ảnh đã xử lý.', 'error');
    }
  };

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    handleOpenStudioForNew(file);
    e.target.value = '';
  };

  const handleUploadPhotoDirect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    try {
      const optimized = await optimizeImageToDataUrl(file, 900, 0.78);
      const assetId = `media-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      await saveMediaAsset(staff, {
        id: assetId,
        name: file.name,
        url: optimized.dataUrl,
        folder: 'products',
        width: optimized.width,
        height: optimized.height,
        sizeBytes: optimized.sizeBytes,
        uploadedByUid: staff.uid,
        createdAt: new Date().toISOString(),
      });
      setEditing((prev) => (prev ? { ...prev, photos: [...prev.photos, optimized.dataUrl] } : null));
      onToast('Đã tối ưu và tải ảnh gốc lên sản phẩm.', 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Lỗi tải ảnh.', 'error');
    }
    e.target.value = '';
  };

  const handleToggleTag = (groupKey: keyof ProductMasterRecord['tags'], value: string, multi: boolean) => {
    if (!editing) return;
    setEditing((prev) => {
      if (!prev) return null;
      const tags = { ...prev.tags };
      if (multi) {
        const arr = Array.isArray(tags[groupKey]) ? [...(tags[groupKey] as string[])] : [];
        const exists = arr.includes(value);
        (tags as Record<string, unknown>)[groupKey] = exists
          ? arr.filter((v) => v !== value)
          : [...arr, value];
      } else {
        (tags as Record<string, unknown>)[groupKey] = tags[groupKey] === value ? undefined : value;
      }
      return { ...prev, tags };
    });
  };

  const handleSave = async (targetStatus: ProductStatus) => {
    if (!editing) return;
    const normalizedSlug = editing.slug.trim() || slugifyId(editing.name);
    const candidate: ProductMasterRecord = {
      ...editing,
      slug: normalizedSlug,
      id: editing.id || `prod-${normalizedSlug}`,
      status: targetStatus,
    };

    if (targetStatus === 'published') {
      const errs = validateProductForPublish(candidate, tagConfig);
      if (errs.length > 0) {
        setValidationErrors(errs);
        onToast('Không thể xuất bản — vui lòng bổ sung đầy đủ thông tin và tag bắt buộc.', 'error');
        return;
      }
    } else if (!candidate.name.trim()) {
      setValidationErrors(['Cần nhập tối thiểu Tên sản phẩm để lưu nháp.']);
      return;
    }

    setSaving(true);
    try {
      await saveProductMaster(staff, candidate);
      setValidationErrors([]);
      setEditing(null);
      onToast(
        targetStatus === 'published'
          ? `Đã xuất bản "${candidate.name}" lên website khách hàng.`
          : `Đã lưu "${candidate.name}" ở trạng thái ${STATUS_LABEL[targetStatus].label}.`,
        'success'
      );
    } catch {
      onToast('Không thể lưu sản phẩm. Vui lòng kiểm tra quyền Central Admin.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (prod: ProductMasterRecord) => {
    setSaving(true);
    try {
      await deleteProductMaster(staff, prod);
      setEditing(null);
      onToast(`Đã xóa sản phẩm "${prod.name}".`, 'info');
    } catch {
      onToast('Không thể xóa sản phẩm.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#000F7F] tracking-tight">
            Quản lý sản phẩm (Product Master)
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Nguồn dữ liệu duy nhất cho /banh, /banh-san, /bo-suu-tap và trang chi tiết. Lưu nháp tự do, xuất bản kiểm tra đủ tag bắt buộc.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCreateNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#000F7F] text-white text-xs font-bold hover:bg-[#F0547A] transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm sản phẩm mới</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm mã sản phẩm, tên bánh, slug..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#000F7F]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white"
          >
            <option value="all">Tất cả dòng bánh</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="published">Đang hiển thị</option>
            <option value="draft">Bản nháp</option>
            <option value="hidden">Đang ẩn</option>
          </select>

          <button
            type="button"
            onClick={() => setOnlyMissingTags((prev) => !prev)}
            className={`px-3 py-2 rounded-xl border text-xs font-bold transition-colors ${
              onlyMissingTags
                ? 'bg-amber-50 border-amber-300 text-amber-800'
                : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
            }`}
          >
            Thiếu tag/thông tin
          </button>
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-[#FAF8F5] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Sản phẩm</th>
                <th className="px-4 py-3">Dòng bánh</th>
                <th className="px-4 py-3 text-right">Giá từ (Pricing Engine)</th>
                <th className="px-4 py-3">Kiểm tra tag</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProducts.map((prod) => {
                const missing = validateProductForPublish(prod, tagConfig);
                const startQuote = getProductStartingQuote(prod);
                const stMeta = STATUS_LABEL[prod.status];
                return (
                  <tr key={prod.id} className="hover:bg-[#FAF8F5]/70">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={prod.photos[0] || '/assets/aistudio/image_d2b4ca1b.png'}
                          alt={prod.name}
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-xl object-contain p-1 bg-[#FFE6EC]/50 border border-slate-200/70 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-[#000F7F] leading-snug">{prod.name}</p>
                          <p className="font-mono text-[11px] text-slate-400 mt-0.5">
                            {prod.code} · /{prod.slug}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 text-xs font-semibold text-slate-700">
                      {catNameMap.get(prod.categoryId) || prod.categoryId}
                    </td>

                    <td className="px-4 py-3.5 text-right text-xs font-bold text-[#000F7F] tabular-nums whitespace-nowrap">
                      {startQuote.fromPriceVnd
                        ? `Từ ${formatVnd(startQuote.fromPriceVnd)}`
                        : 'Cần tư vấn'}
                    </td>

                    <td className="px-4 py-3.5 text-xs">
                      {missing.length === 0 ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Đủ chuẩn
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Thiếu {missing.length} mục
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-lg border text-xs font-bold ${stMeta.cls}`}
                      >
                        {stMeta.label}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewProduct(prod)}
                          className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:border-[#000F7F] hover:text-[#000F7F]"
                          title="Xem trước giao diện khách"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(prod)}
                          className="px-3 py-1.5 rounded-lg bg-[#000F7F] text-white text-xs font-bold hover:bg-[#F0547A] transition-colors"
                        >
                          Chỉnh sửa
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product Editor Slide-Over */}
      {editing && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex justify-end"
          onClick={() => setEditing(null)}
        >
          <div
            className="w-full max-w-3xl bg-white h-full overflow-y-auto shadow-2xl border-l border-slate-200 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-[#000F7F]">
                  {editing.name || 'Sản phẩm mới'}
                </h2>
                <p className="text-xs text-slate-500">
                  Mã {editing.code} · Trạng thái hiện tại: {STATUS_LABEL[editing.status].label}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewProduct(editing)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-bold text-[#000F7F] hover:border-[#000F7F]"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Xem trước</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6 flex-1 text-xs">
              {validationErrors.length > 0 && (
                <div className="rounded-xl bg-red-50 border border-red-200 p-4 space-y-1 text-red-800">
                  <p className="font-bold">Chưa đủ điều kiện Xuất bản:</p>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {validationErrors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Basic Information */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tên sản phẩm *</label>
                  <input
                    type="text"
                    value={editing.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditing((prev) =>
                        prev
                          ? {
                              ...prev,
                              name: val,
                              slug: prev.slug.startsWith('mau-banh-moi') ? slugifyId(val) : prev.slug,
                            }
                          : null
                      );
                    }}
                    placeholder="VD: Bánh Kem Sữa Tươi Dâu Tây"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#000F7F]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Mã sản phẩm & Slug *</label>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={editing.code}
                      onChange={(e) => setEditing({ ...editing, code: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 font-mono text-xs"
                    />
                    <input
                      type="text"
                      value={editing.slug}
                      onChange={(e) => setEditing({ ...editing, slug: slugifyId(e.target.value) })}
                      className="col-span-2 rounded-xl border border-slate-200 px-3 py-2.5 font-mono text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Dòng bánh (Category) *</label>
                  <select
                    value={editing.categoryId}
                    onChange={(e) =>
                      setEditing({ ...editing, categoryId: e.target.value as CategoryId })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold bg-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Chính sách trang trí</label>
                  <select
                    value={editing.decorPolicy}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        decorPolicy: e.target.value as ProductMasterRecord['decorPolicy'],
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold bg-white"
                  >
                    <option value="full_custom">Tùy chỉnh đầy đủ (full_custom)</option>
                    <option value="tier_only">Chỉ chọn cấp độ trang trí (tier_only)</option>
                    <option value="limited_soft_cream">Kem mềm trang trí nhẹ (limited_soft_cream)</option>
                    <option value="fixed_decor">Mẫu cố định (fixed_decor)</option>
                    <option value="variant_locked">Khóa theo biến thể (variant_locked)</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Mô tả ngắn *</label>
                  <input
                    type="text"
                    value={editing.shortDescription}
                    onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Mô tả chi tiết</label>
                  <textarea
                    rows={3}
                    value={editing.description}
                    onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              {/* Photos & Cake Crush Image Studio */}
              <div className="space-y-3 border-t border-slate-100 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label className="font-bold text-[#000F7F]">Ảnh bìa & Thư viện ảnh *</label>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Ảnh đầu tiên là ảnh đại diện chuẩn trên /banh và /bo-suu-tap. Tách nền giữ nguyên bánh thật qua Image Studio.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setMediaPickerOpen((v) => !v)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-[#000F7F] hover:border-[#000F7F]"
                    >
                      Chọn từ Media Library
                    </button>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 font-bold cursor-pointer hover:border-[#000F7F]">
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>Tải nhanh</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleUploadPhotoDirect}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => handleOpenStudioForNew(null)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#000F7F] text-white font-bold hover:bg-[#F0547A] transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Mở Image Studio</span>
                    </button>
                  </div>
                </div>

                {/* Drag & Drop Dropzone */}
                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragOverPhotos(true);
                  }}
                  onDragLeave={() => setIsDragOverPhotos(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragOverPhotos(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file && file.type.startsWith('image/')) {
                      handleOpenStudioForNew(file);
                    }
                  }}
                  className={`flex items-center justify-center gap-3 rounded-xl border-2 border-dashed px-4 py-4 cursor-pointer transition-colors ${
                    isDragOverPhotos
                      ? 'border-[#F0547A] bg-[#FFE6EC]/50'
                      : 'border-slate-200 bg-[#FAF8F5] hover:border-[#000F7F]/40'
                  }`}
                >
                  <Upload className="w-4 h-4 text-[#000F7F] shrink-0" />
                  <span className="text-xs font-semibold text-slate-600">
                    Kéo thả ảnh bánh vào đây hoặc{' '}
                    <span className="text-[#000F7F] font-bold underline">chọn tệp từ máy</span> để tách nền & đổi nền thương hiệu
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadPhoto}
                    className="hidden"
                  />
                </label>

                {mediaPickerOpen && (
                  <div className="rounded-xl border border-slate-200 bg-[#FAF8F5] p-3 grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-56 overflow-y-auto">
                    {mediaAssets.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setEditing({ ...editing, photos: [...editing.photos, m.url] });
                          setMediaPickerOpen(false);
                        }}
                        className="aspect-square rounded-lg border border-slate-200 bg-white overflow-hidden hover:border-[#F0547A]"
                        title={m.name}
                      >
                        <img src={m.url} alt={m.name} className="w-full h-full object-contain p-1" />
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-3">
                  {editing.photos.map((url, idx) => (
                    <div
                      key={`${url.slice(0, 24)}-${idx}`}
                      className="group relative w-28 rounded-xl border border-slate-200 bg-[#FAF8F5] p-1.5 space-y-1.5"
                    >
                      <div className="relative w-full aspect-square rounded-lg bg-white overflow-hidden flex items-center justify-center">
                        <img src={url} alt="" className="w-full h-full object-contain p-1" />
                        {idx === 0 && (
                          <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-[#000F7F] text-white text-[9px] font-bold">
                            Ảnh bìa
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenStudioForExisting(url, idx)}
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1 rounded-md bg-[#FFE6EC] text-[#000F7F] text-[10px] font-bold hover:bg-[#F0547A] hover:text-white transition-colors"
                          title="Mở trong Cake Crush Image Studio"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>Studio</span>
                        </button>
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...editing.photos];
                              const [picked] = next.splice(idx, 1);
                              next.unshift(picked);
                              setEditing({ ...editing, photos: next });
                            }}
                            className="px-1.5 py-1 rounded-md border border-slate-200 bg-white text-[10px] font-bold text-slate-600 hover:text-[#000F7F]"
                            title="Đặt làm ảnh bìa"
                          >
                            Bìa
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setEditing({
                            ...editing,
                            photos: editing.photos.filter((_, i) => i !== idx),
                          })
                        }
                        className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center shadow"
                        title="Xóa ảnh khỏi sản phẩm"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  {editing.photos.length === 0 && (
                    <p className="text-slate-400">Chưa có ảnh sản phẩm.</p>
                  )}
                </div>
              </div>

              {/* Variants & Base Pricing */}
              <div className="space-y-3 border-t border-slate-100 pt-5">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-[#000F7F]">
                    Biến thể, Size & Giá nền (Đồng bộ Pricing Engine)
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const nextVar = {
                        id: `var-${Date.now().toString().slice(-4)}`,
                        label: 'Biến thể mới',
                        format: 'whole_cake' as const,
                        fixedSizes: [
                          { size: '16', label: 'Size 16cm', priceVnd: 280000, servings: '4–6 người' },
                        ],
                      };
                      setEditing({ ...editing, variants: [...editing.variants, nextVar] });
                    }}
                    className="text-xs font-bold text-[#F0547A] hover:underline"
                  >
                    + Thêm biến thể
                  </button>
                </div>

                {editing.variants.map((v, vIdx) => (
                  <div key={v.id} className="rounded-xl border border-slate-200 p-3.5 space-y-2.5">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={v.label}
                        onChange={(e) => {
                          const next = [...editing.variants];
                          next[vIdx] = { ...v, label: e.target.value };
                          setEditing({ ...editing, variants: next });
                        }}
                        className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 font-bold text-slate-800"
                      />
                      {v.matrixVariant && (
                        <span className="font-mono text-[10px] text-[#000F7F] bg-[#FFE6EC] px-2 py-1 rounded">
                          Matrix: {v.matrixVariant}
                        </span>
                      )}
                      {editing.variants.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setEditing({
                              ...editing,
                              variants: editing.variants.filter((_, i) => i !== vIdx),
                            })
                          }
                          className="p-1.5 text-red-500 hover:bg-red-50 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {v.fixedSizes && (
                      <div className="space-y-1.5">
                        {v.fixedSizes.map((sz, sIdx) => (
                          <div key={`${sz.size}-${sIdx}`} className="grid grid-cols-12 gap-2 items-center">
                            <input
                              type="text"
                              value={sz.label}
                              onChange={(e) => {
                                const next = [...editing.variants];
                                const sizes = [...(v.fixedSizes || [])];
                                sizes[sIdx] = { ...sz, label: e.target.value };
                                next[vIdx] = { ...v, fixedSizes: sizes };
                                setEditing({ ...editing, variants: next });
                              }}
                              className="col-span-4 rounded-lg border border-slate-200 px-2.5 py-1.5"
                            />
                            <input
                              type="number"
                              min={0}
                              step={5000}
                              value={sz.priceVnd ?? 0}
                              onChange={(e) => {
                                const next = [...editing.variants];
                                const sizes = [...(v.fixedSizes || [])];
                                sizes[sIdx] = { ...sz, priceVnd: Math.max(0, Number(e.target.value)) };
                                next[vIdx] = { ...v, fixedSizes: sizes };
                                setEditing({ ...editing, variants: next });
                              }}
                              className="col-span-4 rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono font-bold tabular-nums"
                            />
                            <input
                              type="text"
                              value={sz.servings}
                              onChange={(e) => {
                                const next = [...editing.variants];
                                const sizes = [...(v.fixedSizes || [])];
                                sizes[sIdx] = { ...sz, servings: e.target.value };
                                next[vIdx] = { ...v, fixedSizes: sizes };
                                setEditing({ ...editing, variants: next });
                              }}
                              className="col-span-4 rounded-lg border border-slate-200 px-2.5 py-1.5"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Flavors & Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-100 pt-5">
                <div className="space-y-2">
                  <label className="block font-bold text-[#000F7F]">Hương vị cho phép chọn</label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={flavorInput}
                      onChange={(e) => setFlavorInput(e.target.value)}
                      placeholder="Thêm hương vị..."
                      className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!flavorInput.trim()) return;
                        setEditing({
                          ...editing,
                          flavors: Array.from(new Set([...(editing.flavors || []), flavorInput.trim()])),
                        });
                        setFlavorInput('');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#000F7F] text-white font-bold"
                    >
                      Thêm
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(editing.flavors || []).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() =>
                          setEditing({
                            ...editing,
                            flavors: (editing.flavors || []).filter((x) => x !== f),
                          })
                        }
                        className="px-2 py-1 rounded bg-[#FAF8F5] border border-slate-200 text-slate-700 hover:border-red-300"
                      >
                        {f} ×
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block font-bold text-[#000F7F]">Tùy chọn cho phép & Bánh sẵn</label>
                  <div className="space-y-1.5">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(editing.allowWriting)}
                        onChange={(e) => setEditing({ ...editing, allowWriting: e.target.checked })}
                      />
                      <span>Cho phép viết chữ trên bánh</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(editing.allowColorChoice)}
                        onChange={(e) =>
                          setEditing({ ...editing, allowColorChoice: e.target.checked })
                        }
                      />
                      <span>Cho phép chọn tông màu kem</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(editing.allowExtraJam)}
                        onChange={(e) =>
                          setEditing({ ...editing, allowExtraJam: e.target.checked })
                        }
                      />
                      <span>Cho phép thêm nhân mứt</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer font-bold text-[#000F7F]">
                      <input
                        type="checkbox"
                        checked={Boolean(editing.readyCakeMeta?.enabledForReadyCakes)}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            readyCakeMeta: {
                              ...editing.readyCakeMeta,
                              enabledForReadyCakes: e.target.checked,
                            },
                          })
                        }
                      />
                      <span>Bật kinh doanh trong mục Có sẵn hôm nay</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Structured Product Tags (Shared across Smart Filters & Find My Cake) */}
              <div className="space-y-4 border-t border-slate-100 pt-5">
                <div>
                  <h3 className="text-sm font-extrabold text-[#000F7F]">
                    Product Tags (Bộ lọc thông minh & Find My Cake)
                  </h3>
                  <p className="text-slate-500 mt-0.5">
                    Khai báo tường minh theo công thức bếp — không tự suy đoán từ tên hay ảnh bánh.
                  </p>
                </div>

                {tagConfig.groups.map((group) => {
                  const requiredKeys =
                    tagConfig.requiredByCategory[editing.categoryId] ||
                    tagConfig.requiredByCategory.DEFAULT ||
                    [];
                  const isRequired = requiredKeys.includes(group.key);
                  const currentVal = editing.tags?.[group.key];

                  return (
                    <div key={group.key} className="space-y-1.5">
                      <p className="font-bold text-slate-700">
                        {group.label}{' '}
                        {isRequired && <span className="text-[#F0547A]">* Bắt buộc khi xuất bản</span>}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {group.options
                          .filter((o) => o.active)
                          .map((opt) => {
                            const selected = Array.isArray(currentVal)
                              ? currentVal.includes(opt.value)
                              : currentVal === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() =>
                                  handleToggleTag(group.key, opt.value, group.multiSelect)
                                }
                                className={`px-2.5 py-1.5 rounded-lg border font-semibold transition-colors ${
                                  selected
                                    ? 'bg-[#000F7F] text-white border-[#000F7F]'
                                    : 'bg-white text-slate-600 border-slate-200 hover:border-[#F0547A]'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Sticky Footer Actions */}
            <div className="sticky bottom-0 bg-white border-t border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleDelete(editing)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-bold hover:bg-red-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa</span>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSave('draft')}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50"
                >
                  Lưu bản nháp
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSave('hidden')}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50"
                >
                  Lưu & Ẩn
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSave('published')}
                  className="px-5 py-2.5 rounded-xl bg-[#000F7F] text-white text-xs font-bold hover:bg-[#F0547A] transition-colors"
                >
                  {saving ? 'Đang lưu...' : 'Xuất bản lên Website'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Customer Preview Modal */}
      {previewProduct && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setPreviewProduct(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3 bg-[#FAF8F5] border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-bold text-[#000F7F]">
                Xem trước thẻ sản phẩm trên Website khách
              </span>
              <button
                type="button"
                onClick={() => setPreviewProduct(null)}
                className="p-1 text-slate-500 hover:text-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="aspect-[4/3] rounded-2xl bg-[#FFE6EC]/70 p-4 flex items-center justify-center">
                {previewProduct.photos[0] ? (
                  <img
                    src={previewProduct.photos[0]}
                    alt={previewProduct.name}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-xs text-slate-400">Chưa có ảnh bìa</span>
                )}
              </div>
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#F0547A]">
                  {catNameMap.get(previewProduct.categoryId) || previewProduct.categoryId}
                </p>
                <h3 className="text-xl font-extrabold text-[#000F7F]">
                  {previewProduct.name || 'Chưa đặt tên'}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {previewProduct.shortDescription || 'Chưa có mô tả ngắn.'}
                </p>
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-sm font-extrabold text-[#000F7F] tabular-nums">
                  {getProductStartingQuote(previewProduct).fromPriceVnd
                    ? `Từ ${formatVnd(getProductStartingQuote(previewProduct).fromPriceVnd!)}`
                    : 'Liên hệ tư vấn'}
                </span>
                <span className="px-4 py-2 rounded-full bg-[#000F7F] text-white text-xs font-bold">
                  Tùy chỉnh mẫu này
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cake Crush Image Studio Modal */}
      <CakeCrushImageStudioModal
        open={studioOpen}
        title="Cake Crush Image Studio · Product Master"
        subtitle="Tách nền giữ nguyên bánh thật, căn giữa và chuẩn hóa nền cho ảnh sản phẩm trên /banh và /bo-suu-tap."
        initialFile={studioFile}
        initialImageUrl={studioInitialUrl}
        defaultAspectRatio="1:1"
        defaultBgPreset="cream"
        confirmLabel={studioReplaceIdx !== null ? 'Cập nhật ảnh đã xử lý' : 'Lưu vào ảnh sản phẩm'}
        onClose={() => {
          setStudioOpen(false);
          setStudioFile(null);
          setStudioInitialUrl(null);
          setStudioReplaceIdx(null);
        }}
        onConfirm={handleStudioConfirm}
      />
    </div>
  );
}
