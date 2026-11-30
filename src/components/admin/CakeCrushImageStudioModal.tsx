import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlignCenter,
  Check,
  Columns2,
  Crop,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  exportStudioCanvasSafe,
  loadImageElement,
  readFileAsWorkingDataUrl,
  removeBackgroundNeural,
  removeBackgroundSmartMatte,
  renderStudioCanvas,
  STUDIO_ASPECT_DIMENSIONS,
  STUDIO_BG_PRESETS,
  StudioAspectRatio,
  StudioBgPresetId,
  SubjectBounds,
} from '../../services/imageStudio';

export interface StudioConfirmedResult {
  dataUrl: string;
  fileName: string;
  width: number;
  height: number;
  sizeBytes: number;
  bgPreset: StudioBgPresetId;
  aspectRatio: StudioAspectRatio;
  bgRemoved: boolean;
}

interface CakeCrushImageStudioModalProps {
  open: boolean;
  title?: string;
  subtitle?: string;
  initialImageUrl?: string | null;
  initialFile?: File | null;
  defaultAspectRatio?: StudioAspectRatio;
  defaultBgPreset?: StudioBgPresetId;
  confirmLabel?: string;
  onClose: () => void;
  onConfirm: (result: StudioConfirmedResult) => Promise<void> | void;
}

type PreviewMode = 'split' | 'side_by_side' | 'after';

const CHECKERBOARD_BG: React.CSSProperties = {
  backgroundImage:
    'linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)',
  backgroundSize: '16px 16px',
  backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
  backgroundColor: '#f8fafc',
};

export function CakeCrushImageStudioModal({
  open,
  title = 'Cake Crush Image Studio',
  subtitle = 'Tách nền thực tế (giữ nguyên chiếc bánh thật), thay nền chuẩn Cake Crush, căn giữa & crop khung ảnh.',
  initialImageUrl,
  initialFile,
  defaultAspectRatio = '1:1',
  defaultBgPreset = 'cream',
  confirmLabel = 'Xác nhận & Lưu ảnh',
  onClose,
  onConfirm,
}: CakeCrushImageStudioModalProps) {
  const [fileName, setFileName] = useState<string>('cake-studio.jpg');
  const [originalDataUrl, setOriginalDataUrl] = useState<string | null>(null);
  const [cutoutDataUrl, setCutoutDataUrl] = useState<string | null>(null);
  const [cutoutEngine, setCutoutEngine] = useState<'isnet_onnx' | 'smart_matte' | null>(null);
  const [subjectBounds, setSubjectBounds] = useState<SubjectBounds | null>(null);

  // Studio controls
  const [aspectRatio, setAspectRatio] = useState<StudioAspectRatio>(defaultAspectRatio);
  const [bgPreset, setBgPreset] = useState<StudioBgPresetId>(defaultBgPreset);
  const [scale, setScale] = useState<number>(1);
  const [offsetX, setOffsetX] = useState<number>(0);
  const [offsetY, setOffsetY] = useState<number>(0);
  const [dropShadow, setDropShadow] = useState<boolean>(true);
  const [matteTolerance, setMatteTolerance] = useState<number>(36);

  // Preview state
  const [previewMode, setPreviewMode] = useState<PreviewMode>('split');
  const [splitPercent, setSplitPercent] = useState<number>(52);
  const [afterPreviewUrl, setAfterPreviewUrl] = useState<string | null>(null);

  // Processing & UI states
  const [isDragging, setIsDragging] = useState(false);
  const [processingBg, setProcessingBg] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savingConfirm, setSavingConfirm] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Load initial image or file whenever modal opens
  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    const init = async () => {
      setErrorMsg(null);
      setCutoutDataUrl(null);
      setCutoutEngine(null);
      setSubjectBounds(null);
      setAspectRatio(defaultAspectRatio);
      setBgPreset(defaultBgPreset);
      setScale(1);
      setOffsetX(0);
      setOffsetY(0);
      setDropShadow(true);
      setPreviewMode('split');
      setSplitPercent(52);
      setAfterPreviewUrl(null);

      if (initialFile) {
        try {
          const url = await readFileAsWorkingDataUrl(initialFile);
          if (!cancelled) {
            setOriginalDataUrl(url);
            setFileName(initialFile.name);
          }
        } catch (err) {
          if (!cancelled) {
            setErrorMsg(err instanceof Error ? err.message : 'Không thể đọc tệp ảnh.');
          }
        }
      } else if (initialImageUrl) {
        if (!cancelled) {
          setOriginalDataUrl(initialImageUrl);
          setFileName('cake-photo-studio.jpg');
        }
      } else {
        if (!cancelled) {
          setOriginalDataUrl(null);
        }
      }
    };

    void init();
    return () => {
      cancelled = true;
    };
  }, [open, initialFile, initialImageUrl, defaultAspectRatio, defaultBgPreset]);

  // Re-render studio canvas whenever source image or controls change
  useEffect(() => {
    if (!open || !originalDataUrl) {
      setAfterPreviewUrl(null);
      return;
    }

    let cancelled = false;
    const render = async () => {
      try {
        const activeSrc = cutoutDataUrl || originalDataUrl;
        const img = await loadImageElement(activeSrc);
        if (cancelled) return;
        const canvas = canvasRef.current || document.createElement('canvas');
        canvasRef.current = canvas;
        renderStudioCanvas(canvas, img, subjectBounds, {
          aspectRatio,
          bgPreset,
          scale,
          offsetX,
          offsetY,
          dropShadow,
          isCutout: Boolean(cutoutDataUrl),
        });
        const mime = bgPreset === 'transparent' ? 'image/png' : 'image/jpeg';
        setAfterPreviewUrl(canvas.toDataURL(mime, 0.9));
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : 'Không thể dựng bản xem trước ảnh.');
        }
      }
    };

    void render();
    return () => {
      cancelled = true;
    };
  }, [
    open,
    originalDataUrl,
    cutoutDataUrl,
    subjectBounds,
    aspectRatio,
    bgPreset,
    scale,
    offsetX,
    offsetY,
    dropShadow,
  ]);

  const handleLoadFile = useCallback(async (file: File) => {
    setErrorMsg(null);
    try {
      const workingUrl = await readFileAsWorkingDataUrl(file);
      setOriginalDataUrl(workingUrl);
      setFileName(file.name);
      setCutoutDataUrl(null);
      setCutoutEngine(null);
      setSubjectBounds(null);
      setScale(1);
      setOffsetX(0);
      setOffsetY(0);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể đọc tệp hình ảnh.');
    }
  }, []);

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleLoadFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleLoadFile(file);
    }
  };

  const handleAutoRemoveBg = async () => {
    if (!originalDataUrl || processingBg) return;
    setErrorMsg(null);
    setProcessingBg(true);
    setProgressPct(5);
    setProgressLabel('Đang khởi chạy công cụ tách nền tự động...');

    try {
      const res = await removeBackgroundNeural(originalDataUrl, (pct, stage) => {
        setProgressPct(pct);
        setProgressLabel(stage);
      });
      setCutoutDataUrl(res.cutoutDataUrl);
      setCutoutEngine(res.engine);
      setSubjectBounds(res.bounds);
      setScale(1);
      setOffsetX(0);
      setOffsetY(0);
    } catch (err) {
      console.warn('ISNet neural model fallback to Smart Matte:', err);
      try {
        setProgressLabel('Đang chuyển sang bộ tách nền biên thông minh...');
        const fallback = await removeBackgroundSmartMatte(originalDataUrl, matteTolerance);
        setCutoutDataUrl(fallback.cutoutDataUrl);
        setCutoutEngine('smart_matte');
        setSubjectBounds(fallback.bounds);
        setScale(1);
        setOffsetX(0);
        setOffsetY(0);
        setErrorMsg(
          'Mạng hạn chế tải mô hình ISNet nên đã tự động tách nền bằng chế độ Smart Matte. Bạn có thể chỉnh thanh "Độ nhạy biên nền" bên dưới.'
        );
      } catch (fallbackErr) {
        setErrorMsg(
          fallbackErr instanceof Error
            ? fallbackErr.message
            : 'Không thể tách nền ảnh này. Vui lòng thử ảnh khác.'
        );
      }
    } finally {
      setProcessingBg(false);
    }
  };

  const handleSmartMatte = async (nextTolerance?: number) => {
    if (!originalDataUrl || processingBg) return;
    const tol = nextTolerance ?? matteTolerance;
    setErrorMsg(null);
    setProcessingBg(true);
    setProgressPct(45);
    setProgressLabel('Đang xử lý tách nền theo biên màu...');
    try {
      const res = await removeBackgroundSmartMatte(originalDataUrl, tol);
      setCutoutDataUrl(res.cutoutDataUrl);
      setCutoutEngine('smart_matte');
      setSubjectBounds(res.bounds);
      setProgressPct(100);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi xử lý tách nền nhanh.');
    } finally {
      setProcessingBg(false);
    }
  };

  const handleCenterProduct = () => {
    setScale(1);
    setOffsetX(0);
    setOffsetY(0);
  };

  const handleRestoreOriginal = () => {
    setCutoutDataUrl(null);
    setCutoutEngine(null);
    setSubjectBounds(null);
    setScale(1);
    setOffsetX(0);
    setOffsetY(0);
    setErrorMsg(null);
  };

  const handleConfirmSave = async () => {
    if (!originalDataUrl || !canvasRef.current) return;
    setSavingConfirm(true);
    setErrorMsg(null);
    try {
      const isTransparent = bgPreset === 'transparent' && Boolean(cutoutDataUrl);
      const exported = exportStudioCanvasSafe(canvasRef.current, isTransparent);
      const baseName = fileName.replace(/\.[^/.]+$/, '');
      const ext = isTransparent ? 'png' : 'jpg';
      await onConfirm({
        dataUrl: exported.dataUrl,
        fileName: `${baseName}-studio.${ext}`,
        width: exported.width,
        height: exported.height,
        sizeBytes: exported.sizeBytes,
        bgPreset,
        aspectRatio,
        bgRemoved: Boolean(cutoutDataUrl),
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể lưu ảnh đã xử lý.');
    } finally {
      setSavingConfirm(false);
    }
  };

  if (!open) return null;

  const aspectCss =
    aspectRatio === '1:1'
      ? 'aspect-square max-w-[440px]'
      : aspectRatio === '4:5'
        ? 'aspect-[4/5] max-w-[380px]'
        : 'aspect-video max-w-[540px]';

  const dims = STUDIO_ASPECT_DIMENSIONS[aspectRatio];

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="w-full max-w-5xl max-h-[94vh] bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Studio Header */}
        <div className="px-5 sm:px-6 py-4 bg-[#FAF8F5] border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#000F7F] text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-[#FFE6EC]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-[#000F7F] truncate">{title}</h2>
              <p className="text-xs text-slate-500 truncate">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-200/70 transition-colors"
            aria-label="Đóng Image Studio"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileInputChange}
          className="hidden"
        />

        {/* Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          {/* LEFT STAGE: Drag-drop Upload & Live Before/After Canvas */}
          <div className="lg:col-span-7 bg-[#F3F4F8] p-4 sm:p-6 flex flex-col justify-between gap-4 border-b lg:border-b-0 lg:border-r border-slate-200">
            {!originalDataUrl ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`flex-1 min-h-[360px] rounded-2xl border-2 border-dashed flex flex-col items-center justify-center p-8 text-center cursor-pointer transition-colors ${
                  isDragging
                    ? 'border-[#F0547A] bg-[#FFE6EC]/50'
                    : 'border-slate-300 bg-white hover:border-[#000F7F]'
                }`}
              >
                <div className="w-14 h-14 rounded-2xl bg-[#FFE6EC] text-[#000F7F] flex items-center justify-center mb-4">
                  <Upload className="w-7 h-7" />
                </div>
                <p className="text-sm font-extrabold text-[#000F7F]">
                  Kéo thả ảnh bánh thực tế vào đây hoặc bấm để chọn tệp
                </p>
                <p className="text-xs text-slate-500 mt-1.5 max-w-sm leading-relaxed">
                  Hỗ trợ JPG, PNG, WebP. Ảnh bánh thật sẽ được giữ nguyên chi tiết — tách nền tự động, đặt trên nền chuẩn Cake Crush và căn giữa đẹp mắt.
                </p>
                <span className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#000F7F] text-white text-xs font-bold">
                  <ImageIcon className="w-4 h-4" />
                  Chọn ảnh từ thiết bị
                </span>
              </div>
            ) : (
              <>
                {/* Preview Mode Switcher + Re-upload */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex rounded-xl bg-white p-1 border border-slate-200 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('split')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                        previewMode === 'split'
                          ? 'bg-[#000F7F] text-white'
                          : 'text-slate-600 hover:text-[#000F7F]'
                      }`}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>Kéo Before/After</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('side_by_side')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                        previewMode === 'side_by_side'
                          ? 'bg-[#000F7F] text-white'
                          : 'text-slate-600 hover:text-[#000F7F]'
                      }`}
                    >
                      <Columns2 className="w-3.5 h-3.5" />
                      <span>Song song</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('after')}
                      className={`px-3 py-1.5 rounded-lg transition-colors ${
                        previewMode === 'after'
                          ? 'bg-[#000F7F] text-white'
                          : 'text-slate-600 hover:text-[#000F7F]'
                      }`}
                    >
                      Kết quả
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-[#000F7F] hover:border-[#000F7F]"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Đổi ảnh khác</span>
                  </button>
                </div>

                {/* Live Preview Frame */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className="flex-1 flex flex-col items-center justify-center relative py-2"
                >
                  {previewMode === 'side_by_side' ? (
                    <div className="w-full grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 text-center">
                          Ảnh gốc (Before)
                        </span>
                        <div className="aspect-square rounded-2xl overflow-hidden border border-slate-200 bg-white flex items-center justify-center">
                          <img
                            src={originalDataUrl}
                            alt="Ảnh gốc"
                            className="w-full h-full object-contain"
                          />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <span className="block text-[11px] font-bold uppercase tracking-wider text-[#000F7F] text-center">
                          Sau xử lý (After)
                        </span>
                        <div
                          style={bgPreset === 'transparent' ? CHECKERBOARD_BG : undefined}
                          className="aspect-square rounded-2xl overflow-hidden border-2 border-[#000F7F]/25 bg-white flex items-center justify-center"
                        >
                          {afterPreviewUrl && (
                            <img
                              src={afterPreviewUrl}
                              alt="Ảnh sau xử lý"
                              className="w-full h-full object-contain"
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="w-full flex flex-col items-center gap-3">
                      <div
                        style={bgPreset === 'transparent' ? CHECKERBOARD_BG : undefined}
                        className={`relative w-full ${aspectCss} rounded-2xl overflow-hidden border-2 border-slate-300/90 shadow-md bg-white select-none`}
                      >
                        {/* After Layer (Full) */}
                        {afterPreviewUrl && (
                          <img
                            src={afterPreviewUrl}
                            alt="Ảnh sau xử lý"
                            className="absolute inset-0 w-full h-full object-contain"
                          />
                        )}

                        {/* Before Layer (Clipped on left in split mode) */}
                        {previewMode === 'split' && (
                          <>
                            <div
                              className="absolute inset-0 overflow-hidden bg-slate-100"
                              style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
                            >
                              <img
                                src={originalDataUrl}
                                alt="Ảnh gốc"
                                className="w-full h-full object-cover"
                              />
                            </div>
                            {/* Split Divider Line */}
                            <div
                              className="absolute inset-y-0 w-0.5 bg-white shadow-[0_0_10px_rgba(0,0,0,0.45)] pointer-events-none"
                              style={{ left: `${splitPercent}%` }}
                            >
                              <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-[#000F7F] text-white border-2 border-white shadow flex items-center justify-center text-[10px] font-extrabold">
                                ⇆
                              </div>
                            </div>
                            <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-slate-900/70 text-white text-[10px] font-bold">
                              Before
                            </span>
                            <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-[#000F7F]/85 text-white text-[10px] font-bold">
                              After
                            </span>
                          </>
                        )}

                        {/* Processing Overlay */}
                        {processingBg && (
                          <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-[2px] flex flex-col items-center justify-center p-6 text-white text-center z-20">
                            <Loader2 className="w-8 h-8 animate-spin text-[#FFE6EC] mb-3" />
                            <p className="text-xs font-extrabold">{progressLabel}</p>
                            <div className="w-48 h-2 rounded-full bg-white/20 overflow-hidden mt-3">
                              <div
                                className="h-full bg-[#F0547A] transition-all duration-300"
                                style={{ width: `${progressPct}%` }}
                              />
                            </div>
                            <p className="text-[11px] font-mono mt-1.5 text-white/80 tabular-nums">
                              {progressPct}%
                            </p>
                          </div>
                        )}
                      </div>

                      {previewMode === 'split' && (
                        <div className="w-full max-w-[440px] flex items-center gap-3 text-[11px] font-bold text-slate-500">
                          <span>Before</span>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={splitPercent}
                            onChange={(e) => setSplitPercent(Number(e.target.value))}
                            className="flex-1 accent-[#000F7F]"
                            aria-label="Thanh so sánh Before và After"
                          />
                          <span className="text-[#000F7F]">After</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Stage Status Footer */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 bg-white rounded-xl px-3.5 py-2 border border-slate-200">
                  <span className="truncate font-semibold text-slate-700">{fileName}</span>
                  <span className="font-mono tabular-nums">
                    {dims.width}×{dims.height}px ·{' '}
                    {cutoutEngine === 'isnet_onnx'
                      ? 'Đã tách nền AI (ISNet · giữ bánh thật)'
                      : cutoutEngine === 'smart_matte'
                        ? 'Đã tách nền Smart Matte'
                        : 'Ảnh gốc chưa tách nền'}
                  </span>
                </div>
              </>
            )}
          </div>

          {/* RIGHT SIDEBAR: Studio Controls */}
          <div className="lg:col-span-5 p-5 sm:p-6 space-y-5 bg-white">
            {errorMsg && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-start gap-2 text-xs text-amber-900">
                <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                <span className="leading-relaxed">{errorMsg}</span>
              </div>
            )}

            {/* Step 1: Real Background Removal */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#000F7F] flex items-center gap-1.5">
                  <Scissors className="w-3.5 h-3.5 text-[#F0547A]" />
                  <span>1. Tách nền tự động</span>
                </h3>
                {cutoutDataUrl && (
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                    Đã tách nền
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!originalDataUrl || processingBg}
                  onClick={handleAutoRemoveBg}
                  className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#000F7F] text-white text-xs font-bold hover:bg-[#F0547A] transition-colors disabled:opacity-40"
                >
                  {processingBg ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4 text-[#FFE6EC]" />
                  )}
                  <span>Tách nền tự động (AI)</span>
                </button>

                <button
                  type="button"
                  disabled={!originalDataUrl || processingBg}
                  onClick={() => handleSmartMatte()}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#FAF8F5] text-[#000F7F] text-xs font-bold hover:border-[#000F7F] transition-colors disabled:opacity-40"
                >
                  <Scissors className="w-3.5 h-3.5 text-[#F0547A]" />
                  <span>Tách nhanh (nền trơn)</span>
                </button>
              </div>

              {cutoutEngine === 'smart_matte' && (
                <div className="rounded-xl bg-[#FAF8F5] border border-slate-200 p-3 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-700">Độ nhạy biên nền (Smart Matte)</span>
                    <span className="font-mono font-bold text-[#000F7F] tabular-nums">
                      {matteTolerance}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={14}
                    max={75}
                    value={matteTolerance}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setMatteTolerance(val);
                      void handleSmartMatte(val);
                    }}
                    className="w-full accent-[#F0547A]"
                  />
                </div>
              )}

              <p className="text-[11px] text-slate-500 leading-relaxed">
                Chỉ tách phần phông nền phía sau và giữ nguyên 100% ảnh chiếc bánh thật, không vẽ lại hay làm sai khác sản phẩm.
              </p>
            </div>

            {/* Step 2: Cake Crush Background Presets */}
            <div className="space-y-2.5 border-t border-slate-100 pt-4">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#000F7F]">
                2. Thay nền chuẩn Cake Crush
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {STUDIO_BG_PRESETS.map((preset) => {
                  const selected = bgPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={!originalDataUrl}
                      onClick={() => setBgPreset(preset.id)}
                      className={`p-2 rounded-xl border text-left transition-all flex items-center gap-2 disabled:opacity-40 ${
                        selected
                          ? 'border-[#000F7F] bg-[#FFE6EC]/40 ring-1 ring-[#000F7F]'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <span
                        style={
                          preset.isTransparent
                            ? CHECKERBOARD_BG
                            : { backgroundColor: preset.swatchHex }
                        }
                        className="w-6 h-6 rounded-lg border border-slate-300/80 shrink-0"
                      />
                      <span className="text-[11px] font-bold text-slate-800 truncate">
                        {preset.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
              {!cutoutDataUrl && originalDataUrl && (
                <p className="text-[11px] text-amber-700">
                  Mẹo: Bấm <strong>Tách nền tự động</strong> ở bước 1 để nền Cake Crush hiển thị phía sau chiếc bánh.
                </p>
              )}
            </div>

            {/* Step 3: Aspect Ratio Crop */}
            <div className="space-y-2.5 border-t border-slate-100 pt-4">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#000F7F] flex items-center gap-1.5">
                <Crop className="w-3.5 h-3.5 text-[#F0547A]" />
                <span>3. Tỷ lệ khung hình (Crop)</span>
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {(['1:1', '4:5', '16:9'] as StudioAspectRatio[]).map((ratio) => {
                  const selected = aspectRatio === ratio;
                  return (
                    <button
                      key={ratio}
                      type="button"
                      disabled={!originalDataUrl}
                      onClick={() => setAspectRatio(ratio)}
                      className={`py-2 px-3 rounded-xl border text-xs font-extrabold transition-colors disabled:opacity-40 ${
                        selected
                          ? 'bg-[#000F7F] text-white border-[#000F7F]'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-[#000F7F]'
                      }`}
                    >
                      {ratio}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 4: Centering & Framing */}
            <div className="space-y-3 border-t border-slate-100 pt-4 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#000F7F] flex items-center gap-1.5">
                  <AlignCenter className="w-3.5 h-3.5 text-[#F0547A]" />
                  <span>4. Căn chỉnh sản phẩm vào giữa</span>
                </h3>
                <button
                  type="button"
                  disabled={!originalDataUrl}
                  onClick={handleCenterProduct}
                  className="text-[11px] font-bold text-[#F0547A] hover:underline disabled:opacity-40"
                >
                  Căn giữa tự động
                </button>
              </div>

              <div className="space-y-2.5 bg-[#FAF8F5] rounded-xl p-3 border border-slate-200/80">
                <div>
                  <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1">
                    <span>Thu phóng chiếc bánh</span>
                    <span className="font-mono font-bold text-[#000F7F] tabular-nums">
                      {Math.round(scale * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.6}
                    max={1.3}
                    step={0.02}
                    disabled={!originalDataUrl}
                    value={scale}
                    onChange={(e) => setScale(Number(e.target.value))}
                    className="w-full accent-[#000F7F]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1">
                      <span>Trái / Phải</span>
                      <span className="font-mono tabular-nums">{Math.round(offsetX * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={-0.3}
                      max={0.3}
                      step={0.01}
                      disabled={!originalDataUrl}
                      value={offsetX}
                      onChange={(e) => setOffsetX(Number(e.target.value))}
                      className="w-full accent-[#000F7F]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1">
                      <span>Lên / Xuống</span>
                      <span className="font-mono tabular-nums">{Math.round(offsetY * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={-0.3}
                      max={0.3}
                      step={0.01}
                      disabled={!originalDataUrl}
                      value={offsetY}
                      onChange={(e) => setOffsetY(Number(e.target.value))}
                      className="w-full accent-[#000F7F]"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-700 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={dropShadow}
                    disabled={!cutoutDataUrl || bgPreset === 'transparent'}
                    onChange={(e) => setDropShadow(e.target.checked)}
                    className="accent-[#000F7F]"
                  />
                  <span>Tạo bóng đổ studio dịu nhẹ dưới đế bánh</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="px-5 sm:px-6 py-4 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            disabled={!originalDataUrl || processingBg || savingConfirm}
            onClick={handleRestoreOriginal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:text-[#000F7F] hover:border-[#000F7F] disabled:opacity-40"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Khôi phục ảnh gốc</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={!originalDataUrl || processingBg || savingConfirm}
              onClick={handleConfirmSave}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#000F7F] text-white text-xs font-bold hover:bg-[#F0547A] transition-colors disabled:opacity-40"
            >
              {savingConfirm ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              <span>{savingConfirm ? 'Đang lưu ảnh...' : confirmLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
