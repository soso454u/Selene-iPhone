// Lightweight on-demand chunk loader for low-frequency modules.
// Supports relative URL resolution from dist/index.js with multi-CDN fallback,
// while returning synchronously when embedded in standalone or test bundles.

const REPO_OWNER = 'soso454u';
const REPO_NAME = 'Selene-iPhone';
const REPO_SLUG = `${REPO_OWNER}/${REPO_NAME}`;
const PROTO = 'https://';
const CDN_FALLBACK_BASES = Object.freeze([
    `${PROTO}gcore.jsdelivr.net/gh/${REPO_SLUG}`,
    `${PROTO}fastly.jsdelivr.net/gh/${REPO_SLUG}`,
    `${PROTO}cdn.jsdelivr.net/gh/${REPO_SLUG}`,
]);

const chunkCache = new Map();

function resolveChunkUrls(name, { baseUrl = '', version = '', hash = '' } = {}) {
    const safeName = String(name || '').replace(/[^a-z0-9_-]/gi, '');
    if (!safeName) return [];
    const suffix = hash ? `?v=${encodeURIComponent(hash)}` : '';
    const urls = [];
    if (baseUrl) {
        try {
            urls.push(new URL(`./chunks/${safeName}.js${suffix}`, baseUrl).href);
        } catch {}
    }
    const ref = version ? `@v${String(version).replace(/^v/i, '')}` : '@main';
    for (const cdn of CDN_FALLBACK_BASES) {
        urls.push(`${cdn}${ref}/dist/chunks/${safeName}.js${suffix}`);
    }
    return [...new Set(urls)];
}

async function loadOptionalChunk(name, {
    embedded = null,
    baseUrl = '',
    version = '',
    hash = '',
    importer = null,
} = {}) {
    if (embedded != null) return embedded;
    const key = `${name}:${hash || version || 'latest'}`;
    if (chunkCache.has(key)) return chunkCache.get(key);
    const urls = resolveChunkUrls(name, { baseUrl, version, hash });
    // Relative imports follow the original version, local preview or alternate CDN.
    if (!baseUrl && !importer && /^[a-z0-9_-]+$/i.test(name)) urls.unshift(`./chunks/${name}.js?v=${encodeURIComponent(hash || version)}`);
    const doImport = importer || (url => import(url));
    const pending = (async () => {
        let lastError = null;
        for (const url of urls) {
            try {
                const mod = await doImport(url);
                const payload = mod?.default ?? mod;
                if (payload != null) return payload;
            } catch (err) {
                lastError = err;
            }
        }
        chunkCache.delete(key);
        throw lastError || new Error(`无法加载按需模块：${name}`);
    })();
    chunkCache.set(key, pending);
    return pending;
}

function clearChunkCache() {
    chunkCache.clear();
}

module.exports = {
    CDN_FALLBACK_BASES,
    resolveChunkUrls,
    loadOptionalChunk,
    clearChunkCache,
};
