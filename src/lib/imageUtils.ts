export interface NormalizedCropRect {
  x: number; // 0..1
  y: number; // 0..1
  w: number; // 0..1
  h: number; // 0..1
}

export function compressCanvasImage(canvas: HTMLCanvasElement, maxLength = 320000): string {
  let quality = 0.85;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  while (dataUrl.length > maxLength && quality > 0.35) {
    quality -= 0.12;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }
  if (dataUrl.length > maxLength) {
    const scaled = document.createElement('canvas');
    scaled.width = Math.max(120, Math.round(canvas.width * 0.72));
    scaled.height = Math.max(120, Math.round(canvas.height * 0.72));
    const ctx = scaled.getContext('2d');
    if (ctx) {
      ctx.drawImage(canvas, 0, 0, scaled.width, scaled.height);
      dataUrl = scaled.toDataURL('image/jpeg', 0.68);
    }
  }
  return dataUrl.slice(0, 390000);
}

export async function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

export async function cropImageDataUrl(
  src: string,
  crop: NormalizedCropRect
): Promise<{ dataUrl: string; width: number; height: number }> {
  const img = await loadImageElement(src);
  const sx = Math.max(0, Math.round(crop.x * img.naturalWidth));
  const sy = Math.max(0, Math.round(crop.y * img.naturalHeight));
  const sw = Math.max(20, Math.min(img.naturalWidth - sx, Math.round(crop.w * img.naturalWidth)));
  const sh = Math.max(20, Math.min(img.naturalHeight - sy, Math.round(crop.h * img.naturalHeight)));

  const maxDim = 1200;
  const scale = Math.min(1, maxDim / Math.max(sw, sh));
  const outW = Math.max(20, Math.round(sw * scale));
  const outH = Math.max(20, Math.round(sh * scale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D indisponível para recorte.');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, outW, outH);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);

  return {
    dataUrl: compressCanvasImage(canvas),
    width: outW,
    height: outH,
  };
}
