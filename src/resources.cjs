const { digest, PLAYER, socialAliases } = require('./domain.cjs');
const bundled = require('./bundled.cjs');
const { loadOptionalChunk } = require('./chunk-loader.cjs');
const { loadModule, fetchTavern, isHtmlResponse } = require('./host.cjs');

const { stickerSource } = require('./media.cjs');
const escapeRegex = text => text.replace(/[{}.*+?^$()|[\]\\]/g, '\\$&').replace(/\//g, '\\/');
const htmlAttribute = text => String(text).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const cssString = text => '"' + String(text).replace(/["\\<>{}$.(),\x00-\x1f\x7f]/g, char => '\\' + char.codePointAt(0).toString(16).padStart(6, '0')) + '"';

function linkageResources() {
    return bundled.online ? loadOptionalChunk('linkage', { version: bundled.version }) : bundled;
}

function phoneRegexes(settings = {}, people = [], source = bundled.regexes) {
    const originals = structuredClone(source);
    const custom = (settings.customStickers || []).filter(item => item.name && stickerSource(item.url));
    const index = originals.findIndex(entry => entry.scriptName.startsWith('10｜'));
    const template = originals[index];
    originals.splice(index, 0, ...custom.map(item => ({
        ...template, id: 'selene-sticker:' + digest(item.name), scriptName: 'Selene自定义表情｜' + item.name,
        findRegex: '/<sticker\\s+name="' + escapeRegex(item.name) + '"\\s*(?:\\/>|>[\\s\\S]*?<\\/sticker>)|<sticker\\s*>\\s*' + escapeRegex(item.name) + '\\s*<\\/sticker>/gi',
        replaceString: '<img class="im-sticker-upload" src="' + htmlAttribute(item.url) + '" alt="' + htmlAttribute(item.name) + '" style="display:block;max-width:138px;max-height:138px;object-fit:contain;">',
    })));

    const css = phoneAvatarCss(settings, people);
    // SillyTavern preserves only bare <style> tags in its message formatter.
    for (const entry of originals.filter(entry => entry.replaceString.startsWith('<style>') && entry.scriptName.startsWith('00'))) {
        entry.replaceString = entry.replaceString.replace('</style>', () => css + '</style>');
    }
    return originals;
}

function phoneAvatarCss(settings = {}, people = [], includePlayer = false, baseUrl) {
    if(!people.length&&!includePlayer)return '';
    const shape = includePlayer
        ? '.im-chat .im-contact-avatar,.im-chat .im-contact-image,.im-chat .im-message-avatar{border-radius:50%!important;}' : '';
    const aliases = [...socialAliases(settings)];
    const roles = [], bySender = [], named = [], explicit = [];
    for (const person of people) {
        if (person.id === PLAYER && !includePlayer) continue;
        let source = settings.characterAvatars?.[person.id] || settings.characterAvatars?.[person.name] || person.aliases?.map(alias => settings.characterAvatars?.[alias]).find(Boolean) || (person.id === PLAYER ? settings.userAvatar || person.avatar : person.avatar);
        if (baseUrl && source) { try { source = new URL(source, baseUrl).href; } catch { continue; } }
        source = stickerSource(source);
        const role = person.id === PLAYER ? 'user' : person.current ? 'char' : '';
        if (!source && (!includePlayer || role)) continue;
        const image = source ? 'url(' + cssString(source) + ')' : 'none';
        const message = '.im-message';
        const side = '>.im-message-avatar{--selene-avatar:' + image + '!important;}';
        const header = '>.im-contact>.im-contact-avatar';
        // Paint the header directly as well, including wrappers predating ::after.
        const background = source ? image : 'linear-gradient(145deg,#77718c,#48405f)';
        const contact = selector => selector + header + '{--selene-avatar:' + image + '!important;background-image:' + background + '!important;background-size:cover!important;background-position:center!important;}' + selector + header + '>.im-contact-image{display:none!important;}' + selector + header + '>.im-contact-initial{visibility:' + (source ? 'hidden' : 'visible') + '!important;}';
        if (role) {
            roles.push(message + '[data-sender="' + role + '"]' + side);
            roles.push(contact('.im-chat[data-contact="' + role + '"]'));
        }
        const names = new Set([person.name, ...(person.aliases || []), ...aliases.filter(([, target]) => target === person.id || target === person.name).map(([name]) => name)]);
        for (const name of names) {
            const value = cssString(name);
            named.push(message + '[data-name=' + value + ']' + side);
            // Older wrappers can label a named character as either char or NPC.
            for (const peer of ['char', 'npc']) {
                const sender = '.im-message[data-sender="' + peer + '"]';
                bySender.push(contact('.im-chat[data-contact="' + peer + '"]:where(:has(' + sender + '[data-name=' + value + ']):not(:has(' + sender + ':not([data-name=' + value + ']))))'));
            }
            named.push(contact('.im-chat:has(>.im-contact .im-contact-name[data-person=' + value + '])'));
            explicit.push(contact('.im-chat:has(>.im-contact .im-contact-name[data-peer-name=' + value + '])'));
        }
    }
    const fallback='.im-message-avatar::after{content:"";position:absolute;inset:0;border-radius:inherit;background:var(--selene-avatar,none) center/cover no-repeat;pointer-events:none;}';
    const css = fallback + shape + roles.join('') + bySender.join('') + named.join('') + explicit.join('');
    if (!includePlayer) return css;
    const live = css.replace(/\.im-chat/g, ':root body .im-chat');
    return live + live.replace(/\.im-/g, '.custom-im-');
}

const fingerprint = value => {
    const sort = item => Array.isArray(item) ? item.map(sort) : item && typeof item === 'object' ? Object.fromEntries(Object.keys(item).sort().map(key => [key, sort(item[key])])) : item;
    return digest(JSON.stringify(sort(value)));
};
const same = (value, expected) => Object.entries(expected).every(([key, field]) => ['uid', 'displayIndex'].includes(key) || fingerprint(value[key] ?? null) === fingerprint(field ?? null));
const HIDE_EVENTS = { id: '229c638b-ef9f-48eb-a50c-85edca477518', scriptName: 'Selene手机｜隐藏剧情交接（仅显示）', findRegex: '/<phone_events\\b[^>]*>[\\s\\S]*?<\\/phone_events>/gi', replaceString: '', trimStrings: [], placement: [1, 2], disabled: false, markdownOnly: true, promptOnly: false, runOnEdit: true, substituteRegex: 0, minDepth: null, maxDepth: null };

function planResources(current, originals, records, mode, regex = false) {
    const name = regex ? 'scriptName' : 'comment';
    const id = regex ? 'id' : 'uid';
    const next = current.map(entry => structuredClone(entry));
    const statuses = [];
    const protectedNames = [];
    const owned = { ...records };
    for (const original of originals) {
        const resourceName = value => String(value || '').replace(/\s/g, '').replace(/[|｜]/g, '丨');
        const matches = next.filter(entry => (regex ? entry[name] === original[name] : resourceName(entry[name]) === resourceName(original[name])) || (regex && entry.id === original.id));
        const entry = matches[0];
        const exact = entry && same(entry, original);
        const status = matches.length > 1 ? '存在冲突' : !entry ? '未安装' : exact ? '已安装' : '已修改';
        statuses.push({ name: original[name], status });
        if (mode === 'check') continue;
        if (matches.length > 1) throw new Error(`${original[name]} 存在重复冲突，请先在酒馆检查。`);
        if (entry && !exact && mode === 'install') continue;
        if (entry && (mode === 'delete' || (mode === 'update' && !exact)) && records[entry[id]] !== fingerprint(entry)) protectedNames.push(original[name]);
        if (mode === 'delete') {
            if (entry) { next.splice(next.indexOf(entry), 1); delete owned[entry[id]]; }
        } else if (!entry) {
            const value = structuredClone(original);
            if (!regex) { value.uid = 0; while (next.some(item => item.uid === value.uid)) value.uid++; }
            const later = regex ? originals.slice(originals.indexOf(original) + 1) : [];
            const following = later.map(item => next.findIndex(entry => entry.id === item.id || entry.scriptName === item.scriptName)).find(index => index >= 0);
            if (following != null) next.splice(following, 0, value); else next.push(value);
            owned[value[id]] = fingerprint(value);
        } else if (!exact && mode === 'update') {
            const value = { ...structuredClone(original), [id]: entry[id] };
            next[next.indexOf(entry)] = value; owned[value[id]] = fingerprint(value);
        }
    }
    return { next, statuses, protectedNames, owned };
}

class Resources {
    constructor(host, helper, context, loadNative = path => loadModule(host, path)) { Object.assign(this, { host, helper, context, loadNative }); }
    async request(path, body) {
        const response = await fetchTavern(this.host, path, { method: 'POST', mode: 'same-origin', headers: this.context.getRequestHeaders(), body: JSON.stringify(body) });
        const text = await response.text();
        if ((response.ok && isHtmlResponse(response, text)) || [404, 405].includes(response.status)) {
            const error = new Error(`酒馆接口 ${path} 返回了网页或不可用（HTTP ${response.status}）。请刷新酒馆页面后重试。`);
            error.code = 'TAVERN_ROUTE';
            throw error;
        }
        if (!response.ok) throw new Error(`酒馆接口 ${path} 请求失败（HTTP ${response.status}）。`);
        try { return JSON.parse(text.trim()); } catch { return null; }
    }
    async inspect(book) {
        const card = this.context.characters?.[this.context.characterId];
        if (!card?.avatar || this.context.groupId) throw new Error('请打开单个角色卡后管理局部资源。');
        const bindings = this.helper?.getCharWorldbookNames?.(card.avatar);
        const books = [...new Set([bindings?.primary || card.data?.extensions?.world, ...(bindings?.additional ?? [])].filter(Boolean))];
        return { avatar: card.avatar, cardName: card.name, books, book: book || books[0] || '', allBooks: this.helper?.getWorldbookNames?.() ?? books };
    }
    async run(target, kind, mode, confirmed = false, preview = false) {
        if (this.busy) throw new Error('资源操作尚未完成。');
        this.busy = true;
        try {
            const resources = kind === 'hide' ? null : await linkageResources();
            const card = this.context.characters?.[this.context.characterId];
            if (card?.avatar !== target.avatar) throw new Error('角色已切换，请重新检查目标。');
            const regex = ['regex', 'social', 'hide'].includes(kind);
            const native = mode === 'check' || preview ? null : await this.loadNative(regex ? 'scripts/extensions/regex/engine.js' : 'scripts/world-info.js');
            if (!regex && !target.book) throw new Error('当前角色未绑定世界书；请选择已有世界书或先在酒馆绑定。');
            const key = `tavern-pocket:resources:${regex ? target.avatar : target.book}`;
            const records = JSON.parse(this.context.accountStorage.getItem(key) || '{}');
            const read = async () => regex ? (await this.request('characters/get', { avatar_url: target.avatar })) : this.request('worldinfo/get', { name: target.book });
            const data = await read();
            if (!data || (!regex && !data.entries)) throw new Error('目标资源不存在或无法读取，未新建或覆盖。');
            const entries = regex ? data?.data?.extensions?.regex_scripts ?? [] : Object.values(data?.entries ?? {});
            const originals = kind === 'hide' ? [HIDE_EVENTS] : kind === 'social' ? resources.socialRegexes : regex ? phoneRegexes(this.options?.().settings, this.options?.().people, resources.regexes) : structuredClone(Object.values(resources.worldbook.entries));
            if (!regex && ['install', 'update', 'check'].includes(mode)) {
                const names = (this.options?.().settings?.customStickers || []).map(item => item.name);
                const inventory = originals.find(entry => entry.comment === 'IM丨表情包');
                if (inventory && names.length) {
                    inventory.content = inventory.content.replace(/(可选名称\s*[:：]\s*)([^\n]+)/, (_, label, existing) => label + [...new Set([...existing.split('、'), ...names])].join('、'));
                }
            }
            const desiredIds = new Set(originals.map(entry => entry.id));
            const managed = kind === 'regex' && mode === 'update' ? entries.filter(entry => !entry.id?.startsWith('selene-sticker:') || desiredIds.has(entry.id)) : entries;
            const plan = planResources(managed, originals, records, mode, regex);
            if (kind === 'regex' && mode === 'update') {
                const ordered = originals.map(original => plan.next.find(entry => entry.id === original.id || entry.scriptName === original.scriptName));
                let index = 0;
                plan.next = plan.next.map(entry => desiredIds.has(entry.id) || originals.some(original => original.scriptName === entry.scriptName) ? ordered[index++] : entry);
            }
            if (preview) return plan;
            if (plan.protectedNames.length && !confirmed) return { ...plan, confirm: true };
            const changed = mode !== 'check' && fingerprint(plan.next) !== fingerprint(entries);
            if (changed) {
                if (card?.avatar !== this.context.characters?.[this.context.characterId]?.avatar) throw new Error('角色已切换，未保存。');
                if (regex) await this.request('characters/merge-attributes', { avatar: target.avatar, data: { extensions: { regex_scripts: plan.next } } });
                else await this.request('worldinfo/edit', { name: target.book, data: { ...data, entries: Object.fromEntries(plan.next.map(entry => [entry.uid, entry])) } });
                const saved = await read();
                const verified = regex ? saved?.data?.extensions?.regex_scripts ?? [] : Object.values(saved?.entries ?? {});
                const comparable = values => regex ? values : [...values].sort((first, second) => first.uid - second.uid);
                if (fingerprint(comparable(verified)) !== fingerprint(comparable(plan.next))) throw new Error('服务器回读与保存内容不一致，请重新检查安装状态。');
                this.context.accountStorage.setItem(key, JSON.stringify(plan.owned));
                if (regex) {
                    card.data ??= {}; card.data.extensions ??= {}; card.data.extensions.regex_scripts = verified;
                    if (card.json_data) { const json = JSON.parse(card.json_data); json.data ??= {}; json.data.extensions ??= {}; json.data.extensions.regex_scripts = verified; card.json_data = JSON.stringify(json); }
                    const editor = this.host.document.querySelector?.('#character_json_data');
                    if (editor && this.context.characters?.[this.context.characterId]?.avatar === target.avatar) editor.value = card.json_data || JSON.stringify(card);
                    native.RegexProvider?.instance?.clear();
                }
                if (!regex) native.worldInfoCache?.set(target.book, saved);
                else if (typeof this.context.reloadCurrentChat === 'function' && this.context.characters?.[this.context.characterId]?.avatar === target.avatar) await this.context.reloadCurrentChat();
            }
            if (regex && ['install', 'update'].includes(mode)) native.allowScopedScripts?.(card);
            return { ...planResources(plan.next, originals, plan.owned, 'check', regex), saved: changed };
        } finally { this.busy = false; }
    }
}

function inspectLinkageHealth(settings = {}, resourceStatus = null) {
    const checks = [];
    const syncMode = settings.sync || 'auto';
    checks.push({
        key: 'sync',
        label: '手机 → 正文同步',
        status: syncMode === 'off' ? 'error' : syncMode === 'pause' ? 'warn' : 'ok',
        detail: syncMode === 'auto' ? '已开启（自动带进正文）'
            : syncMode === 'manual' ? '已开启（手动安排后带入）'
            : syncMode === 'pause' ? '已暂停（新内容暂存待发篮）'
            : '已关闭（手机消息不会进入正文）',
        fixAction: syncMode === 'off' || syncMode === 'pause' ? 'enableSync' : '',
    });
    checks.push({
        key: 'reverse',
        label: '正文 → 手机识别',
        status: settings.reverse ? 'ok' : 'warn',
        detail: settings.reverse ? '已开启（自动从正文同步气泡与记录）' : '未开启（正文里的手机气泡不会同步到小手机）',
        fixAction: settings.reverse ? '' : 'enableReverse',
    });
    checks.push({
        key: 'imessage',
        label: 'iMessage 线上规则识别',
        status: settings.imessage !== false ? 'ok' : 'warn',
        detail: settings.imessage !== false ? '已开启' : '未开启（正文里的 iMessage 气泡可能不被识别）',
        fixAction: settings.imessage !== false ? '' : 'enableImessage',
    });
    if (resourceStatus?.available) {
        const bookBound = Boolean(resourceStatus.book);
        const worldInstalled = Array.isArray(resourceStatus.world) && resourceStatus.world.length > 0 && resourceStatus.world.every(item => item.status === '已安装');
        checks.push({
            key: 'worldbook',
            label: '角色世界书联动',
            status: !bookBound ? 'error' : worldInstalled ? 'ok' : 'warn',
            detail: !bookBound ? '当前角色未绑定世界书，请先在酒馆绑定或在「酒馆联动」中选书导入'
                : worldInstalled ? `已绑定《${resourceStatus.book}》且联动条目已安装`
                : `已绑定《${resourceStatus.book}》，部分条目缺失或与内置版本不同`,
            fixAction: !bookBound || !worldInstalled ? 'openLinkage' : '',
        });
        const regexInstalled = Array.isArray(resourceStatus.regex) && resourceStatus.regex.length > 0 && resourceStatus.regex.every(item => item.status === '已安装');
        checks.push({
            key: 'regex',
            label: '局部正则 · iMessage 气泡',
            status: regexInstalled ? 'ok' : 'warn',
            detail: regexInstalled ? '已安装且与内置规则一致' : '有缺失、修改或冲突，请在酒馆联动核对',
            fixAction: regexInstalled ? '' : 'openLinkage',
        });
        const socialInstalled = Array.isArray(resourceStatus.social) && resourceStatus.social.length > 0 && resourceStatus.social.every(item => item.status === '已安装');
        checks.push({
            key: 'socialRegex',
            label: '局部正则 · 社交动态',
            status: socialInstalled ? 'ok' : 'warn',
            detail: socialInstalled ? '已安装且与内置规则一致' : '有缺失、修改或冲突，使用社交美化时请核对',
            fixAction: socialInstalled ? '' : 'openLinkage',
        });
    } else if (resourceStatus?.reason) {
        checks.push({
            key: 'linkage',
            label: '世界书与正则检查',
            status: 'warn',
            detail: resourceStatus.reason,
            fixAction: 'openLinkage',
        });
    }
    const errors = checks.filter(item => item.status === 'error').length;
    const warns = checks.filter(item => item.status === 'warn').length;
    const summary = errors ? `发现 ${errors} 项必改项、${warns} 项待优化`
        : warns ? `基础链路正常，有 ${warns} 项建议完善`
        : '所有联动配置与资源均已就绪';
    return { ok: errors === 0 && warns === 0, errors, warns, summary, checks };
}

module.exports = { Resources, linkageResources, planResources, fingerprint, HIDE_EVENTS, phoneRegexes, phoneAvatarCss, inspectLinkageHealth };
