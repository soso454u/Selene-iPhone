const { styleText } = require('./image-styles.cjs');
const { imageAdapter, imageSize } = require('./image-adapter.cjs');
const { scenePreset, pictureCharacters, sceneHasPerson } = require('./image-prompt.cjs');
const { imagePreferences } = require('./image-preferences.cjs');
const { clip, newId } = require('./domain.cjs');
const { safeUrl } = require('./media.cjs');
const { loadModule } = require('./host.cjs');
const { photoSource, dataImageBlob, validImageBlob } = require('./photos.cjs');
const { imageRules, IMAGE_RULES_LIMIT } = require('./image-rules.cjs');

const MODES = ['tavern', 'direct', 'proxy'];
const NAI5_NEGATIVE = 'worst quality, bad quality, lowres, artistic error, bad anatomy, bad proportions, malformed hands, extra fingers, missing fingers, fused fingers, extra limbs, disconnected limbs, distorted perspective, oversized head, elongated neck, distorted torso, stiff pose, photorealistic, photograph, live action, 3d render, plastic skin, excessive skin texture, heavy makeup, harsh outlines, excessive bloom, overexposure, washed out colors, collage, multiple views, split screen, comic panels, character sheet, duplicate characters, watermark, signature, logo';
const BUILTIN_IMAGE_PRESETS=[
    {id:'builtin:default',name:'默认提示词 · 画风留空',builtin:true,values:{style:'inherit',customStyle:'',extraPrompt:'',negativePrompt:''}},
    {id:'builtin:nai5-daily',name:'NAI5松弛感·日常',builtin:true,values:{
        style:'inherit',customStyle:'',negativePrompt:NAI5_NEGATIVE,
        extraPrompt:'0.9::artist:ciloranko::, 0.8::artist:ask (askzy)::, 0.55::artist:rella::, 0.35::artist:lack::, painterly illustration, understated linework, natural gestures, relaxed body language, candid moment, environmental storytelling, balanced composition, selective brushwork, natural color harmony',
    }},
    {id:'builtin:nai5-painterly',name:'精致感厚涂NAI 5',builtin:true,values:{
        style:'inherit',customStyle:'',negativePrompt:NAI5_NEGATIVE,
        extraPrompt:'[artist:cogecha],{{artist:ciloranko}},artist:rella,[ask (askzy)],mignon,artist:kawacy,artist:minaba hideo,[artist:pigeon666]',
    }},
    {id:'builtin:legacy-anime',name:'旧版 · 动漫正负词',builtin:true,values:{style:'anime',customStyle:'',extraPrompt:'masterpiece, best quality, high quality, detailed, anime style',negativePrompt:'low quality, worst quality, blurry, bad anatomy, bad hands, watermark, text, logo'}},
    {id:'builtin:none',name:'不额外叠加',builtin:true,values:{style:'inherit',customStyle:'',extraPrompt:'',negativePrompt:''}},
];
const IMAGE_DEFAULTS = Object.freeze({ nativeOverrides:'off', promptSystem:'auto', openaiNegative:'auto', provider: 'custom', format: 'openai', endpoint: '', upstreamEndpoint: '', modelsEndpoint: '', model: '', style: 'inherit', customStyle: '', extraPrompt: '', negativePrompt: '', niniSize: '832x1216', niniSteps: '28', niniScale: '5', niniCfg: '0', niniSampler: 'k_euler_ancestral', openaiSize: '1024x1024', openaiQuality: 'auto', characterProfiles: '', token: '', upstreamKey: '' });
function imageSettings(input = {}) {
    const result = Object.fromEntries(Object.entries(IMAGE_DEFAULTS).map(([key, fallback]) => [key, typeof input?.[key] === 'string' ? clip(input[key], key === 'characterProfiles' ? 12000 : 4000) : fallback]));
    if (!['novelai', 'custom', 'openai'].includes(result.provider)) result.provider = 'custom';
    if (!['openai', 'link', 'json'].includes(result.format)) result.format = 'openai';
    if(!['auto','tags','natural'].includes(result.promptSystem))result.promptSystem='auto';
    if(!['auto','negative_prompt','instruction','none'].includes(result.openaiNegative))result.openaiNegative='auto';
    for (const key of ['endpoint', 'upstreamEndpoint', 'modelsEndpoint']) result[key] = safeUrl(result[key]);
    for (const [key, min, max] of [['niniSteps', 1, 100], ['niniScale', 0, 30], ['niniCfg', 0, 10]]) {
        const number = Number(result[key]); result[key] = String(Number.isFinite(number) ? Math.max(min, Math.min(max, number)) : IMAGE_DEFAULTS[key]);
    }
    for (const key of ['niniSize', 'openaiSize']) if (result[key] !== 'auto' && !/^\d{3,4}x\d{3,4}$/.test(result[key])) result[key] = IMAGE_DEFAULTS[key];
    return result;
}
const IMAGE_PROMPT_FIELDS = ['style', 'customStyle', 'extraPrompt', 'negativePrompt'];
const promptValues = input => { const clean = imageSettings(input); return Object.fromEntries(IMAGE_PROMPT_FIELDS.map(key => [key, clean[key]])); };
function cleanPromptPresets(input) {
    if (!Array.isArray(input)) return [];
    const result = new Map();
    for (const row of input.slice(0, 30)) {
        if (!row || typeof row.id !== 'string' || !row.id || typeof row.name !== 'string' || !row.name.trim()) continue;
        result.set(row.id, { id: clip(row.id, 120), name: clip(row.name, 80), values: promptValues(row.values) });
    }
    return [...result.values()];
}
function configuration(input = {}) {
    return { version: 2, mode: MODES.includes(input?.mode) ? input.mode : 'tavern', autoGenerate: input?.autoGenerate === true,
        imageRules: imageRules(input?.imageRules), promptPresets: cleanPromptPresets(input?.promptPresets), activePromptPreset: clip(input?.activePromptPreset, 120),
        profiles: Object.fromEntries(MODES.map(mode => [mode, imageSettings(input?.profiles?.[mode] || (mode === 'proxy' && !input?.version ? { ...input, endpoint: '' } : mode === 'tavern' ? { style: 'inherit' } : {}))])) };
}
function endpointUrl(value) {
    const url = new URL(value || 'invalid:');
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw new Error('请填写有效的生图服务地址。');
    if (url.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) throw new Error('非本地生图服务请使用 HTTPS。');
    return url;
}
function openaiEndpoint(value, models = false) {
    const url = endpointUrl(value); let path = url.pathname.replace(/\/+$/, '');
    if (/\/images\/generations$/.test(path)) path = path.replace(/\/images\/generations$/, '');
    else if (/\/models$/.test(path)) path = path.replace(/\/models$/, '');
    if (!path) path = '/v1'; else if (!/\/v\d+$/.test(path)) path += '/v1';
    url.pathname = `${path}/${models ? 'models' : 'images/generations'}`; return url;
}
function characterReferenceRows(value) {
    try {
        const rows = JSON.parse(value);
        if (Array.isArray(rows)) return rows.filter(row => row && typeof row.name === 'string' && typeof row.prompt === 'string').map(row => ({ name: row.name.trim(), prompt: row.prompt.trim() }));
    } catch {}
    const rows = [];
    for (const line of String(value || '').split('\n')) {
        const match = line.match(/^\s*([^:：]{1,60})[:：]\s*(.*)$/);
        if (match) rows.push({ name: match[1].trim(), prompt: match[2].trim() });
        else if (line.trim()) {
            if (rows.length) rows.at(-1).prompt += `\n${line.trim()}`;
            else rows.push({ name: '', prompt: line.trim() });
        }
    }
    return rows;
}
function namedReferences(value, task) {
    const all = characterReferenceRows(value);
    const explicit = new Set([task.character, ...(Array.isArray(task.characters) ? task.characters : [])].filter(name => typeof name === 'string').map(name => name.trim()));
    const description = [task.description, task.prompt].filter(Boolean).join('\n');
    // Whole Latin names only; longer known names claim overlapping mentions first.
    // Single-character names require an explicit identity to avoid broad substring matches.
    const mentioned = new Set(); const spans = [];
    for (const row of [...all].sort((a, b) => b.name.length - a.name.length)) {
        if ([...row.name].length < 2) continue;
        const escaped = row.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const pattern = /^[\p{Script=Latin}\p{Number}\s.'’-]+$/u.test(row.name) ? `(?<![\\p{Script=Latin}\\p{Number}_])${escaped}(?![\\p{Script=Latin}\\p{Number}_])` : escaped;
        for (const match of description.matchAll(new RegExp(pattern, 'giu'))) {
            const end = match.index + match[0].length;
            if (spans.some(([start, stop]) => match.index < stop && end > start)) continue;
            mentioned.add(row.name); spans.push([match.index, end]);
        }
    }
    const fallback=task.allowSingleReference&&all.length===1&&pictureCharacters(task,[{name:task.character||task.characters?.[0]}],task.character||task.characters?.[0]).length;
    const rows = all.filter(row => !row.name || explicit.has(row.name) || mentioned.has(row.name)||fallback)
        .sort((a, b) => Number(explicit.has(b.name)) - Number(explicit.has(a.name)));
    return [rows.map(row => `${row.name&&!task.tagPrompt ? `${row.name}: ` : ''}${row.prompt}`).join('\n'), task.characterProfile].filter(Boolean).join('\n');
}

function promptParts(config, task) {
    const refs = namedReferences(config.characterProfiles, task);
    const style = styleText(config, !task.singleFrame || sceneHasPerson(task));
    return [task.prompt?.trim() || task.description,scenePreset(style,task),scenePreset(config.extraPrompt,task),refs ? task.tagPrompt?refs.replace(/\n+/g,', '):`Character appearance references:\n${refs}\nKeep each named appearance bound to its character.` : ''].filter(Boolean);
}
function promptFor(config, task) { return promptParts(config, task).join(task.tagPrompt?', ':'\n'); }

class ImageService {
    constructor(host, ledger, account, getContext = () => host.SillyTavern?.getContext?.(), loadNative = path => loadModule(host, path)) {
        Object.assign(this, { host, ledger, key: `image-settings:${account}`, getContext, loadNative, tasks: new Map() });
    }
    async load() {
        this.config ??= configuration(await this.ledger.readMeta(this.key));
        const preferences = imagePreferences(this.preferences?.());
        return { ...this.config, ...(typeof preferences.autoGenerate === 'boolean' ? { autoGenerate: preferences.autoGenerate } : {}),
            profiles: Object.fromEntries(Object.entries(this.config.profiles).map(([mode, values]) => [mode, { ...values, ...preferences.profiles[mode] }])) };
    }
    async publicConfig() {
        const root = await this.load(); const { token, upstreamKey, ...values } = root.profiles[root.mode];
        return { ...values, imageRules: root.imageRules, mode: root.mode, autoGenerate: root.autoGenerate, hasToken: !!token, hasUpstreamKey: !!upstreamKey, promptPresets: [...BUILTIN_IMAGE_PRESETS,...root.promptPresets], activePromptPreset: root.activePromptPreset };
    }
    async save(input) {
        if (typeof input.characterProfiles === 'string' && input.characterProfiles.length > 12000) throw new Error('角色外貌提示词合计最多 12000 字，请缩短后保存。');
        if (Object.hasOwn(input, 'imageRules') && (typeof input.imageRules !== 'string' || input.imageRules.length > IMAGE_RULES_LIMIT || input.imageRules.includes('\0'))) throw new Error(`生图规则请输入 ${IMAGE_RULES_LIMIT} 字以内的纯文本。`);
        await this.load();
        const root = structuredClone(this.config);
        const mode = MODES.includes(input.mode) ? input.mode : root.mode;
        root.profiles[mode] = imageSettings({ ...root.profiles[mode], ...input }); root.mode = mode;
        if (typeof input.autoGenerate === 'boolean') root.autoGenerate = input.autoGenerate;
        if (typeof input.imageRules === 'string') root.imageRules = input.imageRules;
        const preset = [...BUILTIN_IMAGE_PRESETS,...root.promptPresets].find(row => row.id === root.activePromptPreset);
        if (preset && IMAGE_PROMPT_FIELDS.some(key => root.profiles[mode][key] !== preset.values[key])) root.activePromptPreset = '';
        await this.ledger.saveMeta(this.key, root); this.config = root;
    }
    async savePromptPreset(name, values) {
        const title = clip(name, 80);
        if (!title) throw new Error('请给提示词方案起个名字。');
        const root = structuredClone(await this.load());
        const existing = root.promptPresets.find(row => row.name === title);
        if (!existing && root.promptPresets.length >= 30) throw new Error('最多保存 30 套提示词方案，请先删除不用的方案。');
        const preset = { id: existing?.id || newId(), name: title, values: promptValues(values) };
        root.promptPresets = [...root.promptPresets.filter(row => row.id !== preset.id), preset];
        root.profiles[root.mode] = { ...root.profiles[root.mode], ...preset.values }; root.activePromptPreset = preset.id;
        await this.ledger.saveMeta(this.key, root); this.config = root;
    }
    // A per-image selection replaces only style fields, never connection settings.
    promptConfig(root, id) {
        const config = { ...root.profiles[root.mode] };
        if (!id) return config;
        const preset = [...BUILTIN_IMAGE_PRESETS,...root.promptPresets].find(row => row.id === id);
        if (!preset) throw new Error('这套提示词方案已不存在，请重新选择画师串。');
        return { ...config, ...preset.values };
    }
    async applyPromptPreset(id) {
        const root = structuredClone(await this.load());
        root.profiles[root.mode] = this.promptConfig(root, id);
        root.activePromptPreset = id;
        await this.ledger.saveMeta(this.key, root); this.config = root;
    }
    async deletePromptPreset(id) {
        if(BUILTIN_IMAGE_PRESETS.some(p=>p.id===id))throw new Error('内置方案可另存为自己的方案。');
        const root = structuredClone(await this.load());
        root.promptPresets = root.promptPresets.filter(row => row.id !== id);
        if (root.activePromptPreset === id) root.activePromptPreset = '';
        await this.ledger.saveMeta(this.key, root); this.config = root;
    }
    async models() {
        const root = await this.load(); const config = root.profiles[root.mode];
        if (root.mode === 'tavern') {
            const select = this.host.document.querySelector('#sd_model');
            const list = [...select?.options || []].map(option => clip(option.value, 200)).filter(Boolean);
            if (!list.length) throw new Error('请先在酒馆 Image Generation 扩展中配置服务并加载模型。');
            return list;
        }
        let url; let options;
        if (root.mode === 'proxy') {
            const endpoint = endpointUrl(config.endpoint);
            url = config.modelsEndpoint || new URL('/api/models', endpoint);
            options = { method: 'POST', body: JSON.stringify({ provider: config.provider, upstreamEndpoint: config.upstreamEndpoint, upstreamKey: config.upstreamKey, token: config.token }), headers: { 'Content-Type': 'application/json' } };
        } else {
            if (config.format !== 'openai' && !config.modelsEndpoint) throw new Error('该接口没有通用模型列表，请填写模型名称或模型列表地址。');
            url = config.modelsEndpoint || openaiEndpoint(config.endpoint, true);
            options = { headers: config.upstreamKey ? { Authorization: `Bearer ${config.upstreamKey}` } : {} };
        }
        try {
            const response = await this.host.fetch(url, { ...options, credentials: 'omit', redirect: 'error' });
            const result = await response.json().catch(() => null);
            const rows = result?.models || result?.data;
            if (!response.ok || !Array.isArray(rows)) throw new Error('未能读取模型列表，可手动填写模型名称。');
            return [...new Set(rows.map(item => clip(typeof item === 'string' ? item : item?.id, 200)).filter(Boolean))];
        } catch (error) { if (error instanceof TypeError) throw new Error('模型接口无法跨域读取，请切换自定义代理或手动填写模型。'); throw error; }
    }
    generate(task) {
        const id = task.taskId || newId();
        if (this.tasks.has(id)) return this.tasks.get(id);
        if (this.job) return Promise.reject(new Error('已有生图任务进行中，请等待任务结束。'));
        const controller = new AbortController();
        const job = { id, controller, mode: null };
        this.job = job;
        const promise = Promise.resolve().then(() => this.run(task, job)).finally(() => { this.tasks.delete(id); if (this.job === job) this.job = null; });
        this.tasks.set(id, promise); return promise;
    }
    async tavernCommand() {
        let parser;
        try { parser = (await this.loadNative('scripts/slash-commands/SlashCommandParser.js')).SlashCommandParser; }
        catch { throw new Error('当前酒馆无法调用静默生图命令，请启用官方 Image Generation 扩展，或切换直连/自定义代理。'); }
        const command = parser?.commands?.sd || parser?.commands?.imagine;
        if (typeof command?.callback !== 'function' || !command.namedArgumentList?.some(arg => arg.name === 'quiet')) throw new Error('Image Generation 未启用或当前版本不支持 quiet 静默生图，请先在酒馆配置。');
        return command;
    }
    async tavern(config, task, prompt = promptFor(config, task), command) {
        command ||= await this.tavernCommand();
        // Call the registered /sd command with structured arguments: no parser, no prompt-to-command injection.
        const args = { quiet: 'true' };
        if (command.namedArgumentList.some(arg => arg.name === 'extend')) args.extend = 'false';
        if (config.negativePrompt) args.negative = config.negativePrompt;
        if(config.nativeOverrides==='on'||task.singleFrame){
            const [width,height]=config.niniSize.split('x');
            const supported=new Set(command.namedArgumentList.map(arg=>arg.name));
            const overrides={width,height,steps:config.niniSteps,cfg:config.niniScale,sampler:config.niniSampler,...(config.model?{model:config.model}:{})};
            const missing=Object.keys(overrides).filter(key=>!supported.has(key));
            if(missing.length)throw new Error('当前酒馆生图通道不支持独立参数 '+missing.join('、')+'，未发送请求；请更新扩展或选择独立 API。小手机设置已保留。');
            Object.assign(args,overrides);
        }
        const value = await command.callback(args, prompt);
        const path = typeof value === 'string' ? value.trim() : typeof value?.pipe === 'string' ? value.pipe.trim() : '';
        if (!path) throw new Error('酒馆生图没有返回结果。请查看酒馆 Image Generation 的原始提示，确认是生成、保存还是取消。');
        // Some hosts return user/images/... without the leading slash.
        const relative = path.replace(/^\.\//, '');
        const url = photoSource(/^user\/images\/[^\\]+$/.test(relative) ? `/${relative}` : path);
        if (!url) throw new Error('酒馆返回了小手机无法读取的图片地址。');
        return { url, persistent: !/^data:|^blob:/.test(url) };
    }
    async decode(response, job, config, strictImageFetch = false) {
        if (!response.ok) throw new Error(`生图服务返回 HTTP ${response.status}，未自动重试。请检查认证、模型和参数。`);
        const type = (response.headers?.get('content-type') || '').toLowerCase();
        if (type.startsWith('image/')) {
            const blob = await response.blob(); if (!validImageBlob(blob)) throw new Error('接口返回的图片格式不支持或超过 20 MiB。'); return { blob };
        }
        const text = await response.text();
        let result; try { result = JSON.parse(text); } catch { result = text.trim(); }
        const first = result?.data?.[0] || result?.images?.[0];
        const base64 = result?.base64 || result?.b64_json || first?.b64_json || (typeof first === 'string' && !photoSource(first) ? first : '');
        if (base64) return { blob: dataImageBlob(`data:image/png;base64,${base64}`) };
        const url = photoSource(typeof result === 'string' ? result : result?.imageUrl || result?.url || result?.image || first?.url || (typeof first === 'string' ? first : ''));
        if (!url) throw new Error('服务未返回 URL、Base64 或图片 Blob；未自动重试。');
        if (url.startsWith('data:')) return { blob: dataImageBlob(url) };
        const secretInUrl = [config.upstreamKey, config.token].some(secret => secret && (url.includes(secret) || url.includes(encodeURIComponent(secret))));
        try {
            const imageResponse = await this.host.fetch(new URL(url, this.host.document.baseURI), { credentials: 'omit', signal: job.controller.signal, referrerPolicy: 'no-referrer' });
            if (!imageResponse.ok) throw new Error('图片读取失败');
            const blob = await imageResponse.blob(); if (!validImageBlob(blob)) throw new Error('返回的图片无效'); return { blob };
        } catch {
            job.controller.signal.throwIfAborted();
            if (strictImageFetch || result?.mode === 'browser_redirect' || secretInUrl) throw new Error('图片接口无法读取，可能受跨域限制。为避免重复扣费，未尝试图片标签或重发请求；请配置可跨域读取的代理。');
            return { url, skipCache: true, warning: '图片链接无法跨域缓存，可能在上游过期；可改用支持 Blob/Base64 的服务。' };
        }
    }
    async run(task, job) {
        const root = await this.load(); const config = this.promptConfig(root,task.imagePresetId); job.mode = root.mode;
        if (!clip(task.prompt, 6000) && !clip(task.description)) throw new Error('请填写生图提示词或画面描述。');
        const signal = job.controller.signal;
        const timeout = this.host.setTimeout(() => job.controller.abort(), 180000);
        try {
            const nativeCommand = root.mode === 'tavern' ? await this.tavernCommand() : null;
            const endpoint = root.mode === 'tavern' ? null : endpointUrl(config.endpoint);
            // Text-model calls belong only to the explicit AI prompt button.
            const adapter=imageAdapter(config,root.mode,this.getContext()?.extensionSettings?.sd?.source||'');
            // Resolve on the task's private copy; proxies also receive concrete sizes only.
            config.niniSize = imageSize(config,task,'niniSize');
            config.openaiSize = imageSize(config,task,'openaiSize');
            const characters=task.characters?.length?task.characters:pictureCharacters(task,characterReferenceRows(config.characterProfiles),task.character);
            const prompt = promptFor(config, {...task,characters,tagPrompt:task.singleFrame&&adapter.tags});
            // Keep user positives and negatives intact; do not inject hidden frame/style words.
            if(adapter.negative==='none')config.negativePrompt='';
            if(adapter.niniNai&&/nai-diffusion-5-full-medium/i.test(config.model))throw new Error('该 Medium 模型不支持自定义负向词及常用参数；请改用 Full High / 4.5，未发送请求。');
            let requestPrompt=prompt;
            signal.throwIfAborted(); task.onPromptReady?.();
            let image;
            if (root.mode === 'tavern') image = await this.tavern(config, task, prompt, nativeCommand);
            else {
                let url = endpoint; let options;
                if (root.mode === 'proxy') {
                    const seed=Math.floor(Math.random()*4294967295);
                    options = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...config, mode: undefined, endpoint: undefined, format: undefined, modelsEndpoint: undefined, style: 'inherit', extraPrompt: '', customStyle: '', characterProfiles: '', prompt, imageDescription: prompt, sourceLanguage: 'en', promptLanguage: 'en', translatePhotoDescription: false, character: task.character||characters[0], characters, requestId: job.id, forceRegenerate: true, openaiN: '1', seed,niniSeed:seed }) };
                } else if (config.format === 'link') {
                    if (!url.pathname.replace(/\/$/, '').endsWith('/generate')) url.pathname = `${url.pathname.replace(/\/$/, '')}/generate`;
                    for (const [key, value] of Object.entries({ token: config.upstreamKey, model: config.model, size: config.niniSize, steps: config.niniSteps, scale: config.niniScale, cfg: config.niniCfg, sampler: config.niniSampler, negative: config.negativePrompt, tag: prompt, seed: Math.floor(Math.random() * 4294967295) })) url.searchParams.set(key, String(value));
                    options = { method: 'GET' };
                } else {
                    const [width, height] = config.niniSize.split('x').map(Number);
                    const body = config.format === 'openai' ? { model: config.model, prompt: adapter.negative==='instruction' && config.negativePrompt ? `${prompt}\nAvoid: ${config.negativePrompt}` : prompt, n: 1, size: adapter.niniNai?config.niniSize:config.openaiSize, ...(adapter.negative==='separate'?{negative_prompt:config.negativePrompt}:{}), ...(adapter.niniNai?{steps:Number(config.niniSteps),scale:Number(config.niniScale),sampler:config.niniSampler,response_format:'b64_json'}:config.openaiQuality && config.openaiQuality !== 'none' ? { quality: config.openaiQuality } : {}) }
                        : { model: config.model, prompt, negative_prompt: config.negativePrompt, width, height, steps: Number(config.niniSteps), cfg_scale: Number(config.niniScale), cfg_rescale: Number(config.niniCfg), sampler_name: config.niniSampler, seed: -1, batch_size: 1 };
                    if (config.format === 'openai') {url = openaiEndpoint(config.endpoint);requestPrompt=body.prompt;}
                    options = { method: 'POST', headers: { 'Content-Type': 'application/json', ...(config.upstreamKey ? { Authorization: `Bearer ${config.upstreamKey}` } : {}) }, body: JSON.stringify(body) };
                }
                signal.throwIfAborted();
                const response = await this.host.fetch(url, { ...options, signal, credentials: 'omit', redirect: root.mode === 'direct' && config.format !== 'link' ? 'error' : 'follow', referrerPolicy: 'no-referrer' });
                image = await this.decode(response, job, config, root.mode === 'direct' && config.format === 'link');
            }
            signal.throwIfAborted(); return { ...image, mode: root.mode,...(task.singleFrame?{requestPrompt,requestNegative:config.negativePrompt}:{}) };
        } catch (error) {
            if (signal.aborted) throw new Error('生图已取消或超时，未保存本次结果，也不会自动重试。');
            if (error instanceof TypeError) throw new Error('生图请求无法跨域读取或网络连接失败；未重发请求，请使用酒馆生图或自定义代理。');
            throw error;
        } finally { this.host.clearTimeout(timeout); }
    }
    cancel() { this.job?.controller.abort(); }
}
module.exports = { ImageService, IMAGE_DEFAULTS, imageSettings, configuration, openaiEndpoint, promptFor, characterReferenceRows, namedReferences, IMAGE_PROMPT_FIELDS };
