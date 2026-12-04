// Adapted from the user's SillyTavern-Fanqie-Reader image preparation.
// https://github.com/soso454u/SillyTavern-Fanqie-Reader/blob/main/src/assets.js
const IMAGE_TARGET = 1280 * 1024;
const IMAGE_MAX = 2 * 1024 * 1024;
async function headerDimensions(file) {
  const bytes = new Uint8Array(await file.slice(0, 512 * 1024).arrayBuffer());
  const view = new DataView(bytes.buffer);
  if (bytes.length >= 24 && view.getUint32(0) === 0x89504e47) return [view.getUint32(16), view.getUint32(20)];
  if (bytes.length >= 30 && String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP') {
    const kind = String.fromCharCode(...bytes.slice(12, 16));
    const le24 = p => bytes[p] | bytes[p + 1] << 8 | bytes[p + 2] << 16;
    if (kind === 'VP8X') return [1 + le24(24), 1 + le24(27)];
    if (kind === 'VP8 ') return [view.getUint16(26, true) & 0x3fff, view.getUint16(28, true) & 0x3fff];
    if (kind === 'VP8L' && bytes[20] === 0x2f) return [1 + (bytes[21] | (bytes[22] & 0x3f) << 8), 1 + (bytes[22] >> 6 | bytes[23] << 2 | (bytes[24] & 0xf) << 10)];
  }
  if (bytes.length > 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    let p = 2;
    while (p + 8 < bytes.length) {
      if (bytes[p++] !== 0xff) break;
      while (bytes[p] === 0xff) p++;
      const marker = bytes[p++];
      if (marker === 0xda || marker === 0xd9) break;
      if (marker === 0x01 || marker >= 0xd0 && marker <= 0xd7) continue;
      if (p + 7 >= bytes.length) break;
      const length = view.getUint16(p);
      if (length < 2) break;
      if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) return [view.getUint16(p + 5), view.getUint16(p + 3)];
      p += length;
    }
  }
  return null;
}
async function prepareImage(host, file, { maxDimension = 2560, targetBytes = IMAGE_TARGET, compress = true } = {}) {
  if (!file) throw new Error('请先选择图片。');
  if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) throw new Error('请上传 JPG、PNG、WebP 或 GIF 图片。');
  if (file.size > 20 * 1024 * 1024) throw new Error('原图不能超过 20 MB。');
  const header = await headerDimensions(file);
  if (header && header[0] * header[1] > 32_000_000) throw new Error('图片像素不能超过 3200 万，请先缩小。');
  if (file.type === 'image/gif') {
    if (file.size > IMAGE_MAX) throw new Error('动图最大 2 MiB，请缩小 GIF 后再上传。');
    return { blob: file, originalBytes: file.size, optimized: false };
  }
  if (!compress) {
    if (file.size > IMAGE_MAX) throw new Error('自动压缩已关闭，原图最大 2 MiB；请开启自动压缩或选择较小图片。');
    return { blob: file, originalBytes: file.size, optimized: false };
  }
  const bitmap = await host.createImageBitmap(file);
  try {
    if (bitmap.width * bitmap.height > 32_000_000) throw new Error('图片像素不能超过 3200 万，请先缩小。');
    async function scale(max, quality) {
      const ratio = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
      const canvas = host.document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
      canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
      const dimensions = { width: canvas.width, height: canvas.height };
      canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      try {
        const blob = await new Promise((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('图片处理失败')), 'image/webp', quality));
        return { blob, ...dimensions };
      } finally { canvas.width = canvas.height = 0; }
    }
    // 小图保留原文件，动画 WebP 保留动画。
    const bytes = new Uint8Array(await file.slice(0, 24).arrayBuffer());
    const animated = file.type === 'image/webp' && bytes.length >= 21 && String.fromCharCode(...bytes.slice(12, 16)) === 'VP8X' && Boolean(bytes[20] & 2);
    if (animated) {
      if (file.size > IMAGE_MAX) throw new Error('动图最大 2 MiB，请缩小 WebP 后再上传。');
      return { blob: file, originalBytes: file.size, optimized: false };
    }
    if (file.size <= targetBytes && Math.max(bitmap.width, bitmap.height) <= maxDimension) {
      return { blob: file, width: bitmap.width, height: bitmap.height, originalBytes: file.size, optimized: false };
    }
    let best;
    const sizes = [...new Set([maxDimension, 2048, 1600, 1280, 1024, 768].map(size => Math.min(size, maxDimension, Math.max(bitmap.width, bitmap.height))))];
    for (const size of sizes) {
      // 优先 0.92 清晰度；先用温和的质量调整，再逐步缩小分辨率。
      for (const quality of [.92, .88, .84]) {
        const candidate = await scale(size, quality);
        if (!best || candidate.blob.size < best.blob.size) best = candidate;
        if (candidate.blob.size <= targetBytes) return { ...candidate, originalBytes: file.size, optimized: true };
      }
    }
    if (best.blob.size > IMAGE_MAX) throw new Error('此浏览器未能将图片压缩到合适体积，请更换图片或浏览器。');
    return { ...best, originalBytes: file.size, optimized: true };
  } finally { bitmap.close(); }
}
async function uploadImage(host, file, options) {
    const result = await prepareImage(host, file, options);
    const data = await new Promise((resolve, reject) => {
        const reader = new host.FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('图片读取失败，请重新选择。'));
        reader.readAsDataURL(result.blob);
    });
    return { ...result, data };
}
function uploadSummary(result) {
    const size = bytes => (bytes / 1024).toFixed(0) + ' KiB';
    return result.optimized ? '已压缩 ' + size(result.originalBytes) + ' → ' + size(result.blob.size) : '图片 ' + size(result.blob.size);
}
module.exports = { prepareImage, uploadImage, uploadSummary, headerDimensions };
