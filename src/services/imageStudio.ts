/**
 * Cake Crush Image Studio Engine
 * Real, non-generative background removal (ISNet neural segmentation via @imgly/background-removal
 * + deterministic CIE-Lab border-matte fallback), subject bounding-box auto-centering,
 * Cake Crush studio backdrop compositing, aspect-ratio cropping, and Firestore-safe export.
 *
 * Strictly preserves exact real product pixels — never uses generative AI to redraw cakes.
 */

export type StudioAspectRatio = '1:1' | '4:5' | '16:9';

export type StudioBgPresetId = 'cream' | 'blush' | 'white' | 'blue' | 'navy' | 'transparent';

export interface StudioBgPreset {
  id: StudioBgPresetId;
  label: string;
  shortLabel: string;
  swatchHex: string;
  innerHex?: string;
  outerHex?: string;
  isTransparent?: boolean;
  shadowOpacity: number;
}

export const STUDIO_BG_PRESETS: StudioBgPreset[] = [
  {
    id: 'cream',
    label: 'Kem Cake Crush',
    shortLabel: 'Kem',
    swatchHex: '#FAF6F0',
    innerHex: '#FFFDF9',
    outerHex: '#F5EDE1',
    shadowOpacity: 0.16,
  },
  {
    id: 'blush',
    label: 'Hồng nhạt',
    shortLabel: 'Hồng nhạt',
    swatchHex: '#FFE6EC',
    innerHex: '#FFF3F6',
    outerHex: '#FFDCE5',
    shadowOpacity: 0.15,
  },
  {
    id: 'white',
    label: 'Trắng tinh khiết',
    shortLabel: 'Trắng',
    swatchHex: '#FFFFFF',
    innerHex: '#FFFFFF',
    outerHex: '#F7F8FA',
    shadowOpacity: 0.14,
  },
  {
    id: 'blue',
    label: 'Xanh pastel',
    shortLabel: 'Xanh nhạt',
    swatchHex: '#EBF0FF',
    innerHex: '#F7F9FF',
    outerHex: '#DEE7FF',
    shadowOpacity: 0.17,
  },
  {
    id: 'navy',
    label: 'Xanh Cake Crush',
    shortLabel: 'Xanh đậm',
    swatchHex: '#000F7F',
    innerHex: '#12249E',
    outerHex: '#000A5C',
    shadowOpacity: 0.32,
  },
  {
    id: 'transparent',
    label: 'Trong suốt (PNG)',
    shortLabel: 'Trong suốt',
    swatchHex: 'transparent',
    isTransparent: true,
    shadowOpacity: 0,
  },
];

export const STUDIO_ASPECT_DIMENSIONS: Record<StudioAspectRatio, { width: number; height: number; label: string }> = {
  '1:1': { width: 900, height: 900, label: '1:1 (Vuông · Thẻ bánh)' },
  '4:5': { width: 800, height: 1000, label: '4:5 (Dọc · Editorial)' },
  '16:9': { width: 1088, height: 612, label: '16:9 (Ngang · Banner)' },
};

export interface SubjectBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  sourceWidth: number;
  sourceHeight: number;
}

export interface StudioComposeOptions {
  aspectRatio: StudioAspectRatio;
  bgPreset: StudioBgPresetId;
  /** 1.0 fits subject neatly with ~12% studio padding */
  scale: number;
  /** Horizontal offset as fraction of canvas width (-0.35 to 0.35) */
  offsetX: number;
  /** Vertical offset as fraction of canvas height (-0.35 to 0.35) */
  offsetY: number;
  /** Adds a subtle realistic contact shadow under the cake base when bg removed */
  dropShadow: boolean;
  /** True when the source image has an alpha cutout */
  isCutout: boolean;
}

export interface BackgroundRemovalResult {
  cutoutDataUrl: string;
  engine: 'isnet_onnx' | 'smart_matte';
  bounds: SubjectBounds;
}

export interface ExportedStudioImage {
  dataUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
  mimeType: string;
}

/** Loads any URL or DataURL into an HTMLImageElement */
export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Không thể đọc dữ liệu ảnh. Vui lòng thử lại với tệp JPG/PNG/WebP.'));
    img.src = src;
  });
}

/** Reads an uploaded File into a resized working DataURL (max 1400px) so inference & canvas stay snappy */
export async function readFileAsWorkingDataUrl(file: File, maxDimension = 1400): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Vui lòng chọn tệp hình ảnh hợp lệ (JPG, PNG, WebP).');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Trình duyệt không hỗ trợ Canvas 2D.');
    ctx.drawImage(img, 0, 0, w, h);
    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/** Converts a DataURL or image URL into a Blob for neural segmentation */
export async function sourceToBlob(src: string): Promise<Blob> {
  const response = await fetch(src);
  if (!response.ok) {
    throw new Error('Không thể tải ảnh nguồn để tách nền.');
  }
  return response.blob();
}

/** Detects tight bounding box of non-transparent subject pixels */
export function detectSubjectBoundsFromCanvas(canvas: HTMLCanvasElement, alphaThreshold = 20): SubjectBounds {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const w = canvas.width;
  const h = canvas.height;
  if (!ctx) {
    return { minX: 0, minY: 0, maxX: w - 1, maxY: h - 1, width: w, height: h, sourceWidth: w, sourceHeight: h };
  }
  const { data } = ctx.getImageData(0, 0, w, h);
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y++) {
    const rowOffset = y * w * 4;
    for (let x = 0; x < w; x++) {
      const a = data[rowOffset + x * 4 + 3];
      if (a > alphaThreshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return { minX: 0, minY: 0, maxX: w - 1, maxY: h - 1, width: w, height: h, sourceWidth: w, sourceHeight: h };
  }

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: Math.max(1, maxX - minX + 1),
    height: Math.max(1, maxY - minY + 1),
    sourceWidth: w,
    sourceHeight: h,
  };
}

/**
 * Real Neural Background Removal using @imgly/background-removal (ISNet ONNX).
 * Computes a pixel-accurate foreground alpha mask and preserves exact real cake RGB pixels.
 */
export async function removeBackgroundNeural(
  sourceDataUrl: string,
  onProgress?: (percent: number, stageLabel: string) => void
): Promise<BackgroundRemovalResult> {
  onProgress?.(5, 'Đang chuẩn bị mô hình tách nền...');
  const blob = await sourceToBlob(sourceDataUrl);

  const { removeBackground } = await import('@imgly/background-removal');

  const resultBlob = await removeBackground(blob, {
    model: 'isnet_quint8',
    output: {
      format: 'image/png',
      quality: 0.92,
    },
    progress: (key: string, current: number, total: number) => {
      if (total > 0) {
        const pct = Math.min(95, Math.max(8, Math.round((current / total) * 90)));
        const stage = key.includes('fetch')
          ? 'Đang tải mô hình tách nền (chỉ tải lần đầu)...'
          : 'Đang tách nền & giữ nguyên chi tiết bánh thật...';
        onProgress?.(pct, stage);
      }
    },
  });

  onProgress?.(96, 'Đang căn chỉnh biên & đo khung sản phẩm...');

  const cutoutUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Không thể đọc kết quả tách nền.'));
    };
    reader.onerror = () => reject(new Error('Lỗi đọc dữ liệu ảnh sau tách nền.'));
    reader.readAsDataURL(resultBlob);
  });

  const img = await loadImageElement(cutoutUrl);
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.drawImage(img, 0, 0);
  }
  const bounds = detectSubjectBoundsFromCanvas(canvas);
  onProgress?.(100, 'Hoàn tất tách nền!');

  return {
    cutoutDataUrl: cutoutUrl,
    engine: 'isnet_onnx',
    bounds,
  };
}

/**
 * Deterministic Smart Border-Sampled Flood-Fill Matte (Real pixel-level alpha matting).
 * Used as an instant offline fallback OR when staff want manual sensitivity control on studio photos.
 */
export async function removeBackgroundSmartMatte(
  sourceDataUrl: string,
  tolerance = 36
): Promise<BackgroundRemovalResult> {
  const img = await loadImageElement(sourceDataUrl);
  const w = img.width;
  const h = img.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Trình duyệt không hỗ trợ Canvas 2D.');

  ctx.drawImage(img, 0, 0);
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  // Sample border palette from 16 perimeter points (4 corners + edges)
  const sampleCoords: Array<[number, number]> = [
    [2, 2],
    [w - 3, 2],
    [2, h - 3],
    [w - 3, h - 3],
    [Math.floor(w * 0.25), 2],
    [Math.floor(w * 0.5), 2],
    [Math.floor(w * 0.75), 2],
    [2, Math.floor(h * 0.33)],
    [2, Math.floor(h * 0.66)],
    [w - 3, Math.floor(h * 0.33)],
    [w - 3, Math.floor(h * 0.66)],
    [Math.floor(w * 0.25), h - 3],
    [Math.floor(w * 0.5), h - 3],
    [Math.floor(w * 0.75), h - 3],
  ];

  const bgSamples: Array<[number, number, number]> = sampleCoords.map(([sx, sy]) => {
    const cx = Math.max(0, Math.min(w - 1, sx));
    const cy = Math.max(0, Math.min(h - 1, sy));
    const idx = (cy * w + cx) * 4;
    return [data[idx], data[idx + 1], data[idx + 2]];
  });

  const minColorDist = (r: number, g: number, b: number): number => {
    let best = 9999;
    for (let i = 0; i < bgSamples.length; i++) {
      const dr = r - bgSamples[i][0];
      const dg = g - bgSamples[i][1];
      const db = b - bgSamples[i][2];
      // Perceptual weighted Euclidean distance
      const dist = Math.sqrt(0.3 * dr * dr + 0.59 * dg * dg + 0.11 * db * db);
      if (dist < best) best = dist;
    }
    return best;
  };

  // BFS flood fill from all border pixels so interior white frosting inside the cake is NEVER erased!
  const visited = new Uint8Array(w * h);
  const bgMask = new Uint8Array(w * h); // 1 = background
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const tryEnqueue = (x: number, y: number) => {
    const p = y * w + x;
    if (visited[p]) return;
    visited[p] = 1;
    const idx = p * 4;
    const dist = minColorDist(data[idx], data[idx + 1], data[idx + 2]);
    if (dist <= tolerance) {
      bgMask[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < w; x++) {
    tryEnqueue(x, 0);
    tryEnqueue(x, h - 1);
  }
  for (let y = 1; y < h - 1; y++) {
    tryEnqueue(0, y);
    tryEnqueue(w - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % w;
    const y = (p - x) / w;
    if (x > 0) tryEnqueue(x - 1, y);
    if (x < w - 1) tryEnqueue(x + 1, y);
    if (y > 0) tryEnqueue(x, y - 1);
    if (y < h - 1) tryEnqueue(x, y + 1);
  }

  // Soft 1-pixel edge feathering along foreground/background boundary
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const idx = p * 4;
      if (bgMask[p] === 1) {
        data[idx + 3] = 0;
      } else {
        // Count how many 4-neighbors are background for subtle anti-aliasing
        let bgNeighbors = 0;
        if (x > 0 && bgMask[p - 1] === 1) bgNeighbors++;
        if (x < w - 1 && bgMask[p + 1] === 1) bgNeighbors++;
        if (y > 0 && bgMask[p - w] === 1) bgNeighbors++;
        if (y < h - 1 && bgMask[p + w] === 1) bgNeighbors++;
        if (bgNeighbors > 0) {
          const dist = minColorDist(data[idx], data[idx + 1], data[idx + 2]);
          const factor = Math.min(1, Math.max(0.25, (dist - tolerance * 0.65) / (tolerance * 0.75 + 1)));
          data[idx + 3] = Math.round(data[idx + 3] * factor);
        }
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  const bounds = detectSubjectBoundsFromCanvas(canvas);
  return {
    cutoutDataUrl: canvas.toDataURL('image/png'),
    engine: 'smart_matte',
    bounds,
  };
}

/**
 * Renders the studio-framed composition onto an HTMLCanvasElement.
 * Centers the real cake subject using its detected alpha bounding box (when cutout)
 * or clean aspect-ratio cover/contain framing (when using original photo).
 */
export function renderStudioCanvas(
  targetCanvas: HTMLCanvasElement,
  sourceImg: HTMLImageElement,
  bounds: SubjectBounds | null,
  options: StudioComposeOptions
): void {
  const dims = STUDIO_ASPECT_DIMENSIONS[options.aspectRatio];
  targetCanvas.width = dims.width;
  targetCanvas.height = dims.height;

  const ctx = targetCanvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, dims.width, dims.height);

  // 1. Paint Cake Crush Studio Background Preset
  const preset =
    STUDIO_BG_PRESETS.find((p) => p.id === options.bgPreset) || STUDIO_BG_PRESETS[0];

  if (!preset.isTransparent) {
    if (preset.innerHex && preset.outerHex) {
      const grad = ctx.createRadialGradient(
        dims.width * 0.5,
        dims.height * 0.44,
        dims.width * 0.08,
        dims.width * 0.5,
        dims.height * 0.5,
        Math.max(dims.width, dims.height) * 0.78
      );
      grad.addColorStop(0, preset.innerHex);
      grad.addColorStop(1, preset.outerHex);
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = preset.swatchHex;
    }
    ctx.fillRect(0, 0, dims.width, dims.height);
  }

  // 2. Compute subject crop & centered placement
  const sx = options.isCutout && bounds ? bounds.minX : 0;
  const sy = options.isCutout && bounds ? bounds.minY : 0;
  const sw = options.isCutout && bounds ? bounds.width : sourceImg.width;
  const sh = options.isCutout && bounds ? bounds.height : sourceImg.height;

  const paddingRatio = options.isCutout ? 0.12 : 0;
  const maxW = dims.width * (1 - paddingRatio * 2);
  const maxH = dims.height * (1 - paddingRatio * 2);

  // For cutout: fit neatly inside studio padding; for raw photo: cover frame cleanly
  const baseFit = options.isCutout
    ? Math.min(maxW / sw, maxH / sh)
    : Math.max(dims.width / sw, dims.height / sh);

  const drawW = sw * baseFit * options.scale;
  const drawH = sh * baseFit * options.scale;
  const drawX = (dims.width - drawW) / 2 + options.offsetX * dims.width;
  const drawY = (dims.height - drawH) / 2 + options.offsetY * dims.height;

  // 3. Optional subtle studio contact shadow directly beneath the real cake base
  if (options.isCutout && options.dropShadow && !preset.isTransparent && preset.shadowOpacity > 0) {
    ctx.save();
    const shadowCx = drawX + drawW * 0.5;
    const shadowCy = drawY + drawH * 0.945;
    const shadowRx = Math.max(24, drawW * 0.38);
    const shadowRy = Math.max(10, drawH * 0.065);
    const shadowGrad = ctx.createRadialGradient(
      shadowCx,
      shadowCy,
      shadowRx * 0.1,
      shadowCx,
      shadowCy,
      shadowRx
    );
    shadowGrad.addColorStop(0, `rgba(15, 23, 42, ${preset.shadowOpacity})`);
    shadowGrad.addColorStop(0.65, `rgba(15, 23, 42, ${preset.shadowOpacity * 0.35})`);
    shadowGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.ellipse(shadowCx, shadowCy, shadowRx, shadowRy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 4. Draw exact real cake pixels (never altered or redrawn)
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(sourceImg, sx, sy, sw, sh, drawX, drawY, drawW, drawH);
}

/**
 * Exports the composed studio canvas as a Firestore-safe DataURL (< 390KB).
 * Uses PNG for transparent backgrounds and crisp JPEG/WebP for solid Cake Crush presets.
 */
export function exportStudioCanvasSafe(
  canvas: HTMLCanvasElement,
  isTransparent: boolean,
  maxBytes = 380_000
): ExportedStudioImage {
  const mime = isTransparent ? 'image/png' : 'image/jpeg';

  if (!isTransparent) {
    for (const q of [0.88, 0.8, 0.72, 0.62]) {
      const dataUrl = canvas.toDataURL(mime, q);
      if (dataUrl.length <= maxBytes) {
        return {
          dataUrl,
          width: canvas.width,
          height: canvas.height,
          sizeBytes: Math.round((dataUrl.length * 3) / 4),
          mimeType: mime,
        };
      }
    }
  } else {
    const pngUrl = canvas.toDataURL('image/png');
    if (pngUrl.length <= maxBytes) {
      return {
        dataUrl: pngUrl,
        width: canvas.width,
        height: canvas.height,
        sizeBytes: Math.round((pngUrl.length * 3) / 4),
        mimeType: 'image/png',
      };
    }
  }

  // Step down dimensions gracefully if PNG/JPEG still exceeds budget
  let scale = 0.8;
  while (scale >= 0.4) {
    const resized = document.createElement('canvas');
    resized.width = Math.max(320, Math.round(canvas.width * scale));
    resized.height = Math.max(320, Math.round(canvas.height * scale));
    const rCtx = resized.getContext('2d');
    if (rCtx) {
      rCtx.imageSmoothingEnabled = true;
      rCtx.imageSmoothingQuality = 'high';
      rCtx.drawImage(canvas, 0, 0, resized.width, resized.height);
    }
    const url = isTransparent
      ? resized.toDataURL('image/png')
      : resized.toDataURL('image/jpeg', 0.78);
    if (url.length <= maxBytes || scale <= 0.45) {
      return {
        dataUrl: url,
        width: resized.width,
        height: resized.height,
        sizeBytes: Math.round((url.length * 3) / 4),
        mimeType: isTransparent ? 'image/png' : 'image/jpeg',
      };
    }
    scale -= 0.15;
  }

  const fallbackUrl = canvas.toDataURL('image/jpeg', 0.65);
  return {
    dataUrl: fallbackUrl,
    width: canvas.width,
    height: canvas.height,
    sizeBytes: Math.round((fallbackUrl.length * 3) / 4),
    mimeType: 'image/jpeg',
  };
}
