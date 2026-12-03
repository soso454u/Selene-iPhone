const { digest } = require('./domain.cjs');
const { worldbook, regexes, socialRegexes } = require('./bundled.cjs');
const { loadModule, fetchTavern, isHtmlResponse } = require('./host.cjs');

const { stickerSource } = require('./media.cjs');
const escapeRegex = text => text.replace(/[{}.*+?^$()|[\]\\]/g, '\\$&').replace(/\//g, '\\/');
const htmlAttribute = text => String(text).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const cssString = text => JSON.stringify(String(text)).replace(/</g, '\\3c ').replace(/>/g, '\\3e ');

function phoneRegexes(settings = {}, people = []) {
    const originals = structuredClone(regexes);
    const custom = (settings.customStickers || []).filter(item => item.name && stickerSource(item.url));
    const index = originals.findIndex(entry => entry.scriptName.startsWith('10｜'));
    const template = originals[index];
    originals.splice(index, 0, ...custom.map(item => ({
        ...template, id: 'selene-sticker:' + digest(item.name), scriptName: 'Selene自定义表情｜' + item.name,
        findRegex: '/<sticker\\s+name="' + escapeRegex(item.name) + '"\\s*(?:\\/>|>[\\s\\S]*?<\\/sticker>)|<sticker\\s*>\\s*' + escapeRegex(item.name) + '\\s*<\\/sticker>/gi',
        replaceString: '<img class="im-sticker-upload" src="' + htmlAttribute(item.url) + '" alt="' + htmlAttribute(item.name) + '" style="display:block;max-width:138px;max-height:138px;object-fit:contain;">',
    })));

    const css = phoneAvatarCss(settings, people);
    for (const entry of originals.filter(entry => entry.scriptName.startsWith('00'))) entry.replaceString = '<style data-selene-avatars>' + css + '</style>' + entry.replaceString.replace(/^<style data-selene-avatars>[\s\S]*?<\/style>/, '');
    return originals;
}

function phoneAvatarCss(settings = {}, people = [], includePlayer = false, baseUrl) {
    const radius = settings.avatarShape === 'circle' ? '50%' : '9px';
    let css = '.im-chat .im-message{align-items:flex-start!important;gap:10px!important;}.im-chat .im-message-avatar{flex:none;width:32px;height:32px;border-radius:' + radius + '!important;background-size:cover;background-position:center;margin:2px 0 0!important;align-self:flex-start!important;}';
    css += '.im-chat .im-contact-avatar{border-radius:' + radius + '!important;}.im-chat .im-contact-image{border-radius:' + radius + '!important;}';
    css += '.im-chat .im-message[data-sender="char"]>.im-message-avatar{display:block!important;' + (includePlayer ? '' : 'background-image:url("{{charAvatarPath}}");') + '}';
    css += '.im-chat .im-message[data-sender="user"]>.im-message-avatar{display:block!important;order:2;' + (includePlayer ? '' : 'background-image:url("{{userAvatarPath}}");') + '}';
    css += '.im-chat[data-owner="char"] .im-message[data-sender="char"]>.im-message-avatar{order:2;}.im-chat[data-owner="char"] .im-message[data-sender="user"]>.im-message-avatar{order:0;}';
    css += '.im-chat .im-message:has(>.im-message-avatar)>.im-content{max-width:calc(84% - 42px)!important;}';
    for (const person of people.filter(person => includePlayer || person.id !== '$player')) {
        let source = settings.characterAvatars?.[person.id] || settings.characterAvatars?.[person.name] || (person.id === '$player' ? settings.userAvatar || person.avatar : person.avatar || '');
        if (baseUrl && source) { try { source = new URL(source, baseUrl).href; } catch { continue; } }
        source = stickerSource(source);
        if (!source && !includePlayer) continue;
        const aliases = String(settings.socialAliases || '').split(/\r?\n/).map(line => line.split(/[=＝]/)).filter(([, target]) => [person.id, person.name].includes(target?.trim())).map(([name]) => name.trim());
        const image = source ? 'url(' + cssString(source) + ')' : 'none';
        for (const name of new Set([person.name, ...aliases])) css += '.im-chat .im-message[data-name=' + cssString(name) + ']>.im-message-avatar{display:' + (source ? 'block' : 'none') + '!important;background-image:' + image + '!important;}';
        const headers = [];
        for (const name of new Set([person.name, ...aliases])) {
            headers.push('.im-chat:has(>.im-contact .im-contact-name[data-person=' + cssString(name) + '])');
            // Old wrappers omitted data-person. Match their actual participant
            // rather than the contact remark or the current story-card avatar.
            if (!person.current && person.id !== '$player') headers.push('.im-chat[data-contact="npc"]:not(:has(>.im-contact .im-contact-name[data-person])):has(.im-message[data-name=' + cssString(name) + '])');
        }
        if (person.current || person.id === '$player') {
            const role = person.id === '$player' ? 'user' : 'char';
            headers.push('.im-chat[data-contact="' + role + '"]');
            css += '.im-chat .im-message[data-sender="' + role + '"]>.im-message-avatar{background-image:' + image + '!important;}';
        }
        for (const header of headers) {
            css += header + '>.im-contact>.im-contact-avatar{background-image:' + image + '!important;background-size:cover!important;background-position:center!important;}';
            css += header + '>.im-contact>.im-contact-avatar>.im-contact-image{display:none!important;}';
            css += header + '>.im-contact>.im-contact-avatar>.im-contact-initial{visibility:' + (source ? 'hidden' : 'visible') + '!important;}';
        }
    }
    return includePlayer ? css.replace(/(^|})\.im-chat/g, '$1:root body .im-chat') : css;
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
            const originals = kind === 'hide' ? [HIDE_EVENTS] : kind === 'social' ? socialRegexes : regex ? phoneRegexes(this.options?.().settings, this.options?.().people) : structuredClone(Object.values(worldbook.entries));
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

module.exports = { Resources, planResources, fingerprint, HIDE_EVENTS, phoneRegexes, phoneAvatarCss };
