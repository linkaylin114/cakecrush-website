import React, { useEffect, useState } from 'react';
import { Sparkles, Check, AlertCircle, ImagePlus } from 'lucide-react';
import { ImageGenerationSize } from '../types/cake';
import { BakeryLoader } from './BakeryLoader';

const BAKING_STATUS_LINES = [
  'Đang nướng cốt bánh & đánh kem thật mịn...',
  'Đang phối màu và điểm xuyết chi tiết trang trí...',
  'Sắp ra lò chiếc bánh phác họa của riêng bạn...',
];

interface CakeConceptGeneratorProps {
  defaultDescription: string;
  onAttachImage: (dataUrl: string) => void;
  attachedUrl?: string;
}

const RESOLUTIONS: Array<{ value: ImageGenerationSize; label: string; hint: string }> = [
  { value: '1K', label: '1K', hint: 'Nhanh' },
  { value: '2K', label: '2K', hint: 'Sắc nét' },
  { value: '4K', label: '4K', hint: 'Siêu chi tiết' },
];

const ASPECT_RATIOS = [
  { value: '4:3', label: '4:3 (Ngang chuẩn)' },
  { value: '1:1', label: '1:1 (Vuông)' },
  { value: '3:4', label: '3:4 (Dọc)' },
];

export function CakeConceptGenerator({
  defaultDescription,
  onAttachImage,
  attachedUrl,
}: CakeConceptGeneratorProps) {
  const [customDetails, setCustomDetails] = useState('');
  const [imageSize, setImageSize] = useState<ImageGenerationSize>('1K');
  const [aspectRatio, setAspectRatio] = useState<string>('4:3');
  const [loading, setLoading] = useState(false);
  const [bakingStep, setBakingStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [generatedUrl, setGeneratedUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!loading) {
      setBakingStep(0);
      return;
    }
    const timer = window.setInterval(() => {
      setBakingStep((prev) => (prev + 1) % BAKING_STATUS_LINES.length);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [loading]);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);

    const combinedPrompt = [defaultDescription, customDetails.trim()]
      .filter(Boolean)
      .join('. Yêu cầu thêm: ');

    try {
      const response = await fetch('/api/generate-cake-preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: combinedPrompt,
          imageSize,
          aspectRatio,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(
          data.error ||
            'Không thể tạo ảnh phác họa lúc này. Bạn vẫn có thể tải ảnh tham khảo từ máy hoặc gửi mô tả trực tiếp đến Cake Crush.'
        );
        return;
      }

      if (data.imageDataUrl) {
        setGeneratedUrl(data.imageDataUrl);
      } else {
        setError('Phản hồi không chứa dữ liệu ảnh. Vui lòng thử lại.');
      }
    } catch {
      setError('Lỗi kết nối tới máy chủ tạo ảnh. Vui lòng thử lại sau.');
    } finally {
      setLoading(false);
    }
  };

  const isAttached = Boolean(generatedUrl && attachedUrl === generatedUrl);

  return (
    <div className="rounded-3xl border border-border-subtle bg-white p-6 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h4 className="text-base font-bold text-brand-blue flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-brand-pink shrink-0" />
            <span>Phác họa nhanh ý tưởng chiếc bánh</span>
          </h4>
          <p className="text-xs text-text-muted mt-1 leading-relaxed">
            Xem trước hình dung chiếc bánh từ những lựa chọn của bạn để Cake Crush dễ hiểu trọn vẹn ý tưởng hơn.
          </p>
        </div>
      </div>

      {/* Auto-populated summary from current configuration */}
      <div className="text-xs text-text-body bg-brand-pink-soft/45 border border-border-subtle rounded-xl px-3.5 py-2.5 leading-relaxed">
        <span className="font-semibold text-brand-blue">Ý tưởng hiện tại: </span>
        <span>{defaultDescription}</span>
      </div>

      <div>
        <label
          htmlFor="concept-custom-details"
          className="block text-xs font-semibold text-brand-blue mb-1.5"
        >
          Ghi chú thêm cho hình phác họa (không bắt buộc)
        </label>
        <input
          id="concept-custom-details"
          type="text"
          value={customDetails}
          onChange={(e) => setCustomDetails(e.target.value)}
          placeholder="VD: đặt trên đĩa sứ trắng, ánh sáng tự nhiên dịu nhẹ..."
          className="w-full rounded-xl border border-border-subtle bg-white px-3.5 py-2.5 text-sm text-text-body placeholder:text-text-muted focus:border-brand-blue focus:outline-none"
        />
      </div>

      {/* Resolution (1K / 2K / 4K) & Aspect Ratio Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <span className="block text-xs font-semibold text-brand-blue mb-1.5">
            Độ phân giải ảnh
          </span>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Chọn độ phân giải ảnh">
            {RESOLUTIONS.map((res) => {
              const selected = imageSize === res.value;
              return (
                <button
                  key={res.value}
                  type="button"
                  onClick={() => setImageSize(res.value)}
                  className={`py-2 px-2.5 rounded-xl border text-center transition-colors ${
                    selected
                      ? 'border-brand-pink bg-brand-pink-soft/50 text-brand-blue font-semibold'
                      : 'border-border-subtle bg-white text-text-muted hover:border-brand-blue/40'
                  }`}
                >
                  <span className="block text-sm tabular-nums">{res.label}</span>
                  <span className="block text-[11px] font-normal text-text-muted">
                    {res.hint}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label
            htmlFor="concept-aspect-ratio"
            className="block text-xs font-semibold text-brand-blue mb-1.5"
          >
            Tỷ lệ khung hình
          </label>
          <select
            id="concept-aspect-ratio"
            value={aspectRatio}
            onChange={(e) => setAspectRatio(e.target.value)}
            className="w-full h-[54px] rounded-xl border border-border-subtle bg-white px-3.5 text-sm text-text-body focus:border-brand-blue focus:outline-none"
          >
            {ASPECT_RATIOS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="button"
          onClick={handleGenerate}
          disabled={loading}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brand-lime text-brand-blue text-sm font-semibold hover:bg-brand-lime-hover disabled:opacity-60 transition-colors"
        >
          <Sparkles className="w-4 h-4" />
          <span>
            {loading ? `Đang nướng ý tưởng (${imageSize})...` : `Tạo ảnh minh họa (${imageSize})`}
          </span>
        </button>
        <span className="text-xs text-text-muted">
          2K & 4K cho ảnh chi tiết hơn nhưng cần thời gian tạo lâu hơn một chút.
        </span>
      </div>

      {loading && (
        <div className="rounded-2xl border border-brand-pink/25 bg-brand-cream/70 px-6 py-8 flex flex-col items-center justify-center">
          <BakeryLoader
            variant="baking-oven"
            size="lg"
            label={BAKING_STATUS_LINES[bakingStep]}
            sublabel={`Đang hoàn thiện ảnh minh họa ${imageSize} · Chờ một chút nhé`}
          />
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-white px-4 py-3 text-xs text-red-700 leading-relaxed">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {!loading && generatedUrl && (
        <div className="space-y-3 pt-2">
          <div className="overflow-hidden rounded-xl border border-border-subtle bg-white">
            <img
              src={generatedUrl}
              alt="Ảnh minh họa ý tưởng bánh Cake Crush"
              referrerPolicy="no-referrer"
              className="w-full max-h-96 object-contain bg-surface-soft"
            />
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-text-muted leading-relaxed">
              Hình ảnh mang tính gợi ý ý tưởng — thành phẩm thủ công sẽ giữ nét mềm mại tự nhiên riêng của Cake Crush.
            </p>
            <button
              type="button"
              onClick={() => onAttachImage(generatedUrl)}
              className={`shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium border transition-colors ${
                isAttached
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-brand-blue text-brand-blue hover:bg-brand-blue hover:text-white'
              }`}
            >
              {isAttached ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Đã đính kèm vào yêu cầu</span>
                </>
              ) : (
                <>
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>Đính kèm làm ảnh tham khảo</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
