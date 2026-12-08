const { regexes } = require('./bundled.cjs');

const STICKERS = Object.fromEntries([...regexes.map(entry => entry.replaceString).join('\n').matchAll(/\.im-sticker\[data-name="([^"]+)"\]\{background-image:url\("(https?:\/\/[^"\s]+)"\)/g)].map(match => [match[1], match[2]]));
const PLATFORMS = { moments: '朋友圈', redbook: '小红书', douyin: '抖音', weibo: '微博', forum: '论坛', x: 'X' };
const platformId = value => ['Twitter', '推特', 'twitter', 'X'].includes(value) ? 'x' : Object.keys(PLATFORMS).find(key => key === value || PLATFORMS[key] === value) || 'moments';
const xSideStory = row => row?.thread === 'x' && row.payload?.sideStory === true;
const xHandle = value => typeof value === 'string' && /^@[A-Za-z0-9_]{1,15}$/.test(value) ? value : '';
const safeUrl = value => { try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : ''; } catch { return ''; } };
const stickerSource = value => safeUrl(value) || (typeof value === 'string' && value.length <= 3 * 1024 * 1024 && /^data:image\/(png|jpeg|webp|gif);base64,[a-zA-Z0-9+/=]+$/.test(value) ? value : '');
function uniqueStickerName(value, customStickers = []) {
    const base = String(value || '').trim().slice(0, 40);
    if (!base) return '';
    const normalize = name => name.normalize('NFKC').trim().toLowerCase();
    const taken = new Set([...Object.keys(STICKERS), ...customStickers.map(item => item.name)].map(normalize));
    let name = base;
    let index = 2;
    while (taken.has(normalize(name))) {
        const suffix = ' · ' + index++;
        name = base.slice(0, 40 - suffix.length).trimEnd() + suffix;
    }
    return name;
}

function stickerUrl(name, src, customStickers) {
    const key = typeof name === 'string' ? name.trim() : '';
    return stickerSource(src) || stickerSource(customStickers?.find(item => item.name === key)?.url) || (Object.hasOwn(STICKERS, key) ? STICKERS[key] : '');
}

function mediaData(body, attrs, entities) {
    const text = value => entities(String(value ?? '').replace(/<[^>]*>/g, '')).trim();
    const components = [...body.matchAll(/<(trans|reply|photo|video|voice|sticker|loc|red|pay|call|file|link|sys)\b([^>]*?)(?:\/>|>([\s\S]*?)<\/\1>)/gi)].map(match => ({ type: match[1].toLowerCase(), fields: attrs(match[2]), text: text(match[3]) }));
    const caption = text(body.replace(/<(trans|reply|photo|video|voice|sticker|loc|red|pay|call|file|link|sys)\b[^>]*?(?:\/>|>[\s\S]*?<\/\1>)/gi, ''));
    return { components, caption, raw: body, text: text(body) };
}

function socialData(body, attrs, entities) {
    const strip = value => entities(String(value ?? '').replace(/<[^>]*>/g, '')).trim();
    const get = tag => strip(body.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'))?.[1]);
    return { title: get('s-title'), text: get('s-text'), tags: get('s-tags'), location: get('s-location'), avatar: safeUrl(attrs(body.match(/<s-avatar\b([^>]*)>/i)?.[1] || '').src), repost: get('s-repost'), repostName: attrs(body.match(/<s-repost\b([^>]*)>/i)?.[1] || '').name || '', commentCount: attrs(body.match(/<s-comments\b([^>]*)>/i)?.[1] || '').count,
        media: [...body.matchAll(/<(s-image|s-video)\b([^>]*?)(?:\/>|>([\s\S]*?)<\/\1>)/gi)].map(match => ({ type: match[1], fields: { ...attrs(match[2]), src: safeUrl(attrs(match[2]).src) }, text: strip(match[3]) })),
        likes: get('s-likes'), counts: [...body.matchAll(/<s-count\b([^>]*)>([\s\S]*?)<\/s-count>/gi)].map(match => ({ ...attrs(match[1]), text: strip(match[2]) })).filter(count => ['点赞', '评论', '收藏', '分享', '转发'].includes(count.kind) && /^\d+(?:\.\d+)?(?:万|亿|[kKmM])?\+?$/.test(count.text)),
        comments: [...body.matchAll(/<s-comment\b([^>]*)>([\s\S]*?)<\/s-comment>/gi)].map(match => ({ ...attrs(match[1]), text: strip(match[2]) })), raw: body };
}

// Page rows are immutable snapshots. Index once for all cards in that page,
// retaining input order for comments and equal-stamp reaction toggles.
class SocialIndex {
    constructor(rows) {
        this.targets = new Map();
        this.follows = new Map();
        this.cache = new WeakMap();
        const add = (map, key, entry) => {
            if (!map.has(key)) map.set(key, []);
            map.get(key).push(entry);
        };
        rows.forEach((row, index) => {
            const entry = { row, index };
            add(this.targets, row.target, entry);
            if (row.kind === 'follow') for (const id of new Set(row.participants || [])) add(this.follows, id, entry);
        });
    }
    relatedEntries(post) {
        const primary = this.targets.get(post.id) || [];
        const secondary = post.reference && post.reference !== post.id ? this.targets.get(post.reference) || [] : [];
        if (!secondary.length) return primary;
        if (!primary.length) return secondary;
        const merged = [];
        let i = 0, j = 0;
        while (i < primary.length || j < secondary.length) {
            merged.push(j >= secondary.length || i < primary.length && primary[i].index < secondary[j].index ? primary[i++] : secondary[j++]);
        }
        return merged;
    }
    related(post, kind) {
        return this.relatedEntries(post).filter(({ row }) => !kind || row.kind === kind).map(({ row }) => row);
    }
    reactions(post, kind) {
        let cached = this.cache.get(post);
        if (!cached) { cached = new Map(); this.cache.set(post, cached); }
        if (!cached.has(kind)) {
            const entries = kind === 'follow' ? this.follows.get(post.speakerId) || [] : this.relatedEntries(post);
            const latest = new Map();
            const ordered = entries.filter(({ row }) => !row.deleted && row.kind === kind).sort((a, b) => a.row.stamp - b.row.stamp || a.index - b.index);
            for (const { row } of ordered) latest.set(row.speakerId, row);
            cached.set(kind, [...latest.values()].filter(row => row.payload?.reactionActive !== false));
        }
        return cached.get(kind);
    }
}

function reactions(rows, post, kind) {
    return new SocialIndex(rows).reactions(post, kind);
}

function notificationRows(rows, prefs, player) {
    const cleared = Number(prefs?.notificationsClearedThrough) || 0;
    return rows.filter(row => row.speakerId !== player && row.stamp > cleared && !prefs?.muted?.includes(row.thread));
}

module.exports = { STICKERS, PLATFORMS, platformId, xSideStory, xHandle, safeUrl, stickerSource, stickerUrl, uniqueStickerName, mediaData, socialData, SocialIndex, reactions, notificationRows };
