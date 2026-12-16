const { imageAdapter, imageSizeKey } = require('./image-adapter.cjs');
const { characterReferenceRows, IMAGE_PROMPT_FIELDS } = require('./image-service.cjs');
const { DEFAULT_IMAGE_RULES, IMAGE_RULES_LIMIT } = require('./image-rules.cjs');
const { STYLE_CHOICES, styleXML } = require('./image-styles.cjs');

const IMAGE_SETTINGS = {
    characterProfilesEditor(value) {
        const cards = this.el('div', 'character-reference-list');
        const entries = [];
        const add = (row = { name: '', prompt: '' }) => {
            const name = this.input('text', row.name, '角色姓名'); name.maxLength = 60; name.setAttribute('aria-label', '外貌参考角色姓名');
            const prompt = this.el('textarea', 'character-reference-prompt'); prompt.rows = 6; prompt.maxLength = 8000;
            prompt.value = row.prompt; prompt.placeholder = '发色、眼睛、五官、身形、服装与辨识特征…\n可分行填写英文提示词，例如 brown curly hair, a small red beauty mark'; prompt.setAttribute('aria-label', '角色英文外貌生图提示词');
            const entry = { name, prompt };
            const remove = this.button('×', () => { card.remove(); entries.splice(entries.indexOf(entry), 1); cards.dispatchEvent(new this.host.Event('change', { bubbles: true })); }, 'character-reference-remove', '删除这条外貌参考');
            const card = this.el('section', 'character-reference-card', this.el('div', 'character-reference-head', this.icon('contacts'), name, remove), prompt);
            entries.push(entry); cards.append(card);
        };
        characterReferenceRows(value).forEach(add);
        if (!entries.length) add();
        const node = this.el('div', 'character-references', this.el('div', 'character-references-heading', this.el('strong', '', '角色外貌提示词'), this.el('small', '', '按人物匹配')),
            this.small('每位角色独立填写英文外貌词，按姓名匹配。外貌参考原样参与生图，不自动调用文本模型转换。'), cards, this.button('＋ 添加角色外貌', () => { add(); cards.dispatchEvent(new this.host.Event('change', { bubbles: true })); }, 'character-reference-add'));
        return { node, value: () => JSON.stringify(entries.map(entry => ({ name: entry.name.value.trim(), prompt: entry.prompt.value.trim() })).filter(row => row.prompt)) };
    },

    imagePromptPresets(config, fields) {
        const name = this.input('text', '', '方案名称，例如：柔光动漫'); name.maxLength = 80; name.autocomplete = 'off'; name.setAttribute('aria-label', '生图提示词方案名称');
        const select = this.select([], ''); select.setAttribute('aria-label', '已保存的生图提示词方案');
        const status = this.el('small'); const error = this.el('p', 'editor-error'); error.setAttribute('role', 'alert');
        const sync = () => {
            const config = this.state?.imageConfig || {};
            select.replaceChildren(...[['', '选择已保存的方案'], ...(config.promptPresets || []).map(row => [row.id, row.name])].map(([id, title]) => { const option = this.el('option', '', title); option.value = id; return option; }));
            select.value = config.activePromptPreset || '';
            const current = config.promptPresets?.find(row => row.id === select.value);
            name.value = '';
            save.disabled = true;
            status.textContent = current ? `当前使用：${current.name}` : '保存多套画风和正负向提示词，随时切换';
            remove.disabled = !select.value||current?.builtin===true;
        };
        const remove = this.button('删除方案', async () => { await this.flushAutosaves(); if (await this.action('deleteImagePromptPreset', { id: select.value })) sync(); }, 'link danger');
        select.onchange = async () => {
            const id = select.value;
            if (!id) { sync(); return; }
            select.disabled = true;
            try {
                await this.flushAutosaves();
                if (!(await this.action('applyImagePromptPreset', { id }))) return;
                const current = this.state.imageConfig;
                for (const key of IMAGE_PROMPT_FIELDS) if (fields[key]) fields[key].value = current[key] || '';
                fields.style?.dispatchEvent(new this.host.Event('change',{bubbles:true}));
            } finally { select.disabled = false; sync(); }
        };
        const save = this.button('保存当前提示词为方案', async () => {
            const title = name.value.trim();
            if (!title || save.disabled) return;
            save.disabled = name.disabled = select.disabled = true;
            remove.disabled = true;
            try {
                await this.flushAutosaves();
                const values = Object.fromEntries(IMAGE_PROMPT_FIELDS.map(key => [key, fields[key]?.value || '']));
                if (await this.action('saveImagePromptPreset', { name: title, values })) sync();
                else error.textContent = '未保存，请重试。';
            } finally {
                name.disabled = select.disabled = false;
                save.disabled = !name.value.trim();
                remove.disabled = !select.value || this.state?.imageConfig?.promptPresets?.find(row=>row.id===select.value)?.builtin===true;
            }
        }, 'outline image-preset-save');
        name.oninput = () => { save.disabled = !name.value.trim() || select.disabled; error.textContent = ''; };
        const node = this.el('section', 'image-prompt-presets', this.el('div', 'image-presets-heading', this.icon('star'), this.el('strong', '', '我的提示词方案')),
            status, select, this.el('div', 'image-preset-actions', this.small('选择方案即切换'), remove), name, save, this.small('输入名称并点保存，才会保存当前画风和正负向补充词。同名会更新原方案。'), error);
        sync(); return node;
    },

    modelControl(input, models, caption = '模型') {
        const choices = [...new Set(models || [])];
        const select = this.select([['', choices.length ? `选择${caption}或直接输入` : '请先读取模型列表'], ...choices.map(id => [id, id])], choices.includes(input.value) ? input.value : '');
        select.className = 'model-dropdown'; select.setAttribute('aria-label', `展开${caption}选项`); select.disabled = !choices.length;
        select.onchange = () => { if (select.value) { input.value = select.value; input.dispatchEvent(new Event('input', { bubbles: true })); } };
        input.addEventListener('input', () => { select.value = choices.includes(input.value) ? input.value : ''; });
        return this.el('div', 'model-combobox', input, select, this.icon('down'));
    },

    imageSettingsPanel(keepSections = false,onBack=null) {
        if(!keepSections)this.imageSettingsBack=onBack;
        const expanded = keepSections ? [...this.pop?.querySelectorAll('.settings-section[open]') || []].map(node => node.querySelector('strong').textContent) : [];
        const config = this.state?.imageConfig || { mode: 'tavern' };
        const fields = {};
        const presets={
            niniSize:['自动','832x1216','1216x832','1024x1024','768x1024','1024x768'],
            niniSteps:['20','28','30','40','50'],niniScale:['3','5','7','9'],niniCfg:['0','0.2','0.5','0.7'],
            niniSampler:['k_euler_ancestral','k_euler','k_dpmpp_2s_ancestral','k_dpmpp_2m','k_dpmpp_sde'],
            openaiSize:['自动','1024x1024','1024x1536','1536x1024','1024x1792','1792x1024'],
            openaiQuality:['auto','low','medium','high','standard','hd','none'],
        };
        const isSize = key => key==='niniSize' || key==='openaiSize';
        const valueOf = (key,node) => node.type==='checkbox' ? node.checked : isSize(key) && node.value.trim()==='自动' ? 'auto' : node.value;
        const field = (key, caption, type = 'text', choices) => {
            const node = choices ? this.select(choices, config[key]) : type === 'area' ? this.el('textarea') : this.input(type, ['token', 'upstreamKey'].includes(key) ? '' : config[key]);
            if (type === 'area') { node.value = config[key] || ''; node.rows = 3; }
            if (type === 'password') { node.autocomplete = 'off'; node.placeholder = config[key === 'token' ? 'hasToken' : 'hasUpstreamKey'] ? '已保存，留空保留' : '填写自己的密钥'; }
            if (isSize(key) && config[key]==='auto') node.value='自动';
            node.setAttribute('aria-label',caption);
            fields[key] = node; return this.el('label', `field ${type === 'checkbox' ? 'switch' : ''}`, caption, presets[key]?this.modelControl(node,presets[key],caption):node);
        };
        const values = () => ({ mode: config.mode, ...Object.fromEntries(Object.entries(fields).filter(([key, node]) => !['token', 'upstreamKey'].includes(key) || node.value).map(([key, node]) => [key, valueOf(key,node)])) });
        const mode = this.select([['tavern', '酒馆生图通道'], ['direct', '独立 API 直连'], ['proxy', '自定义后端代理']], config.mode);
        mode.setAttribute('aria-label', '生图连接方式');
        mode.onchange = async () => { await this.flushAutosaves(); this.action('imageMode', { mode: mode.value, values: values() }); };
        const connection = this.el('div', 'form');
        const loadModels = this.button(config.mode === 'tavern' ? '读取酒馆模型' : '拉取模型', async () => { await this.flushAutosaves(); if (await this.action('imageSettingsAuto', values())) this.action('imageModels'); }, 'outline');
        if (config.mode === 'tavern') {connection.append(this.small('使用酒馆已配置的服务和认证；模型与常用参数可在小手机单独设置，只用于本次请求。'),field('model','模型名称'));fields.model.parentElement.append(this.modelControl(fields.model,this.state?.imageModels));}
        else {
            connection.append(field('endpoint', config.mode === 'direct' ? '自己的生图 API 地址' : '自己的后端代理地址'));
            if (config.mode === 'direct') connection.append(field('format', '接口格式', 'text', [['openai', 'OpenAI 兼容'], ['link', '链接式第三方 / NiniJoker'], ['json', '通用 JSON / SD WebUI']]));
            else connection.append(field('provider', '代理中的生图来源', 'text', [['custom', '链接式第三方 / NiniJoker'], ['novelai', 'NovelAI 官方'], ['openai', 'OpenAI 兼容']]), field('upstreamEndpoint', '上游生图服务地址'));
            connection.append(field('upstreamKey', '自己的 API Key', 'password'));
            if (config.mode === 'proxy') connection.append(field('token', 'NovelAI Token（NovelAI 来源）', 'password'));
            connection.append(field('model', '模型名称'));
            const modelField = fields.model.parentElement;
            modelField.append(this.el('div', 'settings-model-row', this.modelControl(fields.model, this.state?.imageModels), loadModels));
        }
        const params = this.el('div', 'form',
            field('niniSize', '链接式 / 通用尺寸，如 832x1216'), field('openaiSize', 'OpenAI 尺寸，如 1024x1024'),
            this.small('选“自动”后，AI 写提示词时为每张图选横图、竖图或方图，不会额外请求。固定尺寸优先。'),
            field('niniSteps', '步数'), field('niniScale', 'CFG / Scale'), field('niniCfg', 'CFG Rescale'), field('niniSampler', '采样器'),
            field('openaiQuality', 'OpenAI 质量（不支持时填 none）'), field('modelsEndpoint', '模型列表地址（可选）'),this.small('下拉可选常用值，也可在同一个框里清空后手填；具体支持值以所用接口为准。'));
        const adaptation=this.small('');
        connection.append(field('promptSystem','提示词写法','text',[['auto','自动识别模型'],['tags','标签 / 短语'],['natural','自然语言']]),field('openaiNegative','兼容接口负向词传递','text',[['auto','自动适配'],['negative_prompt','独立 negative_prompt 字段'],['instruction','作为自然语言排除要求'],['none','不发送负向词']]),adaptation);
        const profiles = this.characterProfilesEditor(config.characterProfiles);
        fields.characterProfiles = { get value() { return profiles.value(); } };
        const ruleField = field('imageRules', '生图规则提示词', 'area');
        fields.imageRules.value = config.imageRules ?? DEFAULT_IMAGE_RULES;
        fields.imageRules.rows = 12; fields.imageRules.maxLength = IMAGE_RULES_LIMIT;
        fields.imageRules.setAttribute('aria-label', '生图规则提示词');
        const restoreRules = this.button('恢复默认规则', () => {
            fields.imageRules.value = DEFAULT_IMAGE_RULES;
            fields.imageRules.dispatchEvent(new this.host.Event('change', { bubbles: true }));
        }, 'link');
        const section = (title, caption, ...children) => {
            const node = this.el('details', 'settings-section', this.el('summary', '', this.el('strong', '', title), this.el('small', '', caption), this.icon('down')), this.el('div', 'form settings-section-body', ...children));
            node.open = expanded.includes(title);
            return node;
        };
        const connectionSection = section('连接与模型', '选择生图服务与模型',
            this.el('label', 'field', '生图连接方式', mode), connection,
            config.mode === 'tavern' ? loadModels : null,
            config.mode === 'tavern' && this.state?.imageModels?.length ? this.small(`酒馆模型：${this.state.imageModels.join('、')}`) : null,
            field('autoGenerate', '新回复 / 动态自动生图（每轮最多一张）', 'checkbox'),
            config.mode !== 'tavern' ? this.button('清除当前方式的生图密钥', async () => { await this.flushAutosaves(); await this.action('imageSettings', { mode: config.mode, token: '', upstreamKey: '' }); this.imageSettingsPanel(true); }, 'link danger') : null);
        const library = this.el('details', 'style-library', this.el('summary', '', '查看 A–K 画风库 · XML'), this.el('pre', '', styleXML()));
        const styleSection = section('画风与提示词方案', '默认留空 · 每次只选一种画风',
            this.imagePromptPresets(config, fields),
            field('style', '额外画风', 'text', STYLE_CHOICES), library, field('customStyle', '自定义画风'),
            field('extraPrompt', '正向补充提示词', 'area'), field('negativePrompt', '负面提示词', 'area'));
        const body = this.el('div', 'wechat-page-body image-settings form', connectionSection, styleSection,
            section('生图规则提示词', 'V3 · XML 分区 · 自动保存',
                this.small('用于文本模型理解画面并生成英文提示词；所有连接方式共用，切换画风方案不覆盖。'), ruleField, restoreRules),
            section('角色外貌参考', '按画面中的人物匹配', profiles.node),
            section('尺寸与生成参数', '小手机独立保存 · 按连接方式分别保留', params));
        const entries = Object.entries(fields).filter(([key]) => key !== 'characterProfiles').map(([key, node]) => [node, () => (['token', 'upstreamKey'].includes(key) && !node.value) ? {} : { mode: config.mode, [key]: valueOf(key,node) }]);
        entries.push([profiles.node, () => ({ mode: config.mode, characterProfiles: profiles.value() })]);
        const autosave = this.autoSettings(body, entries, patch => this.action('imageSettingsAuto', {...patch,...(config.mode==='tavern'&&['model','niniSize','niniSteps','niniScale','niniSampler'].some(key=>Object.hasOwn(patch,key))?{nativeOverrides:'on'}:{})}));
        body.prepend(autosave.status);
        const updateRelevant=()=>{
            const adapter=imageAdapter({...config,...Object.fromEntries(['endpoint','model','format','provider','promptSystem','openaiNegative'].map(key=>[key,fields[key]?.value??config[key]]))},config.mode);
            const compatibility=config.mode==='direct'?(fields.format?.value||config.format)==='openai':config.mode==='proxy'&&(fields.provider?.value||config.provider)==='openai';
            const openai=imageSizeKey({...config,format:fields.format?.value,provider:fields.provider?.value},config.mode,adapter)==='openaiSize';
            adaptation.textContent=`当前写法：${adapter.label}；${adapter.niniNai?'NiniJoker NAI：正负词分开，使用尺寸、步数、Scale 与采样器。':'保留已填画师串；自动识别不转换权重语法。未知兼容接口可按服务说明手选负向传递。'}`;
            fields.openaiNegative.closest('.field').hidden=!compatibility;
            for(const key of ['niniSize','niniSteps','niniScale','niniCfg','niniSampler'])if(fields[key])fields[key].closest('.field').hidden=openai;
            for(const key of ['openaiSize','openaiQuality'])if(fields[key])fields[key].closest('.field').hidden=!openai;
            if(config.mode==='tavern'||adapter.niniNai)fields.niniCfg.closest('.field').hidden=true;
            fields.customStyle.closest('.field').hidden=fields.style.value!=='custom';
        };
        for(const key of ['format','provider','style','model','endpoint','promptSystem','openaiNegative']){fields[key]?.addEventListener('change',updateRelevant);fields[key]?.addEventListener('input',updateRelevant);};
        updateRelevant();
        this.fullPage('生图设置',body,null,this.imageSettingsBack?async()=>{await this.flushAutosaves();const back=this.imageSettingsBack;this.closeDialog();back();}:null);
    },
};
module.exports = { IMAGE_SETTINGS };
