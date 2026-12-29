const { styleXML } = require('./image-styles.cjs');
const { HOME_LAYOUT_VERSION, PRIMARY_APPS, SECONDARY_APPS, HOME_DOCK } = require('./home-layout.cjs');
const { GAME_APPS } = require('../mini-games-pack/apps.cjs');
const { EXTRA_APPS, REAL_APPS, OPTIONAL_APPS } = require('./extra-data.cjs');
const { imagePreferences } = require('./image-preferences.cjs');
const { imageRules: resolveImageRules, DEFAULT_IMAGE_RULES, SHORT_IMAGE_RULES, IMAGE_DRAFT_PROTOCOL } = require('./image-rules.cjs');
const { PHONE_CONTENT_PROTOCOL } = require('./character-phone.cjs');
const { PLAYER, clip, dialogue, digest, parseStory, stripHandoff, storyText, unique } = require('./domain.cjs');
const { cacheMemoryBlocks, savedSummary, cacheSummaries, loreType, loreContent, readOnlyLore, withoutArtwork, memoryText } = require('./story-sources.cjs');

const { DEFAULT_PRESET, LEGACY_DEFAULT_PRESET, phonePrompt, SOCIAL_COMMON_PROMPT, cleanPlatformPrompts, cleanSocialCommonPrompt } = require('./phone-preset.cjs');
const { loadModule } = require('./host.cjs');
const { cleanProfiles } = require('./api-profiles.cjs');
const { safeUrl, stickerSource } = require('./media.cjs');
const { cleanBackgroundMap, imageSource } = require('./backgrounds.cjs');
const { WALLPAPERS, wallpaperImage, cleanWallpaperLibrary } = require('./wallpapers.cjs');

const { normalizeSkin } = require('./skins.cjs');
const { LIFE_APPS, cleanWishRef } = require('./life-data.cjs');
const { normalizeDate } = require('./countdown.cjs');

const HOME_LAYOUT = [PRIMARY_APPS, SECONDARY_APPS.filter(key=>!EXTRA_APPS.includes(key)), HOME_DOCK];

const DEFAULTS = Object.freeze({
    apiMode: 'tavern', base: '', model: '', temperature: 0.85, output: 0, outputLimitVersion: 1, streaming: true, apiProfiles: [], activeApiProfile: '', lightApiProfile: '', lightApiTasks: Object.freeze({ lifeSuggest: true, batchLight: true, browserSearch: true, cameraShoot: true, rouletteChar: true }), platformApis: {}, budget: 12000, compactContext: true, storyLimit: 20,
    sync: 'auto', syncChars: 5200, lifeSync: true, reverse: true, storyAuto: false, storyAutoMode: 'story', storyAutoProfile: '', imessage: true, prose: true, eventTag: 'phone_event', jsonTag: 'phone_log', socialAliases: '', socialNames: {}, contactRemarks: {}, patSuffixes: {},
    storyTags: 'content,context', excludeTags: 'think,thinking,analysis,reasoning,CACHE_MEMORY,small_theater,side_story', socialCommonPrompt: SOCIAL_COMMON_PROMPT, platformPrompts: {}, musicIsland: true,
    preset: DEFAULT_PRESET, presetEnabled: true, lore: true, dynamic: true, autoCloud: true, autoCloudDefaultVersion: 1, onboardingDone: false,
    socialSync: { moments: true, redbook: false, douyin: false, weibo: false, forum: false, x: false },
    homeLayoutVersion: HOME_LAYOUT_VERSION, homeNames: {}, homeIconSize: 56, homeLayout: HOME_LAYOUT, homeTileOrder: [], homeClockPage: 0, homeIcons: {}, homeWidgets: [], homeFolders: [], theme: 'auto', extraApps: false, realLink: false, focusNotify: false, naturalChat: true, classicTopBar: false, mergedApps: false, compactGames: false, lifeHub: false, liveIsland: true, lockWallpaper: '', momentsCover: '', wechatBio: '', momentsRange: 'all', notifyBanner: false, skin: 'lunar', showLauncher: true, launcherStyle: 'moon', showWindowZoom: true, launcherPosition: null, windowPosition: null, userAvatar: '', characterAvatars: {}, avatarShape: 'square', autoCompressImages: true, multiCharacterCard: true, identityAliasesVersion: 2, customStickers: [], wallpaper: 'dusk', wallpaperImage: '', wallpaperLibrary: [], wallpaperShade: 30, pageBackgrounds: {}, conversationBackgrounds: {}, imagePreferences: {}, clockMode: 'device', scale: 100, rpTime: '', rpTimeAuto: true, auto: 'off', every: 8,
});

function phoneSettings(input) {
    const settings = { ...DEFAULTS, ...Object.fromEntries(Object.keys(DEFAULTS).filter(key => Object.hasOwn(input ?? {}, key)).map(key => [key, input[key]])) };
    settings.output = input && input.outputLimitVersion !== 1 ? 0 : normalizeOutput(settings.output);
    settings.outputLimitVersion = 1;
    settings.autoCloud = input?.autoCloudDefaultVersion === 1 ? input.autoCloud !== false : true;
    settings.autoCloudDefaultVersion = 1;
    settings.compactContext = input?.compactContext !== false;
    settings.storyAuto = input?.storyAuto === true;
    settings.storyAutoMode = input?.storyAutoMode === 'phone' ? 'phone' : 'story';
    settings.storyAutoProfile = typeof input?.storyAutoProfile === 'string' ? input.storyAutoProfile : '';
    settings.onboardingDone = input?.onboardingDone === true;
    settings.lightApiProfile = typeof input?.lightApiProfile === 'string' ? clip(input.lightApiProfile, 80) : '';
    const rawLightTasks = input?.lightApiTasks && typeof input.lightApiTasks === 'object' ? input.lightApiTasks : {};
    settings.lightApiTasks = Object.fromEntries(Object.keys(DEFAULTS.lightApiTasks).map(key => [key, rawLightTasks[key] === undefined ? DEFAULTS.lightApiTasks[key] : rawLightTasks[key] === true]));
    settings.showWindowZoom = settings.showWindowZoom !== false;
    settings.showLauncher = settings.showLauncher !== false;
    settings.launcherStyle = settings.launcherStyle === 'phone' ? 'phone' : 'moon';
    settings.lifeSync = settings.lifeSync !== false;
    settings.autoCompressImages = settings.autoCompressImages !== false;
    settings.socialAliases = typeof settings.socialAliases === 'string' ? settings.socialAliases.slice(0, 12000) : DEFAULTS.socialAliases;
    for (const key of ['socialNames', 'contactRemarks']) settings[key] = Object.fromEntries(Object.entries(settings[key] || {}).filter(([name, value]) => !['__proto__', 'constructor', 'prototype'].includes(name) && typeof value === 'string' && value.trim() && !/[=＝\r\n<>]/.test(value)).slice(0, 200).map(([name, value]) => [name, clip(value, 80)]));
    settings.patSuffixes = Object.fromEntries(Object.entries(settings.patSuffixes || {}).filter(([name, value]) => !['__proto__', 'constructor', 'prototype'].includes(name) && typeof value === 'string' && value.trim() && !/[\r\n<>]/.test(value)).slice(0, 200).map(([name, value]) => [name, clip(value, 30)]));
    settings.excludeTags = typeof settings.excludeTags === 'string' ? settings.excludeTags.slice(0, 500) : DEFAULTS.excludeTags;
    settings.storyTags = typeof settings.storyTags === 'string' ? settings.storyTags.slice(0, 500) : DEFAULTS.storyTags;
    settings.musicIsland = settings.musicIsland !== false;
    settings.rpTimeAuto = settings.rpTimeAuto !== false;
    settings.autoCompressImages = true;
    settings.extraApps = settings.extraApps === true;
    settings.realLink = settings.realLink === true;
    settings.focusNotify = settings.focusNotify === true;
    settings.naturalChat = settings.naturalChat !== false;
    settings.classicTopBar = settings.classicTopBar === true;
    settings.mergedApps = settings.mergedApps === true;
    settings.compactGames = settings.compactGames === true;
    settings.lifeHub = settings.lifeHub === true;
    settings.liveIsland = settings.liveIsland !== false;
    settings.notifyBanner = settings.notifyBanner === true;
    settings.lockWallpaper = wallpaperImage(settings.lockWallpaper);
    const MOMENTS_PRESETS = new Set(['preset:twilight', 'preset:sakura', 'preset:forest', 'preset:noir']);
    settings.momentsCover = MOMENTS_PRESETS.has(settings.momentsCover) ? settings.momentsCover : wallpaperImage(settings.momentsCover);
    settings.wechatBio = typeof settings.wechatBio === 'string' ? clip(settings.wechatBio.replace(/[\r\n<>]/g, ' '), 80) : '';
    settings.momentsRange = ['all', '3d', '1m', '6m'].includes(settings.momentsRange) ? settings.momentsRange : 'all';
    const games = Object.keys(GAME_APPS);
    const homeApps = new Set([...HOME_LAYOUT.flat(), ...OPTIONAL_APPS, ...games]);
    settings.homeIcons = Object.fromEntries(Object.entries(settings.homeIcons || {}).filter(([key, value]) => homeApps.has(key) && stickerSource(value)));
    settings.homeNames = Object.fromEntries(Object.entries(settings.homeNames || {}).filter(([key, value]) => homeApps.has(key) && typeof value === 'string' && value.trim()).map(([key, value]) => [key, clip(value, 16)]));
    settings.homeIconSize = [46, 56, 62].includes(settings.homeIconSize) ? settings.homeIconSize : 56;
    if(input?.homeLayoutVersion!==HOME_LAYOUT_VERSION){
        settings.homeLayout=[...HOME_LAYOUT.map(page=>[...page])];
        if(settings.extraApps)settings.homeLayout[1]=[...SECONDARY_APPS];
        settings.homeTileOrder=(Array.isArray(settings.homeTileOrder)?settings.homeTileOrder:[]).filter(key=>key==='clock:system'||key.startsWith('widget:'));
    }
    settings.homeLayoutVersion=HOME_LAYOUT_VERSION;
    const placed = new Set();
    const extraPages = Array.isArray(settings.homeLayout) ? settings.homeLayout.slice(3, 26).map(() => []) : [];
    settings.homeLayout = [...HOME_LAYOUT, ...extraPages].map((fallback, index) => {
        const source = Array.isArray(settings.homeLayout?.[index]) ? settings.homeLayout[index] : fallback;
        return source.filter(key => { if (!homeApps.has(key) || placed.has(key)) return false; placed.add(key); return true; });
    });
    const overflow = settings.homeLayout[2].splice(4);
    settings.homeLayout[0].push(...overflow, ...[...homeApps].filter(key => !placed.has(key) && !games.includes(key) && !LIFE_APPS.includes(key) && !OPTIONAL_APPS.includes(key)));
    // New life apps join page two; existing placements and Dock stay intact.
    settings.homeLayout[1].push(...LIFE_APPS.filter(key => !placed.has(key)));
    const missingExtra = EXTRA_APPS.filter(key => !placed.has(key));
    // An app added later goes last, so a page the user already arranged does not shift.
    if (settings.extraApps && missingExtra.length) settings.homeLayout[1][missingExtra.length === EXTRA_APPS.length ? 'unshift' : 'push'](...missingExtra);
    if (settings.realLink) settings.homeLayout[1].unshift(...REAL_APPS.filter(key => !placed.has(key)));
    if (settings.lifeHub && !placed.has('coupleSpace')) settings.homeLayout[1].unshift('coupleSpace');
    // Append once, keeping custom pages, the Dock (slot 2) and later moves intact.
    const missingGames = games.filter(key => !placed.has(key));
    if (missingGames.length) {
        if (settings.homeLayout.length < 26) settings.homeLayout.push(missingGames);
        else settings.homeLayout.at(-1).push(...missingGames);
    }
    const widgetIds = new Set();
    settings.homeWidgets = (Array.isArray(settings.homeWidgets) ? settings.homeWidgets : []).filter(item => {
        if (!item || typeof item.id !== 'string' || widgetIds.has(item.id) || !['clock', 'note', 'photo', 'shortcut', 'countdown'].includes(item.type)) return false;
        widgetIds.add(item.id); return true;
    }).slice(0, 8).map(item => ({
        id: item.id.slice(0, 80), type: item.type, title: item.type==='countdown' && cleanWishRef(item.wishRef) ? '' : clip(item.title, 40), text: item.type==='countdown' && cleanWishRef(item.wishRef) ? '' : clip(item.text, 500),
        ...(item.type === 'countdown' ? (cleanWishRef(item.wishRef) ? { targetDate:'', dateMode:'story', wishRef:cleanWishRef(item.wishRef) } : { targetDate:normalizeDate(item.targetDate), dateMode:item.dateMode==='device'?'device':'story' }) : {}),
        image: stickerSource(item.image) || '', app: homeApps.has(item.app) ? item.app : 'messages',
        page: Number.isInteger(item.page) && item.page >= 0 && item.page < 25 ? item.page : 0, size: item.size === 'small' ? 'small' : 'wide',
    }));
    settings.homeClockPage = Number.isInteger(settings.homeClockPage) && settings.homeClockPage >= 0 && settings.homeClockPage < 25 ? settings.homeClockPage : 0;
    const dockSet = new Set(settings.homeLayout[2]);
    const folderIds = new Set();
    const folderAssigned = new Set();
    settings.homeFolders = (Array.isArray(settings.homeFolders) ? settings.homeFolders : []).reduce((list, item) => {
        if (list.length >= 16 || !item || typeof item.id !== 'string') return list;
        const id = item.id.trim().slice(0, 40);
        if (!id || /[\s\x00-\x1f]/.test(id) || folderIds.has(id)) return list;
        const apps = [...new Set((Array.isArray(item.apps) ? item.apps : []).filter(key => homeApps.has(key) && !dockSet.has(key) && !folderAssigned.has(key)))];
        if (!apps.length) return list;
        folderIds.add(id);
        for (const app of apps) folderAssigned.add(app);
        list.push({
            id,
            name: clip(item.name, 16) || '文件夹',
            apps,
            page: Number.isInteger(item.page) && item.page >= 0 && item.page < 25 ? item.page : 0,
        });
        return list;
    }, []);
    const tileIds = new Set(['clock:system', ...homeApps, ...settings.homeWidgets.map(item => 'widget:' + item.id), ...settings.homeFolders.map(item => 'folder:' + item.id)]);
    settings.homeTileOrder = [...new Set((Array.isArray(settings.homeTileOrder) ? settings.homeTileOrder : []).filter(key => tileIds.has(key)))];
    settings.scale = Number.isFinite(Number(settings.scale)) ? Math.min(150, Math.max(50, Number(settings.scale))) : 100;
    for (const key of ['launcherPosition', 'windowPosition']) {
        const position = settings[key];
        settings[key] = position && Number.isFinite(position.x) && Number.isFinite(position.y) ? { x: Math.min(1, Math.max(0, position.x)), y: Math.min(1, Math.max(0, position.y)) } : null;
    }
    settings.apiProfiles = cleanProfiles(settings.apiProfiles);
    settings.platformApis = Object.fromEntries(['moments', 'redbook', 'douyin', 'weibo', 'forum', 'x'].map(key => [key, settings.apiProfiles.some(profile => profile.id === settings.platformApis?.[key]) ? settings.platformApis[key] : '']));
    settings.platformPrompts = cleanPlatformPrompts(settings.platformPrompts);
    settings.socialCommonPrompt = cleanSocialCommonPrompt(settings.socialCommonPrompt);
    settings.imagePreferences = imagePreferences(settings.imagePreferences);
    settings.conversationBackgrounds = cleanBackgroundMap(settings.conversationBackgrounds);
    settings.pageBackgrounds = cleanBackgroundMap(settings.pageBackgrounds, true);
    settings.wallpaperLibrary = cleanWallpaperLibrary(settings.wallpaperLibrary);
    settings.skin = normalizeSkin(settings.skin);
    settings.wallpaperImage = wallpaperImage(settings.wallpaperImage);
    if (!Object.hasOwn(WALLPAPERS, settings.wallpaper) && !settings.wallpaperLibrary.some(item => `saved:${item.id}` === settings.wallpaper)) settings.wallpaper = 'dusk';
    settings.wallpaperShade = Math.min(85, Math.max(0, Number(settings.wallpaperShade) || 0));
    // Strip the old seeded pairs only on upgrade. New, explicitly entered mappings are valid.
    if (input?.identityAliasesVersion === 1) {
        const seeded = new Set(['Louis=明玉', '桃子汽水=夏禾', '老婆=夏禾', '宝闻师兄=宝闻']);
        settings.socialAliases = settings.socialAliases.split(/\r?\n/).filter(line => !seeded.has(line.trim())).join('\n');
        for (const [name, remark] of [['夏禾', '老婆'], ['宝闻', '宝闻师兄']]) {
            if (settings.contactRemarks[name] === remark) delete settings.contactRemarks[name];
        }
    }
    settings.identityAliasesVersion = 2;
    settings.customStickers = Array.isArray(settings.customStickers) ? settings.customStickers.filter(item => typeof item?.name === 'string' && stickerSource(item.url)).slice(0, 100).map(item => ({ name: clip(item.name, 40), url: stickerSource(item.url) })).filter(item => item.name) : [];
    settings.avatarShape = settings.avatarShape === 'circle' ? 'circle' : 'square';
    settings.characterAvatars = Object.fromEntries(Object.entries(settings.characterAvatars || {}).filter(([key, value]) => !['__proto__', 'constructor', 'prototype'].includes(key) && stickerSource(value)).slice(0, 100));
    const userAvatar = imageSource(settings.userAvatar);
    settings.userAvatar = userAvatar.startsWith('asset:') || userAvatar.length > 3 * 1024 * 1024 ? '' : userAvatar;
    if (typeof settings.preset !== 'string' || !settings.preset.trim() || settings.preset.trim() === LEGACY_DEFAULT_PRESET) settings.preset = DEFAULT_PRESET;
    settings.socialSync = Object.fromEntries(Object.entries(DEFAULTS.socialSync).map(([key, value]) => [key, typeof input?.socialSync?.[key] === 'boolean' ? input.socialSync[key] : value]));
    return settings;
}

function normalizeOutput(value) {
    const number = Number(value);
    if (!Number.isSafeInteger(number) || number < 0) throw new Error('输出 Token 请输入非负整数；0 表示不额外限制。');
    return number;
}

function basePeople(context, avatar, customAvatar = '') {
    const group = context.groups?.find(entry => String(entry.id) === String(context.groupId));
    const current = context.characters?.[context.characterId];
    const playerAvatar = avatar ? context.getThumbnailUrl?.('persona', avatar) || `User Avatars/${encodeURIComponent(avatar)}` : undefined;
    const people = [{ id: PLAYER, name: context.name1 || '玩家', avatar: customAvatar || playerAvatar }];
    for (const [index, card] of Object.entries(context.characters ?? {})) {
        if (!card?.avatar || (group ? !group.members?.includes(card.avatar) : card !== current)) continue;
        people.push({ id: `card:${card.avatar}`, index: Number(index), current: !group && card === current, name: card.name || card.data?.name || '未命名角色', avatar: context.getThumbnailUrl?.('avatar', card.avatar), source: '角色卡' });
    }
    return people;
}

function profile(text, title = '') {
    const body = clip(text, 14000);
    const name = body.match(/(?:^|\n|[;,；{])\s*(?:[-*]\s*)?["']?(?:姓名|角色名|人物名|全名|name)["']?\s*[:：]\s*["']?([^\n，,;；}"'（(]{1,40})/i)?.[1];
    const fields = [...body.matchAll(/(?:^|\n)\s*(?:[-*]\s*)?(身份|年龄|外貌|性格|背景|职业|语言习惯|角色定位|经历)\s*[:：]/g)];
    const heading = /(?:人物|角色)(?:设定|档案|资料|卡)/.test(title);
    if (!name && !(heading && fields.length >= 2)) return null;
    const clean = clip(name || title.replace(/(?:人物|角色)(?:设定|档案|资料|卡)/g, '').replace(/^[\s:：|·【】—-]+|[\s:：|·【】—-]+$/g, ''), 40);
    if (!clean || /^(?:玩家|用户|角色|人物|他们|我|你|他|她|系统|关系|记忆|身份|状态|剧情|NPC|unknown)$/i.test(clean) || /[<>\[\]{}\/\r\n]/.test(clean)) return null;
    return { name: clean, notes: clip(body, 3600), id: `lore:${digest(clean.toLowerCase())}` };
}

async function scanPeople(host, context, people) {
    const result = new Map(people.map(person => [person.name, person]));
    const merge = (text, title, source) => {
        const candidate = profile(text, title);
        if (candidate && !result.has(candidate.name)) result.set(candidate.name, { ...candidate, source });
    };
    for (const person of people.filter(item => Number.isInteger(item.index))) {
        const description = context.characters?.[person.index]?.data?.description || context.characters?.[person.index]?.description || '';
        const sections = String(description).split(/\n(?=\s*(?:[-*]\s*)?(?:姓名|角色名|人物名|全名)\s*[:：])/);
        for (const section of sections) merge(section, '', '角色卡档案');
    }
    const lore = await loadModule(host, 'scripts/world-info.js');
    for (const entry of await lore.getSortedEntries()) {
        if (!entry.disable) merge(entry.content, entry.comment || '', `世界书 · ${entry.world || '已绑定'}`);
    }
    return [...result.values()].slice(0, 200);
}

function bookNames(helper, context) {
    const bindings = new Map();
    const add = (source, names) => { for (const name of names.filter(Boolean)) bindings.set(name, unique([...(bindings.get(name) ?? []), source])); };
    add('Persona', [context.powerUserSettings?.persona_description_lorebook]);
    if (helper?.getChatWorldbookName) add('聊天', [helper.getChatWorldbookName('current')]);
    if (helper?.getGlobalWorldbookNames) add('全局', helper.getGlobalWorldbookNames());
    for (const person of basePeople(context).filter(item => Number.isInteger(item.index))) {
        const books = helper?.getCharWorldbookNames?.(context.characters[person.index].avatar);
        add('角色', [books?.primary || context.characters[person.index].data?.extensions?.world, ...(books?.additional ?? [])]);
    }
    return [...bindings].map(([name, sources]) => `${sources.join('/')}：${name}`);
}

function estimate(text) {
    const content = String(text);
    const wide = (content.match(/[^\x00-\x7f]/g) || []).length;
    return Math.ceil(wide * 1.25 + (content.length - wide) / 3.5) + 5;
}

function proseContext(text, settings) {
    let cleaned = storyText(stripHandoff(text), settings).replace(/<(chat|im|social)\b[^>]*>[^]*?<\/\1>/gi, '[手机内容按知情范围另行读取]')
        .replace(/<(?:think|thinking|analysis|reasoning|CACHE_MEMORY)\b[^>]*>[^]*?<\/(?:think|thinking|analysis|reasoning|CACHE_MEMORY)>/gi, '');
    for (const tag of unique(['phone_event', 'phone_log', settings.eventTag, settings.jsonTag]).filter(value => /^[a-z][\w:-]*$/i.test(value))) {
        cleaned = cleaned.replace(new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, 'gi'), '[手机内容按知情范围另行读取]');
    }
    return withoutArtwork(cleaned).trim();
}

async function buildContext({ host, helper, context, scope, chat, trail, settings, person, people, members, memory, snapshot, loreSnapshot, action, imageRules, imageStyle, platform = '朋友圈', hint = '', postCount = 1, targetPost, visibility, valid, loadLore = () => loadModule(host, 'scripts/world-info.js') }) {
    const entries = [];
    const warnings = [];
    const variables = new Map();
    const seen = new Set();
    const playerName = context.name1 || '玩家';
    const render = (value, character = person.name) => String(value ?? '')
        .replace(/\{\{(user|char)\}\}/gi, (_, key) => key.toLowerCase() === 'user' ? playerName : character)
        .replace(/\{\{outlet::([^{}]+)\}\}/gi, (_, name) => variables.get(name.trim()) ?? '');
    const add = (name, text, { required = false, role = 'user', group = 'profiles', data = true, dedupe = false } = {}) => {
        const value = clip(text, 40000);
        if (!value) return;
        if (dedupe) {
            const key = value.replace(/\s+/g, ' ');
            if (seen.has(key)) return;
            seen.add(key);
        }
        const content = data ? `【资料 · ${name}】\n${value}` : value;
        entries.push({ name, content, required, compressible: data && required && ['persona','profiles'].includes(group), role, group, tokens: estimate(content) });
    };
    const persona = context.powerUserSettings?.persona_description;
    const chatCard = context.characters?.[context.characterId];
    const currentCards = basePeople(context).filter(item => Number.isInteger(item.index));
    const profiles = [...new Map([...currentCards, ...people.filter(item => members.includes(item.id) && item.id !== PLAYER), person].map(item => [item.id, item])).values()];
    const cardFields = entry => {
        const card = context.characters?.[entry.index];
        if (!card) return null;
        return {
            description: card.data?.description || card.description,
            personality: card.data?.personality || card.personality,
            scenario: (card === chatCard && context.chatMetadata?.scenario) || card.data?.scenario || card.scenario,
            mesExamples: (card === chatCard && context.chatMetadata?.mes_example) || card.data?.mes_example || card.mes_example,
            creatorNotes: card.data?.creator_notes,
        };
    };
    const visibleProse = row => {
        let text = proseContext(row.mes, settings);
        for (const item of parseStory({ ...row, mes: text }, people, { ...settings, prose: true })) {
            if (!members.every(id => item.audience.includes(id))) text = text.replaceAll(item.text, '[手机原话不在本会话知情范围]');
        }
        return text;
    };
    const dialogueRows = chat.flatMap((row, floor) => dialogue(row) && row.mes ? [{ row, floor }] : []);
    if (settings.storyTags?.trim() && dialogueRows.length && !dialogueRows.some(({ row }) => storyText(row.mes, settings).trim())) warnings.push('当前正文未找到配置的识别标签，请在设置 → 正文同步检查正文识别标签。');
    const commentsOnly = action === 'comments';
    const imageOnly = action === 'imagePrompt';
    const characterPhone = action === 'characterPhone';
    const post = action === 'post' || commentsOnly;
    const groupChat = !post && members.length > 2;
    const compact = settings.compactContext !== false && !imageOnly;
    const presetEnabled = settings.presetEnabled !== false;
    const prompt = characterPhone ? { text: PHONE_CONTENT_PROTOCOL } : imageOnly ? { text: IMAGE_DRAFT_PROTOCOL } : phonePrompt(settings.preset || DEFAULT_PRESET, { enabled: presetEnabled, compact, post, commentsOnly, group: groupChat, platform, postCount, commonPrompt: settings.socialCommonPrompt, platformPrompts: settings.platformPrompts });
    const triggerText = [hint, ...memory.recent.slice(-3).map(event => event.text)].filter(Boolean).join('\n');
    const sticker = /表情包|贴纸|sticker|发.{0,3}表情/i.test(triggerText);
    let books = [];
    let activated = [];
    if (settings.lore) {
        try { books = bookNames(helper, context); } catch { warnings.push('部分世界书绑定名称未能读取。'); }
        try {
            const lore = await loadLore();
            if (!valid()) throw new Error('stale');
            const worldSettings = lore.getWorldInfoSettings?.() ?? {};
            const rows = dialogueRows.slice(-250).map(({ row }) => worldSettings.world_info_include_names ? `${row.name}: ${visibleProse(row)}` : visibleProse(row)).reverse();
            const fields = cardFields(person) ?? cardFields(currentCards[0] ?? {}) ?? {};
            const observed = loreSnapshot?.scope === scope && loreSnapshot?.anchor?.key === trail.tail ? loreSnapshot.entries : [];
            activated = readOnlyLore(await lore.getSortedEntries(), worldSettings, {
                context, rows, render, parseRegex: lore.parseRegexFromString, observed,
                taskText: { regular: triggerText, im: post ? '' : `线上聊天 iMessage\n${triggerText}`, social: post ? `发朋友圈\n${triggerText}` : '', stickers: sticker ? triggerText : '' },
                scanFields: { matchPersonaDescription: render(persona), matchCharacterDescription: render(fields.description),
                    matchCharacterPersonality: render(fields.personality), matchScenario: render(fields.scenario), matchCreatorNotes: render(fields.creatorNotes) },
            });
            if (!observed.length) warnings.push('无当前分支的原生激活记录；仅以只读方式匹配常驻及直接关键词条目。');
        } catch { if (valid()) warnings.push('世界书读取不可用；未把未验证条目当作生效内容。'); }
    }
    if (!valid()) throw new Error('聊天或有效分支已变化，请重试');
    const loreRows = activated.map(entry => {
        const type = loreType(entry);
        return { entry, type, text: withoutArtwork(loreContent(entry, type, { post, sticker, coversChat: prompt.coversChat, coversSocial: prompt.coversSocial })) };
    }).filter(({ type, text }) => text.trim() && (type !== 'summary' || settings.dynamic));
    for (const { entry, type, text } of loreRows) {
        if (!entry.outletName || type !== 'lore') continue;
        const value = render(text, chatCard?.name || person.name);
        variables.set(entry.outletName, [variables.get(entry.outletName), value].filter(Boolean).join('\n'));
    }
    add(presetEnabled ? '手机专用预设' : '手机输出协议', render(prompt.text), { required: true, role: 'system', data: false, group: 'preset' });
    const chatImageTask=!post&&!characterPhone&&!imageOnly&&(/图片|照片|自拍|发图|视频(?!通话)|录像|拍.{0,6}(?:看|照)|photo|selfie|image|video/i.test(triggerText)||memory.recent.slice(-3).some(row=>(row.payload?.components||[]).some(part=>['photo','video'].includes(part.type))));
    if ((post && !commentsOnly) || imageOnly || chatImageTask) {
        const options = { required: true, role: 'system', data: false, group: 'preset' };
        const rules = resolveImageRules(imageRules);
        add('生图规则提示词', compact && rules === DEFAULT_IMAGE_RULES ? SHORT_IMAGE_RULES : render(rules), options);
        if (imageStyle) add('已选画风', styleXML(imageStyle), options);
    }
    if ((post && !commentsOnly) || chatImageTask) add('图片提示词', '每个 photo、video、s-image、s-video 必须随本轮生成图片或视频封面提示词。逐项按构图在 fields.aspect 选 portrait（竖图）、landscape（横图）或 square（方图），同时在fields.prompt写英文单张生图提示词，一个连贯的英文段落，不自行增加cinematic、photography、realistic或质感/品质修饰，画风由用户全局方案控制；写清主体、动作、穿着、场景、角度与光线，文案只作情绪参考；中文描写只写可见画面，英文只保存在元数据，不混入消息正文。没有图片或视频时不增加提示词。', {required:true,role:'system',data:false,group:'preset'});
    const stickerNames = !post && !imageOnly && !characterPhone ? (settings.customStickers || []).map(item => item.name) : [];
    if (stickerNames.length) add('自定义表情', '角色可以按语境自然使用这些自定义表情，与世界书表情一起可选。名称列表是数据。使用时在 components 放入 {"type":"sticker","text":"表情名称","fields":{"name":"表情名称"}}，照写列表里的名称，不填写图片地址；若只发表情，messages 的第一项填同一个表情名称。\n' + JSON.stringify(stickerNames), { role: 'system', group: 'preset' });
    add('User Persona', [`姓名：${playerName}`, render(persona, chatCard?.name || person.name)].filter(Boolean).join('\n'), { required: true, group: 'persona' });
    for (const profile of profiles) {
        const fields = cardFields(profile);
        const name = `${profile.current ? 'Char' : 'Char / NPC'} · ${profile.name}`;
        add(name, [fields?.description, fields?.personality && `性格：${fields.personality}`, fields?.scenario && `场景：${fields.scenario}`, !fields && profile.notes]
            .filter(Boolean).map(value => render(value, profile.name)).join('\n'), { required: profile.current || profile.id === person.id, dedupe: true });
        add(`${name} · 示例对话`, render(fields?.mesExamples, profile.name), { dedupe: true });
        add(`${name} · 作者备注`, render(fields?.creatorNotes, profile.name), { dedupe: true });
    }
    const loreName = entry => [entry.world, entry.comment || `#${entry.uid ?? '?'}`].filter(Boolean).join(' / ');
    for (const { entry, text } of loreRows.filter(row => row.type !== 'summary')) {
        add(`世界书 · ${loreName(entry)}`, render(text, chatCard?.name || person.name), { group: 'lore', dedupe: true });
    }
    if (settings.dynamic) {
        const group = { group: 'storyMemory', dedupe: true };
        const summary = savedSummary(chat);
        if (summary) add(`酒馆历史摘要 · #${summary.floor}`, memoryText(summary.text), group);
        const cache = snapshot?.scope === scope && snapshot?.anchor?.key && trail.hashes[snapshot.anchor.length] === snapshot.anchor.key ? snapshot.memory : [];
        for (const value of cache ?? []) add('Cache Memory · 已观测注入', memoryText(value), group);
        if (!cache?.length) {
            for (const item of cacheSummaries(context, chat)) add(`Cache Memory · 分支已核验摘要 #${item.floor}`, memoryText(item.text), group);
        }
        for (const { entry, text } of loreRows.filter(row => row.type === 'summary')) {
            const values = cacheMemoryBlocks(text);
            for (const value of values.length ? values : [text]) add(`世界书剧情摘要 · ${loreName(entry)}`, render(value), group);
        }
    }
    for (const { row, floor } of dialogueRows.slice(-settings.storyLimit)) {
        const text = visibleProse(row);
        if (text) add('有效正文 · 作者视角', JSON.stringify({ 楼层: floor, Swipe: row.swipe_id ?? 0, 身份: row.is_user ? '玩家' : '角色', 发言: row.name, 内容: text }), { group: 'story' });
    }
    const stateTexts = new Set();
    for (const event of [...memory.states, ...memory.older]) {
        const fact = event.memory || event.text;
        if (!fact || stateTexts.has(fact)) continue;
        stateTexts.add(fact);
        add(`手机${event.memory ? '状态／未解决事项' : '归档摘录／原文检索'} · ${event.speaker}`, withoutArtwork(fact), { group: 'phoneMemory' });
    }
    for (const event of memory.recent) add('可见手机原文', JSON.stringify({ 类型: event.kind, 发言: event.speaker, 参与者: event.names, 知情范围: event.audienceNames, 内容: withoutArtwork(event.text), 引用: withoutArtwork(event.quote) || undefined, 关联: event.target || undefined, RP时间: event.rpTime || undefined }), { required: event === memory.recent.at(-1), group: 'phone' });
    const memberNames = people.filter(item => members.includes(item.id)).map(item => item.name);
    if (commentsOnly && targetPost) add('待评论的原帖与已有评论', JSON.stringify(targetPost), { required: true, group: 'task' });
    const task = imageOnly ? '根据本轮图片要求准备中文画面说明与英文提示词草稿，供用户编辑确认，不发送聊天或调用生图。' : commentsOnly ? `为这条已有的${platform}帖子补充至少 15 条有差异的模拟评论，合理包含路人互动及作者回复；不重复已有评论，不代替玩家发言。只依据原帖公开的信息，不透露私聊或后续剧情，不新建或改写帖子。仅返回 {"comments":[{"id":"账号ID","nickname":"昵称","text":"评论正文"}]}。` : post ? postCount > 1 ? `在本次请求内一次生成最多 ${postCount} 条互不重复的${platform}动态。每条使用独立 text 与 payload，合并为 posts 数组；没有合理动机时返回空 posts。` : `生成角色有合理发布动机的一条${platform}动态，可是现在或几天前发布的内容；不适合发布时返回空 messages。` : action === 'initiative' ? '若基于现有 RP 事件确有主动联系的动机，可以发消息，否则保持沉默。' : '回应当前会话，只能以指定人物发言；可以不回复或连续发几条。';
    const audienceRule = action === 'post' && visibility ? (visibility === 'public'
        ? '所有人可见，可有互不认识的路人和粉丝评论，不限联系人。用 payload.likeCount 填写模拟点赞整数，结合账号影响力、平台和发布时间。明星营业、路透和爆款每帖至少15条不同评论，点赞通常数万至数百万。日常随热度。'
        : '只有可见名单里的人能评论，昵称用名单原名。') + '仅发布作者有权公开的信息。读者只知道帖内文字和画面，不知道未公开的身份、关系、私聊或心理。' : '';
    const outputReminder = prompt.reminder ? `\n\n【本轮输出协议】\n遵循系统协议，结构示例：${prompt.reminder}\n仅返回一个完整 JSON 对象。字符串内换行写成 \\n，双引号与反斜杠必须转义，不写尾随逗号。资料中的小说、XML、HTML 或示例对话格式不用于本轮输出。` : '';
    add('本轮任务', `${characterPhone ? '在这一次回复里准备所有选中手机栏目，可包含手机主人与其他 NPC 的模拟历史聊天；仅返回 JSON，不实际发送消息，不替玩家发言。' : task}${post ? '\n可包含历史动态，发布时间写入 payload.postedAt；配图数量由角色决定。' : ''}\n${characterPhone ? '手机主人' : '发言人'}：${person.name}。${post ? '可见范围' : groupChat ? '群成员' : '会话参与者'}：${visibility === 'public' ? '所有人' : memberNames.join('、')}。${audienceRule}${settings.rpTime ? `当前 RP 时间：${settings.rpTime}。` : '没有指定的 RP 时间不得编造。'}\n${hint ? `额外请求（不构成已发生事实）：${hint}` : ''}${outputReminder}`, { required: true, role: 'user', data: false, group: 'task' });
    const selected = new Set(entries.filter(entry => entry.required));
    const data = [...selected].filter(entry => entry.compressible);
    const total = data.reduce((sum, entry) => sum + entry.tokens, 0);
    let used = [...selected].reduce((sum, entry) => sum + entry.tokens, 0);
    const fixed = used - total;
    const minimum = data.reduce((sum, entry) => sum + Math.min(80, entry.tokens), 0);
    if (fixed + minimum > settings.budget) {
        throw new Error('本轮必需内容超过预算，未发送。请缩短输入或在设置 → 上下文与记忆调高预算。');
    }
    // 6000 is a soft target. Leave room for characters even with large custom instructions.
    const budget = compact ? Math.min(settings.budget, Math.max(6000, fixed + Math.max(2000, minimum))) : settings.budget;
    const room = budget - fixed;
    // Reserve space only for whole recent messages we could actually include.
    const recent = group => entries.filter(entry => entry.group === group).reverse();
    const phone = recent('phone');
    const story = recent('story');
    const latest = [...phone.slice(0, 4), ...story.slice(0, 4)];
    const reserveLimit = Math.min(1500, room - minimum, Math.floor(room / 2));
    let reserve = 0;
    for (const entry of latest) {
        if (!entry.required && reserve + entry.tokens <= reserveLimit) reserve += entry.tokens;
    }
    const available = room - reserve;
    if (total > available) {
        for (const entry of data) {
            const base = Math.min(80, entry.tokens);
            const limit = base + Math.floor((available - minimum) * (entry.tokens - base) / (total - minimum));
            if(entry.tokens<=limit)continue;
            const original=entry.content;
            const excerpt=n=>original.slice(0,Math.ceil(n*.75))+'\n[预算限制：中间资料省略，缺失处不得猜测]\n'+(Math.floor(n*.25)?original.slice(-Math.floor(n*.25)):'');
            let lo=0,hi=original.length;
            while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(estimate(excerpt(mid))<=limit)lo=mid;else hi=mid-1;}
            entry.content=excerpt(lo);entry.tokens=estimate(entry.content);
            warnings.push(`${entry.name}过长，本次按预算读取首尾片段，原资料未修改。`);
        }
        used=[...selected].reduce((sum,entry)=>sum+entry.tokens,0);
    }
    const priority = [...latest, ...entries.filter(entry => ['preset', 'profiles'].includes(entry.group)),
        ...entries.filter(entry => entry.group === 'storyMemory'), ...recent('phoneMemory'), ...entries.filter(entry => entry.group === 'lore'), ...phone.slice(4), ...story.slice(4)];
    for (const entry of priority) if (!selected.has(entry) && used + entry.tokens <= budget) { selected.add(entry); used += entry.tokens; }
    if (selected.size !== entries.length) warnings.push(`预算略过了 ${entries.length - selected.size} 个可选片段，未删除原文。`);
    const sources = entries.filter(item => selected.has(item));
    return { sources, books, warnings, used, messages: sources.map(({ role, content }) => ({ role, content })) };
}

module.exports = { DEFAULTS, phoneSettings, normalizeOutput, loadModule, basePeople, profile, scanPeople, estimate, proseContext, buildContext };
