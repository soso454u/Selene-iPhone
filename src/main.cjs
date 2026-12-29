const { storyCards, bindStorySocial } = require('./story-social.cjs');
const { publicMetrics, publicReplies, parseLikes } = require('./social-counts.cjs');
const { storyPlan, autoMessages, autoRecords, audienceContext } = require('./story-auto.cjs');
const { imageAdapter, imageAspect } = require('./image-adapter.cjs');
const { pictureCharacters } = require('./image-prompt.cjs');
const { storyImageTarget, paintStoryImage, showStoryDescription } = require('./story-images.cjs');
const { batchBackground, excerpt } = require('./batch-context.cjs');
const { BatchDrafts, draftPreview, applyDraftLife } = require('./batch-drafts.cjs');
const { EXTRA_KINDS, kindEnabled, enabledExtra } = require('./extra-data.cjs');
const { extraItems, extraVersion, saveExtraList } = require('./extra-data.cjs');
const { IMAGE_CHARACTER_KEYS, imagePreferences } = require('./image-preferences.cjs');
const { uploadImage, uploadSummary } = require('./image-upload.cjs');
const { RequestQueue } = require('./request-queue.cjs');
const { PLAYER, active, visibleInPhone, before, clip, digest, dialogue, eventStatus, lineage, makeEvent, newId, threadKey, unique, socialAliases, socialNickname, contactName, screenPeople, phoneEventMapper } = require('./domain.cjs');
const { PHONE_SECTIONS, phoneSections, phoneGenerationPlan, parsePhoneContents, phoneContents, characterMessages, phoneDisclosure, compactPhoneDisclosure, disclosureEvents } = require('./character-phone.cjs');
const { DEFAULTS, phoneSettings, normalizeOutput, basePeople, scanPeople, buildContext, loadModule } = require('./context.cjs');
const { DEFAULT_PRESET, PRESET_LIMIT, validatePreset, postCounts, SOCIAL_COMMON_PROMPT, cleanPlatformPrompts } = require('./phone-preset.cjs');
const { scanContacts, newContacts, nameKey } = require('./contact-scan.cjs');
const { Ledger, conversationMemory, checkpoint } = require('./storage.cjs');
const { Sync, reconcileStories, postSyncEnabled, pendingSyncEvents, syncBlocks } = require('./sync.cjs');
const { Transport, parseReply, replyJson, filterPlayerComments } = require('./api.cjs');
const { Phone } = require('./ui.cjs');
const { Resources, phoneAvatarCss, inspectLinkageHealth } = require('./resources.cjs');
const { Cloud } = require('./cloud.cjs');
const { portablePhone, portableSettings, visibleBrowserPages, exportDesensitizedConfig, importDesensitizedConfig } = require('./portable.cjs');
const { prepareVisual, isVisual, isVideo, visualPrompt, Photos, photoSource, photoSources } = require('./photos.cjs');
const { ImageService, namedReferences } = require('./image-service.cjs');
const { CardStyles, STYLE_KEYS, styleValues, boundStyle, roleDefaults } = require('./card-style.cjs');
const { PLATFORMS, platformId, safeUrl, stickerSource, stickerUrl, uniqueStickerName, xHandle, xSideStory } = require('./media.cjs');
const { profileValues, saveProfile, cleanCredentials, generationConnection, resolveTaskConnection } = require('./api-profiles.cjs');
const { PAGES, cleanBackground, selectBackground, backgroundStyle } = require('./backgrounds.cjs');
const { Wallpapers, wallpaperImage } = require('./wallpapers.cjs');
const { resolveRpTime } = require('./story-time.cjs');
const { chatHistory, contactDeleted, conversationDeleted, conversationGroups, conversationThreads, summarizeThread, indexedConversationThreads, characterConversation, characterGroupMembers, characterGroupConversation } = require('./conversations.cjs');

const { EventIndex, ScopeIndex, projectEvent, compareRows } = require('./event-index.cjs');
const { LIFE_APPS, cleanLife, mutateLife, lifeItems, wishRef, queueLifeNote, pendingLifeNotes, LIFE_NOTE_PREFIX, anonymousIdentity } = require('./life-data.cjs');
const { walletSummary } = require('./wallet.cjs');
const { resolveWeather } = require('./story-weather.cjs');
const { BROWSER_PROTOCOL, parseBrowserResult, cleanBrowserQuery } = require('./browser-app.cjs');
const { lifeStorySources, lifeStoryMessages, parseLifeSuggestions, knownSuggestion, importLifeSuggestions, parserKey } = require('./life-story.cjs');
const { SOCIAL: BATCH_SOCIAL, isLightBatchPlan, batchPlan, batchStorySources, batchMessages, parseBatch, parseBatchResilient } = require('./batch-phone.cjs');
const { checkForUpdate } = require('./updater.cjs');
const { shouldShowOnboarding } = require('./onboarding.cjs');
const { version: APP_VERSION } = require('./bundled.cjs');

const KEY = 'tavern-pocket:v1';

function start(frame) {
    let host = frame;
    try {
        // TavernHelper can wrap window.parent to track writes made by the script iframe.
        const parent = frame.frameElement?.ownerDocument.defaultView || frame.parent;
        if (parent?.document) host = parent;
    } catch {}
    const getContext = () => (host.SillyTavern || frame.SillyTavern)?.getContext?.();
    const deadline = Date.now() + 30000;
    const pages = new Set([frame, host]);
    let timer;
    const stop = () => {
        host.clearTimeout(timer);
        for (const page of pages) page.removeEventListener('pagehide', stop);
    };
    const report = (message, error) => {
        frame.console?.error(message, error);
        host.toastr?.error(message);
    };
    const mount = () => {
        let context, contextError;
        try { context = getContext(); } catch (error) { contextError = error; }
        if (host.document.body && context?.accountStorage && context?.eventSource && host.indexedDB) {
            stop();
            try { mountPhone(frame, host, context, getContext); }
            catch (error) { report('Selene手机初始化失败，请查看酒馆助手的脚本日志。', error); }
        } else if (Date.now() < deadline) timer = host.setTimeout(mount, 250);
        else {
            stop();
            report('Selene手机未能连接酒馆账号存储或 IndexedDB，请重新启用脚本。', contextError);
        }
    };
    for (const page of pages) page.addEventListener('pagehide', stop, { once: true });
    mount();
}

function mountPhone(frame, host, context, getContext) {
    const slot = Symbol.for('tavern-pocket.v1.dispose');
    host[slot]?.();
    let account = context.accountStorage.getItem(`${KEY}:account`);
    if (!account) { account = newId(); context.accountStorage.setItem(`${KEY}:account`, account); }
    let settings = phoneSettings();
    let offerOnboarding = false;
    try {
        const rawSettingsText = context.accountStorage.getItem(`${KEY}:settings`);
        const saved = JSON.parse(rawSettingsText || '{}');
        settings = phoneSettings(saved);
        offerOnboarding = shouldShowOnboarding(settings, rawSettingsText ? saved : null);
        if (saved?.identityAliasesVersion === 1 || saved?.homeLayoutVersion !== settings.homeLayoutVersion || Object.keys(saved ?? {}).some(key => !Object.hasOwn(DEFAULTS, key)) || saved?.outputLimitVersion !== 1 || saved?.autoCloudDefaultVersion !== 1 || saved?.socialCommonPrompt !== settings.socialCommonPrompt || JSON.stringify(saved?.platformPrompts || {}) !== JSON.stringify(settings.platformPrompts) || (Object.hasOwn(saved ?? {}, 'preset') && settings.preset !== saved.preset)) context.accountStorage.setItem(`${KEY}:settings`, JSON.stringify(settings));
    } catch {}
    let accountSettings = settings;
    const helper = host.TavernHelper || frame.TavernHelper;
    const ledger = new Ledger(host);
    const eventIndex = new EventIndex(ledger);
    const wallpapers = new Wallpapers(host, ledger);
    const styles = new CardStyles(ledger, account);
    const photos = new Photos(ledger, host);
    const images = new ImageService(host, ledger, account, getContext);
    images.preferences = () => settings.imagePreferences;
    const transport = new Transport(host);
    let credentials = cleanCredentials();
    try { credentials = cleanCredentials(JSON.parse(context.accountStorage.getItem(`${KEY}:credentials`) || '{}')); } catch {}
    transport.token = credentials.current;
    const resources = new Resources(host, helper, context);
    const storyAvatars = host.document.createElement('style');
    storyAvatars.dataset.seleneLiveAvatars = '';
    host.document.head.append(storyAvatars);
    let mutationSerial = 0;
    function configImages(prefs) {
        const images = [...(prefs.wallpaperLibrary || []), ...Object.values(prefs.pageBackgrounds || {}), ...Object.values(prefs.conversationBackgrounds || {})];
        return [...images.map(item => [item, 'image']), ...['wallpaperImage', 'lockWallpaper', 'momentsCover'].map(key => [prefs, key])];
    }
    async function applyImagePreferences(image) {
        const root = structuredClone(await images.load());
        for (const [mode, values] of Object.entries(image.profiles)) root.profiles[mode] = { ...root.profiles[mode], ...values };
        Object.assign(root, Object.fromEntries(Object.entries(image).filter(([key]) => key !== 'profiles')));
        await ledger.saveMeta(images.key, root); images.config = root;
    }
    const cloud = new Cloud(host, ledger, {
        revision: () => mutationSerial,
        retry: session => queueCloud(session),
        capture: async session => ({ settings: accountSettings, image: await images.load(), style: !session.context.groupId ? styles.values(session.context.characters?.[session.context.characterId]) : null }),
        apply: async (input, session) => {
            const data = portablePhone(input);
            if (!session.valid()) return;
            if (data.image) await applyImagePreferences(data.image);
            if (data.settings) {
                accountSettings = phoneSettings({ ...accountSettings, ...portableSettings(data.settings) });
                session.context.accountStorage.setItem(`${KEY}:settings`, JSON.stringify(accountSettings));
            }
            const card = !session.context.groupId && session.context.characters?.[session.context.characterId];
            if (data.style && card) await styles.saveLocal(card, { ...settings, ...data.style });
            getState(); phone.appearance(settings); prepared = null; scan = null;
        },
    });
    ledger.onWrite = (events, meta, changes) => {
        if(!events.length&&meta.length&&meta.every(row=>row.key.endsWith(':batch-drafts')))return;
        photos.invalidateAssets(meta);
        eventIndex.apply(events, changes);
        sync.committed(events, changes);
        if (cloud.applying || disposed || clearing) return;
        mutationSerial++;
        const state = getChat();
        if (!state) return;
        const prefix = `${state.scope}:`;
        if (events.some(row => row.scope === state.scope) || meta.some(row => row.key === images.key || row.key.startsWith('card-style:') || row.key.startsWith('background:') || row.key === `photos:${state.scope}` || row.key.startsWith(prefix) && !/:(?:story:|cloud-state|auto:|checkpoint:)/.test(row.key.slice(state.scope.length)))) queueCloud(state);
    };
    let cloudTimer;
    function queueCloud({ scope } = getChat() || {}) {
        if (!settings.autoCloud || !scope || disposed || clearing) return;
        host.clearTimeout(cloudTimer);
        cloudTimer = host.setTimeout(async () => {
            if (disposed || clearing || !settings.autoCloud) return;
            if (cloud.busy) { queueCloud({ scope }); return; }
            try {
                const fresh = await loadSession(false, true);
                if (fresh?.scope === scope && fresh.valid()) {
                    const result = await cloud.sync(fresh); phone.updateCloudStatus(cloud.status);
                    if (result?.changedLocal && phone.view !== 'settings' && !phone.pop && !phone.textInput(phone.shadow.activeElement)) await refresh();
                }
            } catch (error) {
                cloud.status = `自动云端保存失败：${error.message}`;
                phone.updateCloudStatus(cloud.status);
            } finally { if (!phone.visible) schedulePhotoTrim(); }
        }, 1800);
    }

    let updateCheck;
    let hideInstalling = false;
    async function installHiding() {
        if (hideInstalling || disposed) return;
        const fresh = getContext();
        const card = fresh?.characters?.[fresh.characterId];
        if (!card?.avatar || fresh.groupId) return;
        hideInstalling = true;
        try {
            resources.context = fresh;
            const target = await resources.inspect();
            await resources.run(target, 'hide', 'install');
        } catch {
            // Automatic setup runs in the background. Manual checks report errors in Tavern integration settings.
        } finally { hideInstalling = false; }
    }
    let disposed = false;
    let timer;
    let lastTavernFloor = null;
    let scan;
    let backgroundAliases;
    let generation;
    let prepared;
    let models = [];
    let imageModels = [];
    let current;
    let lifePreview;
    let batchPreview;
    const batchDrafts=new BatchDrafts(ledger);
    let batchAutoPromise=null;
    let lastRequest;
    let resultMessage = '';
    let running = '';
    const requests = new RequestQueue(count => {
        if (disposed) return;
        phone.activity(running, count);
        if (!phone.visible && !requests.busy) schedulePhotoTrim();
    });
    let refreshNumber = 0;
    let localActions = 0;
    let refreshes = 0;
    let photoReaders = 0;
    let photoTrimTimer;
    function schedulePhotoTrim() {
        if (disposed || photoTrimTimer != null) return;
        photoTrimTimer = host.setTimeout(() => {
            photoTrimTimer = null;
            if (disposed || localActions || refreshes || photoReaders || generation || images.job || transport.job || requests.busy || phone.pop) return;
            const inlineKeep=[...host.document.querySelectorAll('img.selene-story-image')].map(img=>img.src).filter(Boolean);
            if (!phone.visible) {
                current = null;
                eventIndex.clear();
                ledger.encodedPhotos?.clear();
                wallpapers.prune([phone.wallpaperSourceKey, phone.lockWallpaperSourceKey]);
                photos.prune(new Set(inlineKeep), 0);
                return;
            }
            const keep = new Set([current, phone.state].flatMap(state => [...(state?.albumRows || []), ...(state?.photoSources || [])].map(row => row.url).filter(Boolean)));
            for(const url of inlineKeep)keep.add(url);
            photos.prune(keep);
        }, 0);
    }
    let clearing = false;
    let dataRevision = 0;
    let wallpaperRevision = 0;
    const deliveryTimers = new Map();
    const clearDeliveryTimers = () => {
        for (const id of deliveryTimers.values()) host.clearTimeout(id);
        deliveryTimers.clear();
    };
    const downloads = new Set();
    function invalidateReadCaches() {
        eventIndex.clear();
        backgroundAliases = null;
        sync.clearPending();
        photos.invalidateAll();
    }
    // Older builds do not write the revision marker: discard caches on
    // returning to this tab or explicitly reopening the phone.
    host.addEventListener('focus', invalidateReadCaches);
    const visibilityChanged = () => { if (!host.document.hidden) invalidateReadCaches(); };
    host.document.addEventListener('visibilitychange', visibilityChanged);

    const getChat = () => {
        if (disposed) return null;
        const fresh = getContext();
        if (!fresh || fresh.accountStorage.getItem(`${KEY}:account`) !== account) return null;
        const chatId = fresh.getCurrentChatId?.();
        const card = fresh.characters?.[fresh.characterId];
        const identity = fresh.groupId ? `group:${fresh.groupId}` : card?.avatar ? `card:${card.avatar}` : null;
        return identity && chatId && Array.isArray(fresh.chat) ? { context: fresh, scope: JSON.stringify([account, identity, String(chatId)]), chat: fresh.chat } : null;
    };
    const getState = (withClock = true) => {
        const state = getChat();
        if (!state) return null;
        const { context: fresh, chat } = state;
        settings = phoneSettings({ ...accountSettings, ...(!fresh.groupId ? styles.values(fresh.characters?.[fresh.characterId]) : null) });
        return { ...state, settings, rpTime: withClock ? resolveRpTime(chat, settings) : '' };
    };

    const setNotice = (message, error = false) => {
        if (disposed) return;
        resultMessage = clip(message, 250);
        phone.notice(resultMessage, error);
    };
    const fail = error => {
        let message = error?.message || '操作失败';
        for (const token of [transport.token, ...Object.values(credentials.profiles)].filter(Boolean)) message = message.split(token).join('[密钥已隐藏]');
        setNotice(message, true);
    };
    const schedule = (changed = false, floor = null) => {
        if (changed) {
            storyAvatars.textContent = '';
            eventIndex.clear();
            backgroundAliases = null; scan = null; prepared = null; current = null; models = []; lastRequest = null; lastTavernFloor = null;
            requests.clear('酒馆聊天已切换，已撤销待执行请求');
            if(generation?.kind!=='batch-phone'){generation?.cancel();transport.cancel();}
            images.cancel(); phone.reset();
        }
        if(disposed)return;
        if(Number.isInteger(floor))autoStory(floor);
        if(!phone.visible){host.clearTimeout(timer);timer=host.setTimeout(()=>loadSession(false, true).catch(fail),110);return;}
        if (Number.isInteger(floor)) lastTavernFloor = floor;
        if (!changed && phone.view === 'settings') { phone.updateRpTime(getState()?.rpTime || ''); return; }
        host.clearTimeout(timer);
        timer = host.setTimeout(() => refresh().then(maybeInitiate).catch(fail), 110);
    };
    const sync = new Sync({ ledger, getState: () => clearing ? null : getState(false), onError: fail, onChange: schedule, onSourcesChanged: () => { scan = null; prepared = null; } });
    const accepts = (session, event) => !event.echoOf && !conversationDeleted(event, session.prefs) && (event.origin === 'phone' || (session.settings.reverse && !!session.parser && event.parser === session.parser));

    async function loadSession(forceScan = false, background = false) {
        if (!background) return readSession(forceScan, false);
        photoReaders++;
        try { return await readSession(forceScan, true); }
        finally { photoReaders--; if (!phone.visible) schedulePhotoTrim(); }
    }

    async function readSession(forceScan, background) {
        const fresh = getContext();
        if (!fresh?.groupId) await styles.load(fresh?.characters?.[fresh.characterId]);
        if (clearing) return null;
        const state = getState(!background);
        if (!state) { storyAvatars.textContent = ''; return null; }
        const { scope, context: st, chat } = state;
        const trail = lineage(chat);
        const revision = dataRevision;
        const valid = () => {
            const fresh = getChat();
            return revision === dataRevision && fresh?.scope === scope && fresh.chat === chat && lineage(chat).tail === trail.tail;
        };
        const [manual, groups, prefs] = await ledger.readMetaMany(['contacts', 'groups', 'prefs'].map(key => `${scope}:${key}`));
        const avatar = await loadModule(host, 'scripts/personas.js').then(module => module.user_avatar, () => undefined);
        let people = basePeople(st, avatar, state.settings.userAvatar);
        if (forceScan || scan?.scope !== scope) {
            try { scan = { scope, people: await scanPeople(host, st, people) }; }
            catch { scan = { scope, people, failed: true }; }
        }
        // A book may become available after a local scan. Keep the saved contact's ID and conversations.
        const imported = new Set((manual || []).filter(person => person.source === '扫描添加').map(person => nameKey(person.name)));
        people = [...people, ...(scan?.scope === scope ? scan.people.filter(person => !people.some(base => base.id === person.id) && !imported.has(nameKey(person.name))) : []), ...(manual || [])];
        people = screenPeople(chat, people, state.settings);
        // Ordinary story refreshes need neither the phone's conversation index
        // nor private messages. Only remap records when an alias exists.
        const aliases = [...socialAliases(state.settings)];
        if (aliases.length || people.some(person => person.aliases?.length)) {
            const mapper = phoneEventMapper(people, state.settings);
            const identityKey = JSON.stringify([scope, people.map(person => [person.id, person.name, person.aliases || []]), aliases]);
            let revisionBeforeRemap, candidates;
            if (background) {
                if (backgroundAliases?.key === identityKey && backgroundAliases.revision === await ledger.eventRevision(scope)) {
                    candidates = [];
                } else {
                    const page = await ledger.query(scope, { origin: 'phone', limit: Infinity, withRevision: true,
                        accept: row => mapper(row) !== row, project: row => row.id });
                    revisionBeforeRemap = page.revision;
                    candidates = page.rows;
                    if (!candidates.length && valid()) backgroundAliases = { key: identityKey, revision: page.revision };
                }
            } else {
                const index = await eventIndex.load(scope);
                revisionBeforeRemap = index.revision;
                candidates = index.remapCandidates(identityKey, mapper);
            }
            if (!valid()) return null;
            if (candidates.length) {
                const original = await ledger.getMany(scope, candidates);
                const remapped = original.map(mapper).filter((row, i) => row !== original[i]);
                if (!valid()) return null;
                if (remapped.length && await ledger.eventRevision(scope) === revisionBeforeRemap && valid()) await ledger.write(remapped);
                if (!valid()) return null;
            }
        }
        if (!valid()) return null;
        const parser = await reconcileStories({ ledger, scope, chat, trail, people, groups: groups || [], settings: state.settings, valid });
        if (!valid()) return null;
        const knownGroups = background ? groups || [] : conversationGroups(groups || [], (await eventIndex.load(scope)).groupRows().filter(row => !row.echoOf && (row.origin === 'phone' || !!parser && row.parser === parser)), trail);
        if (!valid()) return null;
        const card = st.characters?.[st.characterId];
        const cardScoped = !st.groupId && styles.scoped(card);
        const avatarCss = phoneAvatarCss(settings, people, true, host.document.baseURI);
        if (storyAvatars.textContent !== avatarCss) storyAvatars.textContent = avatarCss;
        const nodes = host.document.querySelectorAll('.mes[mesid] .im-photo,.mes[mesid] .custom-im-photo');
        const targets = [...nodes].filter(node => node.dataset.seleneView !== 'description').map(storyImageTarget).filter(Boolean);
        if (targets.length) {
            const floors = new Set(targets.map(target => target.floor));
            const photoIndex = background ? null : await eventIndex.load(scope);
            const savedPhotos = (await photos.list(scope)).filter(p => {
                if (!p.generated || !p.sourceId) return false;
                const source = photoIndex?.rows.get(p.sourceId);
                return source?.floor == null || floors.has(source.floor);
            });
            const originals = await ledger.getMany(scope,[...new Set(savedPhotos.map(p=>p.sourceId))]);
            if (!valid()) return null;
            const sourceMap=new Map(originals.filter(r=>active(r,trail)&&accepts({...state,parser},r)).map(r=>[r.id,r]));
            // Keep only the newest matching image for each rendered caption.
            const matches = new Map();
            for (const photo of savedPhotos) {
                const row = sourceMap.get(photo.sourceId);
                if (!row || !floors.has(row.floor)) continue;
                for (const description of [photo.description, row.payload?.components?.[photo.index]?.text]) {
                    if (typeof description !== 'string') continue;
                    const key = row.floor + '/' + description;
                    if (!matches.has(key)) matches.set(key, photo);
                }
            }
            const selected = targets.map(target => matches.get(target.floor + '/' + target.description));
            const inlinePhotos = new Map((await photos.resolve([...new Set(selected.filter(Boolean))])).map(photo => [photo.id, photo]));
            if (!valid()) return null;
            for(const [index, target] of targets.entries()){
                const node=target.photo;
                const currentTarget = storyImageTarget(node);
                if (!node.isConnected || currentTarget?.floor !== target.floor || currentTarget.description !== target.description) continue;
                if (node.dataset.seleneView === 'description') continue;
                const saved = inlinePhotos.get(selected[index]?.id);
                if(saved)paintStoryImage(node,saved.url);
                else if(node.querySelector('img.selene-story-image'))showStoryDescription(node);
            }
        }
        if (host.document.querySelector('.mes[mesid] .sn-card[data-platform]') && valid()) {
            let cardsIndex;
            if (background) {
                const page = await ledger.query(scope, { limit: Infinity, project: projectEvent,
                    accept: row => row.kind === 'post' && row.origin === 'tavern' ||
                        row.speakerId === PLAYER && ['like', 'collect', 'repost'].includes(row.kind) });
                cardsIndex = new ScopeIndex(scope, null, page.rows);
            } else cardsIndex = await eventIndex.load(scope);
            if (valid()) storyCards(host.document,cardsIndex,{...state,trail,parser,prefs},accepts);
        }
        return { ...state, cardScoped, cardBound: !st.groupId && !!boundStyle(card), cardAvatar: !st.groupId ? card?.avatar : undefined, cardName: card?.name || '', trail, people, groups: knownGroups, manualGroups: groups || [], prefs: cardScoped ? { ...prefs, chatBackgrounds: { ...settings.conversationBackgrounds, ...(settings.conversationBackgrounds.$character ? { [threadKey([PLAYER, 'card:' + card.avatar])]: settings.conversationBackgrounds.$character } : {}) } } : prefs || {}, manual: manual || [], parser, valid, scanFailed: scan?.failed };
    }

    const resolveThreads = (session, rows) => conversationThreads(session, rows, settings);

    async function refresh(options = {}) {
        refreshes++;
        try { return await refreshPage(options); }
        finally { refreshes--; schedulePhotoTrim(); }
    }

    async function refreshPage({ older = false, rescan = false } = {}) {
        const sequence = ++refreshNumber;
        if (!phone.visible || disposed || clearing) return;
        const session = await loadSession(rescan);
        if (sequence !== refreshNumber || !phone.visible || disposed) return;
        if (!session) { lifePreview=null; batchPreview=null; if (phone.pop?.dataset.lifeScope) phone.closeDialog(); current = null; phone.render(null); return; }
        const { scope, trail } = session;
        if (lifePreview && (lifePreview.scope !== scope || lifePreview.tail !== trail.tail || lifePreview.parser !== parserKey(session.settings))) lifePreview = null;
        if(batchPreview&&batchPreview.scope!==scope)batchPreview=null;
        if (phone.pop?.dataset.lifeScope && (phone.pop.dataset.lifeScope!==scope || (!phone.pop.dataset.batchPersistent&&phone.pop.dataset.lifeTail!==trail.tail))) phone.closeDialog();
        const tab = phone.view;
        const showHistory = ['chat', 'messages', 'contacts'].includes(tab);
        const historyIndex = showHistory ? await eventIndex.load(scope) : null;
        if (sequence !== refreshNumber || !phone.visible || phone.view !== tab) return;
        const history = historyIndex && chatHistory(session, historyIndex, storyPlan);
        const accept = row => (row.thread !== 'treehole' || phone.view === 'treehole' || phone.view === 'coupleSpace') &&
            ((visibleInPhone(row, session, showHistory) && accepts(session, row)) || history?.recovered(row)) && (!['message', 'call'].includes(row.kind) || row.stamp > (session.prefs.hiddenBefore?.[row.thread] || 0));
        const lifePage = LIFE_APPS.includes(tab);
        const albumLimit = tab === 'album' && !older && current?.view === tab && current.scope === scope && current.trail.tail === trail.tail
            ? Math.max(180, current.rows.length) : 180;
        const limit = ['sleep','highlights','coupleSpace'].includes(tab) ? 200 : tab === 'album' ? albumLimit : tab === 'chat' ? 35 : 80;
        const previous = older && current?.scope === scope && current?.trail.tail === trail.tail && current?.view === tab ? current : null;
        const search = tab === 'messages' ? phone.search.trim().toLowerCase() : '';
        const exact = tab === 'chat' ? phone.thread : null;
        const character = tab === 'characterPhone' ? phone.characterPhone.ownerFor(session) : null;
        const characterIndex = character ? eventIndex.load(scope) : null;
        // A character's private history can contain no player-visible messages.
        // Use the same index for the notification page instead of a second scan.
        const rowsQuery = characterIndex && !previous ? characterIndex.then(async index => {
            const visible = [...index.rows.values()].filter(accept).sort(compareRows);
            const page = visible.slice(0, limit);
            const last = page.at(-1);
            const rows = await ledger.getMany(scope, page.map(row => row.id));
            return { rows:rows.filter(accept), next:visible.length > limit ? [scope,last.stamp,last.id] : null };
        }) : lifePage ? Promise.resolve({ rows: [], next: null }) : ledger.query(scope, { thread: exact || (PLATFORMS[tab] ? tab : undefined), limit, cursor: previous?.next, accept: row => accept(row) && (!PLATFORMS[tab] || row.kind === 'post') && (!search || `${row.text} ${row.names.join(' ')}`.toLowerCase().includes(search)) });
        const summaryQuery = ['chat', 'messages', 'contacts', 'moments', 'wallet'].includes(tab) ? Promise.resolve(historyIndex || eventIndex.load(scope)).then(index => {
            const { deletedThreads, deletedContacts, hiddenSocial, hiddenBefore } = session.prefs;
            const key = JSON.stringify([trail.tail, showHistory, session.parser, session.settings.reverse, deletedThreads, deletedContacts, hiddenSocial, hiddenBefore, session.people.map(person => [person.id, person.name])]);
            return index.overview(key, accept, rows => summarizeThread(session, rows));
        }) : Promise.resolve(null);
        const characterQuery = characterIndex?.then(async index => {
            const allowed = row => active(row, trail) && accepts(session, row);
            const { plain, ids } = index.characterRows(character.id, allowed);
            const rows = await ledger.getMany(scope, ids);
            return { rows:plain.concat(rows.filter(allowed)) };
        });
        const pendingQuery = tab === 'debug' ? ledger.query(scope, { origin: 'phone', limit: 45, accept: row => active(row, trail) && !trail.byEvent.has(row.id) && row.sync !== false }) : Promise.resolve(null);
        const walletQuery = tab === 'wallet' ? eventIndex.load(scope).then(index => walletSummary(index.walletRows(accept), session.people, session.prefs?.walletStates)) : Promise.resolve(null);
        const life = cleanLife(session.prefs.life);
        const diaryIds = tab === 'treehole' || tab === 'coupleSpace'
            ? new Set(lifeItems(life, 'diary', trail).filter(row => row.mode === 'anonymous').map(row => row.id))
            : null;
        const treeQuery = diaryIds?.size ? eventIndex.load(scope).then(index => {
            const keys = index.related('target', diaryIds, row => row.thread === 'treehole' && ['comment','like'].includes(row.kind) && accept(row));
            return keys.map(id => index.rows.get(id));
        }) : diaryIds ? [] : null;
        const callsQuery = tab === 'phoneCalls' ? eventIndex.load(scope).then(index=>index.callRows(accept).slice(0,80)) : Promise.resolve(null);
        const [page, overview, pending, characterRecords, wallet, calls, treeRows] = await Promise.all([rowsQuery, summaryQuery, pendingQuery, characterQuery, walletQuery, callsQuery, treeQuery]);
        const weather = ['home','weather','lock','inSync','coupleSpace'].includes(tab) ? resolveWeather(life, trail, session.chat, session.settings) : null;
        let resourceTarget; let resourceError;
        if (tab === 'settings') { try { resources.context = session.context; resourceTarget = await resources.inspect(); } catch (error) { resourceError = error.message; } }
        if (sequence !== refreshNumber || !session.valid() || !phone.visible || phone.view !== tab) return;
        let rows = previous ? [...previous.rows, ...page.rows] : page.rows;
        if (PLATFORMS[tab]) {
            // Keep the prose fallback when a swipe removes the richer post.
            const enriched = new Set(rows.map(row=>row.payload?.enriches).filter(Boolean));
            rows = rows.filter(row=>!enriched.has(row.id) && !(row.reference?.startsWith('prose:') && rows.some(other=>
                other.payload?.raw && other.kind==='post' && other.floor===row.floor+1 && session.chat[row.floor]?.is_user &&
                (other.speakerId===row.speakerId || row.speaker==='未署名账号' && row.thread==='weibo' && row.text.includes('路透') && other.text.includes('路透')))));
            const posts = rows.filter(row => row.kind === 'post');
            const targets = new Set(posts.flatMap(row => [row.id, row.reference].filter(Boolean)));
            const authors = new Set(posts.map(row => row.speakerId));
            const index = await eventIndex.load(scope);
            // Follow the author even when the post used to follow them is off this page.
            const visible = row => row.thread === tab && row.kind !== 'post' && accept(row);
            const ids = new Set(index.related('target', targets, visible));
            for (const id of index.related('follow', authors, visible)) ids.add(id);
            const related = (await ledger.getMany(scope, [...ids])).filter(visible).sort(compareRows);
            rows = [...new Map([...rows, ...related].map(row => [row.id, row])).values()].sort((a, b) => b.stamp - a.stamp);
        }
        if (!lifePage) {
            rows = await photos.withPrompts(scope, rows);
            rows = await photos.withDescriptions(scope, rows, trail, session.parser, eventIndex);
        }
        let characterRows = characterRecords?.rows;
        if (characterRows) {
            characterRows = await photos.withPrompts(scope, characterRows);
            characterRows = await photos.withDescriptions(scope, characterRows, trail, session.parser, eventIndex);
        }
        const threads = overview ? indexedConversationThreads(session, overview, settings) : resolveThreads(session, rows);
        const thread = threads.find(item => item.id === exact) || (exact && rows.length ? { id: exact, name: rows[0].names.join('、'), members: rows[0].participants } : null);
        const background = selectBackground(settings, session.prefs, tab, exact);
        const asset = background.image?.startsWith('asset:') ? await ledger.readMeta(`background:${background.image.slice(6)}`) : null;
        if (sequence !== refreshNumber || !session.valid() || !phone.visible || phone.view !== tab) return;
        const mediaRows = characterRows ? [...new Map([...rows, ...characterRows].map(row => [row.id, row])).values()] : rows;
        const sources = photoSources(mediaRows);
        const needsAlbum = tab === 'imagegen' || tab === 'album' || sources.length > 0;
        const photoRecords = needsAlbum ? await photos.list(scope) : [];
        const sourceIds = new Set(photoRecords.length ? mediaRows.map(row => row.id) : []);
        const referenced = new Set(sources.map(photo => photo.photoId).filter(Boolean));
        const albumOwner = session.people.some(person => person.id === phone.albumOwner) ? phone.albumOwner : PLAYER;
        const albumRecords=photoRecords.filter(row=>tab==='imagegen'?row.generated:tab === 'album'
            ? row.ownerId === albumOwner && (!row.sourceId || sourceIds.has(row.sourceId) || row.ownerId === PLAYER)
            : referenced.has(row.id) || sourceIds.has(row.sourceId));
        const pageActive = () => sequence === refreshNumber && phone.visible && phone.view === tab && !disposed;
        if (!pageActive()) return;
        const albumRows = albumRecords.length ? await photos.resolve(tab === 'imagegen' ? albumRecords.slice(0, 6) : albumRecords, pageActive) : [];
        const imageConfig = lifePage ? null : await images.publicConfig();
        const imageDraft=tab==='imagegen'?await ledger.readMeta(`${scope}:image-draft`):null;
        if (sequence !== refreshNumber || !session.valid() || !phone.visible || phone.view !== tab) return;
        const applicable = item => item?.scope === scope && trail.hashes[item.anchor.length] === item.anchor.key ? item : null;
        const archivedCount = thread && !rows.length ? history.archive(thread.id).length : 0;
        current = { ...session, rows, threads, thread, archivedCount, life, weather, wallet, calls, treeRows, view: tab, characterPhoneOwner: character?.id, characterPhoneRows: characterRows, next: page.next, pending: pending?.rows, lastRequest: applicable(lastRequest), prepared: applicable(prepared), models, settings, armed: sync.armed.has(scope), running, notice: resultMessage, cloudStatus: cloud.status, resourceTarget, resourceError, background: backgroundStyle(background, asset?.data), albumRows, imageDraft, photoSources: sources.map(photo => { const saved = albumRows.find(row => row.id === photo.photoId || row.sourceId === photo.sourceId && row.index === photo.index && row.generated); return { ...photo, url: saved?.url || photo.url, prompt: photo.prompt ?? saved?.prompt ?? '' }; }), imageConfig, imageModels, imageGenerating: !!images.job || generation?.kind === 'images' };
        phone.appearance(settings);
        phone.render(current);
        if(tab==='home'&&!batchAutoPromise)flushBatchAutoSave(scope).catch(fail);
        if (thread && ((rows.length && (session.prefs.seen?.[thread.id] || 0) < rows[0].stamp) || session.prefs.unreadMarks?.[thread.id])) {
            const seenPatch = { ...session.prefs.seen, ...(rows.length ? { [thread.id]: Math.max(session.prefs.seen?.[thread.id] || 0, rows[0].stamp) } : {}) };
            const unreadMarks = { ...(session.prefs.unreadMarks || {}) };
            delete unreadMarks[thread.id];
            await savePrefs(session, { seen: seenPatch, unreadMarks });
        }
    }

    function flushBatchAutoSave(scope) {
        if(batchAutoPromise)return batchAutoPromise.then(()=>flushBatchAutoSave(scope));
        if(disposed||clearing||cloud.applying||getState()?.scope!==scope)return Promise.resolve();
        batchAutoPromise=(async()=>{
            const drafts=(await batchDrafts.list(scope)).reverse();
            for(const draft of drafts){
                if(!draft.autoSave||draft.failedSections?.length||draft.repaired||draft.salvaged||!['pending','saving'].includes(draft.autoState)||draft.error||!draft.items.length)continue;
                if(disposed||clearing||cloud.applying||getState()?.scope!==scope)break;
                await batchDrafts.autoStatus(scope,draft.id,'saving');
                try{
                    await performAction('batchPhoneSave',{scope,preview:draft.id,ids:draft.items.map(i=>i.id)});
                    await batchDrafts.autoStatus(scope,draft.id,'saved');
                }catch(error){
                    await batchDrafts.autoStatus(scope,draft.id,'failed',error.message);
                    setNotice('生成结果已保留，自动保存未完成：'+error.message+'。可从生成记录继续保存。',true);
                }
            }
        })().finally(()=>{batchAutoPromise=null;});
        return batchAutoPromise;
    }

    async function savePrefs(session, patch) {
        if (!session.valid()) return;
        await ledger.updateMeta(`${session.scope}:prefs`, prefs => session.valid() ? { ...prefs, ...patch } : undefined);
    }

    async function saveSettings(input, notice = '设置已保存，密钥会在刷新和更新脚本后保留。', quiet = false) {
        const read = (key, min, max, fallback) => { const value = Number(input[key]); return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback; };
        const patch = Object.fromEntries(Object.keys(DEFAULTS).filter(key => Object.hasOwn(input, key)).map(key => [key, input[key]]));
        for (const [key, min, max] of [['temperature', 0, 2], ['budget', 1500, 64000], ['storyLimit', 4, 100], ['syncChars', 4000, 18000], ['scale', 50, 150], ['every', 4, 120]]) if (Object.hasOwn(patch, key)) patch[key] = read(key, min, max, DEFAULTS[key]);
        if (Object.hasOwn(patch, 'output')) patch.output = normalizeOutput(patch.output);
        for (const key of ['eventTag', 'jsonTag']) if (patch[key] && !/^[a-z][\w:-]{0,40}$/i.test(patch[key])) throw new Error('结构化标签名称不合法');
        if (Object.hasOwn(patch, 'socialCommonPrompt')) patch.socialCommonPrompt = patch.socialCommonPrompt?.trim() ? validatePreset(patch.socialCommonPrompt) : SOCIAL_COMMON_PROMPT;
        if (Object.hasOwn(patch, 'platformPrompts')) patch.platformPrompts = cleanPlatformPrompts(patch.platformPrompts, true);
        if (Object.hasOwn(patch, 'preset')) patch.preset = validatePreset(patch.preset);
        const wallpaperChange = ['wallpaper', 'wallpaperImage', 'wallpaperLibrary'].some(key => Object.hasOwn(patch, key));
        const wallpaperVersion = wallpaperChange ? ++wallpaperRevision : wallpaperRevision;
        const wallpaperScope = getState()?.scope;
        if (Object.hasOwn(patch, 'wallpaperImage') && patch.wallpaperImage) {
            if (!wallpaperImage(patch.wallpaperImage)) throw new Error('壁纸请使用有效图片链接或上传本地图片。');
            const source = patch.wallpaperImage;
            const resolved = await wallpapers.resolve(source);
            if (disposed || wallpaperVersion !== wallpaperRevision) return;
            if (getState()?.scope !== wallpaperScope) throw new Error('角色或聊天已切换，未保存壁纸。');
            // Keep small local asset references; persist a direct image URL for a share page.
            if (!source.startsWith('asset:')) patch.wallpaperImage = resolved;
        }
        if (Object.hasOwn(patch, 'userAvatar') && patch.userAvatar && (!phoneSettings({ userAvatar: patch.userAvatar }).userAvatar)) throw new Error('头像请使用有效 HTTP(S) 图片地址或上传 2 MiB 以内的图片。');
        const changedService = (Object.hasOwn(patch, 'base') && patch.base !== settings.base) || (Object.hasOwn(patch, 'apiMode') && patch.apiMode !== settings.apiMode);
        const next = phoneSettings({ ...settings, ...patch });
        if (Object.hasOwn(input, 'secret')) credentials.current = clip(input.secret, 4000);
        else if (changedService) credentials.current = '';
        if (Object.hasOwn(input, 'secret') && next.activeApiProfile && !changedService) credentials.profiles[next.activeApiProfile] = credentials.current;
        if (changedService && !Object.hasOwn(patch, 'activeApiProfile')) { next.activeApiProfile = ''; patch.activeApiProfile = ''; }
        const st = getContext();
        const card = !st.groupId && st.characters?.[st.characterId];
        const scoped = card && styles.scoped(card);
        if (scoped && STYLE_KEYS.some(key => Object.hasOwn(patch, key))) await styles.saveLocal(card, next);
        accountSettings = phoneSettings({ ...accountSettings, ...Object.fromEntries(Object.entries(patch).filter(([key]) => !scoped || !STYLE_KEYS.includes(key))) });
        getContext().accountStorage.setItem(`${KEY}:credentials`, JSON.stringify(credentials));
        transport.token = credentials.current;
        phone.hasApiKey = Boolean(transport.token);
        settings = next;
        getContext().accountStorage.setItem(`${KEY}:settings`, JSON.stringify(accountSettings));
        prepared = null;
        mutationSerial++; queueCloud();
        phone.appearance(settings);
        if (current) current.settings = settings;
        if (quiet) return;
        setNotice(notice);
        return refresh();
    }

    function download(name, text, type) {
        const url = host.URL.createObjectURL(new host.Blob([text], { type }));
        downloads.add(url);
        const anchor = host.document.createElement('a');
        anchor.href = url;
        anchor.download = name;
        anchor.click();
        host.setTimeout(() => { if (downloads.delete(url)) host.URL.revokeObjectURL(url); }, 10000);
    }

    async function insert(session, inputs, extra = [], meta = []) {
        if (!session?.valid()) throw new Error('聊天或剧情已变化，未保存');
        const existing = await ledger.query(session.scope, { limit: 1 });
        if (!session.valid()) throw new Error('聊天或剧情已变化，未保存');
        const prefs = await ledger.readMeta(`${session.scope}:prefs`) || {};
        if (!session.valid()) throw new Error('聊天或剧情已变化，未保存');
        const stamp = Math.max(Date.now(), (existing.rows[0]?.stamp || 0) + 1);
        const rows = inputs.map((input, index) => {
            const group = input.participants?.length >= 3 && session.groups.find(group => group.id === input.thread);
            return makeEvent(session.scope, session.trail, { rpTime: session.rpTime, ...input, ...(group ? { payload: { ...input.payload, group: { key: group.id, name: group.name } } } : {}) }, session.people, { stamp: stamp + index,
            ...(['post', 'comment'].includes(input.kind) ? { speaker: socialNickname(session.people.find(person => person.id === input.speakerId), settings) || input.speaker } : {}),
            ...input.extra, sync: !input.localOnly && !xSideStory(input) && settings.sync !== 'off' && (['comment', 'like', 'collect', 'repost', 'follow'].includes(input.kind) && typeof prefs.postSync?.[input.target] === 'boolean' ? prefs.postSync[input.target] : typeof input.extra?.sync === 'boolean' ? input.extra.sync : ['message', 'call'].includes(input.kind || 'message') || settings.socialSync[input.thread || 'moments'] === true) });
        });
        if (rows.some(row => !row.text)) throw new Error('请输入消息内容');
        await ledger.write([...rows, ...extra], meta);
        queueCloud(session);
        return rows;
    }

    function commentInputs(session, post, comments, extra = {}) {
        const visibility = post.payload?.visibility || (post.speakerId===PLAYER && post.origin==='phone' ? 'all' : undefined);
        return filterPlayerComments(comments, [session.context.name1, ...(post.speakerId === PLAYER ? [post.speaker] : []), ...session.people.filter(person => person.id === PLAYER).map(person => person.name)]).flatMap(comment => {
            const known = session.people.find(person => person.id !== PLAYER && ((!visibility && person.id === comment.id) || person.name === comment.nickname || socialNickname(person, session.settings) === comment.nickname));
            if (visibility && visibility !== 'public' && (!known || !post.audience.includes(known.id))) return [];
            const identity = known?.id || `network:${post.thread}:${digest(comment.id)}`;
            return { kind: 'comment', localOnly: post.anchor && !active(post, session.trail), speakerId: identity, participants: unique([identity, post.speakerId]), audience: post.audience, thread: post.thread, rpTime: comment.postedAt || '', text: comment.text, target: post.id, quote: comment.quote,
                payload: { simulated: true, ...(visibility ? {visibility} : {}), networkId: comment.id, ...(xSideStory(post) ? { sideStory: true } : {}) }, extra: { speaker: known?.name || comment.nickname, names: unique([known?.name || comment.nickname, post.speaker]), ...extra } };
        });
    }

    async function compose(session, thread, actor, mode, hint, recall, replace, postCount = 1, targetPost) {
        if (!actor || !thread.members.includes(actor.id) || (actor.id === PLAYER && !['post', 'comments'].includes(mode))) throw new Error('请先选择一位会话内的发言人');
        if (mode === 'comments' && targetPost) {
            return audienceContext(targetPost, PLATFORMS[thread.id], session.people.filter(p=>p.id!==PLAYER && thread.members.includes(p.id)), session.settings);
        }
        const memory = await conversationMemory(ledger, session.scope, session.trail, thread.id, actor.id, thread.members, row => accepts(session, row) && (!replace || (row.id !== replace.id && (!replace.bubbleGroup || row.bubbleGroup !== replace.bubbleGroup))), recall, thread.viewer || PLAYER);
        const picture = mode !== 'comments' ? await images.load() : null;
        return buildContext({ host, helper, ...session, settings: { ...session.settings, rpTime: session.rpTime }, person: actor, members: thread.members, memory, snapshot: sync.snapshot, loreSnapshot: sync.loreSnapshot, action: mode, platform: PLATFORMS[thread.id], hint, postCount, targetPost, visibility: thread.visibility, imageRules: picture?.imageRules, imageStyle: picture?.profiles[picture.mode].style });
    }

    async function generate({ session, thread, actor, mode = 'reply', hint = '', replace, recall = false, preview = false, inject, count = 1, targetPost }) {
        if (generation || transport.job || images.job) throw new Error('请先等待或取消正在进行的手机请求');
        const maxPosts = postCounts(PLATFORMS[thread.id]).at(-1);
        if (!Number.isInteger(count) || count < 1 || count > maxPosts || (mode !== 'post' && count !== 1)) throw new Error(`本平台每次最多生成 ${maxPosts} 条动态`);
        const connection = generationConnection(settings, credentials, ['post', 'comments'].includes(mode) ? thread.id : '');
        const job = { cancelled: false, cancel() { this.cancelled = true; transport.cancel(); } };
        const isLiveChat = !['post', 'comments'].includes(mode) && !preview && !!thread?.id;
        generation = job;
        running = preview ? '正在整理资料…' : '正在等待回复…';
        if (isLiveChat) phone.setChatTyping?.({ scope: session.scope, thread: thread.id, actor: { id: actor.id, name: actor.name, avatar: actor.avatar }, active: true });
        phone.activity(running);
        try {
            const xAccountKey = mode === 'post' && thread.id === 'x' ? `x-account:${account}:${actor.id}` : '';
            const storedHandle = xAccountKey ? xHandle(await ledger.readMeta(xAccountKey)) : '';
            const priorPosts = xAccountKey && !storedHandle ? await ledger.query(session.scope, { thread: 'x', limit: 1, accept: row => row.kind === 'post' && row.speakerId === actor.id && active(row, session.trail) && xHandle(row.payload?.handle) }) : null;
            const knownHandle = storedHandle || xHandle(priorPosts?.rows[0]?.payload?.handle);
            if (knownHandle) hint = [hint, `沿用此角色的 X 账号 ${knownHandle}。`].filter(Boolean).join('\n');
            const pack = await compose(session, thread, actor, mode, hint, recall, replace, count, targetPost);
            if (!session.valid() || job.cancelled) throw new Error('聊天已变化或请求已取消');
            prepared = { ...pack, scope: session.scope, anchor: before(session.trail) };
            if (preview) { setNotice('已组装预览，未调用模型。'); return; }
            lastRequest = prepared;
            const response = await transport.execute(connection.settings, session.context, pack.messages, { token: connection.token, onProgress: progress => {
                if (disposed || job.cancelled || generation !== job || !session.valid()) return;
                running = progress.characters ? `正在接收${count > 1 ? `${count} 条动态（单次请求）` : '模型内容'} · ${progress.characters} 字符` : '已建立流式连接，等待模型正文…';
                phone.activity(running);
            } });
            if (!session.valid() || job.cancelled) throw new Error('聊天已变化或请求已取消，未写入回复');
            let result;
            try { result = parseReply(response, mode, count); } catch (error) {
                // Keep diagnostics only in this page's scoped request preview,
                // never in the ledger, backups, or subsequent model context.
                lastRequest.failure = { message: error.message, response: String(response).slice(0, 40000), truncated: String(response).length > 40000 };
                throw new Error(`${error.message} 请在「调试 → 上次回复解析失败」查看原文。`, { cause: error });
            }
            if (mode === 'comments') {
                const post = await ledger.get(session.scope, targetPost.id);
                if (!post || !visibleInPhone(post, session)) throw new Error('原帖已删除或不再可见，未保存评论。');
                const existing = await ledger.query(session.scope, { thread: thread.id, limit: Infinity, accept: row => row.kind === 'comment' && visibleInPhone(row, session) && (row.target === post.id || post.reference && row.target === post.reference) });
                const signatures = new Set(existing.rows.map(row => `${row.speaker}\n${row.text}`));
                const inputs = commentInputs(session, post, result.comments, { sync: inject === true });
                const fresh = inputs.filter(row => { const key = `${row.extra.speaker}\n${row.text}`; if (signatures.has(key)) return false; signatures.add(key); return true; });
                const likes = parseLikes(result.likeCount);
                if (fresh.length && targetPost.payload.visibility==='public' && likes && likes <= 1e9) fresh[0].payload.simulatedLikes = likes;
                if (fresh.length) await insert(session, fresh);
                setNotice(`已补充 ${fresh.length} 条模拟评论，原帖保留。`); return;
            }
            const outputs = result.posts || result.messages.map((text, index) => ({ text, payload: index === 0 ? result.payload : undefined, memory: index === 0 ? result.memory : '' }));
            if (!outputs.length) { setNotice(`${actor.name} 暂未${mode === 'post' ? '发布动态' : '发消息'}。`); return; }
            const accountHandle = xAccountKey ? knownHandle || outputs.map(row => xHandle(row.payload?.handle)).find(Boolean) : '';
            const bubbleGroup = newId();
            const originals = replace ? (await ledger.query(session.scope, { thread: thread.id, limit: 8, accept: row => active(row, session.trail) && (row.bubbleGroup ? row.bubbleGroup === replace.bubbleGroup : row.id === replace.id) })).rows : [];
            if (originals.some(row => session.trail.byEvent.has(row.id))) throw new Error('这条回复已经进了正文，不能再重写。');
            const inputs = outputs.flatMap(({ text, payload, memory }) => {
                if (mode === 'post' && Array.isArray(payload?.media)) payload = { ...payload, media:payload.media.map(prepareVisual) };
                if (mode !== 'post' && Array.isArray(payload?.components)) {
                    payload = { ...payload, components: payload.components.map(part => {
                        if (part?.type !== 'sticker') return prepareVisual(part);
                        const name = part.fields?.name || part.text;
                        const src = stickerUrl(name, part.fields?.src || safeUrl(part.text), session.settings.customStickers);
                        return src ? { ...part, fields: { ...part.fields, src } } : part;
                    }) };
                }
                const id = newId();
                const sync = mode === 'post' && typeof inject === 'boolean' ? { sync: inject } : {};
                const comments = mode === 'post' ? payload?.comments || [] : [];
                let postPayload = mode === 'post' && payload ? Object.fromEntries(Object.entries(payload).filter(([key]) => key !== 'comments' && key !== 'sideStory')) : payload;
                if (mode === 'post' && thread.visibility) postPayload = { ...postPayload, visibility: thread.visibility };
                if (mode==='post' && thread.visibility==='public') postPayload=publicMetrics(postPayload, [text, postPayload.title, postPayload.tags, hint].join(' '),id,thread.hot);
                if (xAccountKey) postPayload = { ...postPayload, handle: accountHandle || '', sideStory: inject !== true };
                const replies = postPayload?.hot && mode==='post' ? publicReplies({id,text,payload:postPayload,speaker:actor.name},
                    filterPlayerComments(comments,[session.context.name1,...session.people.filter(p=>p.id===PLAYER).map(p=>p.name)]),
                    session.people.flatMap(p=>[p.name,socialNickname(p,session.settings)])) : comments;
                return [{ kind: mode === 'post' ? 'post' : 'message', speakerId: actor.id, participants: mode === 'post' ? [actor.id] : thread.members, audience: thread.members, thread: thread.id, rpTime: mode === 'post' ? payload?.postedAt || '' : session.rpTime, text, payload: postPayload, extra: { id, bubbleGroup, ...sync, suggestedMemory: xAccountKey ? '' : memory } },
                    ...commentInputs(session, { id, thread: thread.id, speakerId: actor.id, speaker: actor.name, audience: thread.members, payload: postPayload }, replies, { bubbleGroup, ...sync })];
            });
            const recalledText = mode !== 'post' && result.recalled ? clip(result.recalled, 300) : '';
            const recallSysId = recalledText ? newId() : '';
            if (recalledText) {
                inputs.push({
                    kind: 'message',
                    speakerId: actor.id,
                    participants: thread.members,
                    audience: thread.members,
                    thread: thread.id,
                    rpTime: session.rpTime,
                    text: `“${actor.name}”撤回了一条消息`,
                    payload: { components: [{ type: 'sys', text: `“${actor.name}”撤回了一条消息`, fields: { kind: 'recall', by: 'actor', original: recalledText } }] },
                    extra: { id: recallSysId, bubbleGroup },
                });
            }
            const accountUpdate = accountHandle && accountHandle !== storedHandle ? [{ key: xAccountKey, value: accountHandle }] : [];
            const savedRows = await insert(session, inputs, originals.map(row => ({ ...row, deleted: true, revision: row.revision + 1 })), accountUpdate);
            if (mode === 'post' && phone.view === thread.id && session.valid()) phone.resetSocialFilter(thread.id);
            if ((await images.load()).autoGenerate) job.autoCandidate = photoSources(savedRows).find(item => !item.url);
            if (mode !== 'post') {
                try { await checkpoint(ledger, session, thread.id, row => accepts(session, row)); }
                catch { setNotice('回复已保存，本地阶段整理未完成。', true); return; }
            }
            const viewingThisChat = isLiveChat && phone.visible && phone.view === 'chat' && phone.thread === thread.id;
            if (viewingThisChat && settings.naturalChat !== false && (savedRows.length > 1 || result.hesitant || recalledText)) {
                phone.stageIncomingBubbles?.(session.scope, thread.id, actor, savedRows, (result.hesitant || recalledText) ? {
                    hesitant: Boolean(result.hesitant),
                    transientRecallId: recallSysId,
                    transientRecallText: recalledText,
                } : null);
            }
            if (mode !== 'post' && !viewingThisChat && settings.notifyBanner && session.valid() && outputs[0]?.text) phone.showIncomingBanner({ title: actor.name, text: outputs[0].text, view: 'chat', thread: thread.id, scope: session.scope, avatar: actor });
            if (mode === 'post') setNotice(`已发布 ${outputs.length} 条动态${outputs.length < count ? '，其余未生成可发布内容' : ''}`);
            else if (!viewingThisChat) setNotice('手机回复已保存');
        } finally {
            if (generation === job) generation = null;
            running = '';
            if (isLiveChat) phone.setChatTyping?.({ scope: session.scope, thread: thread.id, active: false });
            if (!disposed) { phone.activity(''); await refresh(); }
            if (!disposed && job.autoCandidate) host.setTimeout(() => { if (session.valid()) action('generateImage', { ...job.autoCandidate, taskId: `${session.scope}:${job.autoCandidate.sourceId}:${job.autoCandidate.index}`, inAlbum: false, automatic: true }).catch(fail); }, 0);
        }
    }

    function chosen(session, thread, selected, text = '') {
        const members = session.people.filter(person => thread.members.includes(person.id) && person.id !== PLAYER);
        const mentioned = members.filter(person => text.includes(`@${person.name}`)).sort((left, right) => right.name.length - left.name.length);
        return mentioned[0] || members.find(person => person.id === selected) || members[(session.rows.filter(row => row.speakerId !== PLAYER).length || 0) % members.length];
    }

    function autoStory(floor) {
        const state=getState(false);
        if(!state?.settings.storyAuto||!state.settings.reverse||floor!==state.chat.length-1||state.chat[floor]?.is_user)return;
        const tail=lineage(state.chat).tail,mode=state.settings.storyAutoMode,profileId=state.settings.storyAutoProfile;
        const key=state.scope+':story-auto:'+tail;
        const valid=()=>{
            const now=getState();
            return !disposed&&!clearing&&now?.scope===state.scope&&now.chat===state.chat&&lineage(now.chat).tail===tail&&
                now.settings.storyAuto&&now.settings.reverse&&now.settings.storyAutoMode===mode&&now.settings.storyAutoProfile===profileId;
        };
        requests.enqueue(async()=>{
            const session=await loadSession();
            if(!session||!valid())return;
            const {scope,settings,trail}=session;
            const first=state.chat[floor-1]?.is_user?floor-1:floor;
            const page=await ledger.query(scope,{origin:'tavern',limit:160,accept:r=>r.floor>=first&&r.parser===session.parser&&active(r,trail)});
            const plan=storyPlan(session,floor,page.rows);
            if(mode==='story')plan.jobs=plan.jobs.filter(j=>j.kind==='hotsearch');
            if(!plan.jobs.length&&!plan.local.length)return;
            if(!valid()||!await ledger.updateMeta(key,old=>old?undefined:true))return;
            const job={kind:'story-auto',cancelled:false,cancel(){this.cancelled=true;transport.cancel();}};
            const live=()=>!job.cancelled&&valid()&&session.valid();
            if(!live())return;
            generation=job;
            let data={},failure;
            try{
                if(mode==='phone'&&plan.jobs.length){
                    running='正在生成剧情动态…';phone.activity(running);
                    try{
                        const profile=settings.apiProfiles.find(p=>p.id===profileId);
                        if(profileId&&!profile)throw Error('自动生成方案不存在，请重新选择。');
                        const connection=profile?{settings:{...settings,...profile.values},token:credentials.profiles[profile.id]||''}:generationConnection(settings,credentials);
                        const raw=await transport.execute(connection.settings,session.context,autoMessages(plan.jobs),{token:connection.token});
                        data=replyJson(raw);
                        if(!Array.isArray(data?.items))throw Error('自动生成未返回有效动态，保留正文记录。');
                    }catch(error){failure=error;}
                }
                if(!live())return;
                const {records,prefs}=autoRecords(session,plan,data);
                const revision=await ledger.eventRevision(scope);
                if(!live())return;
                await ledger.writePhoneBatch(scope,records,revision,live,prefs);
                queueCloud(session);
                if(failure)throw failure;
            }finally{
                if(generation===job)generation=null;
                running='';
                if(!disposed){phone.activity('');if(phone.visible&&phone.view!=='settings')await refresh();}
            }
        },{key,valid}).catch(error=>{if(!error.queueCancelled&&valid())fail(error);});
    }

    async function maybeInitiate() {
        const floor = lastTavernFloor;
        lastTavernFloor = null;
        const session = current;
        if (!session || !phone.visible || !Number.isInteger(floor) || settings.auto === 'off' || requests.busy || generation || transport.job || !session.valid()) return;
        const candidates = await ledger.query(session.scope, { limit: 8, accept: row => row.origin === 'tavern' && row.floor === floor && row.kind === 'message' && row.audience.includes(PLAYER) && row.speakerId !== PLAYER && active(row, session.trail) && accepts(session, row) });
        const candidate = candidates.rows[0];
        if (!candidate || !session.valid()) return;
        const key = `${session.scope}:auto`;
        const prior = await ledger.readMeta(key);
        if (prior && (floor - prior.floor < settings.every || Date.now() - prior.stamp < 300000)) return;
        const actor = session.people.find(person => person.id === candidate.speakerId);
        if (!actor) return;
        const thread = settings.auto === 'post' ? { id: 'moments', members: session.people.map(person => person.id) } : { id: candidate.thread, members: candidate.participants };
        await ledger.saveMeta(key, { floor, stamp: Date.now() });
        await requests.enqueue(() => generate({ session, actor, thread, mode: settings.auto === 'post' ? 'post' : 'initiative', hint: '仅判断是否确有必要另发一条新内容；不重发正文已有的消息。' }), { valid: session.valid });
    }

    const queuedActions = new Set(['reply', 'initiative', 'preview', 'postActor', 'generateComments', 'lifeSuggest', 'batchPhoneSuggest', 'generateCharacterPhone', 'generateCharLock', 'peekCaught', 'replyCharacterMessage', 'initiateCharacterMessage', 'draftImagePrompt', 'generateAttachmentImage', 'cameraShoot', 'surpriseTakeout', 'browserSearch', 'generateImage', 'generateStoryImage', 'retry', 'models', 'test', 'imageModels']);
    function action(name, data = {}) {
        if (!queuedActions.has(name)) {
            localActions++;
            return performAction(name, data).finally(() => { localActions--; schedulePhotoTrim(); });
        }
        const state = getState();
        if (!state || disposed || clearing) return Promise.reject(new Error('请打开一个有效酒馆聊天，再提交请求'));
        const revision = dataRevision;
        const tail = lineage(state.chat).tail;
        const threadId = phone.view === 'chat' ? phone.thread : current?.thread?.id;
        const valid = () => {
            const fresh = getState();
            return !disposed && revision === dataRevision && fresh?.scope === state.scope && fresh.chat === state.chat && lineage(fresh.chat).tail === tail;
        };
        const input = structuredClone(data);
        return requests.enqueue(async () => {
            if (!running) { running = '正在处理请求…'; phone.activity(running); }
            try { return await performAction(name, input, { valid, threadId }); }
            finally { if (!generation && !transport.job && !images.job) { running = ''; if (!disposed) phone.activity(''); } }
        }, {
            valid, key: name === 'batchPhoneSuggest' ? `${state.scope}:batch-phone:${tail}` : name === 'lifeSuggest' ? `${state.scope}:life-suggest:${tail}:${input.section}` : name === 'generateCharacterPhone' ? `${state.scope}:character-phone:${input.actor}` : name === 'generateImage' && input.taskId ? `${state.scope}:image:${input.taskId}` : undefined,
        }).finally(schedulePhotoTrim);
    }

    async function requestSession(request, includeThread = true) {
        const fresh = await loadSession();
        if (!fresh || !request.valid() || !fresh.valid()) throw new Error('聊天或正文已变化，未执行排队请求');
        if (!includeThread) return fresh;
        const page = await ledger.query(fresh.scope, { thread: request.threadId, limit: 35, accept: row => active(row, fresh.trail) && accepts(fresh, row) && row.audience.includes(PLAYER) && !fresh.prefs.hiddenSocial?.some(id => id === row.id || id === row.reference || id === row.target) && row.stamp > (fresh.prefs.hiddenBefore?.[row.thread] || 0) });
        const thread = resolveThreads(fresh, page.rows).find(item => item.id === request.threadId);
        return { ...fresh, rows: page.rows, thread };
    }

    async function performAction(name, data = {}, request = null, storySession = null) {
        if (disposed) return;
        if (clearing) throw new Error('正在清空数据，请稍候。');
        if (name === 'open') {
            host.clearTimeout(timer);
            invalidateReadCaches();
            const refreshed = await refresh();
            if (!disposed && phone.visible && offerOnboarding && !settings.onboardingDone && typeof phone.openOnboardingWizard === 'function' && !phone.pop) {
                offerOnboarding = false;
                phone.openOnboardingWizard(phone.state);
            }
            return refreshed;
        }
        if (name === 'refresh') return refresh();
        if (name === 'more') return refresh({ older: true });
        if (name === 'scan') { scan = null; return refresh({ rescan: true }); }
        if (name === 'clearRequestQueue') { requests.clear(); setNotice('已取消还没开始的请求。'); return; }
        if (name === 'cancel') { generation?.cancel(); transport.cancel(); images.cancel(); if (images.job?.mode === 'tavern') setNotice('已取消保存本次生图；酒馆任务结束前不会再发起请求，可在原生生图面板停止任务。'); return; }
        if (name === 'deleteSticker') {
            if (getState()?.scope !== data.scope) throw new Error('聊天已切换，请重新选择表情。');
            const index = settings.customStickers.findIndex(item => item.name === data.name && item.url === data.url);
            if (index < 0) throw new Error('表情已变化，请重新打开表情面板。');
            const customStickers = settings.customStickers.slice();
            customStickers.splice(index, 1);
            return saveSettings({ customStickers }, `已删除表情「${data.name}」。已安装的正文资源可在「酒馆联动」中更新。`);
        }
        if (name === 'addSticker') {
            const title = uniqueStickerName(data.name, settings.customStickers);
            const url = stickerSource(data.url);
            if (!title || !url) throw new Error('请填写名称和有效的表情图片地址。');
            if (settings.customStickers.length >= 100) throw new Error('最多添加 100 个表情。');
            return saveSettings({ customStickers: [...settings.customStickers, { name: title, url }] }, '已保存表情「' + title + '」，点击一键安装全部联动资源可更新正文库存与正则。');
        }
        if (name === 'settings') return saveSettings(data);
        if (name === 'exportConfig') {
            const imgCfg = await images.load();
            const payload = exportDesensitizedConfig(settings, imgCfg);
            const { settings: prefs } = payload;
            const assets = {};
            for (const [owner, key] of configImages(prefs)) {
                const ref = owner[key];
                if (!ref?.startsWith('asset:') || assets[ref]) continue;
                const asset = await ledger.readMeta('background:' + ref.slice(6));
                if (!asset?.data) throw new Error('配置引用的本地图片不存在，请先检查壁纸与背景。');
                assets[ref] = asset.data;
            }
            const json = JSON.stringify({ ...payload, assets });
            if (new Blob([json]).size > 10 * 1024 * 1024) throw new Error('配置超过 10 MiB，请减少本地图片后再导出。');
            download(`Selene-Config-${APP_VERSION}.json`, json, 'application/json');
            setNotice('已导出脱敏配置文件（已自动剔除全部 API 密钥与连接地址）。');
            return true;
        }
        if (name === 'importConfig') {
            if (!data.file || data.file.size > 10 * 1024 * 1024) throw new Error('请选择不超过 10 MiB 的配置文件。');
            const scope = getState()?.scope;
            const parsed = JSON.parse(await data.file.text());
            const imported = importDesensitizedConfig(parsed, settings);
            const assets = new Map();
            for (const [owner, key] of configImages(imported.patch)) {
                const ref = owner[key];
                if (!ref?.startsWith('asset:')) continue;
                const image = parsed.assets?.[ref];
                if (!wallpaperImage(image).startsWith('data:')) throw new Error('配置缺少有效的壁纸或背景图片。');
                if (!assets.has(ref)) assets.set(ref, { key: 'background:' + newId(), value: { data: image } });
                owner[key] = assets.get(ref).key.replace(/^background:/, 'asset:');
            }
            if (scope !== getState()?.scope) throw new Error('聊天已切换，请重新导入。');
            if (assets.size) await ledger.write([], [...assets.values()]);
            if (scope !== getState()?.scope) throw new Error('聊天已切换，请重新导入。');
            await saveSettings(imported.patch, '', true);
            if (imported.image) await applyImagePreferences(imported.image);
            setNotice('已恢复桌面布局、主题与扩展开关配置（未改动本机 API 连接与密钥）。');
            return refresh();
        }
        if (name === 'storageStats') return await ledger.storageStats();
        if (name === 'cleanupStorage') {
            const cleaned = await ledger.cleanupStorage({ removeOrphanAssets: true });
            setNotice(`已清理 ${cleaned.removedDrafts} 条过期草稿与 ${cleaned.removedOrphans} 个孤立媒体文件。`);
            return cleaned;
        }
        if (name === 'checkLinkageHealth') {
            let resourceStatus = { available: false, reason: '当前未打开单个角色卡，暂无法检查世界书与局部正则。' };
            if (phone.resourceManager) {
                try {
                    resources.context = getContext();
                    const target = await resources.inspect();
                    const world = target.book ? (await phone.resourceManager.run(target, 'world', 'check')).statuses : [];
                    const regex = (await phone.resourceManager.run(target, 'regex', 'check')).statuses;
                    const social = (await phone.resourceManager.run(target, 'social', 'check')).statuses;
                    resourceStatus = { available: true, book: target.book, world, regex, social };
                } catch (err) { resourceStatus = { available: false, reason: err?.message || '无法读取当前角色联动资源。' }; }
            }
            return inspectLinkageHealth(settings, resourceStatus);
        }
        if (name === 'checkUpdate') {
            updateCheck?.abort();
            const controller = updateCheck = new AbortController();
            try {
                return await checkForUpdate({ currentVersion: APP_VERSION, fetchImpl: host.fetch.bind(host), signal: controller.signal });
            } finally { if (updateCheck === controller) updateCheck = null; }
        }
        if (name === 'homeArrange') { await saveSettings(data, '', true); return refresh(); }
        if (name === 'settingsAuto') return saveSettings(data, '', true);
        if (name === 'saveSocialPrompts') return saveSettings({ socialCommonPrompt: data.socialCommonPrompt, platformPrompts: data.platformPrompts }, '平台提示词已保存，刷新后保留；下次生成使用新规则。');
        if (name === 'launcherPosition') return saveSettings({ launcherPosition: data.position }, '', true);
        if (name === 'windowPosition') return saveSettings({ windowPosition: data.position }, '', true);
        if (name === 'imageMode') {
            if (images.job) throw new Error('请等待或取消当前生图任务。');
            await images.save(data.values || {}); await images.save({ mode: data.mode }); imageModels = []; await refresh(); phone.imageSettingsPanel(true); return;
        }
        if (name === 'imageModels') {
            if (images.job) throw new Error('请等待生图结束。');
            imageModels = await images.models(); await refresh(); phone.imageSettingsPanel(true); return;
        }
        if (['saveImagePromptPreset', 'applyImagePromptPreset', 'deleteImagePromptPreset'].includes(name)) {
            if (images.job) throw new Error('请等待当前生图结束后再修改提示词方案。');
            if (name === 'saveImagePromptPreset') await images.savePromptPreset(data.name, data.values);
            else if (name === 'applyImagePromptPreset') await images.applyPromptPreset(data.id);
            else await images.deletePromptPreset(data.id);
            setNotice(name === 'deleteImagePromptPreset' ? '提示词方案已删除。' : name === 'applyImagePromptPreset' ? '已切换提示词方案。' : '提示词方案已保存并应用。');
            return refresh();
        }
        if (name === 'imageSettings' || name === 'imageSettingsAuto') {
            if (images.job) throw new Error('请等待或取消当前生图请求。');
            const scoped = current?.cardScoped;
            if (scoped) {
                const root = await images.load();
                const values = imagePreferences(root);
                const mode = root.mode;
                values.profiles[mode] = { ...values.profiles[mode], ...Object.fromEntries(IMAGE_CHARACTER_KEYS.filter(key => Object.hasOwn(data, key)).map(key => [key, data[key]])) };
                if (typeof data.autoGenerate === 'boolean') values.autoGenerate = data.autoGenerate;
                await saveSettings({ imagePreferences: values }, '', true);
            }
            await images.save(scoped ? Object.fromEntries(Object.entries(data).filter(([key]) => !IMAGE_CHARACTER_KEYS.includes(key) && key !== 'autoGenerate')) : data);
            if (name === 'imageSettingsAuto') { if (current) current.imageConfig = await images.publicConfig(); return; }
            setNotice('生图设置已保存，各连接方式独立保留；使用自己的服务和额度。'); await refresh(); return;
        }
        if (['bindCharacter', 'setCharacterDefaults', 'restoreCharacterDefaults', 'resetPhoneDefaults'].includes(name)) {
            if (generation || transport.job || images.job) throw new Error('请先等待或取消当前请求。');
            const session = await loadSession();
            const st = getContext();
            const card = !st.groupId && st.characters?.[st.characterId];
            if (name !== 'resetPhoneDefaults' && (!session?.valid() || !card?.avatar || data.avatar !== card.avatar)) throw new Error('请打开并确认当前单个角色后再保存。');
            resources.context = st;
            if (['bindCharacter', 'setCharacterDefaults'].includes(name)) {
                const values = styleValues(settings);
                values.imagePreferences = imagePreferences(await images.load());
                for (const person of session.people.filter(person => person.id !== PLAYER)) {
                    if (values.characterAvatars[person.id]) values.characterAvatars[person.name] = values.characterAvatars[person.id];
                }
                values.conversationBackgrounds = { ...session.prefs.chatBackgrounds, ...values.conversationBackgrounds };
                const ownThread = threadKey([PLAYER, 'card:' + card.avatar]);
                if (values.conversationBackgrounds[ownThread]) {
                    values.conversationBackgrounds.$character = values.conversationBackgrounds[ownThread];
                    delete values.conversationBackgrounds[ownThread];
                }
                await styles.bind(resources, card, values, getContext, { setDefault: name === 'setCharacterDefaults', people: session.people });
                if (getState()?.scope === session.scope) {
                    accountSettings = phoneSettings({ ...accountSettings, ...styleValues() });
                    st.accountStorage.setItem(KEY + ':settings', JSON.stringify(accountSettings));
                }
            } else if (name === 'restoreCharacterDefaults') {
                const defaults = roleDefaults(card);
                if (!defaults) throw new Error('当前角色还没有默认配置，请先设置角色默认脚本。');
                await styles.saveLocal(card, defaults);
            } else {
                if (card?.avatar) await styles.saveLocal(card, styleValues());
                else {
                    accountSettings = phoneSettings({ ...accountSettings, ...styleValues() });
                    st.accountStorage.setItem(KEY + ':settings', JSON.stringify(accountSettings));
                }
            }
            if (session && getState()?.scope !== session.scope) { setNotice('已保存原角色的配置。'); return refresh(); }
            getState(); phone.appearance(settings);
            mutationSerial++; queueCloud();
            setNotice(name === 'setCharacterDefaults' ? '已将当前配置设为此角色的默认脚本。' : name === 'restoreCharacterDefaults' ? '已恢复角色默认脚本。' : name === 'bindCharacter' ? '已绑定当前角色的设置、头像、背景和表情。' : '已恢复内置默认脚本。');
            return refresh();
        }
        if (name === 'background') {
            const session = current;
            const chat = data.target?.type === 'chat';
            if (chat && (!session?.valid() || data.target.scope !== session.scope || data.target.thread !== session.thread?.id)) throw new Error('会话已切换，请在目标会话重新设置背景。');
            if (!chat && !Object.hasOwn(PAGES, data.target?.page)) throw new Error('请选择有效的页面。');
            let image = data.config?.image || '';
            if (data.file) {
                const { data: value } = await uploadImage(host, data.file, { compress: true });
                if (session && !session.valid()) throw new Error('角色或会话已切换，未保存背景。');
                const id = newId();
                await ledger.saveMeta(`background:${id}`, { data: value }); image = `asset:${id}`;
            }
            const config = cleanBackground({ ...data.config, image });
            if (chat && session.cardScoped) return saveSettings({ conversationBackgrounds: { ...settings.conversationBackgrounds, [data.target.thread === threadKey([PLAYER, 'card:' + getContext().characters[getContext().characterId].avatar]) ? '$character' : data.target.thread]: config } }, '当前角色的聊天背景已保存；可在角色绑定中更新到角色卡。');
            if (chat) {
                const prefs = await ledger.readMeta(`${session.scope}:prefs`) || {};
                await savePrefs(session, { chatBackgrounds: { ...prefs.chatBackgrounds, [data.target.thread]: config } });
                queueCloud(session); setNotice('会话背景已保存。'); return refresh();
            }
            return saveSettings({ pageBackgrounds: { ...settings.pageBackgrounds, [data.target.page]: config } }, '页面背景已保存。');
        }
        if (['saveApiProfile', 'applyApiProfile', 'deleteApiProfile'].includes(name)) {
            if (generation || transport.job || images.job) throw new Error('请先等待或取消当前请求，再操作 API 方案。');
            if (name === 'saveApiProfile') {
                const values = { ...settings, ...profileValues(data.values || {}) };
                values.output = normalizeOutput(values.output);
                const saved = saveProfile(settings.apiProfiles, data.name, values);
                const sameService = values.base === settings.base && values.apiMode === settings.apiMode;
                const secret = data.values?.secret || (sameService ? credentials.current : credentials.profiles[saved.id] || '');
                credentials.profiles[saved.id] = secret;
                return saveSettings({ ...profileValues(values), secret, apiProfiles: saved.profiles, activeApiProfile: saved.id }, 'API 方案和对应密钥已保存，可分别分配给各个平台。');
            }
            const profile = settings.apiProfiles.find(row => row.id === data.id);
            if (!profile) throw new Error('所选 API 方案不存在，请重新选择。');
            if (name === 'deleteApiProfile') { delete credentials.profiles[data.id]; return saveSettings({ apiProfiles: settings.apiProfiles.filter(row => row.id !== data.id), activeApiProfile: settings.activeApiProfile === data.id ? '' : settings.activeApiProfile }, '已删除 API 方案，当前连接参数保持不变。'); }
            models = [];
            return saveSettings({ ...profile.values, activeApiProfile: profile.id, secret: credentials.profiles[profile.id] || '' }, `已应用「${profile.name}」及其保存的密钥。`);
        }
        if (name === 'resources') { resources.context = getContext(); return phone.resourcePanel(await resources.inspect(data.book), resources); }
        if (['saveWallpaper', 'applyWallpaper', 'deleteWallpaper'].includes(name)) {
            const expectedScope = getState()?.scope;
            const valid = () => !disposed && getState()?.scope === expectedScope;
            const old = settings.wallpaperLibrary.find(item => item.id === data.id);
            if (name !== 'saveWallpaper' && !old) throw new Error('这张壁纸已不在列表中，请重新选择。');
            if (name === 'applyWallpaper') return saveSettings({ wallpaper: `saved:${old.id}`, wallpaperImage: '' }, `已使用壁纸「${old.name}」。`);
            if (name === 'deleteWallpaper') return saveSettings({ wallpaperLibrary: settings.wallpaperLibrary.filter(item => item.id !== old.id), ...(settings.wallpaper === `saved:${old.id}` ? { wallpaper: 'dusk', wallpaperImage: '' } : {}) }, `已从我的壁纸移除「${old.name}」。`);
            const nameValue = clip(data.name, 60);
            if (!nameValue) throw new Error('请给壁纸取一个名字。');
            if (data.id && !old) throw new Error('原壁纸已被移除，请重新添加。');
            if (settings.wallpaperLibrary.some(item => item.id !== old?.id && item.name.toLocaleLowerCase() === nameValue.toLocaleLowerCase())) throw new Error('已有同名壁纸，请换一个名字或编辑原壁纸。');
            if (!old && settings.wallpaperLibrary.length >= 30) throw new Error('我的壁纸最多保存 30 张，请先移除不需要的壁纸。');
            let source = data.url || old?.image || data.source;
            if (data.file) {
                source = (await uploadImage(host, data.file, { compress: true })).data;
            }
            const resolved = await wallpapers.resolve(source);
            if (!valid()) throw new Error('角色或聊天已切换，未保存壁纸。');
            let image = source.startsWith('asset:') ? source : resolved;
            if (resolved.startsWith('data:') && !source.startsWith('asset:')) {
                const assetId = newId(); await ledger.saveMeta(`background:${assetId}`, { data: resolved }); image = `asset:${assetId}`;
            }
            if (!valid()) throw new Error('角色或聊天已切换，未保存壁纸。');
            const item = { id: old?.id || newId(), name: nameValue, image };
            const library = old ? settings.wallpaperLibrary.map(row => row.id === old.id ? item : row) : [...settings.wallpaperLibrary, item];
            return saveSettings({ wallpaperLibrary: library, wallpaper: `saved:${item.id}`, wallpaperImage: '' }, `壁纸「${item.name}」已保存并使用，之后可从列表切换。`);
        }
        if (['wallpaperFile', 'avatarFile', 'stickerFile'].includes(name)) {
            const uploadSession = await loadSession();
            const uploaded = await uploadImage(host, data.file, { compress: true, ...(name === 'wallpaperFile' ? {} : { maxDimension: name === 'stickerFile' ? 256 : 512, targetBytes: name === 'stickerFile' ? 128 * 1024 : 512 * 1024 }) });
            const value = uploaded.data;
            if (!uploadSession?.valid()) throw new Error('聊天已切换，未保存图片。');
            if (name === 'stickerFile') {
                const title = uniqueStickerName(data.name, settings.customStickers);
                if (!title) throw new Error('请填写表情名称。');
                if (settings.customStickers.length >= 100) throw new Error('最多添加 100 个表情。');
                return saveSettings({ customStickers: [...settings.customStickers, { name: title, url: value }] }, '已上传表情「' + title + '」。' + uploadSummary(uploaded) + '。安装联动资源可更新正文。');
            }
            if (name === 'avatarFile') {
                const person = uploadSession.people.find(person => person.id === (data.person || PLAYER));
                if (!person) throw new Error('人物已不可用。');
                return saveSettings(person.id === PLAYER ? { userAvatar: value } : { characterAvatars: { ...settings.characterAvatars, [person.id]: value, [person.name]: value } }, '头像已保存。' + uploadSummary(uploaded) + '。安装联动资源可更新正文。');
            }
            return saveSettings({ wallpaperImage: value });
        }
        if (name === 'resetPreset') return saveSettings({ preset: DEFAULT_PRESET }, '已恢复内置手机预设，启用状态不变。');
        if (name === 'importPreset') {
            if (!data.file || data.file.size > PRESET_LIMIT * 4 + 3) throw new Error('请选择合适大小的 UTF-8 文本预设。');
            const preset = await data.file.text();
            if (!disposed) return saveSettings({ preset }, '已导入手机预设，启用状态不变。');
            return;
        }
        if (name === 'exportPreset') return download('PHONE_PRESET.txt', validatePreset(data.text ?? settings.preset), 'text/plain;charset=utf-8');
        if (name === 'models' || name === 'test') {
            if (generation || transport.job || images.job) throw new Error('请先等待当前手机生成结束');
            running = '正在检查连接…'; phone.activity(running);
            try {
                const st = getContext();
                const response = await transport.execute(settings, st, [{ role: 'user', content: 'Reply with OK only.' }], { models: name === 'models', test: true });
                if (name === 'models') { models = response; setNotice(`已读取 ${models.length} 个模型`); }
                else setNotice('连接测试成功；未发送任何剧情。');
            } finally { running = ''; phone.activity(''); await refresh(); }
            return;
        }
        const session = storySession || (request ? await requestSession(request, !['lifeSuggest','batchPhoneSuggest','generateStoryImage','peekCaught','cameraShoot','browserSearch','surpriseTakeout'].includes(name)) : ['syncCharacterPhone', 'cancelCharacterPhoneSync','batchPhoneSave','batchPhoneDrafts','batchPhoneResume'].includes(name) ? await loadSession() : current);
        if (!session?.valid()) throw new Error('请打开一个有效酒馆聊天，再从手机操作');
        const { scope, trail, thread } = session;
        if (name === 'scanContacts' || name === 'importContacts') {
            const valid = () => session.valid() && data.scope === scope && data.tail === trail.tail;
            if (!valid()) throw new Error('聊天或剧情已变化，请重新扫描。');
            if (name === 'scanContacts') {
                const result = await scanContacts(session, async () => (await loadModule(host, 'scripts/world-info.js')).getSortedEntries());
                if (!valid()) throw new Error('聊天或剧情已变化，请重新扫描。');
                return result;
            }
            let count = 0;
            await ledger.updateMeta(scope + ':contacts', (manual = []) => {
                if (!valid()) throw new Error('聊天或剧情已变化，请重新扫描。');
                const added = newContacts(session, manual, data.names);
                count = added.length;
                if (count) return [...manual, ...added];
            });
            if (count) queueCloud(session);
            setNotice(count ? '已添加 ' + count + ' 位联系人' : '所选联系人已存在');
            return refresh();
        }
        if(name==='batchPhoneDrafts') {
            if(data.scope!==scope)throw new Error('请回到原聊天查看生成记录。');
            return (await batchDrafts.list(scope)).map(d=>({id:d.id,created:d.created,actor:d.plan.actor?.name||'生成结果',count:d.items.filter(i=>!d.savedIds?.includes(i.id)).length,error:d.error||''}));
        }
        if(name==='batchPhoneResume') {
            if(data.scope!==scope)throw new Error('请回到原聊天查看生成记录。');
            const draft=await batchDrafts.get(scope,data.id);
            if(!draft)throw new Error('未找到该生成结果。');
            batchPreview={...draft,changed:draft.tail!==trail.tail};
            return draftPreview(batchPreview);
        }
        if (name === 'batchPhoneSuggest') {
            if (data.scope!==scope||data.tail!==trail.tail||phone.pop?.dataset.batchToken!==data.token)throw new Error('更新面板或剧情已变化。');
            if(generation||transport.job||images.job||cloud.applying)throw new Error('请先等待或取消当前请求。');
            batchPreview=null;
            const plan=batchPlan(data,session.people.filter(p=>!contactDeleted(p,session.prefs)));
            if(plan.extra.length&&!settings.extraApps)throw new Error('请先开启扩展应用。');
            const profile=plan.profile&&session.settings.apiProfiles.find(p=>p.id===plan.profile);
            if(plan.profile&&!profile)throw new Error('选择的 API 方案已不存在。');
            const connection=resolveTaskConnection(session.settings,credentials,{task:isLightBatchPlan(plan)?'batchLight':'',explicitProfileId:plan.profile});
            const sources=plan.life.length||!plan.publicFacts?batchStorySources(session.chat,trail,session.settings):[];
            const parser=parserKey(session.settings),revision=dataRevision;
            const job={kind:'batch-phone',cancelled:false,cancel(){this.cancelled=true;transport.cancel();}};
            const valid=()=>!disposed&&!job.cancelled;
            generation=job;running=connection.isLight?`正在用轻量模型（${connection.profileName}）生成…`:'正在生成手机内容…';phone.activity(running);
            try{
                if(!valid())throw new Error('请求已取消。');
                plan.background=await batchBackground(session,plan.actor,{host,snapshot:sync.snapshot,loreSnapshot:sync.loreSnapshot});
                const pictureConfig = plan.social.length ? await images.publicConfig() : null;
                if(!valid())throw new Error('请求已取消。');
                let truncated = false;
                const raw=await transport.execute(connection.settings,session.context,batchMessages(plan,sources,session.people,session.settings,session.rpTime,pictureConfig),{token:connection.token,onTruncated:()=>{truncated=true;}});
                // Keep the complete response before parsing or checking the latest story.
                const draft={id:newId(),scope,tail:trail.tail,created:Date.now(),token:data.token,parser,revision,plan,raw:String(raw||''),items:[],failedSections:[],repaired:false,salvaged:truncated,savedIds:[],autoSave:!truncated,autoState:'pending'};
                await batchDrafts.put(scope,draft);
                try {
                    const identities=new Set([PLAYER,session.context.name1,...session.people.filter(p=>p.id===PLAYER).map(p=>p.name)]);
                    const aliases=[...socialAliases(session.settings)].filter(([,target])=>identities.has(target)).map(([name])=>name);
                    const playerNames=unique([...identities,...aliases]);
                    try {
                        draft.items=parseBatch(raw,plan,sources,session.people,playerNames);
                    } catch (strictErr) {
                        const resilient=parseBatchResilient(raw,plan,sources,session.people,playerNames);
                        draft.autoSave=false;
                        draft.items=resilient.items;
                        draft.failedSections=resilient.failedSections;
                        draft.repaired=resilient.repaired;
                        draft.salvaged=truncated||resilient.salvaged;
                        if (!draft.items.length) draft.error=strictErr.message;
                    }
                } catch(error) { draft.error=error.message; }
                await batchDrafts.put(scope,draft);
                batchPreview={...draft,changed:!session.valid()};
                if(draft.autoSave&&draft.items.length&&!draft.error&&getState()?.scope===scope)await flushBatchAutoSave(scope);
                const latest=await batchDrafts.get(scope,draft.id)||draft;
                const autoSaved=latest.items.length>0&&!(latest.failedSections?.length)&&latest.items.every(i=>latest.savedIds?.includes(i.id));
                if(!autoSaved&&getState()?.scope!==scope)setNotice('生成结果已保留在原聊天，可回到生成记录查看。');
                return {...draftPreview({...latest,changed:!session.valid()}),autoSaved,warnings:plan.background?.warnings||[],saveError:latest.autoError||''};
            }finally{if(generation===job)generation=null;running='';if(!disposed)phone.activity('');}
        }
        if (name === 'batchPhoneSave') {
            const preview=await batchDrafts.get(scope,data.preview);
            const valid=()=>!!preview&&!disposed&&!cloud.applying&&session.valid()&&preview.scope===scope;
            if(!valid()||data.scope!==scope)throw new Error('请回到原聊天保存；生成记录仍已保留。');
            const ids=new Set(Array.isArray(data.ids)?data.ids:[]),selected=preview.items.filter(i=>ids.has(i.id)&&!preview.savedIds?.includes(i.id));
            if(!selected.length)throw new Error('请选择还没保存的内容。');
            const actor=session.people.find(p=>p.id===preview.plan.actor?.id&&p.id!==PLAYER&&!contactDeleted(p,session.prefs));
            if(selected.some(i=>!i.life)&&!actor)throw new Error('联系人已移除，生成原文仍保留在生成记录中。');
            const eventRevision=await ledger.eventRevision(scope);
            const privateKeys=preview.plan.private.filter(key=>selected.some(i=>i.section==='private:'+key));
            const known=privateKeys.length?(await Promise.all(privateKeys.map(key=>ledger.query(scope,{thread:`character-phone:${actor.id}`,limit:Infinity,accept:r=>r.kind==='phoneSnapshot'&&r.payload?.section===key&&r.speakerId===actor.id&&active(r,trail)&&accepts(session,r)})))).flatMap(page=>page.rows):[];
            const saved=actor?phoneContents(known,actor.id,trail):{};
            if(known.some(row=>!saved[row.payload.section]))throw new Error('已有私人记录无法验证，本次不覆盖。');
            const newest=await ledger.query(scope,{limit:1});const stamp=Math.max(Date.now(),(newest.rows[0]?.stamp||0)+1);
            const records=[];
            for(const key of preview.plan.private){
                const add=selected.filter(i=>i.section==='private:'+key).map(i=>i.item);if(!add.length)continue;
                const old=saved[key]?.items||[],seen=new Set(old.map(i=>JSON.stringify(i))),items=add.filter(i=>!seen.has(JSON.stringify(i)));
                if(!items.length)continue;
                records.push(makeEvent(scope,trail,{kind:'phoneSnapshot',speakerId:actor.id,participants:[actor.id],audience:[actor.id],thread:`character-phone:${actor.id}`,rpTime:session.rpTime,text:`${actor.name}的${PHONE_SECTIONS[key][0]}`,payload:{section:key,items,append:true}},session.people,{stamp:stamp+records.length,sync:false}));
            }
            for(const item of selected.filter(i=>BATCH_SOCIAL.includes(i.section))){
                const id='batch:'+digest(JSON.stringify([scope,preview.id,item.id]));
                if(await ledger.get(scope,id))continue;
                const post=makeEvent(scope,trail,{kind:'post',speakerId:actor.id,speaker:socialNickname(actor,settings),participants:[actor.id],audience:[PLAYER,actor.id],thread:item.section,rpTime:session.rpTime,text:item.text,payload:item.payload},session.people,{id,stamp:stamp+records.length,sync:false});
                records.push(post);
                for(const input of commentInputs(session,post,item.comments||[],{sync:false}))records.push(makeEvent(scope,trail,input,session.people,{...input.extra,id:id+':comment:'+records.length,stamp:stamp+records.length,sync:false}));
            }
            if(!valid())throw new Error('这份内容已过期，请重新生成。');
            const life=selected.filter(i=>i.life).map(i=>i.life),diaries=selected.filter(i=>i.diary);let imported;
            await ledger.writePhoneBatch(scope,records,eventRevision,valid,prefs=>{
                const additions=selected.filter(i=>i.extra);let extra=prefs?.extra;
                if(additions.length){
                    if(!settings.extraApps)throw new Error('请开启扩展应用后再保存；草稿仍已保留。');
                    for(const kind of preview.plan.extra){
                        const added=additions.filter(i=>i.section===kind).map(i=>({id:'batch:'+digest(JSON.stringify([scope,preview.id,i.id])),...i.extra}));
                        if(!added.length)continue;
                        const old=extraItems(extra,kind,trail),ids=new Set(Object.keys(extra?.[kind]||{}));
                        extra=saveExtraList(extra,kind,[...added.filter(i=>!ids.has(i.id)),...old],{trail,anchor:before(trail),rpTime:session.rpTime,now:stamp});
                    }
                }
                if(life.length)imported=applyDraftLife(prefs?.life,life,{trail,stamp,rpTime:session.rpTime,draftId:preview.id});
                let diaryLife=imported?.life||prefs?.life;
                for(const item of diaries){
                    const id='batch-diary:'+digest(JSON.stringify([scope,preview.id,item.id]));
                    if(diaryLife?.diary?.[id])continue;
                    diaryLife=mutateLife(diaryLife,{kind:'diary',operation:'add',item:item.diary},{id,stamp,rpTime:session.rpTime,anchor:before(trail),trail});
                }
                return additions.length||imported?.added||diaries.length?{...prefs,...(imported?.added||diaries.length?{life:diaryLife}:{}),...(additions.length?{extra}:{})}:undefined;
            });
            await batchDrafts.markSaved(scope,preview.id,selected.map(i=>i.id));
            batchPreview=null;setNotice(`已保存 ${records.length+(imported?.added||0)+diaries.length+selected.filter(i=>i.extra).length} 组更新，不会自动带进正文。`);return refresh();
        }
        if (name === 'lifeSuggest') {
            if (data.scope !== scope || data.tail !== trail.tail) throw new Error('聊天或剧情已变化，请重新提取。');
            if (!['all','wishlist','orders'].includes(data.section)) throw new Error('未知提取范围。');
            if (generation || transport.job || images.job) throw new Error('请先等待或取消当前请求。');
            lifePreview = null;
            const sources = lifeStorySources(session.chat,trail,session.settings);
            if (!sources.length) return {items:[],rejected:0,noSource:true};
            const job = { kind:'life-story', cancelled:false, cancel() { this.cancelled=true; transport.cancel(); } };
            generation=job; running='正在读取剧情生活记录…'; phone.activity(running);
            const parser=parserKey(session.settings);
            try {
                const connection=resolveTaskConnection(session.settings,credentials,{task:'lifeSuggest'});
                const raw=await transport.execute(connection.settings,session.context,lifeStoryMessages(sources,data.section),{token:connection.token,onProgress:progress=>{
                    if (!disposed && generation===job && !job.cancelled && session.valid()) phone.activity(`正在提取生活记录 · ${progress.characters||0} 字符`);
                }});
                if (!session.valid() || job.cancelled || parserKey(settings)!==parser) throw new Error('剧情、提取设置已变化或请求已取消，本次未保存。');
                const parsed=parseLifeSuggestions(raw,sources,data.section);
                const latest=cleanLife((await ledger.readMeta(`${scope}:prefs`))?.life);
                if (!session.valid() || job.cancelled || parserKey(settings)!==parser) throw new Error('剧情已变化，本次未保存。');
                const items=parsed.items.filter(item=>!knownSuggestion(latest,item));
                lifePreview={id:newId(),scope,tail:trail.tail,parser,revision:dataRevision,items};
                return {id:lifePreview.id,items,rejected:parsed.rejected,duplicates:parsed.items.length-items.length};
            } finally { if (generation===job) generation=null; running=''; if (!disposed) phone.activity(''); }
        }
        if (name === 'lifeImport') {
            const preview=lifePreview;
            if (!preview || preview.id!==data.preview || data.scope!==scope || data.tail!==trail.tail || preview.scope!==scope ||
                preview.tail!==trail.tail || preview.revision!==dataRevision || preview.parser!==parserKey(session.settings))
                throw new Error('提取预览已失效，请重新读取当前剧情。');
            if (cloud.applying) throw new Error('正在恢复云端数据，请稍后再保存。');
            const selected=new Set(Array.isArray(data.ids)?data.ids:[]);
            const items=preview.items.filter(item=>selected.has(item.id));
            if (!items.length) throw new Error('请选择要保存的生活记录。');
            let imported;
            await ledger.updateMeta(`${scope}:prefs`,prefs=>{
                if (!session.valid() || cloud.applying || lifePreview!==preview || parserKey(settings)!==preview.parser) throw new Error('聊天已变化或正在恢复数据，未保存。');
                imported=importLifeSuggestions(prefs?.life,items,{trail,stamp:Date.now(),rpTime:session.rpTime});
                return imported.added ? {...prefs,life:imported.life} : undefined;
            });
            if (lifePreview===preview) lifePreview=null;
            setNotice(`已保存 ${imported.added} 条剧情记录${imported.skipped?`，跳过 ${imported.skipped} 条重复记录`:''}。`);
            return refresh();
        }
        if (name === 'lifeWidget') {
            if (data.scope!==scope || data.tail!==trail.tail) throw new Error('聊天或剧情已变化。');
            if (cloud.applying) throw new Error('正在恢复数据，请稍后再试。');
            const latest=cleanLife((await ledger.readMeta(`${scope}:prefs`))?.life);
            const item=lifeItems(latest,'wishlist',trail).find(row=>row.id===data.id);
            if (!session.valid() || !item?.targetDate) throw new Error('请先为当前清单设置目标日期。');
            const ref=wishRef(scope,item.id);
            if (settings.homeWidgets.some(widget=>widget.wishRef?.id===ref.id && widget.wishRef?.scopeKey===ref.scopeKey)) throw new Error('这条约定已链接到桌面。');
            if (settings.homeWidgets.length>=8) throw new Error('最多添加 8 个小组件，请先移除不用的组件。');
            return saveSettings({homeWidgets:[...settings.homeWidgets,{id:newId(),type:'countdown',wishRef:ref,size:'small',page:0}]},'已添加联动倒计时；修改清单日期即可更新桌面。');
        }
        if(name==='lifeTreeInteract'){
            if(data.scope!==scope||data.tail!==trail.tail||cloud.applying)throw new Error('聊天或剧情已变化，请重新打开。');
            if(!['like','comment'].includes(data.kind))throw new Error('未知互动操作。');
            const prefs=await ledger.readMeta(`${scope}:prefs`)||{};
            const post=lifeItems(cleanLife(prefs.life),'diary',trail).find(row=>row.id===data.id&&row.mode==='anonymous');
            if(!post||!session.valid())throw new Error('匿名记录已移除或剧情已变化。');
            const own=cleanLife(prefs.life).identity||anonymousIdentity(scope),speaker=data.kind==='comment'&&data.visitor===true?anonymousIdentity(scope,newId()):own;
            const index=await eventIndex.load(scope);
            const keys=index.related('target',new Set([post.id]),row=>row.thread==='treehole'&&row.kind===data.kind&&active(row,trail)&&!row.echoOf);
            if(data.kind==='like'){
                const existing=keys.map(id=>index.rows.get(id)).find(row=>row.speakerId===own.id);
                if(existing){
                    const old=await ledger.get(scope,existing.id);
                    if(old?.deleted||!session.valid())throw new Error('互动已变化，请刷新。');
                    if(old)await ledger.write([{...old,deleted:true,revision:old.revision+1,sync:false}]);
                    return refresh();
                }
            }else if(keys.length>=40)throw new Error('单篇树洞最多 40 条评论。');
            const text=data.kind==='like'?'点赞':clip(data.text,180);
            if(!text||!session.valid())throw new Error('请输入评论或检查当前聊天。');
            await insert(session,[{kind:data.kind,speakerId:speaker.id,speaker:speaker.name,participants:[speaker.id],names:[speaker.name],audience:[PLAYER],audienceNames:['匿名读者'],thread:'treehole',target:post.id,text,extra:{sync:false}}]);
            return refresh();
        }
        if (name === 'lifeQueue') {
            if(data.operation==='add'&&EXTRA_KINDS.includes(data.kind)&&!kindEnabled(settings,data.kind))throw new Error('请先在设置中开启对应应用。');
            if(data.scope!==scope||data.tail!==trail.tail||cloud.applying) throw new Error('聊天或剧情已变化，请重新打开。');
            const person=session.people.find(row=>row.id===data.audience&&row.id!==PLAYER&&!contactDeleted(row,session.prefs));
            if(data.audience&&data.audience!==PLAYER&&!person) throw new Error('请选择现有的角色。');
            const audience=[session.people.find(row=>row.id===PLAYER)?.name||'玩家',...(person?[person.name]:[])];
            const saved=await ledger.updateMeta(`${scope}:prefs`,prefs=>{
                if(!session.valid()||cloud.applying) throw new Error('聊天已变化，未保存。');
                return {...prefs,life:queueLifeNote(prefs?.life,data,{id:LIFE_NOTE_PREFIX+newId(),anchor:before(trail),trail,audience,now:Date.now(),extra:prefs?.extra})};
            });
            if(!saved)throw new Error('未保存，请重试。');
            setNotice(data.operation==='clear'||data.operation==='cancel'?'已取消，不会带进正文。':'已选好，下次在酒馆发消息时一起带上。');
            return refresh();
        }
        if(name==='lifeCall'){
            if(data.scope!==scope||data.tail!==trail.tail||cloud.applying)throw new Error('聊天或剧情已变化，请重新打开。');
            const peer=session.people.find(row=>row.id===data.peer&&row.id!==PLAYER&&!contactDeleted(row,session.prefs));
            const states=['已接听','未接听','已拒绝'];
            if(!peer||!['incoming','outgoing'].includes(data.direction)||!states.includes(data.status))throw new Error('请选择有效联系人及通话状态。');
            const summary=clip(data.text,100),sec=Number(data.seconds||0);
            if(!Number.isSafeInteger(sec)||sec<0||sec>86400)throw new Error('请输入有效的通话秒数。');
            const text=(data.direction==='incoming'?'来电':'拨出')+' · '+data.status+(data.status==='已接听'&&summary?' · '+summary:'');
            await insert(session,[{kind:'call',speakerId:data.direction==='incoming'?peer.id:PLAYER,participants:[PLAYER,peer.id],audience:[PLAYER,peer.id],text,payload:{...(data.status==='已接听'&&summary?{caption:summary}:{}),components:[{type:'call',text:'',fields:{state:data.status,type:data.direction,...(data.status==='已接听'&&sec?{sec:String(sec)}:{})}}]}}]);
            setNotice('已记录这通电话。');
            return refresh();
        }
        if (['extraSave','pinNoteWidget','sendFortune','realTell'].includes(name)) {
            const enabled=name==='realTell'?settings.realLink:kindEnabled(settings,name==='extraSave'?data.kind:'');
            if(!enabled || data.scope!==scope || data.tail!==trail.tail || cloud.applying || !session.valid()) throw new Error('聊天或扩展设置已变化，请重新打开应用。');
            if(name==='pinNoteWidget') {
                const notes=extraItems((await ledger.readMeta(`${scope}:prefs`))?.extra,'notes',trail);
                const note=notes.find(row=>row.id===data.note?.id);
                if(!session.valid() || !note)throw new Error('便利贴已变化，请重新打开。');
                const widgets=settings.homeWidgets.filter(w=>w.id!=='fridge-note');
                if(widgets.length>=8)throw new Error('已有 8 个桌面组件，请先移除一个；原组件未改动。');
                return saveSettings({homeWidgets:[...widgets,{id:'fridge-note',type:'note',title:'冰箱贴 · '+note.author,text:note.text,app:'notes',size:'wide',page:0}]},'冰箱贴已固定；原有组件已保留。');
            }
            if(name==='sendFortune'||name==='realTell') {
                const actor=session.people.find(p=>p.id===data.actorId&&p.id!==PLAYER&&!contactDeleted(p,session.prefs));
                const text=clip(data.text,1200);
                if(!actor||!text)throw new Error('请选择有效联系人。');
                const thread=threadKey([PLAYER,actor.id]);
                await insert(session,[{kind:'message',speakerId:PLAYER,participants:[PLAYER,actor.id],audience:[PLAYER,actor.id],thread,text}]);
                if(session.valid())phone.navigate('chat',thread,false);
                return refresh();
            }
            await ledger.updateMeta(`${scope}:prefs`,prefs=>{
                if(!session.valid()||cloud.applying||extraVersion(prefs?.extra)!==data.version)throw new Error('记录已变化，请重新打开应用后保存。');
                return {...prefs,extra:saveExtraList(prefs?.extra,data.kind,data.items,{trail,anchor:before(trail),rpTime:session.rpTime})};
            });
            queueCloud(session);return refresh();
        }
        if (name === 'lifeSave') {
            if (data.scope !== scope || data.tail !== trail.tail) throw new Error('聊天或剧情已变化，请重新打开应用。');
            if (cloud.applying) throw new Error('正在恢复云端数据，请稍后再保存。');
            const saved = await ledger.updateMeta(`${scope}:prefs`, prefs => {
                if (!session.valid() || cloud.applying) throw new Error('聊天已变化或正在恢复数据，未保存。');
                return { ...prefs, life: mutateLife(prefs?.life, data, { id: newId(), stamp: Date.now(), rpTime: session.rpTime, anchor: before(trail), trail }) };
            });
            if (!saved) throw new Error('未保存，请重试。');
            setNotice(data.kind === 'weather' && data.operation === 'reset' ? '已恢复自动读取剧情天气。' : '生活记录已保存。');
            return refresh();
        }
        if (name === 'createCharacterGroup') {
            if (data.scope !== scope) throw new Error('聊天已切换，请重新选择群成员。');
            const members = characterGroupMembers(session.people, session.prefs, data.owner, data.members);
            const group = { id: `group:${newId()}`, name: clip(data.name, 60) || '群聊', members };
            await ledger.saveMeta(`${scope}:groups`, [...session.manualGroups, group]);
            phone.characterPhone.openGroup(data.owner, group, false);
            setNotice('角色群聊已创建，可选择群成员发消息。');
            return refresh();
        }
        if (['sendCharacterMessage', 'replyCharacterMessage', 'initiateCharacterMessage'].includes(name)) {
            if (data.scope && data.scope !== scope) throw new Error('聊天已切换，请重新打开角色会话。');
            const target = data.group ? characterGroupConversation(session.people, session.prefs, session.groups, data.owner, data.group) : characterConversation(session.people, session.prefs, data.owner, data.peer);
            const fallback = name === 'initiateCharacterMessage' || name === 'sendCharacterMessage' ? target.owner : target.peer || session.people.find(person => person.id !== PLAYER && person.id !== target.owner.id && target.thread.members.includes(person.id));
            const actor = target.group && data.actor ? session.people.find(person => person.id === data.actor && person.id !== PLAYER && target.thread.members.includes(person.id)) : fallback;
            if (!actor) throw new Error('请选择群内有效的发言角色，不能代替玩家发言。');
            if (name === 'sendCharacterMessage') {
                const text = clip(data.text);
                if (!text) throw new Error('请先输入要发送的消息。');
                await insert(session, [{ kind: 'message', speakerId: actor.id, participants: target.thread.members, audience: target.thread.members, thread: target.thread.id, text }]);
                phone.characterPhone.draft = '';
                setNotice(target.group ? `已以${actor.name}发送到${target.group.name}，只有群成员知道。` : `已以${target.owner.name}发送给${target.peer.name}，只有两人知道。`);
                return refresh();
            }
            return generate({ session, thread: target.thread, actor,
                mode: name === 'initiateCharacterMessage' ? 'initiative' : 'reply', hint: target.group ? `当前群聊：${target.group.name}。只以指定群成员发言，遵守群成员知情范围，不代替玩家发言。${target.thread.members.includes(PLAYER) ? '玩家也是此群成员。' : '玩家不在此群，不把群聊内容默认告知玩家。'}` : `这是${target.owner.name}与${target.peer.name}之间的角色私聊。玩家不在此会话中，不代替玩家发言，不把私聊内容默认告知玩家。` });
        }
        if (['syncCharacterPhone', 'cancelCharacterPhoneSync'].includes(name)) {
            if (data.scope !== scope || data.tail && data.tail !== trail.tail) throw new Error('聊天或正文已变化，请重新选择同步内容。');
            const actor = session.people.find(person => person.id === data.actor && person.id !== PLAYER);
            if (!actor) throw new Error('请选择有效的角色手机。');
            const known = await ledger.query(scope, { limit: Infinity, accept: row => active(row, trail) && accepts(session, row) && ['message', 'call', 'phoneSnapshot', 'phoneReveal'].includes(row.kind) });
            const previous = known.rows.filter(row => row.kind === 'phoneReveal' && row.speakerId === actor.id && row.sync !== false && !trail.byEvent.has(row.id));
            let records = [];
            if (name === 'syncCharacterPhone') {
                const entries = phoneDisclosure(known.rows, actor, trail, session.people, settings, data.sections, data.thread || '');
                records = disclosureEvents(session, actor, data.compact ? compactPhoneDisclosure(entries) : entries);
            }
            if (!session.valid()) throw new Error('正文已变化，未修改待同步内容。');
            await ledger.write([...previous.map(row => ({ ...row, sync: false, revision: row.revision + 1 })), ...records]);
            setNotice(records.length ? `已选好 ${records.length} 个栏目，下次在酒馆发消息时一起带上。记得在消息里写你看了手机。` : '已取消，这部手机的内容不会带进正文。');
            return refresh();
        }
        if (name === 'generateCharacterPhone') {
            if (generation || transport.job || images.job) throw new Error('请先等待或取消当前请求。');
            const actor = session.people.find(person => person.id === data.actor && person.id !== PLAYER);
            const sections = phoneSections(data.sections || data.section || 'all'), plan = phoneGenerationPlan(data);
            if (!actor) throw new Error('请选择有效的角色与手机栏目。');
            const job = { kind: 'character-phone', cancelled: false, cancel() { this.cancelled = true; transport.cancel(); } };
            generation = job;
            running = `正在准备${actor.name}的手机内容…`; phone.activity(running);
            try {
                const known = await ledger.query(scope, { limit: Infinity, accept: row => active(row, trail) && accepts(session, row) && ['message', 'call', 'phoneSnapshot'].includes(row.kind) });
                const chats = characterMessages(known.rows, actor.id, trail, session.people, settings).slice(0, 16).reverse();
                const saved = phoneContents(known.rows, actor.id, trail);
                const summaries = Object.fromEntries(Object.entries(saved).filter(([key]) => sections.includes(key)).map(([key, value]) => [key, value.items.slice(0, 3).map(item => key === 'messages'
                    ? { peer: item.peer, messages: item.messages.slice(-2).map(message => ({ ...message, text: clip(message.text, 180) })) }
                    : Object.fromEntries(Object.entries(item).map(([field, value]) => [field, typeof value === 'string' ? clip(value, 180) : value]))) ]));
                const pack = await buildContext({ host, helper, ...session, settings: { ...session.settings, rpTime: session.rpTime }, person: actor, members: session.people.filter(p=>p.id!==PLAYER).map(p=>p.id), memory: { recent: chats, states: [], older: [] }, snapshot: sync.snapshot, loreSnapshot: sync.loreSnapshot,
                    action: 'characterPhone', hint: JSON.stringify({ 栏目: sections, 生成计划: plan, 已有私人记录摘要: summaries, 用户要求: clip(data.hint, 1500) }) });
                if (!session.valid() || job.cancelled) throw new Error('聊天已变化或请求已取消。');
                const connection = generationConnection(settings, credentials);
                const raw = await transport.execute(connection.settings, session.context, pack.messages, { token: connection.token, onProgress: progress => { if (!disposed && generation === job && !job.cancelled && session.valid()) phone.activity(`正在接收角色手机内容 · ${progress.characters || 0} 字符`); } });
                if (!session.valid() || job.cancelled) throw new Error('聊天已变化或请求已取消，未保存手机内容。');
                const privateIdentities = new Set([PLAYER, session.context.name1, actor.id, actor.name, ...session.people.filter(person => person.id === PLAYER).map(person => person.name)]);
                const blockedAliases = [...socialAliases(settings)].filter(([, target]) => privateIdentities.has(target)).map(([name]) => name);
                const contents = parsePhoneContents(raw, sections, { owner: actor, playerNames: unique([PLAYER, session.context.name1, ...blockedAliases, ...session.people.filter(person => person.id === PLAYER).map(person => person.name)]) });
                const newest = await ledger.query(scope, { limit: 1 });
                if (!session.valid() || job.cancelled) throw new Error('聊天已变化或请求已取消，未保存手机内容。');
                const stamp = Math.max(Date.now(), (newest.rows[0]?.stamp || 0) + 1);
                const records = Object.entries(contents).map(([key, items])=>[key,items.filter(item=>!(saved[key]?.items||[]).some(old=>JSON.stringify(old)===JSON.stringify(item)))]).filter(([,items])=>items.length).map(([key, items], index) => makeEvent(scope, trail, { kind: 'phoneSnapshot', speakerId: actor.id, participants: [actor.id], audience: [actor.id], thread: `character-phone:${actor.id}`, rpTime: session.rpTime, text: `${actor.name}的${PHONE_SECTIONS[key][0]}`, payload: { section: key, items, append: true } }, session.people, { stamp: stamp + index, sync: false }));
                await ledger.write(records);
                setNotice(`${actor.name}的手机内容已保存。`);
                await refresh();
            } finally { if (generation === job) generation = null; running = ''; phone.activity(''); }
            return;
        }
        if (name === 'draftImagePrompt' || name === 'saveImagePrompt') {
            if (generation || transport.job || images.job) throw new Error('请先等待或取消当前请求。');
            let source; let part;
            if (data.sourceId) {
                source = await ledger.get(scope, data.sourceId);
                part = (source?.payload?.media || source?.payload?.components || [])[Number(data.index || 0)];
                if (!source || !part || !isVisual(part) || !visibleInPhone(source, session)) {if(!clip(data.description,2000))throw new Error('图片对应的消息已经不在了，请填写画面说明。');source=undefined;part=undefined;data={...data,sourceId:undefined};}
            }
            const description = clip(data.description ?? part?.text, 2000);
            const existingPrompt = clip(data.prompt ?? visualPrompt(part), 6000);
            const saveDraft=async draft=>photos.savePrompt(scope,{...data,...draft,replacePrompt:true,sourceDescription:part?.text,sourcePrompt:visualPrompt(part)});
            if(name==='saveImagePrompt'){
                if(!description&&!existingPrompt)throw new Error('请填写画面说明或提示词。');
                await saveDraft({description,prompt:existingPrompt});await refresh();return;
            }
            const nonEnglish = value => /[^\p{Script=Latin}\P{Letter}]/u.test(value);
            const taskThread = source ? { id: source.thread, members: unique([PLAYER, source.speakerId, ...source.audience]) } : thread || { id: 'imagegen', members: session.people.map(person => person.id) };
            const actor = session.people.find(person => person.id === (data.actor || data.ownerId || source?.speakerId)) || session.people.find(person => person.id === PLAYER);
            const root = await images.load();
            const memory = await conversationMemory(ledger, scope, trail, taskThread.id, actor.id, taskThread.members, row => accepts(session, row), false);
            const refs = namedReferences(root.profiles[root.mode].characterProfiles, { description, prompt: existingPrompt,characters:pictureCharacters({description,prompt:existingPrompt},session.people,actor.name),allowSingleReference:actor.current===true, characterProfile: clip(data.characterProfile, 4000) });
            const pack = await buildContext({ host, helper, ...session, settings: { ...session.settings, rpTime: session.rpTime }, person: actor, members: taskThread.members, memory, snapshot: sync.snapshot, loreSnapshot: sync.loreSnapshot,
                action: 'imagePrompt', imageRules: root.imageRules, imageStyle: images.promptConfig(root,data.imagePresetId).style, hint: JSON.stringify({ ...(isVideo(part) || data.video ? {task:"Select ONE representative still for the video cover. Show only visible details at one instant, no sounds, camera motion, sequences or panels."} : {}), description, prompt: existingPrompt, appearanceReferences: refs, promptWriting:imageAdapter(root.profiles[root.mode],root.mode).tags?'Use concise English tags/short phrases; preserve user artist names and weight syntax.':'Use concrete English natural-language scene description; do not invent tag weights.' }), platform: PLATFORMS[source?.thread] });
            const job = { kind: 'image-prompt', cancelled: false, cancel() { this.cancelled = true; transport.cancel(); } }; generation = job;
            running = '正在准备图片说明与英文提示词…'; phone.activity(running);
            try {
                const connection = generationConnection(settings, credentials);
                const raw = await transport.execute(connection.settings, session.context, pack.messages, { token: connection.token });
                if (!session.valid() || job.cancelled) throw new Error('聊天已变化或请求已取消，未保存提示词。');
                let result; try { result = JSON.parse(raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')); } catch { throw new Error('文本模型未返回有效图片说明与提示词。'); }
                if (typeof result?.prompt !== 'string' || !result.prompt.trim() || result.prompt.length > 6000 || nonEnglish(result.prompt) || (!description && (typeof result.description !== 'string' || !result.description.trim() || result.description.length > 2000))) throw new Error('图片说明或英文提示词无效，未发送生图请求。');
                const draft = { description: description || result.description.trim(), prompt: result.prompt.trim(), saved: false };
                draft.aspect = imageAspect({...draft,aspect:result.aspect});
                await saveDraft(draft);draft.saved=true;
                await refresh();
                return draft;
            } finally { if (generation === job) generation = null; running = ''; phone.activity(''); }
        }
        if (name === 'cameraShoot') {
            if (generation || transport.job || images.job) throw new Error('请先等待或取消当前请求。');
            const lens = ['portrait', 'selfie', 'scenery'].includes(data.lens) ? data.lens : 'portrait';
            const aspect = ['portrait', 'square', 'landscape'].includes(data.aspect) ? data.aspect : 'portrait';
            const note = clip(data.note, 120);
            const filterPrompt = clip(data.filterPrompt, 200);
            const actor = lens === 'portrait' ? session.people.find(p => p.id === data.actor && p.id !== PLAYER) : null;
            const ownerId = actor?.id || PLAYER;
            const sceneHint = [
                session.weather?.location ? `地点：${session.weather.location}` : '',
                session.weather?.condition ? `天气：${session.weather.condition}` : '',
                session.rpTime ? `时间：${session.rpTime}` : '',
                lens === 'portrait' ? `镜头：以第一视角抓拍${actor?.name || '对方'}` : lens === 'selfie' ? '镜头：前置摄像头自然自拍' : '镜头：随手拍眼前的环境风景',
                note ? `画面要求：${note}` : '画面要求：结合当前剧情自然取景',
            ].filter(Boolean).join('；');
            let description = note || (lens === 'portrait' ? `${actor?.name || '对方'}此刻的抓拍` : lens === 'selfie' ? '前置随手自拍' : (session.weather?.location || '眼前的风景'));
            let englishPrompt = '';
            const job = { kind: 'images', cancelled: false, cancel() { this.cancelled = true; transport.cancel(); images.cancel(); } };
            generation = job;
            try {
                // Step 1: fast text draft for camera framing (gracefully falls back if unavailable)
                try {
                    running = '正在取景构图…'; phone.activity(running);
                    const conn = resolveTaskConnection(settings, credentials, { task: 'cameraShoot' });
                    const draftPrompt = [
                        { role: 'system', content: '你是手机相机的取景助手。根据当前剧情简短输出 JSON：{"description":"20-45字中文画面说明","prompt":"one concise standalone English image prompt without quality buzzwords or camera brand names"}。只输出 JSON 对象。' },
                        { role: 'user', content: `${sceneHint}\n近期剧情：\n${(session.chat || []).slice(-3).map(m => `${m.name}: ${clip(m.mes, 280)}`).join('\n')}` },
                    ];
                    const raw = await transport.execute(conn.settings, session.context, draftPrompt, { token: conn.token });
                    if (session.valid() && !job.cancelled) {
                        const parsed = replyJson(raw);
                        if (typeof parsed?.description === 'string' && parsed.description.trim()) description = clip(parsed.description.trim(), 200);
                        if (typeof parsed?.prompt === 'string' && parsed.prompt.trim()) englishPrompt = clip(parsed.prompt.trim(), 1200);
                    }
                } catch {}
                if (!session.valid() || job.cancelled) throw new Error('聊天已变化或任务已取消，未拍照。');
                if (!englishPrompt) {
                    const baseEn = lens === 'portrait' ? 'candid snapshot portrait taken on a smartphone, natural posture, authentic lighting'
                        : lens === 'selfie' ? 'casual front-camera smartphone selfie, authentic expression, natural indoor or daylight lighting'
                        : 'candid first-person smartphone photo of the surrounding scenery and objects, natural atmosphere';
                    englishPrompt = [baseEn, note, session.weather?.condition].filter(Boolean).join(', ');
                }
                const finalPrompt = [englishPrompt, filterPrompt].filter(Boolean).join(', ');
                running = '正在按下快门并冲洗照片…'; phone.activity(running);
                const result = await images.generate({
                    singleFrame: true,
                    aspect,
                    description,
                    characters: pictureCharacters({ description, prompt: finalPrompt }, session.people, actor?.name || session.context.name1),
                    prompt: clip(finalPrompt, 6000),
                    taskId: newId(),
                });
                if (!session.valid() || job.cancelled) throw new Error('聊天已变化或任务已取消，未保存照片。');
                const saved = await photos.save(scope, {
                    ...result,
                    ownerId,
                    description,
                    aspect,
                    prompt: finalPrompt,
                    generated: true,
                    inAlbum: true,
                    title: data.filterLabel ? `随手拍 · ${data.filterLabel}` : '随手拍',
                });
                const resolved = (await photos.resolve([saved]))[0] || saved;
                await refresh();
                setNotice('照片已拍好，存入相册');
                return resolved;
            } finally {
                if (generation === job) generation = null;
                running = ''; phone.activity('');
            }
        }
        if (name === 'cameraShareMoments') {
            const url = safeUrl(data.url) || (typeof data.url === 'string' && /^blob:|^data:image\//.test(data.url) ? data.url : '');
            const text = clip(data.text || '随手拍了一张。', 500);
            const mediaItem = { type: 's-image', text: clip(data.description || '随手拍', 200), fields: { src: url, photoId: data.photoId || '', aspect: data.aspect || 'portrait', prompt: clip(data.prompt || '', 1200) } };
            const audience = unique([PLAYER, ...session.people.map(person => person.id)]);
            await insert(session, [{ kind: 'post', speakerId: PLAYER, participants: [PLAYER], audience, thread: 'moments', text, payload: { visibility: 'all', media: [mediaItem] }, extra: { sync: false } }]);
            setNotice('已发到朋友圈');
            return refresh();
        }
        if (name === 'generateAttachmentImage') {
            if (generation || transport.job || images.job) throw new Error('请先等待或取消当前请求。');
            const description = clip(data.description || data.prompt, 2000);
            if (!description) throw new Error('请先填写画面说明或生成提示词。');
            const job = { kind: 'images', cancelled: false, cancel() { this.cancelled = true; images.cancel(); } }; generation = job;
            try {
                running = '正在生成待发送照片…'; phone.activity(running);
                const result = await images.generate({ singleFrame:true, aspect:data.aspect, description,characters:pictureCharacters({description,prompt:data.prompt},session.people,session.people.find(p=>p.id===(data.actor||data.ownerId||PLAYER))?.name), prompt: clip(data.prompt, 6000), taskId: newId() });
                if (!session.valid() || job.cancelled) throw new Error('聊天已变化或任务已取消，未保存图片。');
                const saved = await photos.save(scope, { ...result, ownerId: PLAYER, description, aspect:data.aspect, prompt: data.prompt, generated: true, inAlbum: true, title: '聊天拍摄' });
                await refresh(); return saved;
            } finally { if (generation === job) generation = null; running = ''; phone.activity(''); }
        }
        if (name === 'generateComments') {
            const post = await ledger.get(scope, data.id);
            if (!post || post.kind !== 'post' || !PLATFORMS[post.thread] || !visibleInPhone(post, session)) throw new Error('原帖已删除或不在当前可见范围。');
            const actor = session.people.find(person => person.id === post.speakerId) || { id: post.speakerId, name: post.speaker };
            const existing = await ledger.query(scope, { thread: post.thread, limit: Infinity, accept: row => row.kind === 'comment' && visibleInPhone(row, session) && (row.target === post.id || post.reference && row.target === post.reference) });
            const target = { id: post.id, author: post.speaker, text: post.text, postedAt: post.rpTime, payload: { ...post.payload,
                visibility: post.payload?.visibility || (post.origin==='tavern' && post.thread!=='moments' ? 'public' : 'all') }, existingComments: existing.rows.map(row => ({ nickname: row.speaker, text: row.text })) };
            await generate({ session, thread: { id: post.thread, members: unique([actor.id, ...post.audience]) }, actor, mode: 'comments', targetPost: target, inject: postSyncEnabled(post, settings, session.prefs) });
            return;
        }
        if (name === 'clearData') {
            if (data.scope !== scope) throw new Error('聊天已切换，请重新打开清空数据确认。');
            if (requests.busy || running || generation || images.job || cloud.busy) throw new Error('请等待当前生成或同步任务结束后再清空数据。');
            clearing = true; dataRevision++; refreshNumber++;
            host.clearTimeout(cloudTimer); host.clearTimeout(timer);
            sync.round = null; sync.armed.delete(scope); sync.snapshot = null; sync.loreSnapshot = null;
            const clearSession = { ...session, valid: () => {
                const fresh = getState();
                return fresh?.scope === scope && fresh.chat === session.chat && lineage(fresh.chat).tail === trail.tail;
            } };
            try {
                clearDeliveryTimers();
                await cloud.clear(clearSession);
                if (!clearSession.valid()) throw new Error('聊天已切换，未清空本机数据。');
                await ledger.clearScope(scope, trail);
                invalidateReadCaches(); photos.close(); prepared = null; lastRequest = null; scan = null;
                phone.clearDraft(); phone.search = '';
                setNotice('已清空当前聊天的手机数据；酒馆正文和手机设置保留。');
            } finally { clearing = false; current = null; await refresh(); }
            return;
        }
        if (name === 'clearNotifications') {
            const latest = await ledger.query(scope, { limit: 1, accept: row => active(row, trail) && accepts(session, row) && row.audience.includes(PLAYER) });
            if (!session.valid()) return;
            await savePrefs(session, { notificationsClearedThrough: Math.max(session.prefs.notificationsClearedThrough || 0, latest.rows[0]?.stamp || 0) });
            setNotice('已清除当前通知。'); return refresh();
        }
        if (['savePhoto', 'deletePhoto', 'generateImage', 'generateStoryImage'].includes(name)) {
            if (name === 'deletePhoto') {
                if (!(await photos.list(scope)).some(row => row.id === data.id)) throw new Error('这张图片已删除或不在当前聊天中。');
                await photos.remove(scope, data.id); setNotice('图片已删除。'); return refresh();
            }
            let source;
            if(name==='generateStoryImage'){
                const page=await ledger.query(scope,{limit:Infinity,accept:r=>r.origin==='tavern'&&r.floor===data.floor&&active(r,trail)&&accepts(session,r)});
                const original=photoSources(page.rows).find(p=>p.description===data.description);
                const candidate=original && photoSources(await photos.withPrompts(scope,page.rows.filter(row=>row.id===original.sourceId))).find(p=>p.id===original.id);
                if(!candidate)throw new Error('未找到当前正文的图片来源，请先更新已挂载的iMessage规则后重试。');
                const existing=await photos.resolve((await photos.list(scope)).filter(p=>p.sourceId===candidate.sourceId&&p.index===candidate.index&&p.generated));
                if(existing[0]?.url){
                    for(const node of host.document.querySelectorAll('.mes[mesid] .im-photo,.mes[mesid] .custom-im-photo')){const t=storyImageTarget(node);if(t?.floor===data.floor&&t.description===data.description){node.dataset.seleneView='image';paintStoryImage(node,existing[0].url);}}return;
                }
                data={...candidate,count:1,inAlbum:true,inlineStory:true};
            }
            if (data.sourceId) {
                source = await ledger.get(scope, data.sourceId);
                if (!source || !(data.inlineStory ? active(source, trail) : visibleInPhone(source, session)) || !session.valid()) {if(data.inlineStory||!clip(data.description,2000))throw new Error('这张图片对应的消息已经不在了。');source=undefined;data={...data,sourceId:undefined,inAlbum:true,keepNote:false};}
            }
            if (name === 'savePhoto') {
                let url = photoSource(data.url); let blob;
                if (data.file) {
                    blob = (await uploadImage(host, data.file, { compress: true })).blob;
                }
                if (!session.valid()) throw new Error('聊天已切换，未保存图片。');
                await photos.save(scope, { ...data, url, blob, ownerId: PLAYER, inAlbum: true }); setNotice('已保存到我的相册。'); return refresh();
            }
            if (data.automatic && (await photos.list(scope)).some(row => row.sourceId === data.sourceId && row.index === Number(data.index || 0) && row.generated)) return;
            if (generation || transport.job || images.job) throw new Error('请先等待或取消当前请求。');
            const count = data.automatic ? 1 : Number(data.count ?? 1);
            if (!Number.isInteger(count) || count < 1 || count > 4) throw new Error('每次可生成 1–4 张图片。');
            if ((await photos.list(scope)).length + count > 200) throw new Error('相册剩余空间不足，请减少张数或先移除不需要的图片。');
            if (generation || transport.job || images.job || !session.valid()) throw new Error('当前请求或聊天已变化，请重试。');
            const owner = session.people.find(person => person.id === data.ownerId) || session.people.find(person => person.id === PLAYER);
            const job = { kind: 'images', cancelled: false, cancel() { this.cancelled = true; images.cancel(); } };
            generation = job;
            const completed = [];
            const taskId = data.taskId || `${scope}:${data.sourceId || newId()}:${Number(data.index || 0)}`;
            try {
                for (let index = 0; index < count; index++) {
                    if (!session.valid() || job.cancelled || disposed) throw new Error('聊天已变化或生图已取消。');
                    running = `正在生成图片 · ${index + 1} / ${count}`; phone.activity(running);
                    const pending = images.generate({ singleFrame:true, aspect:data.aspect, imagePresetId:data.imagePresetId, taskId: `${taskId}:${index}`, description: clip(data.description, 2000), prompt: clip(data.prompt, 6000), platform: source?.thread, onPromptReady: () => { if (!job.cancelled && !disposed) { running = `正在生成图片 · ${index + 1} / ${count}`; phone.activity(running); } }, characters:pictureCharacters(data,session.people,owner.name),allowSingleReference:owner.current===true, characterProfile: clip(data.characterProfile, 4000) });
                    const result = pending.then(value => ({ value }), error => ({ error }));
                    await refresh();
                    const outcome = await result; if (outcome.error) throw outcome.error;
                    if (!session.valid() || job.cancelled || disposed) throw new Error('聊天已变化或生图已取消，未保存当前图片。');
                    completed.push(await photos.save(scope, { ...outcome.value, ownerId: owner.id, title: data.title || '生成的图片', description: data.description, aspect:data.aspect, prompt: data.prompt, generated: true, inAlbum: data.inAlbum !== false, replaceSource: data.inAlbum === false && index === 0, sourceId: source?.id, index: data.index }));
                    if (index === 0 && data.rememberPrompt && source) {
                        const part = (source.payload?.media || source.payload?.components || [])[Number(data.index || 0)];
                        if (part) await photos.savePrompt(scope, { ...data, replacePrompt:true, sourceDescription:part.text, sourcePrompt:visualPrompt(part) });
                    }
                }
                setNotice(completed.find(image => image.warning)?.warning || `已生成 ${completed.length} 张图片${data.inAlbum === false ? '，已更新当前配图，可另存相册' : '并保存到相册'}。`);
                await refresh();
                if (data.keepNote) {
                    const post = current?.rows.find(row => row.id === source?.id);
                    if (post && phone.pop?.dataset.postId === post.id && phone.pop.querySelector('.note-detail, .social-detail')) { if (post.thread === 'redbook') phone.noteDetail(current, post, Number(data.index || 0)); else phone.socialDetail(current, post); }
                } else if (!data.quick&&!data.automatic&&!data.inlineStory) phone.photoViewer(completed[0], completed);
                if(data.inlineStory)await loadSession();
                if(data.quick)return completed[0];
            } catch (error) {
                throw new Error(`${error.message}${completed.length ? ` 已完成的 ${completed.length} 张${data.inAlbum === false ? '配图已保留' : '保留在相册'}，剩余未继续请求。` : ''}`);
            } finally {
                if (generation === job) generation = null;
                running = ''; phone.activity(''); await refresh();
            }

            return;
        }
        if ((name === 'searchChat' || name === 'savedChat') && thread) {
            const history = chatHistory(session, await eventIndex.load(scope), storyPlan);
            if (!session.valid() || !phone.visible || phone.view !== 'chat' || phone.thread !== thread.id) return;
            if (name === 'savedChat') {
                phone.savedChat(history.archive(thread.id));
                return;
            }
            const query = clip(data.text, 100).toLowerCase();
            const results = await ledger.query(scope, { thread: thread.id, limit: 100, accept: row => ((visibleInPhone(row, session, true) && accepts(session, row)) || history.recovered(row)) && row.stamp > (session.prefs.hiddenBefore?.[thread.id] || 0) && `${row.text} ${row.speaker}`.toLowerCase().includes(query) });
            if (session.valid() && current?.thread?.id === thread.id) phone.chatSearchResults(data.text, results.rows);
            return;
        }
        if (name === 'muteChat' && (data.threadId || thread)) {
            const targetId = data.threadId || thread.id;
            const muted = new Set(session.prefs.muted || []);
            const enable = typeof data.enabled === 'boolean' ? data.enabled : !muted.has(targetId);
            if (enable) muted.add(targetId); else muted.delete(targetId);
            await savePrefs(session, { muted: [...muted] });
            queueCloud(session); return refresh();
        }
        if (name === 'markThreadRead' && data.threadId) {
            const unreadMarks = { ...(session.prefs.unreadMarks || {}) };
            const seen = { ...(session.prefs.seen || {}) };
            if (data.unread) {
                unreadMarks[data.threadId] = true;
            } else {
                delete unreadMarks[data.threadId];
                const target = session.threads?.find(item => item.id === data.threadId);
                seen[data.threadId] = Math.max(Date.now(), target?.latest?.stamp || 0, seen[data.threadId] || 0);
            }
            await savePrefs(session, { unreadMarks, seen });
            queueCloud(session); return refresh();
        }
        if (['clearChatDisplay', 'restoreChatDisplay'].includes(name) && thread) {
            const hiddenBefore = { ...session.prefs.hiddenBefore };
            if (name === 'restoreChatDisplay') delete hiddenBefore[thread.id];
            else {
                const newest = await ledger.query(scope, { thread: thread.id, limit: 1 });
                hiddenBefore[thread.id] = Math.max(Date.now(), newest.rows[0]?.stamp || 0);
            }
            await savePrefs(session, { hiddenBefore });
            setNotice(name === 'restoreChatDisplay' ? '已恢复聊天显示。' : '已清空手机聊天显示，可在聊天详情中恢复。');
            return refresh();
        }
        if (name === 'openSharedPost') {
            const post = await ledger.get(scope, data.id);
            if (!post || post.kind !== 'post' || !session.valid() || !visibleInPhone(post, session)) throw new Error('原动态已删除、隐藏或不在当前可见范围。');
            phone.navigate(post.thread, null, false); await refresh();
            if (post.thread === 'redbook') phone.noteDetail(current, post);
            else phone.socialPreview(post);
            return;
        }
        if (name === 'deleteSocial') {
            const row = await ledger.get(scope, data.id);
            if (!row || !['post', 'comment'].includes(row.kind) || !visibleInPhone(row, session) || !session.valid()) throw new Error('该内容已不在当前可见范围。');
            if (row.origin === 'phone' && !trail.byEvent.has(row.id)) {
                const related = row.kind === 'post' ? (await ledger.query(scope, { thread: row.thread, limit: Infinity, accept: item => item.origin === 'phone' && visibleInPhone(item, session) && !trail.byEvent.has(item.id) && (item.target === row.id || row.reference && item.target === row.reference) })).rows : [];
                await ledger.write([row, ...related].map(item => ({ ...item, deleted: true, sync: false, revision: item.revision + 1 })));
            }
            const hiddenSocial = unique([...(session.prefs.hiddenSocial || []), row.id, row.reference]);
            await savePrefs(session, { hiddenSocial }); queueCloud(session); setNotice('已从小手机移除，酒馆正文保留。'); return refresh();
        }
        if (name === 'forward') {
            const row = await ledger.get(scope, data.id);
            const target = session.threads.find(item => item.id === data.thread && item.members.includes(PLAYER));
            if (!row || !visibleInPhone(row, session) || !target || !session.valid()) throw new Error('消息或目标会话不可用');
            if (xSideStory(row)) throw new Error('X 番外仅保留在 X 应用内。');
            await insert(session, [{ kind: 'message', speakerId: PLAYER, participants: target.members, thread: target.id, text: clip(`转发 ${row.speaker} 的${PLATFORMS[row.thread] || '消息'}：${row.payload?.title || ''} ${row.text}`), payload: row.kind === 'post' ? { components: [{ type: 'link', text: row.text, fields: { postId: row.id, platform: row.thread, author: row.speaker, title: row.payload?.title || row.text.slice(0, 60), image: photoSource(row.payload?.media?.[0]?.fields?.src) } }] } : row.payload }]);
            setNotice('已转发到所选手机会话。'); return refresh();
        }
        if (name === 'cloudSave' || name === 'cloudRestore') { await cloud.sync(session, name === 'cloudRestore'); setNotice(cloud.status); return refresh(); }
        if (['deleteContact', 'restoreContact', 'deleteGroup', 'restoreGroup'].includes(name)) {
            if (!session.valid()) throw new Error('聊天已变化，请重试。');
            if (name.endsWith('Contact')) {
                const person = session.people.find(person => person.id === data.id);
                const personName = person?.name || session.prefs.deletedContacts?.[data.id];
                if (data.id === PLAYER || !personName) throw new Error('该联系人不可删除或恢复。');
                const deletedContacts = { ...session.prefs.deletedContacts };
                for (const [id, value] of Object.entries(deletedContacts)) if (value === personName) deletedContacts[id] = '';
                deletedContacts[data.id] = name === 'deleteContact' ? personName : '';
                await savePrefs(session, { deletedContacts });
            } else {
                const group = session.groups.find(group => group.id === data.id && group.members.includes(data.owner || PLAYER));
                if (data.owner && !session.people.some(person => person.id === data.owner && person.id !== PLAYER)) throw new Error('角色手机已不可用。');
                if (!group) throw new Error('该群聊不可删除或恢复。');
                await savePrefs(session, { deletedThreads: { ...session.prefs.deletedThreads, [group.id]: name === 'deleteGroup' } });
            }
            dataRevision++; generation?.cancel(); transport.cancel();
            phone.closeDialog();
            if (data.owner) { Object.assign(phone.characterPhone, { scope, owner: data.owner, app: 'messages', thread: '', draft: '', sender: '' }); phone.navigate('characterPhone', null, false); }
            else phone.navigate(name.endsWith('Contact') ? 'contacts' : 'messages', null, false);
            queueCloud(); setNotice(name.startsWith('delete') ? '已从小手机移除，还没进正文的消息不再同步。可在通讯录的「已删除」恢复。' : '已恢复会话与历史记录。');
            return refresh();
        }
        if (name === 'arm') { sync.arm(scope); setNotice('已安排，下次在酒馆发消息时一起带上。'); }
        else if (name === 'addContact') {
            const contact = clip(data.name, 60);
            if (!contact || session.people.some(person => person.name === contact)) throw new Error('联系人姓名为空或已存在');
            await ledger.saveMeta(`${scope}:contacts`, [...session.manual, { id: `local:${newId()}`, name: contact, notes: clip(data.notes) }]);
        } else if (name === 'setSocialNickname' || name === 'setContactRemark') {
            const person = session.people.find(person => person.id === data.person);
            const nickname = clip(data.nickname, 80);
            if (!person || !nickname || /[=＝\r\n<>]/.test(nickname)) throw new Error('请填写有效网名，不含等号、换行或尖括号');
            const aliases = socialAliases(settings);
            aliases.delete(nickname); aliases.set(nickname, person.name);
            const key = name === 'setContactRemark' ? 'contactRemarks' : 'socialNames';
            const socialNames = name === 'setContactRemark' ? { ...settings.socialNames, [person.id]: socialNickname(person, settings), [person.name]: socialNickname(person, settings) } : settings.socialNames;
            return saveSettings({ socialNames, [key]: { ...settings[key], [person.id]: nickname, [person.name]: nickname }, socialAliases: [...aliases].map(([name, target]) => `${name}=${target}`).join('\n') }, name === 'setContactRemark' ? '联系人备注已保存。' : '社交网名已保存。');
        } else if (name === 'addGroup') {
            const members = unique([PLAYER, ...(Array.isArray(data.members) ? data.members : []).filter(id => session.people.some(person => person.id === id))]);
            if (members.length < 3) throw new Error('请至少选择两位联系人');
            const id = `group:${newId()}`;
            const names = session.people.filter(person => person.id !== PLAYER && members.includes(person.id)).map(person => person.name);
            await ledger.saveMeta(`${scope}:groups`, [...session.manualGroups, { id, name: '群聊', members, createdNotice: `你邀请${names.join('、')}加入了群聊` }]);
            phone.navigate('chat', id, false);
        } else if (['renameGroup', 'addGroupMembers'].includes(name)) {
            const group = session.groups.find(item => item.id === data.id && item.members.includes(data.owner || PLAYER));
            if (data.owner && !session.people.some(person => person.id === data.owner && person.id !== PLAYER)) throw new Error('角色手机已不可用。');
            if (!group) throw new Error('群聊不存在或已变化');
            let updated;
            if (name === 'renameGroup') {
                const groupName = clip(data.name, 60);
                if (!groupName) throw new Error('请输入群聊名称');
                updated = { ...group, name: groupName };
            } else {
                const added = (Array.isArray(data.members) ? data.members : []).filter(id => session.people.some(person => person.id === id));
                updated = { ...group, members: unique([...group.members, ...added]) };
            }
            await ledger.saveMeta(`${scope}:groups`, [...session.manualGroups.filter(item => item.id !== group.id), updated]);
        } else if (name === 'pin' && (data.threadId || thread)) {
            const targetId = data.threadId || thread.id;
            const pins = new Set(session.prefs.pins || []);
            if (pins.has(targetId)) pins.delete(targetId); else pins.add(targetId);
            await savePrefs(session, { pins: [...pins] });
        } else if (name === 'inspectOutbox') {
            const events = await pendingSyncEvents(ledger, scope, trail, 45, false);
            const cleanedLife = cleanLife(session.prefs?.life);
            const activeExtra = enabledExtra(session.prefs?.extra, settings);
            const lifeNotes = settings.lifeSync !== false ? pendingLifeNotes(cleanedLife, trail, activeExtra) : [];
            const automatic = settings.sync === 'auto' || settings.sync === 'manual' && sync.armed.has(scope);
            const reveals = events.filter(row => row.kind === 'phoneReveal');
            const pending = automatic ? [...reveals, ...events.filter(row => row.kind !== 'phoneReveal').slice(0, 35)] : reveals;
            const { handoff, short: serializedLife } = syncBlocks(pending, settings, scope, trail, session.prefs);
            const previewLines = [handoff.block, serializedLife.block].filter(Boolean).join('\n\n');
            return {
                syncMode: settings.sync,
                lifeSync: settings.lifeSync !== false,
                armed: sync.armed.has(scope),
                syncChars: settings.syncChars || 5200,
                totalChars: previewLines.length,
                lifeChars: serializedLife.block.length,
                lifeIncludedCount: serializedLife.ids.length,
                previewText: previewLines,
                chats: events.filter(row => ['message', 'call'].includes(row.kind)),
                social: events.filter(row => !['message', 'call', 'phoneReveal'].includes(row.kind)),
                reveals,
                lifeNotes,
            };
        } else if (name === 'setCharLock') {
            const actor = session.people.find(person => person.id === data.actor && person.id !== PLAYER);
            if (!actor) throw new Error('请选择有效的角色。');
            const locks = { ...(session.prefs?.charLocks || {}) };
            if (data.enabled === false) {
                if (locks[actor.id]) locks[actor.id] = { ...locks[actor.id], enabled: false };
                else delete locks[actor.id];
            } else {
                const pin = String(data.pin || '').trim();
                if (!/^\d{4}$/.test(pin)) throw new Error('请输入 4 位数字密码。');
                locks[actor.id] = {
                    enabled: data.enabled !== false,
                    pin,
                    clue1: clip(data.clue1, 120),
                    clue2: clip(data.clue2, 120),
                };
            }
            await savePrefs(session, { charLocks: locks });
            queueCloud(session);
            setNotice(data.enabled === false ? '已关闭密码锁。' : `已设置 ${actor.name} 的手机密码锁。`);
            return refresh();
        } else if (name === 'generateCharLock') {
            if (generation || transport.job || images.job) throw new Error('请先等待或取消当前请求。');
            const actor = session.people.find(person => person.id === data.actor && person.id !== PLAYER);
            if (!actor) throw new Error('请选择有效的角色。');
            const job = { kind: 'char-lock', cancelled: false, cancel() { this.cancelled = true; transport.cancel(); } };
            generation = job;
            running = `正在为 ${actor.name} 设定密码谜题…`; phone.activity(running);
            try {
                const persona = actor.notes || session.context.characters?.[actor.index]?.data?.description || '';
                const recent = session.chat.slice(-4).map(row => `${row.name}：${clip(row.mes, 280)}`).join('\n');
                const connection = generationConnection(settings, credentials);
                const messages = [
                    { role: 'system', content: '你为角色扮演小手机生成一道有趣的4位数字锁屏密码谜题。仅输出JSON对象：{"pin":"4位数字","clue1":"隐晦但公平的生活/设定线索","clue2":"更直接指向这4位数字的提示"}。不要输出任何额外文字或Markdown。' },
                    { role: 'user', content: JSON.stringify({ 角色: actor.name, 设定摘要: clip(persona, 800), 近期剧情: clip(recent, 800), 剧情时间: session.rpTime || '' }) },
                ];
                const raw = await transport.execute(connection.settings, session.context, messages, { token: connection.token });
                if (!session.valid() || job.cancelled) throw new Error('聊天已变化或请求已取消。');
                const parsed = replyJson(raw);
                const pin = String(parsed?.pin || '').trim();
                if (!/^\d{4}$/.test(pin)) throw new Error('模型未返回有效的 4 位数字密码。');
                const locks = { ...(session.prefs?.charLocks || {}) };
                locks[actor.id] = { enabled: true, pin, clue1: clip(parsed.clue1, 120) || '回想一下TA最在意的一组数字', clue2: clip(parsed.clue2, 120) || `提示：前两位是 ${pin.slice(0, 2)}` };
                await savePrefs(session, { charLocks: locks });
                phone.characterPhone?.unlocked?.delete?.(`${scope}:${actor.id}`);
                queueCloud(session);
                setNotice(`已为 ${actor.name} 的手机生成密码锁，快来破译吧！`);
                await refresh();
                return true;
            } finally { if (generation === job) generation = null; running = ''; if (!disposed) phone.activity(''); }
        } else if (name === 'setPatSuffix') {
            const person = session.people.find(item => item.id === data.person);
            if (!person) throw new Error('请选择有效人物。');
            const clean = clip(data.suffix, 30).replace(/[\r\n<>]/g, '').trim();
            const next = { ...(settings.patSuffixes || {}) };
            delete next[person.id];
            if (person.id !== PLAYER) delete next[person.name];
            if (clean) {
                next[person.id] = clean;
                if (person.id !== PLAYER) next[person.name] = clean;
            }
            return saveSettings({ patSuffixes: next }, clean ? '拍一拍后缀已保存。' : '已恢复默认拍一拍（无后缀）。');
        } else if (name === 'patChat' && thread) {
            if (!session.valid()) throw new Error('聊天已变化，未发送拍一拍。');
            const target = session.people.find(person => person.id === data.targetId) || { id: data.targetId, name: clip(data.targetName, 40) || '对方' };
            const targetName = target.id === PLAYER ? '' : (contactName(target, settings) || target.name || '对方');
            const rawSuffix = settings.patSuffixes?.[target.id] || (target.name ? settings.patSuffixes?.[target.name] : '') || '';
            const suffix = typeof rawSuffix === 'string' ? clip(rawSuffix, 30) : '';
            const text = target.id === PLAYER ? `你拍了拍自己${suffix}` : `你拍了拍“${targetName}”${suffix}`;
            await insert(session, [{ kind: 'message', speakerId: PLAYER, participants: thread.members, audience: thread.members, thread: thread.id, text, payload: { components: [{ type: 'sys', text }] } }]);
            return refresh();
        } else if (name === 'reactMessage') {
            if (!session.valid() || !data.id) throw new Error('聊天已变化，未保存表情回应。');
            const allowed = new Set(['❤️', '😂', '🥰', '👍', '❓', '😭']);
            if (data.emoji && !allowed.has(data.emoji)) throw new Error('不支持的表情回应。');
            const reactions = { ...(session.prefs?.reactions || {}) };
            if (!data.emoji || (data.toggle !== false && reactions[data.id] === data.emoji)) delete reactions[data.id];
            else reactions[data.id] = data.emoji;
            const keys = Object.keys(reactions);
            if (keys.length > 500) for (const key of keys.slice(0, keys.length - 500)) delete reactions[key];
            await savePrefs(session, { reactions });
            queueCloud(session);
            return refresh();
        } else if (name === 'recallMessage') {
            const row = await ledger.get(scope, data.id);
            if (!row || !session.valid() || !active(row, trail) || !row.audience.includes(PLAYER)) throw new Error('这条记录不在当前剧情里');
            if (trail.byEvent.has(row.id) || row.origin !== 'phone' || row.kind !== 'message') throw new Error('只能撤回还没进正文的手机消息');
            const own = row.speakerId === PLAYER;
            const actorPerson = !own ? session.people.find(item => item.id === row.speakerId) : null;
            const actorLabel = !own ? (contactName(actorPerson, settings) || row.speaker || '对方') : '';
            const recallText = own ? '你撤回了一条消息' : `“${actorLabel}”撤回了一条消息`;
            const original = clip(row.payload?.caption || row.text, 2000);
            await ledger.write([{
                ...row,
                text: recallText,
                quote: '',
                memory: '',
                suggestedMemory: '',
                ...(own ? { sync: false } : {}),
                payload: { components: [{ type: 'sys', text: recallText, fields: { kind: 'recall', by: own ? 'player' : 'actor', source: own ? '' : actorLabel, original } }] },
                revision: row.revision + 1,
            }]);
            queueCloud(session);
            setNotice(own ? '已撤回消息，可点击“重新编辑”。' : `“${actorLabel}”撤回了一条消息。`);
            return refresh();
        } else if (name === 'settleMoney') {
            if (!['已领取', '已收款', '已退还'].includes(data.nextState)) throw new Error('不支持的款项状态。');
            const row = await ledger.get(scope, data.id);
            if (!row || !session.valid() || !active(row, trail) || !row.audience.includes(PLAYER)) throw new Error('这条款项记录不在当前剧情里');
            const idx = Number.isInteger(data.index) ? data.index : 0;
            const part = row.payload?.components?.[idx];
            if (!part || !['red', 'pay'].includes(part.type)) throw new Error('未找到对应的红包或转账。');
            const walletStates = { ...(session.prefs?.walletStates || {}), [`${row.id}:${idx}`]: data.nextState };
            await savePrefs(session, { walletStates });
            if (row.origin === 'phone' && !trail.byEvent.has(row.id)) {
                const nextPayload = structuredClone(row.payload);
                nextPayload.components[idx].fields = { ...part.fields, state: data.nextState };
                await ledger.write([{ ...row, payload: nextPayload, revision: row.revision + 1 }]);
            }
            if (row.speakerId !== PLAYER) {
                const senderPerson = session.people.find(item => item.id === row.speakerId);
                const senderName = contactName(senderPerson, settings) || row.speaker || '对方';
                const receipt = part.type === 'red'
                    ? `你领取了“${senderName}”的红包`
                    : data.nextState === '已退还'
                        ? `你已退还“${senderName}”的转账`
                        : `你已收款${part.fields?.amount ? ` ¥${part.fields.amount}` : ''}`;
                await insert(session, [{ kind: 'message', speakerId: PLAYER, participants: row.participants, audience: row.audience, thread: row.thread, text: receipt, payload: { components: [{ type: 'sys', text: receipt }] } }]);
            }
            queueCloud(session);
            return refresh();
        } else if (name === 'setCharTheme') {
            const actorId = String(data.actor || '').trim();
            const theme = ['auto', 'noir', 'warm', 'vivid', 'cyber', 'ink', 'sunset'].includes(data.theme) ? data.theme : 'auto';
            if (!actorId) throw new Error('请选择角色。');
            const prefs = await ledger.readMeta(`${scope}:prefs`) || {};
            const charThemes = { ...(prefs.charThemes || {}) };
            if (theme === 'auto') delete charThemes[actorId];
            else charThemes[actorId] = theme;
            await savePrefs(session, { charThemes });
            setNotice('已更新角色手机桌面风格');
            return refresh();
        } else if (name === 'browserDelete') {
            const targetId = String(data.id || '').trim();
            const prefs = await ledger.readMeta(`${scope}:prefs`) || {};
            const browserPages = (Array.isArray(prefs.browserPages) ? prefs.browserPages : []).filter(item => item.id !== targetId);
            await savePrefs(session, { browserPages });
            return refresh();
        } else if (name === 'browserStageStory') {
            const pages = visibleBrowserPages(session.prefs?.browserPages, trail);
            const page = pages.find(item => (data.id && item.id === data.id) || (data.query && item.query === data.query));
            if (!page) throw new Error('未找到该搜索页面。');
            const items = [];
            if (page.encyclopedia?.summary) {
                items.push({
                    title: clip(page.encyclopedia.title || page.query, 80),
                    site: '公开百科',
                    summary: clip(page.encyclopedia.summary, 240),
                    time: page.rpTime || '',
                });
            }
            if (page.forum?.title || page.forum?.body) {
                items.push({
                    title: clip(page.forum.title || page.query, 80),
                    site: clip(page.forum.board || '讨论帖', 40),
                    summary: clip(page.forum.body || page.forum.replies?.[0]?.text || '', 240),
                    time: page.rpTime || '',
                });
            }
            for (const entry of (page.results || []).slice(0, Math.max(0, 4 - items.length))) {
                items.push({
                    title: clip(entry.title, 80),
                    site: clip(entry.site || '公开资讯', 40),
                    summary: clip(entry.snippet || entry.content || '', 240),
                    time: entry.time || page.rpTime || '',
                });
            }
            await insert(session, [{
                kind: 'phoneReveal',
                speakerId: PLAYER,
                participants: [PLAYER],
                audience: [PLAYER],
                thread: 'browser',
                text: `浏览器搜索「${page.query}」（供本轮剧情查阅）`,
                payload: { phoneDisclosure: { ownerId: PLAYER, ownerName: session.context?.name1 || '玩家', section: 'history', items } },
                extra: { id: `reveal:browser:${digest(JSON.stringify([page.id, before(trail)]))}`, sync: true },
            }]);
            setNotice('已加入待入正文，下次在酒馆发消息时一起带上');
            queueCloud(session);
            return refresh();
        } else if (name === 'browserSearch') {
            const query = cleanBrowserQuery(data.query);
            if (!query) throw new Error('请输入要搜索的关键词。');
            const conn = resolveTaskConnection(settings, credentials, { task: 'browserSearch' });
            const publicRoster = session.people.filter(p => p.id !== PLAYER).slice(0, 8).map(p => `${p.name}${p.source ? `（${p.source}）` : ''}`).join('、');
            const storyExcerpt = (session.chat || []).slice(-4).map(m => `${m.name}: ${clip(m.mes, 320)}`).join('\n');
            const messages = [
                { role: 'system', content: BROWSER_PROTOCOL },
                { role: 'user', content: `搜索关键词：「${query}」\n当前 RP 时间：${session.rpTime || '未知'}\n已知地点/天气：${[session.weather?.location, session.weather?.condition].filter(Boolean).join(' ') || '未知'}\n公开人物参考：${publicRoster || '无'}\n近期剧情（仅用于提取公开设定与传闻，严禁泄露私聊或内心秘密）：\n${storyExcerpt || '无'}` },
            ];
            const job = { kind: 'browser', cancelled: false, cancel() { this.cancelled = true; transport.cancel(); } };
            generation = job;
            try {
                running = `正在搜索「${query}」…`; phone.activity(running);
                const raw = await transport.execute(conn.settings, session.context, messages, { token: conn.token });
                if (!session.valid() || job.cancelled) throw new Error('聊天已变化或请求已取消。');
                const page = { ...parseBrowserResult(raw, query, session.rpTime || ''), anchor: before(trail) };
                const prefs = await ledger.readMeta(`${scope}:prefs`) || {};
                const prev = Array.isArray(prefs.browserPages) ? prefs.browserPages : [];
                const browserPages = [page, ...prev.filter(item => item.query !== query || (item.anchor && trail.hashes[item.anchor.length] !== item.anchor.key))].slice(0, 25);
                await savePrefs(session, { browserPages });
                await refresh();
                return page;
            } finally {
                if (generation === job) generation = null;
                running = ''; phone.activity('');
            }
        } else if (name === 'orderTakeout') {
            const actor = session.people.find(item => item.id === data.actor && item.id !== PLAYER);
            if (!actor) throw new Error('请选择有效的投喂对象。');
            const title = clip(data.title, 80);
            if (!title) throw new Error('请先选择投喂商品。');
            const noteText = clip(data.note, 120);
            const detail = [Array.isArray(data.items) && data.items.length > 1 ? data.items.join('、') : '', `给 ${actor.name}`, noteText ? `备注：${noteText}` : ''].filter(Boolean).join(' · ');
            const targetThread = { id: threadKey([PLAYER, actor.id]), members: [PLAYER, actor.id], name: contactName(actor, settings) || actor.name };
            const prefs = await ledger.readMeta(`${scope}:prefs`) || {};
            const orderId = newId();
            const nextLife = mutateLife(prefs.life, {
                kind: 'orders',
                operation: 'add',
                item: { category: 'takeout', title, detail, status: '制作中', amount: data.amount || '' },
            }, { id: orderId, stamp: Date.now(), rpTime: session.rpTime || '', trail });
            await savePrefs(session, { life: nextLife });
            const sysText = `你给“${actor.name}”点了外卖：${title}${noteText ? `（备注：${noteText}）` : ''}`;
            await insert(session, [{ kind: 'message', speakerId: PLAYER, participants: targetThread.members, audience: targetThread.members, thread: targetThread.id, text: sysText, payload: { components: [{ type: 'sys', text: sysText }] } }]);
            setNotice(`已下单给 ${actor.name}，灵动岛正在跟踪配送`);
            const updateOrderStatus = async (targetOrderId, nextStatus, triggerReply = false) => {
                const fresh = getState();
                if (disposed || !fresh || fresh.scope !== scope || lineage(fresh.chat).tail !== trail.tail) return;
                const latestPrefs = await ledger.readMeta(`${scope}:prefs`) || {};
                const targetOrder = latestPrefs.life?.orders?.[targetOrderId];
                if (!targetOrder || targetOrder.deleted || ['已送达', '已取消'].includes(targetOrder.status)) return;
                const updatedLife = mutateLife(latestPrefs.life, {
                    kind: 'orders',
                    operation: 'edit',
                    id: targetOrderId,
                    item: { category: targetOrder.category, title: targetOrder.title, detail: targetOrder.detail, status: nextStatus, amount: targetOrder.amount == null ? '' : (targetOrder.amount / 100).toFixed(2), targetDate: targetOrder.targetDate || '' },
                }, { trail });
                await savePrefs(fresh, { life: updatedLife });
                if (triggerReply) {
                    const arriveText = `外卖「${title}」已送达 ${actor.name} 手上`;
                    await insert(fresh, [{ kind: 'message', speakerId: PLAYER, participants: targetThread.members, audience: targetThread.members, thread: targetThread.id, text: arriveText, payload: { components: [{ type: 'sys', text: arriveText }] } }]);
                    await refresh();
                    if (!generation && !transport.job) {
                        const liveSession = await loadSession();
                        if (liveSession?.valid()) {
                            generate({
                                session: liveSession,
                                thread: targetThread,
                                actor,
                                mode: 'initiative',
                                hint: `玩家刚刚给你点的外卖「${title}」已经送达${noteText ? `，外卖小票上还写着备注：「${noteText}」` : ''}。请按你的人设与当前关系自然地发微信消息回应（惊喜、傲娇、感谢、吐槽或关心都可以），口语短句，不要替玩家发言。`,
                            }).catch(fail);
                        }
                    }
                    return;
                }
                await refresh();
            };
            const old = deliveryTimers.get(orderId);
            if (old) host.clearTimeout(old);
            const t1 = host.setTimeout(() => {
                deliveryTimers.delete(orderId);
                updateOrderStatus(orderId, '配送中', false).catch(() => {});
                const t2 = host.setTimeout(() => {
                    deliveryTimers.delete(orderId);
                    updateOrderStatus(orderId, '已送达', true).catch(() => {});
                }, 9000);
                deliveryTimers.set(orderId, t2);
            }, 7000);
            deliveryTimers.set(orderId, t1);
            await refresh();
            return nextLife.orders[orderId];
        } else if (name === 'deliverTakeoutNow') {
            const orderId = String(data.id || '').trim();
            const timerId = deliveryTimers.get(orderId);
            if (timerId != null) { host.clearTimeout(timerId); deliveryTimers.delete(orderId); }
            const prefs = await ledger.readMeta(`${scope}:prefs`) || {};
            const targetOrder = prefs.life?.orders?.[orderId];
            if (!targetOrder || targetOrder.deleted) throw new Error('未找到该外卖订单。');
            const nextLife = mutateLife(prefs.life, {
                kind: 'orders',
                operation: 'edit',
                id: orderId,
                item: { category: targetOrder.category, title: targetOrder.title, detail: targetOrder.detail, status: '已送达', amount: targetOrder.amount == null ? '' : (targetOrder.amount / 100).toFixed(2), targetDate: targetOrder.targetDate || '' },
            }, { trail });
            await savePrefs(session, { life: nextLife });
            const matchedActor = session.people.find(p => p.id !== PLAYER && targetOrder.detail?.includes(`给 ${p.name}`)) || session.people.find(p => p.id !== PLAYER && p.current) || session.people.find(p => p.id !== PLAYER);
            if (matchedActor) {
                const targetThread = { id: threadKey([PLAYER, matchedActor.id]), members: [PLAYER, matchedActor.id], name: contactName(matchedActor, settings) || matchedActor.name };
                const arriveText = `外卖「${targetOrder.title}」已送达 ${matchedActor.name} 手上`;
                await insert(session, [{ kind: 'message', speakerId: PLAYER, participants: targetThread.members, audience: targetThread.members, thread: targetThread.id, text: arriveText, payload: { components: [{ type: 'sys', text: arriveText }] } }]);
                await refresh();
                if (!generation && !transport.job) {
                    const liveSession = await loadSession();
                    if (liveSession?.valid()) {
                        generate({
                            session: liveSession,
                            thread: targetThread,
                            actor: matchedActor,
                            mode: 'initiative',
                            hint: `玩家刚刚给你点的外卖「${targetOrder.title}」已送达${targetOrder.detail ? `（${targetOrder.detail}）` : ''}。请按你的人设与关系发微信回应，不要替玩家发言。`,
                        }).catch(fail);
                    }
                }
                return;
            }
            setNotice('已标记送达');
            return refresh();
        } else if (name === 'surpriseTakeout') {
            const actor = session.people.find(item => item.id !== PLAYER && item.current) || session.people.find(item => item.id !== PLAYER);
            if (!actor) throw new Error('当前聊天还没有角色可以投喂你。');
            const conn = generationConnection(settings, credentials);
            const messages = [
                { role: 'system', content: '你扮演角色悄悄给玩家点了一单外卖投喂。严格只输出 JSON：{"item":"商品名（如：热可可 + 烤红薯）","price":"金额数字字符串如28.00","note":"留在外卖小票上的一句简短嘴硬/温柔备注","message":"角色在微信发给玩家的一句自然提醒"}。' },
                { role: 'user', content: `角色：${actor.name}\n当前时间：${session.rpTime || '未知'}\n天气：${[session.weather?.location, session.weather?.condition].filter(Boolean).join(' ') || '未知'}\n近期剧情：\n${(session.chat || []).slice(-3).map(m => `${m.name}: ${clip(m.mes, 280)}`).join('\n')}` },
            ];
            const job = { kind: 'takeout', cancelled: false, cancel() { this.cancelled = true; transport.cancel(); } };
            generation = job;
            try {
                running = `正在看 ${actor.name} 有没有悄悄点外卖…`; phone.activity(running);
                const raw = await transport.execute(conn.settings, session.context, messages, { token: conn.token });
                if (!session.valid() || job.cancelled) throw new Error('聊天已变化或已取消。');
                const parsed = replyJson(raw);
                const title = clip(parsed?.item || '热饮投喂', 80);
                const note = clip(parsed?.note || '', 120);
                const msg = clip(parsed?.message || `给你点了${title}，记得拿。`, 300);
                const prefs = await ledger.readMeta(`${scope}:prefs`) || {};
                const orderId = newId();
                const nextLife = mutateLife(prefs.life, {
                    kind: 'orders',
                    operation: 'add',
                    item: { category: 'takeout', title, detail: `${actor.name} 投喂 · 备注：${note || '趁热吃'}`, status: '配送中', amount: String(parsed?.price || '') },
                }, { id: orderId, stamp: Date.now(), rpTime: session.rpTime || '', trail });
                await savePrefs(session, { life: nextLife });
                const targetThread = { id: threadKey([PLAYER, actor.id]), members: [PLAYER, actor.id], name: contactName(actor, settings) || actor.name };
                await insert(session, [{ kind: 'message', speakerId: actor.id, participants: targetThread.members, audience: targetThread.members, thread: targetThread.id, text: msg }]);
                const t = host.setTimeout(async () => {
                    deliveryTimers.delete(orderId);
                    const fresh = getState();
                    if (disposed || !fresh || fresh.scope !== scope || lineage(fresh.chat).tail !== trail.tail) return;
                    const lp = await ledger.readMeta(`${scope}:prefs`) || {};
                    const ord = lp.life?.orders?.[orderId];
                    if (!ord || ord.deleted || ord.status === '已送达') return;
                    const updatedLife = mutateLife(lp.life, {
                        kind: 'orders',
                        operation: 'edit',
                        id: orderId,
                        item: { category: ord.category, title: ord.title, detail: ord.detail, status: '已送达', amount: ord.amount == null ? '' : (ord.amount / 100).toFixed(2), targetDate: ord.targetDate || '' },
                    }, { trail });
                    await savePrefs(fresh, { life: updatedLife });
                    refresh().catch(() => {});
                }, 10000);
                deliveryTimers.set(orderId, t);
                setNotice(`${actor.name} 偷偷给你点了「${title}」！`);
                await refresh();
                return nextLife.orders[orderId];
            } finally {
                if (generation === job) generation = null;
                running = ''; phone.activity('');
            }
        } else if (name === 'peekCaught') {
            const actor = session.people.find(item => item.id === data.actor && item.id !== PLAYER);
            if (!actor) throw new Error('请选择有效角色。');
            const targetThread = { id: threadKey([PLAYER, actor.id]), members: [PLAYER, actor.id], name: contactName(actor, settings) || actor.name };
            const sysText = clip(data.traceText || `你翻看“${actor.name}”的手机时不小心留下了痕迹`, 160);
            await insert(session, [{ kind: 'message', speakerId: PLAYER, participants: targetThread.members, audience: targetThread.members, thread: targetThread.id, text: sysText, payload: { components: [{ type: 'sys', text: sysText }] } }]);
            phone.navigate('chat', targetThread.id, false);
            await refresh();
            const snippet = clip(data.snippet, 120);
            return generate({
                session,
                thread: targetThread,
                actor,
                mode: 'initiative',
                hint: `玩家刚刚看了你的手机（页面：「${clip(data.sectionTitle, 40) || '私密记录'}」${snippet ? `，涉及内容：「${snippet}」` : ''}），留下了亮屏或误触痕迹被你发觉。请按你的人设与当前关系立即发微信消息反应（如质问“你刚才动我手机了？”、心虚、慌张、害羞或追问看到了多少），自然口语，不要替玩家发言。`,
            });
        } else if (name === 'quickReply') {
            if (data.scope !== scope) throw new Error('聊天已变化，未发送回复。');
            const cleanText = clip(data.text, 2000);
            if (!cleanText) throw new Error('请先输入回复内容');
            const targetId = String(data.thread || '').trim();
            if (!targetId) throw new Error('未找到目标会话');
            let targetThread = session.threads.find(item => item.id === targetId);
            if (!targetThread) {
                const index = await eventIndex.load(scope);
                const rows = [...(index.threads.get(targetId)?.values() || [])].filter(row => active(row, trail) && accepts(session, row));
                targetThread = resolveThreads(session, rows).find(item => item.id === targetId);
            }
            if (!targetThread || !targetThread.members.includes(PLAYER)) throw new Error('未找到可回复的会话');
            await insert(session, [{ kind: 'message', speakerId: PLAYER, participants: targetThread.members, thread: targetThread.id, text: cleanText }]);
            setNotice('已快捷回复');
            return refresh();
        } else if (['send', 'reply', 'initiative', 'preview', 'call'].includes(name) && (thread || (name === 'send' && (data.thread || data.actor)))) {
            let targetThread = name === 'send' && data.thread ? session.threads?.find(item => item.id === data.thread) : null;
            if (!targetThread && name === 'send' && data.actor) {
                const peer = session.people.find(item => item.id === data.actor && item.id !== PLAYER);
                if (peer) targetThread = { id: threadKey([PLAYER, peer.id]), members: [PLAYER, peer.id] };
            }
            targetThread ||= thread;
            if (!targetThread || !targetThread.members.includes(PLAYER)) throw new Error('玩家不是该会话的参与者');
            const actor = chosen(session, targetThread, data.actor, data.text);
            if (name === 'send' || name === 'call') {
                if (!clip(data.text)) throw new Error(name === 'call' ? '请说明实际发生的通话内容' : '请先输入一条消息');
                const id = newId(); const payload = data.payload ? structuredClone(data.payload) : undefined;
                const attachments = await photos.prepareAttachments(scope, id, payload?.components);
                await insert(session, [{ kind: name === 'send' ? 'message' : 'call', speakerId: PLAYER, participants: targetThread.members, thread: targetThread.id, text: data.text, quote: data.quote, payload, extra: { id } }], [], attachments);
                phone.clearDraft();
                return refresh();
            }
            return generate({ session, thread: targetThread, actor, mode: name === 'initiative' ? 'initiative' : 'reply', preview: name === 'preview', recall: data.recall });
        } else if (['edit', 'delete', 'remember', 'retry', 'toggleSync'].includes(name)) {
            const row = await ledger.get(scope, data.id);
            if (!row || !session.valid() || !active(row, trail) || !row.audience.includes(PLAYER)) throw new Error('这条记录不在当前剧情里');
            if (xSideStory(row) && name === 'remember') throw new Error('X 番外仅保留在 X 应用内。');
            if (name === 'toggleSync' && row.kind === 'post') {
                const prefs = await ledger.readMeta(`${scope}:prefs`) || {};
                const enabled = typeof data.enabled === 'boolean' ? data.enabled : !postSyncEnabled(row, settings, prefs);
                const postSync = { ...prefs.postSync, [row.id]: enabled, ...(row.reference ? { [row.reference]: enabled } : {}) };
                await savePrefs(session, { postSync });
                const related = await ledger.query(scope, { thread: row.thread, limit: Infinity, accept: item => active(item, trail) && (row.thread === 'x' || item.origin === 'phone' && !trail.byEvent.has(item.id)) && (item.target === row.id || row.reference && item.target === row.reference || row.thread !== 'x' && item.kind === 'follow' && item.speakerId === PLAYER && item.participants.includes(row.speakerId)) });
                const toggle = item => ({ ...item, sync: enabled && item.kind !== 'collect' && item.origin === 'phone' && !trail.byEvent.has(item.id),
                    ...(row.thread === 'x' ? {payload:{...item.payload, sideStory: !enabled}} : {}), revision: item.revision + 1 });
                const records = related.rows.map(toggle);
                if (row.thread === 'x' || row.origin === 'phone' && !trail.byEvent.has(row.id)) records.push(toggle(row));
                await ledger.write(records);
                queueCloud(session); setNotice(enabled ? '已开启：这条动态和新互动会带进正文。收藏仍只有你自己能看到。' : '已关闭：这条动态和评论不再带进正文。已经写进去的不会消失。'); return refresh();
            }
            if (name !== 'remember' && (trail.byEvent.has(row.id) || row.origin !== 'phone')) throw new Error('这条已经在正文里了，请到酒馆对应的楼层修改');
            if (name === 'retry') {
                if (!thread || row.speakerId === PLAYER || row.kind !== 'message' || row.id !== session.rows[0]?.id) throw new Error('只能重新生成当前最后一组角色回复');
                return generate({ session, thread, actor: session.people.find(person => person.id === row.speakerId), replace: row });
            }
            const edit = name === 'edit' ? { text: clip(data.text), memory: '', suggestedMemory: '', editHistory: [...(row.editHistory || []), { revision: row.revision, text: row.text }] }
                : name === 'delete' ? { deleted: true } : name === 'toggleSync' ? { sync: row.sync === false } : { memory: clip(data.text, 300) };
            if (name === 'edit' && !edit.text) throw new Error('内容不能为空');
            await ledger.write([{ ...row, ...edit, revision: row.revision + 1 }]);
        } else if (name === 'post') {
            const audience = unique([PLAYER, ...(data.public ? session.people.map(person => person.id) : data.members)]);
            await insert(session, [{ kind: 'post', speakerId: PLAYER, participants: [PLAYER], audience, thread: platformId(data.platform), text: data.text, payload: { ...data.payload, visibility: data.visibility || (data.public ? 'all' : 'selected'), ...(data.platform === 'x' ? {sideStory: !data.inject} : {}) }, extra: { sync: data.inject === true } }]);
        } else if (name === 'postActor') {
            const actor = session.people.find(person => person.id === data.actor);
            if (!actor || actor.id === PLAYER) throw new Error('请选择一位角色发布动态；AI 不代替玩家发帖。');
            const audience = unique([PLAYER, actor?.id, ...(data.public ? session.people.map(person => person.id) : data.members)]);
            return generate({ session, actor, thread: { id: platformId(data.platform), members: audience, visibility: data.visibility, hot:data.hot }, mode: 'post', inject: data.inject, hint: (data.hot?'按热门公开帖生成，每一帖分别写18至25条不同评论，不少于15条，模拟高赞。':'') + clip(data.text, 2000), count: Number(data.count || (platformId(data.platform) === 'x' ? 7 : 1)) });
        } else if (['like', 'comment', 'collect', 'repost', 'follow'].includes(name)) {
            const post = await ledger.get(scope, data.id);
            if (!post || post.kind !== 'post' || !session.valid() || !visibleInPhone(post, session)) throw new Error('该动态已不在当前可见范围');
            const localOnly = !active(post, trail);
            const inject = postSyncEnabled(post, settings, session.prefs);
            const sideStory = xSideStory(post) ? { sideStory: true } : null;
            if (['like', 'collect', 'follow'].includes(name)) {
                const latest = (await ledger.query(scope, { thread: post.thread, limit: 1, accept: row => row.kind === name && row.speakerId === PLAYER && visibleInPhone(row, session) && (name === 'follow' ? row.participants.includes(post.speakerId) : row.target === post.id || post.reference && row.target === post.reference) })).rows[0];
                if (latest?.origin === 'phone' && !trail.byEvent.has(latest.id)) {
                    await ledger.write([{ ...latest, deleted: true, sync: false, revision: latest.revision + 1 }]);
                    queueCloud(session); return refresh();
                }
                const enabled = !latest || latest.payload?.reactionActive === false;
                const text = enabled ? ({ like: '赞了这条动态', collect: '收藏了这条内容', follow: '关注了作者' })[name] : ({ like: '取消了对这条动态的赞', collect: '取消收藏了这条内容', follow: '取消关注了作者' })[name];
                await insert(session, [{ kind: name, localOnly, speakerId: PLAYER, participants: [PLAYER, post.speakerId], audience: name === 'collect' ? [PLAYER] : post.audience, thread: post.thread, text, target: post.id, quote: post.text, payload: { reactionActive: enabled, ...sideStory, ...(name === 'collect' ? {} : {visibility:post.payload?.visibility}) }, extra: { sync: inject } }]);
            } else {
                const text = name === 'repost' ? '转发了这条内容' : clip(data.text);
                await insert(session, [{ kind: name, localOnly, speakerId: PLAYER, participants: [PLAYER, post.speakerId], audience: post.audience, thread: post.thread, text, target: post.id, quote: data.quote || post.text, payload: { ...sideStory, visibility: post.payload?.visibility }, extra: { sync: inject } }]);
            }
        } else if (name === 'backup') {
            const backup = await cloud.backup(session);
            download(`Tavern-Pocket-${digest(scope)}.json`, JSON.stringify(backup, null, 2), 'application/json');
        } else if (name === 'restore') {
            if (!data.file || data.file.size > 128 * 1024 * 1024) throw new Error('请选择不超过 128 MiB 的备份文件');
            const backup = JSON.parse(await data.file.text());
            if (!session.valid()) throw new Error('聊天已切换，未导入');
            const rows = await cloud.restore(backup, session);
            scan = null;
            setNotice(`已检查 ${rows} 条备份记录，重复的保留本机版本。不属于当前剧情的记录不会显示。`);
        } else return;
        queueCloud(session);
        return refresh();
    }

    const phone = new Phone(host, settings, (name, data) => action(name, data).then(result => (name==='generateImage' && data?.quick) || ['inspectOutbox', 'scanContacts', 'draftImagePrompt', 'generateAttachmentImage', 'cameraShoot', 'browserSearch', 'surpriseTakeout', 'orderTakeout', 'lifeSuggest','batchPhoneSuggest','batchPhoneDrafts','batchPhoneResume','storageStats','cleanupStorage','checkLinkageHealth','checkUpdate'].includes(name) ? result : true, error => { if (!error.queueCancelled) fail(name==='batchPhoneSave'?new Error(error.message+'；已生成的内容仍保留在生成记录中。'):error); return false; }), eventStatus, frame, source => wallpapers.resolve(source));
    // Resolve cards by stable avatar key. The game gets display data and an
    // isolated decision endpoint, never the host context or other cards' text.
    phone.rouletteChar = () => {
        const session = getState();
        if (!session) return null;
        const {context:st,scope} = session;
        const participants = basePeople(st);
        const member = key => participants.some(p=>p.id==='card:'+key);
        const cards = Object.values(st.characters || {}).filter(c=>c?.avatar).map(c=>{
            const name = c.name || c.data?.name || '未命名角色';
            const overrides = session.settings.characterAvatars;
            return {key:c.avatar,name,member:member(c.avatar),
                avatar:overrides?.['card:'+c.avatar] || overrides?.[name] || st.getThumbnailUrl?.('avatar',c.avatar)};
        }).sort((a,b)=>Number(b.member)-Number(a.member));
        const valid = () => getState()?.scope===scope;
        let active;
        return {
            cards,valid,avatar:session.settings.userAvatar,
            cancel(){ active?.cancel(); active=null; },
            async choose(seat,turn) {
                const state = getState();
                if (state?.scope!==scope) throw Error('聊天已切换');
                const {context,chat} = state;
                const trail = lineage(chat);
                const role = {角色:seat.name};
                if (seat.kind==='char') {
                    const card = Object.values(context.characters).find(c=>c?.avatar===seat.key);
                    if (!card) throw Error('角色已移除');
                    const profile = card.data || {};
                    const render = value => String(value || '').replace(/{{char}}/gi, () => seat.name).replace(/{{user}}/gi, () => context.name1 || '玩家');
                    const text = [profile.personality || card.personality, profile.description || card.description, profile.scenario || card.scenario]
                        .filter(Boolean).map(render).join('\n');
                    role.设定=excerpt(text,[seat.name,context.name1],1200);
                    role.玩家=context.name1;
                    if (member(seat.key) && basePeople(context).some(p=>p.id==='card:'+seat.key)) {
                        // In groups do not distribute other characters' narrative POV.
                        role.近期正文=batchStorySources(chat,trail,state.settings)
                            .filter(row=>!context.groupId || row.speaker===card.name)
                            .slice(-2).map(({speaker,text})=>[speaker,text.slice(-350)]);
                    }
                } else role.设定=clip(seat.bio || '',160);
                const messages = require('./roulette-preset.cjs').rouletteMessages(role,turn);
                const connection=resolveTaskConnection(state.settings,credentials,{task:'rouletteChar'});
                const client=active=new Transport(host);
                try {
                    const raw=await client.execute(connection.settings,context,messages,{token:connection.token});
                    const fresh=getState();
                    if (active!==client || fresh?.scope!==scope || fresh.chat!==chat || lineage(chat).tail!==trail.tail) throw Error('当前剧情已改变');
                    return replyJson(raw);
                } finally {
                    if (active===client) active=null;
                    client.close();
                }
            },
        };
    };
    const unbindStorySocial = bindStorySocial(host.document, async (card,kind) => {
        const session = await loadSession();
        if (!session?.valid() || !card.isConnected) throw Error('当前聊天不可用。');
        const index = await eventIndex.load(session.scope);
        if (!session.valid()) throw Error('聊天已切换。');
        const match = storyCards(host.document,index,session,accepts).get(card);
        if (!match) throw Error('没有匹配到当前帖子。请检查正文 → 手机及社交动态正则。');
        if (kind==='repost' && match.active(kind)) return;
        await performAction(kind,{id:match.post.id},null,session);
        const updated = await eventIndex.load(session.scope);
        if (session.valid()) storyCards(host.document,updated,session,accepts);
    },fail);
    const storyImageDoubleClick=async event=>{
        const target=storyImageTarget(event.target);if(!target)return;
        event.preventDefault();event.stopPropagation();
        if(target.photo.dataset.seleneBusy)return;
        target.photo.dataset.seleneView='image';target.photo.dataset.seleneBusy='true';target.photo.setAttribute('aria-busy','true');
        try{await action('generateStoryImage',{floor:target.floor,description:target.description});}
        catch(error){fail(error);}
        finally{delete target.photo.dataset.seleneBusy;target.photo.removeAttribute('aria-busy');}
    };
    const storyImageClick=event=>{const image=event.target?.closest?.('img.selene-story-image');if(image){event.preventDefault();event.stopPropagation();showStoryDescription(image.closest('.im-photo,.custom-im-photo'));schedulePhotoTrim();}};
    host.document.addEventListener('dblclick',storyImageDoubleClick);
    host.document.addEventListener('click',storyImageClick);

    phone.resolveAlbum = async (scope, sourceIds) => {
        photoReaders++;
        try {
            const rows = await photos.list(scope);
            return await photos.resolve(rows.filter(row => row.inAlbum !== false && (!row.sourceId || row.ownerId === PLAYER || sourceIds.includes(row.sourceId))));
        } finally { photoReaders--; schedulePhotoTrim(); }
    };
    phone.onDialogClosed = schedulePhotoTrim;
    phone.onMinimize = () => {
        lifePreview=null; batchPreview=null;
        refreshNumber++;
        // Drop page/attachment references after active readers and jobs finish.
        schedulePhotoTrim();
    };
    phone.hasApiKey = Boolean(transport.token);
    resources.options = () => ({ settings, people: current?.people || [] });
    phone.resourceManager = resources;
    let disposalStarted = false;
    const dispose = async () => {
        if (disposed || disposalStarted) return;
        disposalStarted = true;
        updateCheck?.abort();
        generation?.cancel(); transport.cancel(); images.cancel();
        // Drain pending local edits before closing IndexedDB or disabling actions.
        await phone.flushAutosaves();
        disposed = true;
        host.document.removeEventListener('dblclick',storyImageDoubleClick);
        host.document.removeEventListener('click',storyImageClick);
        for(const image of host.document.querySelectorAll('img.selene-story-image'))showStoryDescription(image.closest('.im-photo,.custom-im-photo'));
        unbindStorySocial();
        storyAvatars.remove();
        host.clearTimeout(timer);
        host.clearTimeout(cloudTimer);
        host.clearTimeout(photoTrimTimer);
        clearDeliveryTimers();
        host.removeEventListener('focus', invalidateReadCaches);
        host.document.removeEventListener('visibilitychange', visibilityChanged);
        eventIndex.clear();
        frame.removeEventListener('pagehide', dispose);
        if (host !== frame) host.removeEventListener('pagehide', dispose);
        requests.close(); generation?.cancel(); transport.close(); images.cancel(); wallpapers.close(); photos.close(); sync.close(); ledger.close(); phone.close();
        if (context.eventTypes?.CHAT_CHANGED) context.eventSource.removeListener(context.eventTypes.CHAT_CHANGED, installHiding);
        for (const url of downloads) host.URL.revokeObjectURL(url);
        if (host[slot] === dispose) delete host[slot];
    };
    host[slot] = dispose;
    frame.addEventListener('pagehide', dispose, { once: true });
    if (host !== frame) host.addEventListener('pagehide', dispose, { once: true });
    try { sync.attach(context); } catch (error) { fail(error); }
    if (context.eventTypes?.CHAT_CHANGED) context.eventSource.on(context.eventTypes.CHAT_CHANGED, installHiding);
    installHiding();
    schedule();
}

module.exports = { start };
