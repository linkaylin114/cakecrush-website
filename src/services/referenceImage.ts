/**
 * Shrinks a customer's reference photo so it fits inside an order document.
 *
 * Reference images travel as data URLs inside orderRequests/{code}, and a
 * Firestore document is capped at 1 MiB for the whole order (every cart item
 * included). Phone photos are usually 2-5 MB, so we downscale and re-encode
 * as JPEG until the data URL is under `maxChars`.
 */

/** Largest original file we try to read at all. */
export const REFERENCE_IMAGE_MAX_INPUT_BYTES = 15 * 1024 * 1024;

/** Data URL budget per reference image (~150 KB of JPEG). */
const DEFAULT_MAX_CHARS = 200_000;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('decode_failed'));
    img.src = src;
  });
}

function encode(img: HTMLImageElement, maxDimension: number, quality: number): string {
  const scale = Math.min(1, maxDimension / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas_unavailable');
  // JPEG has no alpha: paint white first so transparent PNGs don't turn black.
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL('image/jpeg', quality);
}

export async function compressReferenceImage(
  file: File,
  maxChars = DEFAULT_MAX_CHARS
): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);
    let smallest = '';
    for (const dim of [1280, 1024, 800, 640, 480]) {
      for (const q of [0.82, 0.7, 0.58]) {
        const url = encode(img, dim, q);
        if (url.length <= maxChars) return url;
        if (!smallest || url.length < smallest.length) smallest = url;
      }
    }
    return smallest;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
