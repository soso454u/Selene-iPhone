// Non-invasive update checker for fixed-version users.
// Fetches manifest.json (multi-CDN) or GitHub Releases API on user request.

const REPO_OWNER = 'soso454u';
const REPO_NAME = 'Selene-iPhone';
const REPO_SLUG = `${REPO_OWNER}/${REPO_NAME}`;
const JSDELIVR_HOSTS = Object.freeze(['gcore.jsdelivr.net', 'fastly.jsdelivr.net', 'cdn.jsdelivr.net']);
const PROTO = 'https://';

const DEFAULT_MANIFEST_URLS = Object.freeze([
    `${PROTO}raw.githubusercontent.com/${REPO_SLUG}/main/dist/manifest.json`,
    ...JSDELIVR_HOSTS.map(host => `${PROTO}${host}/gh/${REPO_SLUG}@main/dist/manifest.json`),
]);
const GITHUB_RELEASE_URL = `${PROTO}api.github.com/repos/${REPO_SLUG}/releases/latest`;
const REPO_RELEASES_PAGE = `${PROTO}github.com/${REPO_SLUG}/releases`;

function parseSemver(raw) {
    const clean = String(raw || '').trim().replace(/^v/i, '');
    const match = clean.match(/^(\d+)\.(\d+)\.(\d+)(?:[-+].*)?$/);
    if (!match) return null;
    return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function compareSemver(a, b) {
    const pa = parseSemver(a);
    const pb = parseSemver(b);
    if (!pa || !pb) return 0;
    for (let i = 0; i < 3; i++) {
        if (pa[i] !== pb[i]) return pa[i] > pb[i] ? 1 : -1;
    }
    return 0;
}

function buildFixedImportSnippet(version, ref = '') {
    const cleanVer = String(version || '').trim().replace(/^v/i, '');
    const targetRef = /^[0-9a-f]{40}$/.test(ref) ? ref : /^\d+\.\d+\.\d+$/.test(cleanVer) ? `v${cleanVer}` : 'main';
    return `import '${PROTO}${JSDELIVR_HOSTS[0]}/gh/${REPO_SLUG}@${targetRef}/dist/index.js';`;
}

function buildBootstrapImportSnippet() {
    return `import '${PROTO}${JSDELIVR_HOSTS[0]}/gh/${REPO_SLUG}@main/dist/loader.js';`;
}

async function fetchJsonWithTimeout(fetchImpl, url, timeoutMs, signal) {
    if (signal?.aborted) return null;
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const abort = () => controller?.abort();
    signal?.addEventListener('abort', abort, { once: true });
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
        const res = await fetchImpl(url, {
            method: 'GET',
            cache: 'no-store',
            headers: { Accept: 'application/json' },
            ...(controller ? { signal: controller.signal } : {}),
        });
        if (!res || !res.ok) return null;
        return await res.json();
    } catch {
        return null;
    } finally {
        signal?.removeEventListener('abort', abort);
        if (timer) clearTimeout(timer);
    }
}

async function checkForUpdate({
    currentVersion,
    fetchImpl = typeof fetch === 'function' ? fetch : null,
    manifestUrls = DEFAULT_MANIFEST_URLS,
    releaseApiUrl = GITHUB_RELEASE_URL,
    timeoutMs = 3000,
    signal,
    now = Date.now(),
} = {}) {
    const current = String(currentVersion || '').trim().replace(/^v/i, '');
    if (!fetchImpl) {
        return { status: 'error', currentVersion: current, error: '当前环境不支持网络检查。' };
    }
    const bust = Math.floor(now / 60000);
    let latestVersion = '';
    let latestRef = '';
    let releaseDate = '';
    let changelog = [];
    let source = '';
    for (const base of manifestUrls) {
        const url = `${base}${base.includes('?') ? '&' : '?'}t=${bust}`;
        const data = await fetchJsonWithTimeout(fetchImpl, url, timeoutMs, signal);
        if (data && typeof data.version === 'string' && /^v?\d+\.\d+\.\d+$/.test(data.version)) {
            latestVersion = data.version.replace(/^v/i, '');
            latestRef = `v${latestVersion}`;
            releaseDate = typeof data.releaseDate === 'string' ? data.releaseDate : (typeof data.builtAt === 'string' ? data.builtAt.slice(0, 10) : '');
            changelog = Array.isArray(data.changelog) ? data.changelog.filter(x => typeof x === 'string').slice(0, 8) : [];
            source = 'manifest';
            break;
        }
    }
    if (!latestVersion && releaseApiUrl) {
        const rel = await fetchJsonWithTimeout(fetchImpl, releaseApiUrl, timeoutMs, signal);
        const tag = rel?.tag_name || rel?.name || '';
        if (tag && /^v?\d+\.\d+\.\d+$/.test(tag)) {
            latestVersion = tag.replace(/^v/i, '');
            latestRef = tag.startsWith('v') ? tag : `v${latestVersion}`;
            releaseDate = typeof rel.published_at === 'string' ? rel.published_at.slice(0, 10) : '';
            changelog = typeof rel.body === 'string'
                ? rel.body.split(/\r?\n/).map(line => line.replace(/^[-*•\s]+/, '').trim()).filter(Boolean).slice(0, 8)
                : [];
            source = 'github';
        }
    }
    if (!latestVersion) {
        return {
            status: 'error',
            currentVersion: current,
            releaseUrl: REPO_RELEASES_PAGE,
            error: '暂时无法连接更新源，请检查网络或直接访问 GitHub Releases。',
        };
    }
    const cmp = compareSemver(latestVersion, current);
    return {
        status: cmp > 0 ? 'update-available' : 'up-to-date',
        currentVersion: current,
        latestVersion,
        latestRef,
        releaseDate,
        changelog,
        source,
        snippet: buildFixedImportSnippet(latestVersion, latestRef),
        bootstrapSnippet: buildBootstrapImportSnippet(),
        releaseUrl: REPO_RELEASES_PAGE,
    };
}

module.exports = {
    REPO_OWNER,
    REPO_NAME,
    REPO_SLUG,
    JSDELIVR_HOSTS,
    DEFAULT_MANIFEST_URLS,
    GITHUB_RELEASE_URL,
    REPO_RELEASES_PAGE,
    parseSemver,
    compareSemver,
    buildFixedImportSnippet,
    buildBootstrapImportSnippet,
    checkForUpdate,
};
