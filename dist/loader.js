// Selene手机 · 轻量引导壳（Bootstrap Loader）+ 多源回退
// 启动时通过短缓存 manifest.json 解析最新不可变 @vX.Y.Z 资源，绕开 @main 长缓存并在多 CDN 间自动回退。
;(async function seleneBootstrap() {
  'use strict';
  const PROTO = 'https://';
  const REPO = 'soso454u/Selene-iPhone';
  const CDN_HOSTS = ["gcore.jsdelivr.net","fastly.jsdelivr.net","cdn.jsdelivr.net"];
  const RAW = PROTO + 'raw.githubusercontent.com/' + REPO + '/main/dist/manifest.json';
  const bucket = Math.floor(Date.now() / 300000);

  async function fetchManifest(url) {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 2500) : null;
    try {
      const res = await fetch(url, { cache: 'no-store', ...(controller ? { signal: controller.signal } : {}) });
      if (!res.ok) return null;
      const data = await res.json();
      return data?.entry === 'dist/index.js' && /^v[0-9]+[.][0-9]+[.][0-9]+$/.test(data.ref) && data.ref === 'v' + data.version ? data : null;
    } catch {
      return null;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  const manifestUrls = [
    RAW + '?t=' + bucket,
    ...CDN_HOSTS.map(h => PROTO + h + '/gh/' + REPO + '@main/dist/manifest.json?t=' + bucket),
  ];
  let ref = 'main';
  const entry = 'dist/index.js';
  for (const url of manifestUrls) {
    const data = await fetchManifest(url);
    if (data) { ref = data.ref; break; }
  }

  const entryUrls = [
    ...CDN_HOSTS.map(h => PROTO + h + '/gh/' + REPO + '@' + ref + '/' + entry),
  ];
  if (ref !== 'main') {
    entryUrls.push(...CDN_HOSTS.map(h => PROTO + h + '/gh/' + REPO + '@main/' + entry));
  }

  let lastErr = null;
  for (const url of entryUrls) {
    try {
      await import(url);
      return;
    } catch (err) {
      lastErr = err;
    }
  }
  console.error('[Selene Bootstrap] 所有 CDN 源均加载失败：', lastErr);
})();
