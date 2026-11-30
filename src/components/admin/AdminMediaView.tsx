import React, { useMemo, useState } from 'react';
import { Check, Copy, ImagePlus, Search, Sparkles, Trash2, Upload } from 'lucide-react';
import { MediaAssetRecord, StaffAccount } from '../../types/admin';
import {
  deleteMediaAsset,
  optimizeImageToDataUrl,
  saveMediaAsset,
} from '../../services/firestoreSync';
import {
  CakeCrushImageStudioModal,
  StudioConfirmedResult,
} from './CakeCrushImageStudioModal';

interface AdminMediaViewProps {
  staff: StaffAccount;
  mediaAssets: MediaAssetRecord[];
  onToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

const FOLDERS: Array<{ id: MediaAssetRecord['folder'] | 'all'; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'products', label: 'Sản phẩm' },
  { id: 'branch_inventory', label: 'Tồn kho chi nhánh' },
  { id: 'collections', label: 'Bộ sưu tập' },
  { id: 'accessories', label: 'Phụ kiện' },
  { id: 'content', label: 'Nội dung web' },
  { id: 'general', label: 'Khác' },
];

export function AdminMediaView({ staff, mediaAssets, onToast }: AdminMediaViewProps) {
  const [folderFilter, setFolderFilter] = useState<MediaAssetRecord['folder'] | 'all'>('all');
  const [uploadFolder, setUploadFolder] = useState<MediaAssetRecord['folder']>('products');
  const [searchQuery, setSearchQuery] = useState('');
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const [studioOpen, setStudioOpen] = useState(false);
  const [studioFile, setStudioFile] = useState<File | null>(null);
  const [studioInitialUrl, setStudioInitialUrl] = useState<string | null>(null);
  const [studioSourceAsset, setStudioSourceAsset] = useState<MediaAssetRecord | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mediaAssets.filter((m) => {
      if (folderFilter !== 'all' && m.folder !== folderFilter) return false;
      if (q && !m.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [mediaAssets, folderFilter, searchQuery]);

  const handleOpenStudioNew = (file?: File | null) => {
    setStudioFile(file || null);
    setStudioInitialUrl(null);
    setStudioSourceAsset(null);
    setStudioOpen(true);
  };

  const handleOpenStudioForAsset = (asset: MediaAssetRecord) => {
    setStudioFile(null);
    setStudioInitialUrl(asset.url);
    setStudioSourceAsset(asset);
    setStudioOpen(true);
  };

  const handleStudioConfirm = async (result: StudioConfirmedResult) => {
    try {
      const targetFolder = studioSourceAsset ? studioSourceAsset.folder : uploadFolder;
      const baseName = studioSourceAsset
        ? studioSourceAsset.name.replace(/\.[^.]+$/, '')
        : result.fileName.replace(/\.[^.]+$/, '');
      const asset: MediaAssetRecord = {
        id: `media-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: `${baseName}-studio.${result.bgPreset === 'transparent' ? 'png' : 'webp'}`,
        url: result.dataUrl,
        folder: targetFolder,
        width: result.width,
        height: result.height,
        sizeBytes: result.sizeBytes,
        uploadedByUid: staff.uid,
        createdAt: new Date().toISOString(),
      };
      await saveMediaAsset(staff, asset);
      setStudioOpen(false);
      setStudioFile(null);
      setStudioInitialUrl(null);
      setStudioSourceAsset(null);
      onToast(
        result.bgRemoved
          ? 'Đã tách nền & lưu ảnh đã chuẩn hóa vào Media Library.'
          : 'Đã xử lý & lưu ảnh vào Media Library.',
        'success'
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Lỗi lưu ảnh đã xử lý.', 'error');
    }
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    try {
      for (const file of files) {
        const opt = await optimizeImageToDataUrl(file, 960, 0.78);
        const asset: MediaAssetRecord = {
          id: `media-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          url: opt.dataUrl,
          folder: uploadFolder,
          width: opt.width,
          height: opt.height,
          sizeBytes: opt.sizeBytes,
          uploadedByUid: staff.uid,
          createdAt: new Date().toISOString(),
        };
        await saveMediaAsset(staff, asset);
      }
      onToast(`Đã tối ưu và tải lên ${files.length} hình ảnh vào thư viện.`, 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Lỗi tải ảnh.', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleCopyUrl = async (asset: MediaAssetRecord) => {
    try {
      await navigator.clipboard.writeText(asset.url);
    } catch {
      // Ignore clipboard restrictions
    }
    setCopiedId(asset.id);
    onToast(`Đã sao chép đường dẫn ảnh "${asset.name}".`, 'success');
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const handleDelete = async (asset: MediaAssetRecord) => {
    try {
      await deleteMediaAsset(staff, asset);
      onToast(`Đã xóa ảnh "${asset.name}".`, 'info');
    } catch {
      onToast('Không thể xóa ảnh.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#000F7F] tracking-tight">
            Thư viện hình ảnh (Media Library)
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Tích hợp Cake Crush Image Studio để tách nền thật, chuẩn hóa nền thương hiệu và nén ảnh trước khi lưu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={uploadFolder}
            onChange={(e) => setUploadFolder(e.target.value as MediaAssetRecord['folder'])}
            className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
          >
            {FOLDERS.filter((f) => f.id !== 'all').map((f) => (
              <option key={f.id} value={f.id}>
                Thư mục: {f.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => handleOpenStudioNew(null)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#000F7F] text-white text-xs font-bold hover:bg-[#F0547A] transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            <span>Mở Image Studio</span>
          </button>

          <label className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-[#000F7F] text-xs font-bold hover:border-[#000F7F] cursor-pointer transition-colors">
            <ImagePlus className="w-4 h-4" />
            <span>{uploading ? 'Đang tải...' : 'Tải nhanh nhiều ảnh'}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={uploading}
              onChange={handleUploadFiles}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Drag & Drop Studio Zone */}
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragOver(false);
          const file = e.dataTransfer.files?.[0];
          if (file && file.type.startsWith('image/')) {
            handleOpenStudioNew(file);
          }
        }}
        className={`flex flex-col sm:flex-row items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-5 py-5 cursor-pointer transition-colors ${
          isDragOver
            ? 'border-[#F0547A] bg-[#FFE6EC]/50'
            : 'border-slate-200 bg-white hover:border-[#000F7F]/40'
        }`}
      >
        <div className="w-10 h-10 rounded-xl bg-[#FFE6EC] text-[#000F7F] flex items-center justify-center shrink-0">
          <Upload className="w-5 h-5" />
        </div>
        <div className="text-center sm:text-left">
          <p className="text-xs font-bold text-[#000F7F]">
            Kéo thả ảnh bánh vào đây để mở Cake Crush Image Studio ngay
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Tách nền thật (giữ nguyên chiếc bánh gốc), đổi nền Kem / Hồng nhạt / Trắng / Xanh, căn giữa và đối chiếu Trước / Sau trước khi lưu.
          </p>
        </div>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleOpenStudioNew(file);
            e.target.value = '';
          }}
          className="hidden"
        />
      </label>

      {/* Filters */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên tệp ảnh..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#000F7F]"
          />
        </div>
        <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
          {FOLDERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFolderFilter(f.id)}
              className={`px-3 py-2 rounded-xl border transition-colors ${
                folderFilter === f.id
                  ? 'bg-[#FFE6EC] text-[#000F7F] border-[#F0547A]/40 font-bold'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {filtered.map((asset) => (
          <div
            key={asset.id}
            className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden flex flex-col group"
          >
            <div className="relative aspect-square bg-[#FAF8F5] p-2 flex items-center justify-center overflow-hidden">
              <img
                src={asset.url}
                alt={asset.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
              <button
                type="button"
                onClick={() => handleOpenStudioForAsset(asset)}
                className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#000F7F]/90 text-white text-[10px] font-bold opacity-95 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-[#F0547A] transition-all shadow"
                title="Mở ảnh này trong Cake Crush Image Studio"
              >
                <Sparkles className="w-3 h-3" />
                <span>Studio</span>
              </button>
            </div>
            <div className="p-3 space-y-2 text-xs flex-1 flex flex-col justify-between">
              <div>
                <p className="font-bold text-[#000F7F] truncate" title={asset.name}>
                  {asset.name}
                </p>
                <p className="text-[11px] text-slate-400 tabular-nums mt-0.5">
                  {FOLDERS.find((f) => f.id === asset.folder)?.label || asset.folder}
                  {asset.sizeBytes ? ` · ${Math.round(asset.sizeBytes / 1024)} KB` : ''}
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleCopyUrl(asset)}
                  className="inline-flex items-center gap-1 font-bold text-[#000F7F] hover:text-[#F0547A]"
                >
                  {copiedId === asset.id ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedId === asset.id ? 'Đã chép' : 'URL'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(asset)}
                  className="p-1 text-slate-400 hover:text-red-600"
                  title="Xóa ảnh"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Cake Crush Image Studio Modal */}
      <CakeCrushImageStudioModal
        open={studioOpen}
        title="Cake Crush Image Studio · Media Library"
        subtitle="Ảnh sau khi xác nhận sẽ được lưu làm bản chuẩn hóa mới trong thư viện mà không làm mất ảnh gốc."
        initialFile={studioFile}
        initialImageUrl={studioInitialUrl}
        defaultAspectRatio="1:1"
        defaultBgPreset="cream"
        confirmLabel="Lưu ảnh vào Media Library"
        onClose={() => {
          setStudioOpen(false);
          setStudioFile(null);
          setStudioInitialUrl(null);
          setStudioSourceAsset(null);
        }}
        onConfirm={handleStudioConfirm}
      />
    </div>
  );
}
