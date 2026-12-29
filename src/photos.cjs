const { clip, newId, PLAYER, active } = require('./domain.cjs');
const { safeUrl } = require('./media.cjs');
const { localVisualPrompt } = require('./image-prompt.cjs');
const { isEnglishPrompt } = require('./image-rules.cjs');
const validImageBlob = blob => !!blob && typeof blob.arrayBuffer === 'function' && blob.size > 0 && blob.size <= 20 * 1024 * 1024 && /^image\/(png|jpeg|webp|gif|avif)$/.test(blob.type);
const photoSource = value => {
    if (typeof value !== 'string') return '';
    const source = value.trim();
    return safeUrl(source) || (/^\/(?!\/)[^\r\n]*$/.test(source) || /^blob:[^\r\n]+$/.test(source) || (source.length <= 28 * 1024 * 1024 && /^data:image\/(png|jpeg|webp|gif|avif);base64,[a-zA-Z0-9+/=]+$/.test(source)) ? source : '');
};
function dataImageBlob(value) {
    const match = String(value).match(/^data:(image\/(?:png|jpeg|webp|gif|avif));base64,([a-zA-Z0-9+/=]+)$/);
    if (!match) throw new Error('图片 Base64 格式无效。');
    let raw; try { raw = atob(match[2]); } catch { throw new Error('图片 Base64 无法解码。'); }
    const blob = new Blob([Uint8Array.from(raw, c => c.charCodeAt(0))], { type: match[1] });
    if (!validImageBlob(blob)) throw new Error('图片为空或超过 20 MiB。');
    return blob;
}
const isVideo = part => part?.type === 'video' || part?.type === 's-video';
const isVisual = part => isVideo(part) || part?.type === 'photo' || part?.type === 's-image';
const visualUrl = part => photoSource(isVideo(part) ? part.fields?.poster : part?.fields?.src || part?.fields?.url);
const validPrompt = value => isEnglishPrompt(value) && /[a-z]/i.test(value) && !/^(?:null|none|undefined|n\/a|(?:english )?(?:single-image |cover image |image )?prompt)$/i.test(value.trim());
function visualPrompt(part) {
    const fields = part?.fields;
    if (part?.promptEdited) return clip(fields?.prompt, 6000);
    return clip([fields?.prompt, part?.prompt, fields?.coverPrompt, part?.coverPrompt, fields?.imagePrompt, part?.imagePrompt]
        .find(validPrompt) || fields?.prompt, 6000);
}
// Generated items are normalized before saving. For old sources, derive a view without rewriting the archive.
function prepareVisual(part) {
    if (!isVisual(part) || part.promptEdited) return part;
    const original = visualPrompt(part);
    const valid = validPrompt(original);
    const prompt = valid ? original : localVisualPrompt(part.displayText || part.text || part.description, isVideo(part));
    if (prompt === (part.fields?.prompt || '')) return part;
    return { ...part, fields: { ...part.fields, prompt, ...(!valid && prompt ? { localPrompt:true } : {}) } };
}
function photoSources(rows) {
    return rows.flatMap(row => (row.payload?.components || row.payload?.media || []).flatMap((part, index) => {
        if (!isVisual(part)) return [];
        part = prepareVisual(part);
        const video = isVideo(part);
        return [{ id: `source:${row.id}:${index}`, sourceId: row.id, index, ownerId: row.speakerId, video,
            title: row.payload?.title || (video ? '视频封面' : '聊天与动态中的图片'),
            description: clip(part.fields?.imageDescription || part.displayText || part.text || part.description),
            prompt: visualPrompt(part), localPrompt:part.fields?.localPrompt === true, aspect: clip(part.fields?.aspect || part.aspect, 12),
            photoId: clip(part.fields?.photoId, 120), url: visualUrl(part),
            stamp: row.stamp, source: true }];
    }));
}
class Photos {
    constructor(ledger, host = globalThis) { Object.assign(this, { ledger, host, objects: new Map(), retired: new Set(), epoch: 0, lifecycle: 0 }); }
    async list(scope) { return await this.ledger.readMeta(`photos:${scope}`) || []; }
    async savePrompt(scope, input) {
        if (input.sourceId) {
            const key = `${scope}:photo-prompts`;
            const entries = Object.entries(await this.ledger.readMeta(key) || {}).filter(([id]) => id !== JSON.stringify([input.sourceId, input.index || 0]));
            entries.push([JSON.stringify([input.sourceId, input.index || 0]), { description: clip(input.description), sourceDescription: clip(input.sourceDescription ?? input.description), sourcePrompt: clip(input.sourcePrompt, 6000), prompt: clip(input.prompt, 6000), aspect:clip(input.aspect,12), replacePrompt: input.replacePrompt === true }]);
            await this.ledger.saveMeta(key, Object.fromEntries(entries.slice(-500)));
        } else if (input.id) {
            const rows = await this.list(scope);
            if(!rows.some(row=>row.id===input.id))throw new Error('图片已不在当前相册，未保存提示词。');
            await this.ledger.saveMeta(`photos:${scope}`, rows.map(row => row.id === input.id ? { ...row, description:clip(input.description),prompt: clip(input.prompt, 6000),aspect:clip(input.aspect,12) } : row));
        } else {
            await this.ledger.saveMeta(`${scope}:image-draft`,{description:clip(input.description),prompt:clip(input.prompt,6000),aspect:clip(input.aspect,12),ownerId:clip(input.ownerId,120)});
        }
    }
    async withPrompts(scope, rows) {
        if (!rows.some(row => (row.payload?.media || row.payload?.components)?.some(isVisual))) return rows;
        const prompts = await this.ledger.readMeta(`${scope}:photo-prompts`);
        if (!prompts) return rows;
        return rows.map(row => {
            const key = row.payload?.media ? 'media' : 'components';
            if (!row.payload?.[key]?.some(isVisual)) return row;
            const parts = row.payload[key].map((part, index) => {
                if (!isVisual(part)) return part;
                const saved = prompts[JSON.stringify([row.id, index])];
                return saved && (saved.replacePrompt || !isEnglishPrompt(visualPrompt(part))) && (saved?.sourceDescription ?? saved?.description) === clip(part.text) && visualPrompt(part) === (saved.sourcePrompt || '') ? { ...part, promptEdited:true, fields: { ...part.fields, localPrompt:false, prompt: saved.prompt, aspect:saved.aspect ?? part.fields?.aspect, imageDescription: saved.description } } : part;
            });
            return { ...row, payload: { ...row.payload, [key]: parts } };
        });
    }
    async withDescriptions(scope, rows, trail, parser, eventIndex) {
        const sources = new Map(rows.filter(row => row.origin === 'phone' && row.payload?.components?.some(part => part.type === 'photo')).map(row => [row.id, row]));
        if (!sources.size || !parser) return rows;
        const members = ids => JSON.stringify([...ids].sort());
        const accept = row => {
            const source = sources.get(row.echoOf);
            return row.origin === 'tavern' && source && row.parser === parser && active(row, trail) && active(source, trail) && row.speakerId === source.speakerId && row.thread === source.thread
                && members(row.participants) === members(source.participants) && members(row.audience) === members(source.audience);
        };
        const references = eventIndex
            ? (await this.ledger.getMany(scope, (await eventIndex.load(scope)).related('echo', sources.keys(), accept))).filter(accept)
            : (await this.ledger.query(scope, { origin: 'tavern', limit: Infinity, accept })).rows;
        const details = new Map();
        for (const row of references.sort((a, b) => a.floor - b.floor || a.stamp - b.stamp)) {
            const original = sources.get(row.echoOf).payload.components, parts = row.payload?.components;
            if (!parts || parts.length !== original.length || parts.some((part, index) => part.type !== original[index].type)) continue;
            parts.forEach((part, index) => {
                if (part.type === 'photo' && clip(part.text).length > clip(original[index].text).length) details.set(JSON.stringify([row.echoOf, index]), clip(part.text));
            });
        }
        return rows.map(row => sources.has(row.id) ? { ...row, payload: { ...row.payload, components: row.payload.components.map((part, index) => {
            const displayText = details.get(JSON.stringify([row.id, index]));
            return displayText ? { ...part, displayText } : part;
        }) } } : row);
    }
    async prepareAttachments(scope, sourceId, components = []) {
        const selections = [...components.entries()].filter(([, part]) => part.type === 'photo' && part.fields?.photoId);
        if (!selections.length) return [];
        const rows = await this.list(scope);
        if (rows.length + selections.length > 200) throw new Error('相册存储空间不足，请减少发送张数或移除不需要的图片。');
        const attachments = selections.map(([index, part]) => {
            const original = rows.find(row => row.id === part.fields.photoId && row.inAlbum !== false);
            if (!original) throw new Error('所选相册图片已不存在，请重新选择。');
            // Reuse the stored image data but give the sent copy a separate reference.
            const copy = { ...original, id: newId(), ownerId: PLAYER, sourceId, index, inAlbum: false, stamp: Date.now() };
            const url = photoSource(copy.url);
            part.fields.photoId = copy.id;
            delete part.fields.src; delete part.fields.url;
            if (url && !/^(?:blob:|data:)/.test(url)) part.fields.src = url;
            return copy;
        });
        return [{ key: 'photos:' + scope, value: [...attachments, ...rows] }];
    }
    display(asset, blob) {
        if (!this.objects.has(asset)) this.objects.set(asset, { blob, url: this.host.URL.createObjectURL(blob) });
        const entry = this.objects.get(asset);
        this.objects.delete(asset); this.objects.set(asset, entry);
        return entry.url;
    }
    // Keep old URLs alive while a dialog or the previous render may still
    // reference them. Only new resolutions use the replacement content.
    invalidateAssets(meta) {
        for (const { key } of meta) {
            if (!key.startsWith('photo:')) continue;
            const id = key.slice(6), cached = this.objects.get(id);
            if (cached) { this.retired.add(cached.url); this.objects.delete(id); }
            this.epoch++;
        }
    }
    invalidateAll() {
        for (const { url } of this.objects.values()) this.retired.add(url);
        this.objects.clear(); this.epoch++;
    }
    async resolve(rows, activePage) {
        const ids = [...new Set(rows.map(row => row.asset).filter(Boolean))];
        if (!ids.length) return rows;
        const lifecycle = this.lifecycle;
        const revision = await this.ledger.readMeta('photo-cache-revision');
        if (this.revision !== revision) {
            const change = await this.ledger.readMeta('photo-cache-changes');
            if (lifecycle !== this.lifecycle) return rows.map(row => row.asset ? { ...row, url: '' } : row);
            // A missing or discontinuous journal means another tab or an
            // older build may have written assets: invalidate conservatively.
            if (change && change.revision === revision && change.previous === this.revision && Array.isArray(change.assets)) {
                this.invalidateAssets(change.assets.map(id => ({ key: `photo:${id}` })));
            } else this.invalidateAll();
            this.revision = revision;
        }
        const epoch = this.epoch;
        const missing = ids.filter(id => !this.objects.has(id));
        // Limit simultaneous IDB clones and legacy Base64 decodes for large albums.
        for (let offset = 0; offset < missing.length; offset += 12) {
            if (activePage && !activePage()) return [];
            const batch = missing.slice(offset, offset + 12);
            const keys = batch.map(id => `photo:${id}`);
            const assets = this.ledger.readMetaMany ? await this.ledger.readMetaMany(keys) : await Promise.all(keys.map(key => this.ledger.readMeta(key)));
            if (lifecycle !== this.lifecycle) return rows.map(row => row.asset ? { ...row, url: '' } : row);
            if (activePage && !activePage()) return [];
            if (epoch !== this.epoch) return this.resolve(rows, activePage);
            batch.forEach((id, index) => {
                const asset = assets[index];
                const blob = asset?.blob || (asset?.data ? dataImageBlob(asset.data) : null);
                if (validImageBlob(blob)) this.display(id, blob);
            });
        }
        return rows.map(row => {
            if (!row.asset) return row;
            const entry = this.objects.get(row.asset);
            if (entry) { this.objects.delete(row.asset); this.objects.set(row.asset, entry); }
            return { ...row, url: entry?.url || '' };
        });
    }
    async save(scope, input) {
        let rows = await this.list(scope);
        const replaced = input.generated && input.replaceSource && input.sourceId ? rows.filter(row => row.sourceId === input.sourceId && row.index === Number(input.index || 0) && row.inAlbum === false) : [];
        if (replaced.length) rows = rows.filter(row => !replaced.includes(row));
        const existing = rows.find(row => (input.id && row.id === input.id || input.sourceId && row.sourceId === input.sourceId && row.index === Number(input.index || 0) && !input.generated) && row.ownerId === (input.ownerId || PLAYER));
        if (existing) {
            if (existing.inAlbum === false && input.inAlbum !== false) {
                const promoted = { ...existing, inAlbum: true };
                await this.ledger.saveMeta(`photos:${scope}`, rows.map(row => row.id === existing.id ? promoted : row));
                return (await this.resolve([promoted]))[0];
            }
            return (await this.resolve([existing]))[0];
        }
        if (rows.length >= 200) throw new Error('当前相册已达 200 张，请先移除不需要的图片。');
        let url = photoSource(input.url); let blob = input.blob;
        const original = input.id && rows.find(row => row.id === input.id);
        let asset = original?.asset;
        if (!asset && url.startsWith('data:')) blob = dataImageBlob(url);
        if (!asset && url.startsWith('blob:') && !blob) {
            blob = [...this.objects.values()].find(item => item.url === url)?.blob;
            if (!blob && this.host.fetch) blob = await (await this.host.fetch(url)).blob();
        }
        if (!asset && !blob && url && input.persistent !== true && input.skipCache !== true && !url.startsWith('/')) {
            try { const response = await this.host.fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' }); if (response.ok) blob = await response.blob(); } catch {}
        }
        if (blob && !validImageBlob(blob)) throw new Error('图片格式不支持或超过 20 MiB。');
        if (!asset && !blob && (!url || url.startsWith('blob:'))) throw new Error('图片内容不可读取，未保存临时地址。');
        const id = newId(); if (blob) asset = id;
        const row = { id, ownerId: input.ownerId || PLAYER, title: clip(input.title || '保存的图片', 100), description: clip(input.description), prompt: clip(input.prompt, 6000), aspect:clip(input.aspect,12),...(input.requestPrompt?{requestPrompt:clip(input.requestPrompt,24000),requestNegative:clip(input.requestNegative,8000)}:{}), stamp: Date.now(), generated: input.generated === true, inAlbum: input.inAlbum !== false, sourceId: clip(input.sourceId, 120), index: Number(input.index || 0), ...(asset ? { asset } : { url }), ...(input.warning ? { warning: clip(input.warning, 250) } : {}) };
        const deleted = [...new Set([...(await this.ledger.readMeta(`${scope}:deletedPhotos`) || []), ...replaced.map(row => row.id)])];
        await this.ledger.write([], [{ key: `photos:${scope}`, value: [row, ...rows] }, ...(blob ? [{ key: `photo:${id}`, value: { blob } }] : []), ...(replaced.length ? [{ key: `${scope}:deletedPhotos`, value: deleted }] : [])]);
        for (const previous of replaced) {
            if (!previous.asset || [row, ...rows].some(item => item.asset === previous.asset)) continue;
            const cached = this.objects.get(previous.asset);
            if (cached) this.host.URL.revokeObjectURL(cached.url);
            this.objects.delete(previous.asset); await this.ledger.saveMeta(`photo:${previous.asset}`, null);
        }
        return (await this.resolve([row]))[0];
    }
    async remove(scope, id) {
        const rows = await this.list(scope); const row = rows.find(row => row.id === id);
        const next = rows.filter(row => row.id !== id);
        await this.ledger.write([], [{ key: `${scope}:deletedPhotos`, value: Array.from(new Set([...(await this.ledger.readMeta(`${scope}:deletedPhotos`) || []), id])) }, { key: `photos:${scope}`, value: next }]);
        if (row?.asset && !next.some(item => item.asset === row.asset)) {
            const cached = this.objects.get(row.asset); if (cached) this.host.URL.revokeObjectURL(cached.url); this.objects.delete(row.asset);
            await this.ledger.saveMeta(`photo:${row.asset}`, null);
        }
    }
    prune(keep = new Set(), limit = 32 * 1024 * 1024) {
        // The caller guarantees no pending preview/operation references
        // discarded URLs. Visible assets are pinned, even above the budget.
        for (const url of this.retired) if (!keep.has(url)) {
            this.host.URL.revokeObjectURL(url); this.retired.delete(url);
        }
        let bytes = [...this.objects.values()].reduce((sum, row) => sum + row.blob.size, 0);
        for (const [id, row] of this.objects) {
            if (bytes <= limit) break;
            if (keep.has(row.url)) continue;
            this.host.URL.revokeObjectURL(row.url); this.objects.delete(id); bytes -= row.blob.size;
        }
    }
    releaseRetired() { for (const url of this.retired) this.host.URL.revokeObjectURL(url); this.retired.clear(); }
    close() { this.lifecycle++; this.invalidateAll(); this.releaseRetired(); }
}
module.exports = { prepareVisual, visualUrl, isVisual, isVideo, visualPrompt, Photos, photoSource, photoSources, dataImageBlob, validImageBlob };
