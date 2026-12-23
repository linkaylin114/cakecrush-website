/** Firestore documents stop at 1 MB, and smaller photos load faster too. */
const MAX_LENGTH = 700_000;

/** Always JPEG: chat apps do not all show WebP in link previews. */
export async function compressBlogImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('Tệp này không phải ảnh hợp lệ.');
  });
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  for (const [width, quality] of [[1600, 0.82], [1600, 0.7], [1280, 0.7], [1000, 0.62], [800, 0.55]]) {
    const scale = Math.min(1, width / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (dataUrl.length <= MAX_LENGTH) return dataUrl;
  }
  throw new Error('Ảnh quá nặng, bạn thử ảnh khác nhé.');
}
