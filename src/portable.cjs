const { cleanExtra, mergeExtra } = require('./extra-data.cjs');
const { DEFAULTS, phoneSettings } = require('./context.cjs');
const { configuration, IMAGE_DEFAULTS } = require('./image-service.cjs');
const { fingerprint } = require('./resources.cjs');
const { cleanLife } = require('./life-data.cjs');

// Connection settings and credentials stay on the receiving device.
const CONNECTION_KEYS = new Set(['realLink','focusNotify','naturalChat','classicTopBar','mergedApps','compactGames','liveIsland','storyAuto','storyAutoMode','storyAutoProfile','apiMode', 'base', 'model', 'temperature', 'output', 'outputLimitVersion', 'streaming', 'apiProfiles', 'activeApiProfile', 'lightApiProfile', 'lightApiTasks', 'platformApis', 'onboardingDone']);
const EXPORTABLE_PREF_KEYS = Object.keys(DEFAULTS).filter(key => !['apiMode', 'base', 'model', 'temperature', 'output', 'outputLimitVersion', 'streaming', 'apiProfiles', 'activeApiProfile', 'lightApiProfile', 'lightApiTasks', 'platformApis', 'storyAutoProfile', 'onboardingDone'].includes(key));
const SETTINGS_KEYS = Object.keys(DEFAULTS).filter(key => !CONNECTION_KEYS.has(key));
const IMAGE_KEYS = Object.keys(IMAGE_DEFAULTS).filter(key => !['provider', 'format', 'endpoint', 'upstreamEndpoint', 'modelsEndpoint', 'model', 'token', 'upstreamKey'].includes(key));
const PREF_KEYS = ['chatBackgrounds', 'seen', 'pins', 'muted', 'hiddenBefore', 'hiddenSocial', 'postSync', 'notificationsClearedThrough', 'deletedContacts', 'deletedThreads', 'life', 'extra', 'reactions', 'charLocks', 'unreadMarks', 'walletStates', 'browserPages', 'charThemes'];
const ALLOWED_CHAR_THEMES = new Set(['auto', 'noir', 'warm', 'vivid', 'cyber', 'ink', 'sunset']);
const ALLOWED_REACTIONS = new Set(['❤️', '😂', '🥰', '👍', '❓', '😭']);
const ALLOWED_WALLET_STATES = new Set(['已领取', '已收款', '已退还']);
const safeKeys = value => Object.keys(value || {}).filter(key => !['__proto__', 'constructor', 'prototype'].includes(key));
const pick = (value, keys) => Object.fromEntries(keys.filter(key => Object.hasOwn(value || {}, key)).map(key => [key, value[key]]));

function cleanCharLocks(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const out = {};
    for (const key of safeKeys(raw).slice(0, 60)) {
        const entry = raw[key];
        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
        const pin = typeof entry.pin === 'string' && /^\d{4}$/.test(entry.pin) ? entry.pin : '';
        if (!pin) continue;
        out[key] = {
            enabled: entry.enabled === true,
            pin,
            clue1: typeof entry.clue1 === 'string' ? entry.clue1.trim().slice(0, 120) : '',
            clue2: typeof entry.clue2 === 'string' ? entry.clue2.trim().slice(0, 120) : '',
        };
    }
    return out;
}

function cleanBrowserPages(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    for (const item of raw) {
        if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
        const query = typeof item.query === 'string' ? item.query.trim().slice(0, 80) : '';
        if (!query) continue;
        const id = typeof item.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 80) : `bp:${out.length}`;
        const createdAt = Number.isFinite(Number(item.createdAt)) ? Number(item.createdAt) : 0;
        const cleanText = (val, max) => typeof val === 'string' ? val.trim().slice(0, max) : '';
        const enc = item.encyclopedia && typeof item.encyclopedia === 'object' && !Array.isArray(item.encyclopedia) ? {
            title: cleanText(item.encyclopedia.title, 80),
            subtitle: cleanText(item.encyclopedia.subtitle, 100),
            summary: cleanText(item.encyclopedia.summary, 600),
            facts: Array.isArray(item.encyclopedia.facts)
                ? item.encyclopedia.facts.slice(0, 8).map(f => f && typeof f === 'object' ? { label: cleanText(f.label, 30), value: cleanText(f.value, 100) } : null).filter(f => f && f.label && f.value)
                : [],
        } : null;
        const forum = item.forum && typeof item.forum === 'object' && !Array.isArray(item.forum) ? {
            board: cleanText(item.forum.board, 40),
            title: cleanText(item.forum.title, 100),
            author: cleanText(item.forum.author, 40),
            body: cleanText(item.forum.body, 800),
            replies: Array.isArray(item.forum.replies)
                ? item.forum.replies.slice(0, 20).map(r => r && typeof r === 'object' ? {
                    floor: cleanText(r.floor, 12),
                    user: cleanText(r.user, 40),
                    text: cleanText(r.text, 400),
                    likes: Math.max(0, Math.min(999999, Math.floor(Number(r.likes) || 0))),
                } : null).filter(r => r && r.text)
                : [],
        } : null;
        const results = Array.isArray(item.results)
            ? item.results.slice(0, 10).map(r => r && typeof r === 'object' ? {
                title: cleanText(r.title, 100),
                site: cleanText(r.site, 50),
                snippet: cleanText(r.snippet, 300),
                content: cleanText(r.content, 1200),
                time: cleanText(r.time, 40),
            } : null).filter(r => r && r.title)
            : [];
        const related = Array.isArray(item.related)
            ? item.related.slice(0, 8).map(s => cleanText(s, 40)).filter(Boolean)
            : [];
        const anchor = item.anchor && typeof item.anchor === 'object' && !Array.isArray(item.anchor)
            && Number.isSafeInteger(item.anchor.length) && item.anchor.length >= 0
            && typeof item.anchor.key === 'string' && /^(?:root|[a-z0-9]+:[a-z0-9]+)$/.test(item.anchor.key)
            ? { length: item.anchor.length, key: item.anchor.key }
            : null;
        out.push({
            id, query, createdAt,
            rpTime: cleanText(item.rpTime, 80),
            ...(anchor ? { anchor } : {}),
            encyclopedia: enc && (enc.title || enc.summary) ? enc : null,
            forum: forum && (forum.title || forum.body || forum.replies.length) ? forum : null,
            results,
            related,
        });
        if (out.length >= 25) break;
    }
    return out;
}

function cleanCharThemes(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const out = {};
    for (const key of safeKeys(raw).slice(0, 60)) {
        const value = raw[key];
        if (typeof value === 'string' && ALLOWED_CHAR_THEMES.has(value)) out[key] = value;
    }
    return out;
}

function portablePrefs(input) {
    const prefs = pick(input, PREF_KEYS);
    if (Object.hasOwn(prefs, 'life')) prefs.life = cleanLife(prefs.life);
    if (Object.hasOwn(prefs,'extra')) prefs.extra=cleanExtra(prefs.extra);
    if (Object.hasOwn(prefs, 'reactions')) {
        const raw = prefs.reactions;
        prefs.reactions = raw && typeof raw === 'object' && !Array.isArray(raw)
            ? Object.fromEntries(safeKeys(raw).filter(key => ALLOWED_REACTIONS.has(raw[key])).slice(-500).map(key => [key, raw[key]]))
            : {};
    }
    if (Object.hasOwn(prefs, 'charLocks')) prefs.charLocks = cleanCharLocks(prefs.charLocks);
    if (Object.hasOwn(prefs, 'unreadMarks')) {
        const raw = prefs.unreadMarks;
        prefs.unreadMarks = raw && typeof raw === 'object' && !Array.isArray(raw)
            ? Object.fromEntries(safeKeys(raw).filter(key => raw[key] === true).slice(-200).map(key => [key, true]))
            : {};
    }
    if (Object.hasOwn(prefs, 'walletStates')) {
        const raw = prefs.walletStates;
        prefs.walletStates = raw && typeof raw === 'object' && !Array.isArray(raw)
            ? Object.fromEntries(safeKeys(raw).filter(key => ALLOWED_WALLET_STATES.has(raw[key])).slice(-500).map(key => [key, raw[key]]))
            : {};
    }
    if (Object.hasOwn(prefs, 'browserPages')) prefs.browserPages = cleanBrowserPages(prefs.browserPages);
    if (Object.hasOwn(prefs, 'charThemes')) prefs.charThemes = cleanCharThemes(prefs.charThemes);
    return prefs;
}

function portableSettings(input) {
    return pick(phoneSettings(input), SETTINGS_KEYS.filter(key => Object.hasOwn(input || {}, key)));
}
function portableImage(input) {
    const clean = configuration(input);
    return { imageRules: clean.imageRules, autoGenerate: clean.autoGenerate, promptPresets: clean.promptPresets, activePromptPreset: clean.activePromptPreset,
        profiles: Object.fromEntries(Object.entries(clean.profiles).map(([mode, values]) => [mode, pick(values, IMAGE_KEYS)])) };
}
function portablePhone(input = {}) {
    input ||= {};
    return { ...(input.settings ? { settings: portableSettings(input.settings) } : {}), ...(input.image ? { image: portableImage(input.image) } : {}),
        ...(input.style ? { style: portableSettings(input.style) } : {}) };
}
const phoneDefaults = { settings: portableSettings(DEFAULTS), image: portableImage(), style: portableSettings(DEFAULTS) };
const hash = value => fingerprint(value === undefined ? { missing: true } : value);
const record = value => value && typeof value === 'object' && !Array.isArray(value);

// Compare each setting with the last successful sync. An unchanged device adopts
// remote changes; simultaneous edits keep the local value. Explicit restore wins.
function mergeState(local, remote, base = {}, defaults, restore = false, path = '') {
    if (remote === undefined) return local;
    if (record(local) && record(remote)) {
        return Object.fromEntries([...new Set([...safeKeys(local), ...safeKeys(remote)])].map(key => [key,
            mergeState(local[key], remote[key], base, defaults?.[key], restore, `${path}/${key}`)]).filter(([, value]) => value !== undefined));
    }
    if (restore || local === undefined || (Object.hasOwn(base, path) ? base[path] === hash(local) : hash(local) === hash(defaults) || local === null || local === '' || Array.isArray(local) && !local.length)) return remote;
    return local;
}
function stateHashes(value, path = '', result = {}) {
    if (record(value)) for (const key of safeKeys(value)) stateHashes(value[key], `${path}/${key}`, result);
    else result[path] = hash(value);
    return result;
}
function backupState(backup) {
    const keyed = rows => Object.fromEntries((rows || []).map(row => [row.id, row]));
    return { phone: portablePhone(backup.phone), prefs: portablePrefs(backup.prefs), photoPrompts: backup.photoPrompts || {},
        people: keyed(backup.people), threads: keyed(backup.threads),
        photoInfo: keyed((backup.photos || []).map(({ asset, ...row }) => row)) };
}
function mergeBackupData(local, remote = {}, base = {}, restore = false) {
    const state = mergeState(backupState(local), backupState(remote), base, { phone: phoneDefaults }, restore);
    const byId = (left = [], right = []) => [...new Map([...right, ...left].map(row => [row.id, row])).values()];
    const deletedPhotos = [...new Set([...(local.deletedPhotos || []), ...(remote.deletedPhotos || [])])];
    const photos = byId(restore ? remote.photos : local.photos, restore ? local.photos : remote.photos).filter(row => !deletedPhotos.includes(row.id)).map(row => ({ ...row, ...state.photoInfo[row.id] }));
    const photoAssets = { ...remote.photoAssets, ...local.photoAssets };
    state.prefs = portablePrefs(state.prefs);
    if(local.prefs?.extra || remote.prefs?.extra) state.prefs.extra=mergeExtra(local.prefs?.extra,remote.prefs?.extra,restore);
    const { photoInfo, people, threads, ...mergedState } = state;
    return { ...local, ...mergedState, people: Object.values(people), threads: Object.values(threads),
        photos, deletedPhotos,
        photoAssets: Object.fromEntries([...new Set(photos.map(row => row.asset).filter(Boolean))].filter(id => photoAssets[id]).map(id => [id, photoAssets[id]])),
        chatBackgrounds: state.prefs.chatBackgrounds || { ...remote.chatBackgrounds, ...local.chatBackgrounds },
        backgroundAssets: { ...remote.backgroundAssets, ...local.backgroundAssets },
        clearedStory: restore ? remote.clearedStory || local.clearedStory : local.clearedStory || remote.clearedStory };
}


// Exact JSON-value comparison, ignoring only object key order and absent
// undefined properties (which are omitted on the wire). No hash collision
// can turn a different record into an unchanged one.
function sameData(left, right) {
    if (left === right) return true;
    if (!left || !right || typeof left !== 'object' || typeof right !== 'object') return false;
    if (Array.isArray(left) || Array.isArray(right)) return Array.isArray(left) && Array.isArray(right) && left.length === right.length
        && left.every((value, index) => sameData(value, right[index]));
    const a = Object.keys(left).filter(key => left[key] !== undefined), b = Object.keys(right).filter(key => right[key] !== undefined);
    return a.length === b.length && a.every(key => Object.hasOwn(right, key) && sameData(left[key], right[key]));
}

function sameBackup(left, right) {
    if (!left || !right || !Array.isArray(left.events) || !Array.isArray(right.events) || left.events.length !== right.events.length) return false;
    const { events: a, ...restA } = left, { events: b, ...restB } = right;
    const byId = new Map(b.map(row => [row.id, row]));
    return byId.size === b.length && new Set(a.map(row => row.id)).size === a.length && a.every(row => sameData(row, byId.get(row.id))) && sameData(restA, restB);
}

function visibleBrowserPages(pages, trail) {
    if (!Array.isArray(pages)) return [];
    return pages.filter(item => !item?.anchor || !trail || trail.hashes?.[item.anchor.length] === item.anchor.key);
}

function pruneRollbackPrefs(prefs, trail) {
    if (!prefs || typeof prefs !== 'object') return {};
    const cleaned = portablePrefs(prefs);
    if (Array.isArray(cleaned.browserPages)) {
        cleaned.browserPages = visibleBrowserPages(cleaned.browserPages, trail);
    }
    return cleaned;
}

function exportDesensitizedConfig(settings, imageConfig = null) {
    const cleanSettings = phoneSettings(settings || {});
    const exportedSettings = pick(cleanSettings, EXPORTABLE_PREF_KEYS);
    return {
        format: 'selene-config-v1',
        exportedAt: new Date().toISOString(),
        settings: exportedSettings,
        ...(imageConfig ? { image: portableImage(imageConfig) } : {}),
    };
}

function importDesensitizedConfig(raw, currentSettings = {}) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
        throw new Error('配置文件格式无效，请选择 Selene 导出的脱敏配置 JSON。');
    }
    if (raw.format !== 'selene-config-v1' || !raw.settings || Array.isArray(raw.settings) || typeof raw.settings !== 'object') {
        throw new Error(`不支持的配置文件格式：${raw.format}`);
    }
    const sourceSettings = raw.settings;
    const safePatch = pick(phoneSettings(sourceSettings), EXPORTABLE_PREF_KEYS.filter(key => Object.hasOwn(sourceSettings, key)));
    if (!Object.keys(safePatch).length && !raw.image) {
        throw new Error('配置文件中没有可导入的偏好设置。');
    }
    const mergedSettings = phoneSettings({ ...currentSettings, ...safePatch });
    const mergedImage = raw.image && typeof raw.image === 'object' ? portableImage(raw.image) : null;
    return { settings: mergedSettings, patch: safePatch, image: mergedImage };
}

module.exports = { sameData, sameBackup, SETTINGS_KEYS, EXPORTABLE_PREF_KEYS, IMAGE_KEYS, PREF_KEYS, pick, cleanCharLocks, portablePrefs, portableSettings, portableImage, portablePhone, backupState, stateHashes, mergeBackupData, visibleBrowserPages, pruneRollbackPrefs, exportDesensitizedConfig, importDesensitizedConfig };
