/* 图片压缩：上传时 resize + JPEG 压缩，避免 base64 超 codex server.mjs 的 1MB body 限制 */

export async function fileToCompressedDataURL(
  file: File,
  maxDim = 1280,
  quality = 0.85,
): Promise<string> {
  // 1. 读成 dataURL
  const dataUrl = await new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = rej;
    r.readAsDataURL(file);
  });

  // 2. 加载图片
  const img = await new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = dataUrl;
  });

  // 3. resize（保持比例，最长边 ≤ maxDim）
  let { width, height } = img;
  if (img.width > 0 && (width > maxDim || height > maxDim)) {
    const ratio = Math.min(maxDim / width, maxDim / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  // 4. canvas 绘制 + JPEG 压缩
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl; // fallback 原图
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', quality);
}
