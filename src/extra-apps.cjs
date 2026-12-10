const { stageButton, queueEntry } = require('./life-apps.cjs');
const { PLAYER, threadKey } = require('./domain.cjs');
const { contactDeleted } = require('./conversations.cjs');
const { EXTRA_APPS, extraItems, extraVersion, fortuneDate } = require('./extra-data.cjs');
const ACTION_KINDS={saveNotes:'notes',saveSleep:'sleep',saveHotsearch:'hotsearch',saveRadar:'radar',saveHighlights:'highlights'};
function extraAction(p,state,name,data) {
    const common={scope:state.scope,tail:state.trail.tail,version:extraVersion(state.prefs.extra)};
    if (ACTION_KINDS[name]) return p.action('extraSave',{...common,kind:ACTION_KINDS[name],items:name==='saveSleep'?data.sleep.logs:data.items});
    return p.action(name,{...common,...data});
}
function dialog(p,state,title,body,done) {
    p.dialog(title,body,done);
    if(p.pop?.dataset){p.pop.dataset.lifeScope=state.scope;p.pop.dataset.lifeTail=state.trail.tail;}
}
class ExtraViews {
    notesView(state) {
        const act = (name, data) => extraAction(this, state, name, data);
        const items = [...(state.prefs?.notes || [])];
        const actors = (state.people || []).filter(person => person.id !== PLAYER);
        const meName = state.context?.name1 || '我';
        const palette = [['butter', '奶油黄'], ['peach', '蜜桃粉'], ['mint', '薄荷绿'], ['sky', '晴空蓝'], ['lavender', '淡紫']];
        let pickedColor = 'butter';
        const authorSelect = this.select([[meName, `${meName}（我）`], ...actors.map(a => [a.name, a.name])], meName);
        const input = this.el('textarea'); input.rows = 2; input.maxLength = 360; input.placeholder = '留一张便利贴…例如：今晚加班晚点回，热牛奶在微波炉里';
        const swatches = this.el('div', 'note-swatches');
        const renderSwatches = () => {
            swatches.replaceChildren(...palette.map(([id, name]) => {
                const dot = this.button('', () => { pickedColor = id; renderSwatches(); }, `note-swatch ${id}${pickedColor === id ? ' active' : ''}`, name);
                return dot;
            }));
        };
        renderSwatches();
        const addBtn = this.button('贴一张', async () => {
            const text = input.value.trim();
            if (!text) return;
            const next = [{ id: this.host.crypto.randomUUID(), author: authorSelect.value || meName, text, color: pickedColor, pinned: false, rpTime: state.rpTime || '', stamp: Date.now() }, ...items];
            input.value = '';
            await act('saveNotes', { items: next });
        }, 'primary');
        const composer = this.el('section', 'note-composer',
            this.el('div', 'note-composer-row', authorSelect, swatches),
            input,
            this.el('div', 'note-composer-foot', this.small('可固定到主屏幕与锁屏小组件'), addBtn));
        const board = this.el('div', 'notes-grid');
        for (const item of items) {
            const card = this.el('article', `sticky-note ${item.color || 'butter'}${item.pinned ? ' pinned' : ''}`,
                this.el('div', 'sticky-note-head', this.el('strong', '', item.author || meName), this.el('small', '', item.rpTime || '刚刚')),
                this.el('p', 'sticky-note-body', item.text),
                this.el('div', 'sticky-note-actions',
                    stageButton(this,state,'notes',item.id),
                    this.button(item.pinned ? '已钉桌面' : '钉到桌面', async () => {
                        const next = items.map(entry => ({ ...entry, pinned: entry.id === item.id }));
                        if (await act('pinNoteWidget', { note: item })) await act('saveNotes', { items: next });
                    }, 'link'),
                    this.button('撕掉', () => act('saveNotes', { items: items.filter(entry => entry.id !== item.id) }), 'link danger')));
            board.append(card);
        }
        if (!items.length) board.append(this.el('p', 'empty', '冰箱上还是空的。贴一张便利贴，或点击右上角一键同步让角色给你留一句话。'));
        const controls = this.button('一键同步', () => this.batchPhoneEditor(this.state), 'outline');
        return this.el('div', 'screen notes-screen', this.heading('共享冰箱贴', 'FRIDGE NOTES', controls), queueEntry(this,state), composer, board);
    }

    fortuneView(state) {
        const act = (name, data) => extraAction(this, state, name, data);
        const actors = (state.people || []).filter(person => person.id !== PLAYER);
        const primary = actors.find(person => person.current) || actors[0] || { id: '', name: state.cardName || '此刻' };
        if (!this.fortuneActorId || !actors.some(a => a.id === this.fortuneActorId)) this.fortuneActorId = primary.id;
        const activeActor = actors.find(a => a.id === this.fortuneActorId) || primary;
        const dateKey = fortuneDate(state.rpTime);
        const seedText = `${dateKey}::${activeActor.name}::${state.scope || ''}`;
        let hash = 2166136261;
        for (let i = 0; i < seedText.length; i++) { hash ^= seedText.charCodeAt(i); hash = Math.imul(hash, 16777619); }
        const pick = (arr, salt = 0) => arr[Math.abs((hash >>> 0) + salt * 2654435761) % arr.length];
        const tiers = [
            { name: '上上签', sub: '万事顺遂 · 心动加倍', badge: 'best' },
            { name: '上吉', sub: '宜靠近 · 会有好消息', badge: 'good' },
            { name: '中吉', sub: '平淡里有温柔伏笔', badge: 'mid' },
            { name: '小吉', sub: '慢一点反而更合拍', badge: 'calm' },
            { name: '平签', sub: '宜留白 · 顺其自然', badge: 'calm' },
        ];
        const goodPool = ['买热可可', '主动发一条晚安', '一起去便利店散步', '翻翻旧合照', '点一份平时舍不得吃的甜点', '听一首老歌', '给对方留张纸条', '趁雨停前出门走走', '把心里话直说出来', '早点关灯休息'];
        const badPool = ['熬夜刷手机', '口是心非', '独自生闷气', '空腹喝冰咖啡', '把回复拖到明天', '胡思乱想', '忘记带伞', '临时爽约'];
        const itemsPool = ['暖手宝', '薄荷糖', '拍立得相纸', '便利店关东煮', '银色耳夹', '旧书签', '热拿铁', '毛绒钥匙扣', '蓝莓汽水', '手写明信片'];
        const colorsPool = ['奶油杏', '雾霾蓝', '海盐白', '焦糖棕', '樱花粉', '鼠尾草绿', '月光银'];
        const linesPool = [
            '今天适合把藏在嘴边的小事说出来，对方比你想象得更愿意听。',
            '别急着赶路，转角或下一条消息里藏着让人嘴角上扬的细节。',
            '一点不经意的偏爱，会比盛大的承诺更让人记很久。',
            '如果忽然想起某个人，不妨现在就发一条毫无目的的废话。',
            '今天的气场很适合分享同一副耳机，或者同一杯温热的饮料。',
            '稍微放慢节奏，今晚的晚风和聊天都会格外温柔。',
        ];
        const tier = pick(tiers, 1);
        const good1 = pick(goodPool, 2);
        let good2 = pick(goodPool, 3); if (good2 === good1) good2 = goodPool[(goodPool.indexOf(good1) + 1) % goodPool.length];
        const bad1 = pick(badPool, 4);
        let bad2 = pick(badPool, 5); if (bad2 === bad1) bad2 = badPool[(badPool.indexOf(bad1) + 1) % badPool.length];
        const luckyItem = pick(itemsPool, 6);
        const luckyColor = pick(colorsPool, 7);
        const omen = pick(linesPool, 8);
        const shareText = `【今日运势 · ${tier.name}】\n日期：${dateKey}\n宜：${good1}、${good2}\n忌：${bad1}、${bad2}\n幸运小物：${luckyItem}（${luckyColor}）\n签语：${omen}`;
        const selector = actors.length > 1 ? this.select(actors.map(a => [a.id, `与 ${a.name} 的今日签`]), activeActor.id) : null;
        if (selector) selector.onchange = () => { this.fortuneActorId = selector.value; this.render(this.state); };
        const card = this.el('section', `fortune-card ${tier.badge}`,
            this.el('div', 'fortune-card-top', this.el('span', 'fortune-date', dateKey), this.el('span', 'fortune-zero-api', '纯本地 · 0 API')),
            this.el('div', 'fortune-tier', this.el('h2', '', tier.name), this.el('small', '', tier.sub)),
            this.el('div', 'fortune-yiji',
                this.el('div', 'fortune-col good', this.el('strong', '', '宜'), this.el('p', '', `${good1} / ${good2}`)),
                this.el('div', 'fortune-col bad', this.el('strong', '', '忌'), this.el('p', '', `${bad1} / ${bad2}`))),
            this.el('div', 'fortune-meta',
                this.el('span', '', `幸运小物 · ${luckyItem}`),
                this.el('span', '', `幸运色 · ${luckyColor}`)),
            this.el('p', 'fortune-omen', `“${omen}”`),
            this.el('div', 'fortune-actions',
                actors.length ? this.button(`发给 ${activeActor.name} 当开场白`, () => act('sendFortune', { actorId: activeActor.id, text: shareText }), 'primary') : null,
                this.button('复制签文', async () => {
                    try { await this.host.navigator.clipboard.writeText(shareText); this.notice('今日签文已复制'); }
                    catch { this.notice('已生成今日签文，可手动长按复制'); }
                }, 'outline')));
        return this.el('div', 'screen fortune-screen', this.heading('抽签小馆', 'DAILY FORTUNE'), selector ? this.el('div', 'fortune-picker', selector) : null, card);
    }

    sleepView(state) {
        const act = (name, data) => extraAction(this, state, name, data);
        const sleep = state.prefs?.sleep || { logs: [] };
        const logs = [...(sleep.logs || [])];
        const actors = (state.people || []).filter(person => person.id !== PLAYER);
        const now = new Date();
        const nowText = state.rpTime || now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
        const parseHour = text => {
            const match = String(text || '').match(/(\d{1,2}):(\d{2})/);
            if (match) return Number(match[1]);
            if (/凌晨|半夜|深夜/.test(String(text || ''))) return 2;
            return state.rpTime ? -1 : now.getHours();
        };
        const isLateNow = parseHour(nowText) >= 0 && parseHour(nowText) < 5;
        const lateDays = logs.filter(item => item.late || item.type === 'warning').length;
        const warningCount = logs.filter(item => item.type === 'warning').length;
        const addLog = async (type, target = state.context?.name1 || '我', note = '', late = false) => {
            const next = [{ id: this.host.crypto.randomUUID(), type, target, time: nowText, note, late, stamp: Date.now() }, ...logs];
            await act('saveSleep', { sleep: { logs: next } });
        };
        const openWarnDialog = (presetActor = '', presetNote = '') => {
            const targetSelect = this.select(actors.length ? actors.map(a => [a.name, a.name]) : [['对方', '对方']], presetActor || actors[0]?.name || '对方');
            const noteInput = this.input('text', presetNote || '深夜还不睡觉，已记一笔熬夜警告！', '警告理由');
            dialog(this, state, '记一笔熬夜警告', this.el('div', 'form', this.el('label', 'field', '对象', targetSelect), this.el('label', 'field', '备注', noteInput)), () => addLog('warning', targetSelect.value, noteInput.value.trim() || '熬夜抓包', true));
        };
        const lateCaught = (state.rows || []).filter(row => {
            if (row.kind !== 'message' || row.speakerId === PLAYER) return false;
            const match = String(row.rpTime || '').match(/(\d{1,2}):(\d{2})/);
            if (match) { const h = Number(match[1]); return h >= 0 && h < 5; }
            if (/凌晨|深夜|半夜/.test(String(row.rpTime || ''))) return true;
            if(row.rpTime)return false;
            const h = new Date(row.stamp || 0).getHours();
            return h >= 0 && h < 5;
        }).slice(0, 3);
        const hero = this.el('section', 'sleep-hero',
            this.el('div', 'sleep-stat', this.el('strong', '', String(logs.length)), this.el('small', '', '累计打卡')),
            this.el('div', 'sleep-stat', this.el('strong', '', String(lateDays)), this.el('small', '', '熬夜记录')),
            this.el('div', 'sleep-stat', this.el('strong', '', String(warningCount)), this.el('small', '', '熬夜警告')));
        const quickBar = this.el('div', 'sleep-actions',
            this.button('早安打卡', () => addLog('morning', state.context?.name1 || '我', '新的一天开始啦', false), 'primary'),
            this.button('晚安打卡', () => addLog('night', state.context?.name1 || '我', isLateNow ? '有点熬夜了，赶紧睡' : '准时盖被子', isLateNow), 'outline'),
            this.button('熬夜警告', () => openWarnDialog(), 'outline danger'));
        const caughtBox = lateCaught.length ? this.el('section', 'sleep-caught',
            this.el('h3', '', '深夜活跃抓包（00:00–05:00）'),
            ...lateCaught.map(row => this.el('div', 'sleep-caught-row',
                this.el('div', 'list-info', this.el('strong', '', `${row.speaker} · ${row.rpTime || new Date(row.stamp).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`), this.el('small', '', row.text.slice(0, 48))),
                this.button('记警告', () => openWarnDialog(row.speaker, `凌晨发消息：“${row.text.slice(0, 24)}”`), 'link danger')))) : null;
        const typeMeta = { morning: ['早安', 'morning'], night: ['晚安', 'night'], warning: ['熬夜警告', 'warning'] };
        const list = this.el('div', 'list');
        for (const item of logs) {
            const [badge, cls] = typeMeta[item.type] || ['打卡', 'night'];
            list.append(this.el('div', `sleep-row ${cls}`,
                this.el('span', `sleep-badge ${cls}`, badge),
                this.el('div', 'list-info', this.el('strong', '', `${item.target || '我'} · ${item.time || ''}`), this.el('small', '', item.note || (item.late ? '深夜熬夜中' : '作息良好'))),
                stageButton(this,state,'sleep',item.id),
                this.button('删', () => act('saveSleep', { sleep: { logs: logs.filter(entry => entry.id !== item.id) } }), 'link danger')));
        }
        if (!logs.length) list.append(this.el('p', 'empty', '还没有作息打卡记录。点上方“早安 / 晚安”开始记录，或给深夜不睡的角色发一张熬夜警告。'));
        return this.el('div', 'screen sleep-screen', this.heading('作息打卡', 'SLEEP & NIGHT WATCH'), queueEntry(this,state), hero, quickBar, caughtBox, list);
    }

    hotsearchView(state) {
        const act = (name, data) => extraAction(this, state, name, data);
        const items = [...(state.prefs?.hotsearch || [])];
        const openAdd = () => {
            const title = this.input('text', '', '热搜词条标题');
            const badge = this.select([['爆', '爆'], ['热', '热'], ['新', '新'], ['沸', '沸'], ['', '无角标']], '热');
            const heat = this.input('text', '186万', '热度值，如 248万');
            const summary = this.el('textarea'); summary.rows = 2; summary.placeholder = '简短事件梗概';
            const comment = this.input('text', '', '可选：一条路人热评');
            dialog(this, state, '新增热搜词条', this.el('div', 'form', title, badge, heat, summary, comment), async () => {
                if (!title.value.trim()) return;
                const next = [{ id: this.host.crypto.randomUUID(), title: title.value.trim(), badge: badge.value, heat: heat.value.trim() || '120万', summary: summary.value.trim(), comments: comment.value.trim() ? [{ nickname: '吃瓜群众', text: comment.value.trim() }] : [], rpTime: state.rpTime || '' }, ...items];
                await act('saveHotsearch', { items: next });
            });
        };
        const list = this.el('div', 'hotsearch-list');
        items.slice(0, 10).forEach((item, index) => {
            const rank = index + 1;
            const badgeClass = item.badge === '爆' ? 'boom' : item.badge === '新' ? 'new' : item.badge === '沸' ? 'boil' : 'hot';
            const detail = this.el('details', 'hotsearch-item',
                this.el('summary', 'hotsearch-head',
                    this.el('span', `hotsearch-rank${rank <= 3 ? ` top-${rank}` : ''}`, String(rank)),
                    this.el('span', 'hotsearch-title', item.title),
                    item.badge ? this.el('span', `hotsearch-badge ${badgeClass}`, item.badge) : null,
                    this.el('small', 'hotsearch-heat', item.heat || '')),
                this.el('div', 'hotsearch-body',
                    item.summary ? this.el('p', 'hotsearch-summary', item.summary) : null,
                    ...(item.comments || []).map(c => this.el('div', 'hotsearch-comment', this.el('strong', '', `${c.nickname}：`), this.el('span', '', c.text))),
                    this.el('div', 'hotsearch-foot', this.el('small', '', item.rpTime || '实时更新'),
                        stageButton(this,state,'hotsearch',item.id),
                        this.button('移除', () => act('saveHotsearch', { items: items.filter(entry => entry.id !== item.id) }), 'link danger'))));
            list.append(detail);
        });
        if (!items.length) list.append(this.el('p', 'empty', '热搜榜暂时安静。点右上角“一键刷新”按当前世界观生成实时热搜，或手动新增词条。'));
        const controls = this.el('div', 'actions', this.button('一键刷新', () => this.batchPhoneEditor(this.state), 'outline'), this.button('新增', openAdd, 'primary'));
        return this.el('div', 'screen hotsearch-screen', this.heading('实时热搜榜', 'TRENDING TOP 10', controls), queueEntry(this,state), list);
    }

    radarView(state) {
        const act = (name, data) => extraAction(this, state, name, data);
        const items = [...(state.prefs?.radar || [])];
        const actors = (state.people || []).filter(person => person.id !== PLAYER);
        const openAdd = () => {
            const nameInput = this.input('text', actors[0]?.name || '', '角色名');
            const locInput = this.input('text', '', '此刻所在地点，如：图书馆三楼');
            const statusInput = this.input('text', '', '正在干嘛，如：低头赶论文');
            const batteryInput = this.input('number', '68', '电量 0-100'); batteryInput.min = '0'; batteryInput.max = '100';
            const updatedInput = this.input('text', '刚刚', '更新时间，如：12分钟前');
            dialog(this, state, '更新好友行程卡片', this.el('div', 'form',
                this.el('label', 'field', '好友名称', nameInput),
                this.el('label', 'field', '所在地点', locInput),
                this.el('label', 'field', '此刻状态', statusInput),
                this.el('label', 'field', '手机电量 (%)', batteryInput),
                this.el('label', 'field', '更新时间', updatedInput)), async () => {
                if (!nameInput.value.trim()) return;
                const next = [{ id: this.host.crypto.randomUUID(), name: nameInput.value.trim(), location: locInput.value.trim() || '附近', status: statusInput.value.trim() || '在线', battery: Math.min(100, Math.max(0, Number(batteryInput.value) || 0)), updated: updatedInput.value.trim() || '刚刚', rpTime: state.rpTime || '' }, ...items.filter(entry => entry.name !== nameInput.value.trim())];
                await act('saveRadar', { items: next });
            });
        };
        const list = this.el('div', 'radar-list');
        for (const item of items) {
            const matched = actors.find(a => a.name === item.name || a.aliases?.includes(item.name));
            const low = (Number(item.battery) || 0) <= 25;
            const card = this.el('article', 'radar-card',
                this.el('div', 'radar-card-top',
                    matched ? this.avatar(matched) : this.el('span', 'radar-avatar-fallback', (item.name || '?')[0]),
                    this.el('div', 'list-info',
                        this.el('strong', '', item.name),
                        this.el('small', '', `📍 ${item.location || '附近'} · ${item.updated || '刚刚'}`)),
                    this.el('span', `radar-battery${low ? ' low' : ''}`, `${item.battery ?? 72}%`)),
                this.el('p', 'radar-status', item.status || '暂无状态说明'),
                this.el('div', 'radar-card-foot',
                    stageButton(this,state,'radar',item.id),
                    matched ? this.button('发消息查岗', () => this.navigate('chat', threadKey([PLAYER, matched.id])), 'outline') : null,
                    this.button('删除', () => act('saveRadar', { items: items.filter(entry => entry.id !== item.id) }), 'link danger')));
            list.append(card);
        }
        if (!items.length) list.append(this.el('p', 'empty', '还没有开启行程共享的好友。点右上角“一键刷新”获取角色此刻定位与电量，或手动添加。'));
        const controls = this.el('div', 'actions', this.button('一键刷新', () => this.batchPhoneEditor(this.state), 'outline'), this.button('添加', openAdd, 'primary'));
        return this.el('div', 'screen radar-screen', this.heading('查岗雷达', 'LIVE LOCATION & BATTERY', controls), queueEntry(this,state), list);
    }

    highlightsView(state) {
        const act = (name, data) => extraAction(this, state, name, data);
        const items = [...(state.prefs?.highlights || [])];
        if (!this.highlightFilter) this.highlightFilter = 'all';
        const tabs = [['all', '全部'], ['chat', '聊天'], ['post', '动态'], ['transfer', '转账'], ['manual', '手记']];
        const filterBar = this.el('div', 'treehole-tabs', ...tabs.map(([id, label]) => this.button(label, () => { this.highlightFilter = id; this.render(this.state); }, `chip${this.highlightFilter === id ? ' active' : ''}`)));
        const openPicker = () => {
            const candidates = (state.rows || []).filter(row => ['message', 'post'].includes(row.kind) && row.text).slice(0, 30);
            const list = this.el('div', 'list');
            for (const row of candidates) {
                const exists = items.some(item => item.sourceId === row.id);
                const isTransfer = Boolean(row.payload?.components?.some(c => c.type === 'pay' || c.type === 'red'));
                const kind = row.kind === 'post' ? 'post' : isTransfer ? 'transfer' : 'chat';
                const btn = this.button(exists ? '已收藏' : '收藏', async () => {
                    if (exists) return;
                    const next = [{ id: this.host.crypto.randomUUID(), sourceId: row.id, speaker: row.speaker, text: row.text, kind, tag: kind === 'post' ? '动态高光' : kind === 'transfer' ? '转账瞬间' : '心动台词', note: '', rpTime: row.rpTime || state.rpTime || '', stamp: Date.now() }, ...items];
                    this.closeDialog();
                    await act('saveHighlights', { items: next });
                }, exists ? 'link' : 'outline');
                btn.disabled = exists;
                list.append(this.el('div', 'highlight-pick-row', this.el('div', 'list-info', this.el('strong', '', `${row.speaker} · ${row.kind === 'post' ? '动态' : '聊天'}`), this.el('small', '', row.text.slice(0, 64))), btn));
            }
            if (!candidates.length) list.append(this.el('p', 'empty', '当前还没有可挑选的聊天或动态记录。'));
            dialog(this, state, '从聊天 / 动态挑选高光', list);
        };
        const openManual = () => {
            const speaker = this.input('text', state.cardName || '我', '人物');
            const tag = this.input('text', '心动瞬间', '标签，如：深夜告白 / 转账截图');
            const text = this.el('textarea'); text.rows = 3; text.placeholder = '记下最戳人的一句台词或瞬间…';
            const note = this.input('text', '', '可选：给这条回忆写一句批注');
            dialog(this, state, '手动收藏一条高光', this.el('div', 'form', speaker, tag, text, note), async () => {
                if (!text.value.trim()) return;
                const next = [{ id: this.host.crypto.randomUUID(), sourceId: '', speaker: speaker.value.trim() || '未知', text: text.value.trim(), kind: 'manual', tag: tag.value.trim() || '回忆碎片', note: note.value.trim(), rpTime: state.rpTime || '', stamp: Date.now() }, ...items];
                await act('saveHighlights', { items: next });
            });
        };
        const visible = this.highlightFilter === 'all' ? items : items.filter(item => item.kind === this.highlightFilter);
        const reel = this.el('div', 'highlights-reel');
        visible.forEach((item, idx) => {
            const frame = this.el('article', 'film-frame',
                this.el('div', 'film-meta', this.el('span', 'film-index', `NO.${String(visible.length - idx).padStart(2, '0')}`), this.el('span', 'film-tag', item.tag || '心动瞬间'), this.el('small', '', item.rpTime || '')),
                this.el('blockquote', 'film-quote', item.text),
                this.el('div', 'film-foot',
                    this.el('span', '', `— ${item.speaker || '未知'}${item.note ? ` · ${item.note}` : ''}`),
                    stageButton(this,state,'highlights',item.id),
                    this.button('移出', () => act('saveHighlights', { items: items.filter(entry => entry.id !== item.id) }), 'link danger')));
            reel.append(frame);
        });
        if (!visible.length) reel.append(this.el('p', 'empty', '回忆胶卷还是空的。可以在聊天里长按消息点“存高光”，或点右上角从聊天/动态一键挑选（0 API 消耗）。'));
        const controls = this.el('div', 'actions', this.button('挑选收藏', openPicker, 'outline'), this.button('手记', openManual, 'primary'));
        return this.el('div', 'screen highlights-screen', this.heading('高光胶卷', 'MEMORY REEL · 0 API', controls), queueEntry(this,state), filterBar, reel);
    }

}
const EXTRA_VIEWS=Object.fromEntries(EXTRA_APPS.map(key=>[key,(p,state)=>{
    const data=Object.fromEntries(['notes','hotsearch','radar','highlights'].map(k=>[k,extraItems(state.prefs.extra,k,state.trail)]));
    data.sleep={logs:extraItems(state.prefs.extra,'sleep',state.trail)};
    return ExtraViews.prototype[key+'View'].call(p,{...state,people:state.people.filter(person=>!contactDeleted(person,state.prefs)),prefs:{...state.prefs,...data}});
}]));
module.exports={EXTRA_VIEWS,extraAction};
