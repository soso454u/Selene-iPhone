const { cleanLife, lifeItems, ORDER_CATEGORIES, ORDER_STATES, wishRef, lifeNoteText, pendingLifeNotes, anonymousIdentity } = require('./life-data.cjs');
const { PLAYER } = require('./domain.cjs');
const { contactDeleted } = require('./conversations.cjs');
const { moneyText } = require('./wallet.cjs');
const { countdownSummary } = require('./countdown.cjs');

const field = (p, label, control) => p.el('label','field',p.el('span','',label),control);
const textInput = (p, value, placeholder, max) => {
    const input = p.input('text', value || '', placeholder); input.maxLength = max; return input;
};
const textArea = (p,value,placeholder,max) => {
    const input = p.el('textarea'); input.value = value || ''; input.placeholder = placeholder; input.maxLength = max; input.rows = 3; return input;
};
const scoped=(state,extra={})=>({scope:state.scope,tail:state.trail.tail,...extra});
function lifeDialog(p,state,title,body) {
    p.dialog(title,body);
    if (p.pop?.dataset) { p.pop.dataset.lifeScope=state.scope; p.pop.dataset.lifeTail=state.trail.tail; }
}
const save = (p,state,kind,operation,extra={}) => p.action('lifeSave',scoped(state,{kind,operation,...extra}));
const categoryIcon={takeout:'orders',express:'gift',ticket:'bookmark'};
const empty=(p,icon,title,detail)=>p.el('div','life-empty',p.el('span','life-empty-icon',p.icon(icon)),p.el('strong','',title),p.small(detail));
const groupTitle=(p,title,detail='')=>p.el('div','life-group-title',p.el('strong','',title),detail?p.el('small','',detail):null);
function saveButton(p,label,submit) {
    const button = p.button(label,async () => {
        const opened = p.pop;
        button.disabled = true;
        try { if (await submit() && p.pop === opened) p.closeDialog(); }
        finally { button.disabled = false; }
    },'primary');
    return button;
}
function removeItem(p,state,kind,item) {
    lifeDialog(p,state,'移除此记录？',p.el('div','form',p.small(item.title),p.small('仅移除当前聊天的这条生活记录，不修改酒馆正文。'),saveButton(p,'确认移除',() => save(p,state,kind,'delete',{id:item.id}))));
}
function evidence(p, item) {
    if (!item.link) return p.el('small','life-origin',item.referenceOnly?'作者收藏 · 未确认约定':'手动记录');
    const details=p.el('details','life-evidence',p.el('summary','',p.icon('link'),`剧情原文 · 第 ${item.link.anchor.length} 楼`),p.el('blockquote','',item.link.quote));
    return details;
}
function linkEntry(p,state,section='all') {
    const button=p.button('',()=>storyExtract(p,state,section),'life-link-entry','从近期剧情提取生活记录');
    button.append(p.el('span','life-link-icon',p.icon('spark')),p.el('span','life-link-copy',p.el('strong','','从剧情提取')),p.icon('right'));
    return button;
}
function storyExtract(p,state,section) {
    const choose=p.select([['all','共同清单与生活订单'],['wishlist','仅共同清单'],['orders','仅生活订单']],section);
    const feedback=p.el('p','small','');
    const run=p.button('读取近期剧情（AI）',async()=>{
        const opened=p.pop;
        run.disabled=true; choose.disabled=true; feedback.textContent='正在读剧情，还没有保存任何东西…';
        try {
            const result=await p.action('lifeSuggest',scoped(state,{section:choose.value}));
            if (p.pop!==opened) return;
            if (result===false) { feedback.textContent='本次未能提取，请查看手机提示。'; return; }
            if (!result?.items.length) { feedback.textContent=result?.noSource?'近期正文里没有读到剧情。可到设置 → 正文同步检查正文识别标签。':`没有找到新的记录。${result?.duplicates?` 已跳过 ${result.duplicates} 条重复记录。`:''}${result?.rejected?` ${result.rejected} 条在正文里找不到原话，没有列出。`:''}`; return; }
            storyPreview(p,state,result);
        } finally { run.disabled=false; choose.disabled=false; }
    },'primary');
    lifeDialog(p,state,'剧情生活联动',p.el('div','form life-extract-form',p.small('点下面的按钮才会请求一次模型，读最近 8 条正文（最多 12000 字）。不读世界书、角色的私人手机和思考过程，也不改正文。'),field(p,'提取范围',choose),p.small('AI 只给建议，核对原文后由你勾选保存。钱包金额和剧情天气不在这里提取。'),feedback,run));
}
function storyPreview(p,state,result) {
    const selected=new Set();
    const rows=p.el('div','life-preview-list');
    const summary=p.el('small','small','已选择 0 条');
    const syncSelection=()=>{summary.textContent=`已选择 ${selected.size} / ${result.items.length} 条`;submit.disabled=!selected.size;};
    const submit=saveButton(p,'保存所选记录',()=>p.action('lifeImport',scoped(state,{preview:result.id,ids:[...selected]})));
    submit.disabled=true;
    const checkboxes=[];
    for (const candidate of result.items) {
        const item=candidate.item;
        const check=p.input('checkbox',false);
        check.setAttribute('aria-label','选择 '+item.title);
        check.onchange=()=>{if (check.checked) selected.add(candidate.id);else selected.delete(candidate.id);syncSelection();};
        checkboxes.push([check,candidate.id]);
        const similar=lifeItems(state.life,candidate.kind,state.trail).some(row=>row.title.trim()===item.title.trim() && (candidate.kind==='wishlist'||row.category===item.category));
        const meta=candidate.kind==='wishlist'?[item.targetDate,item.note]:[ORDER_CATEGORIES[item.category],item.status,item.amount?'¥'+item.amount:'',item.detail];
        rows.append(p.el('article','life-candidate',p.el('label','life-candidate-head',check,p.el('span','',p.el('small','life-origin',candidate.kind==='wishlist'?'共同清单':'生活订单'),p.el('strong','life-item-title',item.title))),p.el('p','life-order-detail',meta.filter(Boolean).join(' · ')||'没有更多信息'),
            similar?p.small('已有同名记录，请核对是否为同一事项。保存将新增一条，不覆盖现有记录。'):null,
            p.el('div','life-candidate-evidence',p.el('small','',`原文 · 第 ${candidate.link.anchor.length} 楼`),p.el('blockquote','',candidate.link.quote))));
    }
    const all=p.button('全选 / 清空',()=>{const next=selected.size!==result.items.length;for(const [check,id] of checkboxes){check.checked=next;if(next)selected.add(id);else selected.delete(id);}syncSelection();},'link');
    lifeDialog(p,state,'核对剧情里的记录',p.el('div','form life-extract-form',p.small('这些是 AI 的建议，不一定准确。对照原文看一眼，只会保存你勾选的。'),result.rejected||result.duplicates?p.small(`${result.rejected||0} 条找不到原话没有列出，${result.duplicates||0} 条重复的已跳过。`):null,
        p.el('div','life-order-meta',summary,all),rows,submit));
}
const contacts=(state)=> (state.people||[]).filter(person=>person.id!==PLAYER&&!contactDeleted(person,state.prefs));
function queueAction(p,state,data){return p.action('lifeQueue',scoped(state,data));}
function stageLife(p,state,kind,id){
    const summary=lifeNoteText(state.life||cleanLife(state.prefs?.life),kind,id,state.trail,state.prefs?.extra);
    if(!summary)return;
    const audience=p.select([[PLAYER,'只有我'],...contacts(state).map(person=>[person.id,'我和 '+person.name])],PLAYER);
    lifeDialog(p,state,'选入正文',p.el('div','form',p.small('下次你在酒馆发消息时，只会把下面这句话一起带给模型，不会带上整页内容。'),p.el('blockquote','life-note-preview',summary),field(p,'谁会知道',audience),p.small('选了角色，就等于告诉模型这位角色知道这件事。发出去以后再删记录，正文里已有的那句不会消失。'),saveButton(p,'确定，下次带上',()=>queueAction(p,state,{operation:'add',kind,id,summary,audience:audience.value}))));
}
function queueEntry(p,state){
    const items=pendingLifeNotes(state.life||cleanLife(state.prefs?.life),state.trail,state.prefs?.extra);
    if(!items.length)return null;
    const button=p.button('',()=>{
        if (p.openOutbox) { p.openOutbox(); return; }
        lifeDialog(p,state,'故事待同步',p.el('div','form',...items.map(item=>p.el('div','life-card',p.el('p','',item.summary),p.small('知情：'+item.audience.join('、')),saveButton(p,'移除',()=>queueAction(p,state,{operation:'cancel',id:item.id})))),saveButton(p,'全部移除',()=>queueAction(p,state,{operation:'clear'}))));
    },'life-summary-entry',`故事待同步 ${items.length} 条，点开查看`);
    button.append(p.icon('sync'),p.el('span','','故事待同步'),p.el('strong','',String(items.length)));
    return button;
}
const stageButton=(p,state,kind,id)=>{
    const queued=pendingLifeNotes(state.life||cleanLife(state.prefs?.life),state.trail,state.prefs?.extra).some(item=>item.kind===kind&&item.refId===id);
    return p.button(queued?'已就绪 ✓':'带入故事',()=>stageLife(p,state,kind,id),queued?'link is-staged':'link');
};
function wishlistEditor(p,state,item,day='') {
    const title = textInput(p,item?.title,'例如：一起去海边看日落',120);
    const note = textArea(p,item?.note,'记录约定或愿望的细节',200);
    const date = p.input('date',item?.targetDate || day); date.min='0001-01-01'; date.max='9999-12-31';
    lifeDialog(p,state,item ? '编辑共同约定' : '新增共同约定',p.el('div','form',field(p,'愿望 / 约定',title),field(p,'备注（选填）',note),field(p,'目标日期（选填）',date),
        p.small('完整日期可关联桌面倒计时；不确定年份时可以留空。'),item?.link?evidence(p,item):null,
        saveButton(p,'保存愿望',() => save(p,state,'wishlist',item ? 'edit' : 'add',{id:item?.id,item:{title:title.value,note:note.value,targetDate:date.value}}))));
}
function wishlistRow(p,state,item) {
    const check=p.input('checkbox',item.done);
    check.setAttribute('aria-label',`${item.done?'取消完成':'完成'}：${item.title}`);
    check.onchange=async()=>{check.disabled=true;const ok=await save(p,state,'wishlist','toggle',{id:item.id,done:check.checked});if(!ok)check.checked=item.done;check.disabled=false;};
    const copy=p.button('',()=>wishlistEditor(p,state,item),'life-item-copy',`编辑 ${item.title}`);
    copy.append(p.el('strong','life-item-title',item.title),...(item.note?[p.el('small','small',item.note)]:[]));
    const ref=wishRef(state.scope,item.id), linked=p.settings.homeWidgets.some(widget=>widget.wishRef?.id===ref.id&&widget.wishRef.scopeKey===ref.scopeKey);
    const widget=item.targetDate?p.button(linked?'已关联桌面':'添加倒计时',()=>p.action('lifeWidget',scoped(state,{id:item.id})),'life-widget-button'):null;
    if (widget) widget.disabled=linked;
    const countdown=item.targetDate?countdownSummary(item.targetDate,'story',state.rpTime):null;
    return p.el('article',`life-wish-card${item.done?' is-done':''}`,p.el('div','life-wish-row',check,copy,p.iconButton('trash','移除约定',()=>removeItem(p,state,'wishlist',item))),
        countdown?p.el('div','life-date-row',p.el('span','',p.icon('calendar'),item.targetDate),p.el('strong','',item.done?'已完成':countdown.main),widget):null,evidence(p,item),stageButton(p,state,'wishlist',item.id));
}
function wishlistView(p,state) {
    const items=lifeItems(state.life,'wishlist',state.trail),done=items.filter(item=>item.done).length;
    const progress=p.el('progress','life-progress');progress.max=Math.max(1,items.length);progress.value=done;progress.setAttribute('aria-label','共同清单完成度');
    const hero=p.el('section','life-hero life-wish-hero',p.el('div','life-hero-top',p.el('span','life-kicker','我们的约定'),p.el('span','life-hero-mark',p.icon('heart'))),
        p.el('div','life-wish-progress-text',p.el('strong','life-hero-value',`${done} / ${items.length}`),p.el('span','','已经一起完成')),progress,p.small(items.length?`还有 ${items.length-done} 件想一起做的事`:'把平凡的小事，慢慢变成共同回忆。'));
    const pending=items.filter(item=>!item.done),finished=items.filter(item=>item.done);
    return p.el('div','screen life-screen life-wishlist',p.heading('共同清单','',p.el('div','actions',p.helpButton?.('共同清单','手动记录跟着当前聊天保存。从剧情提取的记录，对应的那楼被改掉或换掉后会先隐藏。','在记录上点「选入正文」，可在下次发消息时带给模型。设好完整日期的约定可添加关联桌面倒计时。'),p.iconButton('add','新增约定',()=>wishlistEditor(p,state)))),hero,p.el('div','life-inline-actions',linkEntry(p,state,'wishlist'),queueEntry(p,state)),
        items.length?null:empty(p,'heart','收藏你们的约定','点击 ＋ 新建，或从剧情提取。'),
        pending.length?groupTitle(p,'想要一起完成',String(pending.length)):null,...pending.map(item=>wishlistRow(p,state,item)),
        finished.length?groupTitle(p,'已经完成',String(finished.length)):null,...finished.map(item=>wishlistRow(p,state,item)));
}

function orderEditor(p,state,item,category='takeout',day='') {
    const cat=p.select(Object.entries(ORDER_CATEGORIES),item?.category||category);
    const title=textInput(p,item?.title,'例如：热拿铁 × 2 / 晚场电影票',80);
    const detail=textArea(p,item?.detail,'商品、座位号、物流或其他说明',240);
    const status=p.select(ORDER_STATES[cat.value].map(value=>[value,value]),item?.status||ORDER_STATES[cat.value][0]);
    const amount=textInput(p,item?.amount==null?'':(item.amount/100).toFixed(2),'选填，例如 38.00',20);amount.inputMode='decimal';
    const date=p.input('date',item?.targetDate||day);date.min='0001-01-01';date.max='9999-12-31';
    cat.onchange=()=>status.replaceChildren(...ORDER_STATES[cat.value].map(value=>{const option=p.el('option','',value);option.value=value;return option;}));
    lifeDialog(p,state,item?'编辑生活卡片':'新增生活卡片',p.el('div','form',field(p,'分类',cat),field(p,'标题',title),field(p,'详情（选填）',detail),field(p,'状态',status),field(p,'哪天送到或使用（选填）',date),field(p,'金额 · ¥（选填）',amount),item?.link?evidence(p,item):null,
        saveButton(p,'保存卡片',()=>save(p,state,'orders',item?'edit':'add',{id:item?.id,item:{category:cat.value,title:title.value,detail:detail.value,status:status.value,amount:amount.value,targetDate:date.value}}))));
}
function orderProgress(p,item) {
    const steps=ORDER_STATES[item.category].filter(status=>!['已取消','状态未知'].includes(status));
    const index=steps.indexOf(item.status);
    if (index<0) return null;
    return p.el('div','life-order-progress',...steps.map((label,i)=>p.el('span',`life-order-step${i<=index?' reached':''}${i===index?' current':''}`,p.el('i',''),p.el('small','',label))));
}
const TAKEOUT_MENU = [
    { cat: 'drink', label: '热饮奶茶', items: [
        { name: '热桂花乌龙拿铁', price: '22.00', tag: '暖胃推荐' },
        { name: '黑糖姜茶（少甜）', price: '18.00', tag: '驱寒' },
        { name: '芋泥波波热奶茶', price: '24.00', tag: '治愈甜饮' },
        { name: '冰美式（特浓）', price: '19.00', tag: '提神' },
    ] },
    { cat: 'supper', label: '夜宵热食', items: [
        { name: '鲜虾馄饨面', price: '32.00', tag: '热汤' },
        { name: '皮蛋瘦肉粥 + 油条', price: '26.00', tag: '好消化' },
        { name: '烤串小份拼盘', price: '45.00', tag: '深夜放纵' },
        { name: '日式豚骨拉面', price: '38.00', tag: '热腾腾' },
    ] },
    { cat: 'care', label: '关怀急送', items: [
        { name: '感冒灵 + 退热贴', price: '34.00', tag: '应急' },
        { name: '暖宝宝贴一盒', price: '16.00', tag: '保暖' },
        { name: '电解质水 × 2', price: '14.00', tag: '补水' },
        { name: '润喉糖 + 维 C', price: '21.00', tag: '护嗓' },
    ] },
    { cat: 'sweet', label: '甜点鲜花', items: [
        { name: '草莓奶油小蛋糕', price: '36.00', tag: '开心加倍' },
        { name: '焦糖海盐可颂', price: '18.00', tag: '酥脆' },
        { name: '香槟玫瑰小束', price: '68.00', tag: '仪式感' },
        { name: '马卡龙 4 枚礼盒', price: '48.00', tag: '精致' },
    ] },
];
const TAKEOUT_NOTE_CHIPS = ['趁热吃，别顾着忙', '加倍温暖，快点好起来', '不许熬夜啦', '放门口就好，不用下楼', '偷偷犒劳你'];

function openTakeoutShop(p, state) {
    const list = contacts(state);
    if (!list.length) {
        p.notice('先添加一位角色联系人，再给 TA 点外卖投喂。', true);
        return;
    }
    let activeCat = TAKEOUT_MENU[0].cat;
    let selectedItems = [];
    const recipient = p.select(list.map(person => [person.id, person.name]), list.find(person => person.current)?.id || list[0].id);
    const customName = textInput(p, '', '或者写想点的东西（如：学校南门栗子）', 60);
    const customPrice = textInput(p, '', '金额（选填）', 16);
    customPrice.inputMode = 'decimal';
    const note = textArea(p, '', '外卖小票备注（TA 会看到哦）', 120);
    const body = p.el('div', 'form tk-shop');
    const summaryBar = p.el('div', 'tk-summary');
    const menuArea = p.el('div', 'tk-menu-area');
    const catBar = p.el('div', 'tk-cat-bar');
    const submit = p.button('立即下单投喂', async () => {
        const picked = [...selectedItems];
        const manual = customName.value.trim();
        if (manual) {
            const pNum = Number.parseFloat(customPrice.value);
            picked.push({ name: manual, price: Number.isFinite(pNum) && pNum >= 0 ? pNum.toFixed(2) : '' });
        }
        if (!picked.length) {
            p.notice('先选至少一样投喂好物，或填一个自定义名称。', true);
            return;
        }
        const totalNum = picked.reduce((sum, item) => sum + (Number.parseFloat(item.price) || 0), 0);
        const title = picked.length === 1 ? picked[0].name : `${picked[0].name} 等 ${picked.length} 件`;
        const target = list.find(person => person.id === recipient.value) || list[0];
        submit.disabled = true;
        try {
            const ok = await p.action('orderTakeout', {
                actor: target.id,
                actorName: target.name,
                title,
                items: picked.map(i => i.name),
                note: note.value.trim(),
                amount: totalNum > 0 ? totalNum.toFixed(2) : '',
            });
            if (ok) p.closeDialog();
        } finally { submit.disabled = false; }
    }, 'primary');

    const syncSummary = () => {
        const total = selectedItems.reduce((sum, item) => sum + (Number.parseFloat(item.price) || 0), 0);
        summaryBar.replaceChildren(
            p.el('span', 'tk-summary-count', selectedItems.length ? `已选 ${selectedItems.length} 件` : '点选上方商品或输入自定义'),
            p.el('strong', 'tk-summary-price', total > 0 ? `¥${total.toFixed(2)}` : '¥—')
        );
        submit.textContent = selectedItems.length && total > 0 ? `立即下单投喂 · ¥${total.toFixed(2)}` : '立即下单投喂';
    };

    const drawMenu = () => {
        catBar.replaceChildren(...TAKEOUT_MENU.map(group =>
            p.button(group.label, () => { activeCat = group.cat; drawMenu(); }, `tk-cat-btn${activeCat === group.cat ? ' is-active' : ''}`)
        ));
        const current = TAKEOUT_MENU.find(group => group.cat === activeCat) || TAKEOUT_MENU[0];
        menuArea.replaceChildren(...current.items.map(item => {
            const active = selectedItems.some(sel => sel.name === item.name);
            const card = p.button('', () => {
                const idx = selectedItems.findIndex(sel => sel.name === item.name);
                if (idx >= 0) selectedItems.splice(idx, 1);
                else selectedItems.push(item);
                drawMenu();
                syncSummary();
            }, `tk-item-card${active ? ' is-selected' : ''}`);
            card.append(
                p.el('span', 'tk-item-main',
                    p.el('strong', '', item.name),
                    p.el('small', 'tk-item-tag', item.tag)
                ),
                p.el('span', 'tk-item-right',
                    p.el('strong', '', `¥${item.price}`),
                    p.el('span', 'tk-item-check', active ? '✓' : '+')
                )
            );
            return card;
        }));
    };

    const noteChips = p.el('div', 'tk-note-chips', ...TAKEOUT_NOTE_CHIPS.map(text =>
        p.button(text, () => { note.value = text; }, 'tk-note-chip')
    ));
    drawMenu();
    syncSummary();
    body.append(
        field(p, '投喂给谁', recipient),
        catBar,
        menuArea,
        p.el('div', 'tk-custom-row', customName, customPrice),
        field(p, '外卖小票备注', note),
        noteChips,
        summaryBar,
        submit,
        p.small('下单后灵动岛会实时推进配送状态，送达时 TA 会在微信里真实回应你。')
    );
    lifeDialog(p, state, '闪购投喂台', body);
}

function orderRow(p,state,item) {
    const canDeliverNow = item.category === 'takeout' && ['制作中', '配送中'].includes(item.status);
    return p.el('article',`life-receipt life-receipt-${item.category}`,
        p.el('div','life-receipt-head',p.el('span','life-receipt-icon',p.icon(categoryIcon[item.category])),p.el('div','life-receipt-title',p.el('small','',ORDER_CATEGORIES[item.category]),p.el('strong','life-item-title',item.title)),p.el('span',`life-pill${item.status==='已取消'?' cancelled':''}`,item.status)),
        item.detail?p.el('p','life-order-detail',item.detail):null,item.targetDate?p.small('日期：'+item.targetDate):null,orderProgress(p,item),
        p.el('div','life-receipt-total',p.el('div','',p.el('small','life-kicker','记录金额'),p.el('strong','',item.amount==null?'未明确':moneyText(item.amount))),p.el('small','small',item.rpTime||'剧情记录')),
        p.el('div','life-receipt-footer',evidence(p,item),p.el('div','life-row-actions',
            canDeliverNow ? p.button('立即送达',()=>p.action('deliverTakeoutNow',{scope:state.scope,tail:state.trail.tail,id:item.id}),'link tk-deliver-now') : null,
            stageButton(p,state,'orders',item.id),p.button('编辑',()=>orderEditor(p,state,item),'link'),p.button('移除',()=>removeItem(p,state,'orders',item),'link danger'))));
}
function ordersView(p,state) {
    const tab=p.feedTabs.get('orders')||'all',items=lifeItems(state.life,'orders',state.trail);
    const filtered=items.filter(item=>tab==='all'||item.category===tab);
    const tabs=p.el('div','life-order-categories',...[['all','全部'],...Object.entries(ORDER_CATEGORIES)].map(([key,label])=>{
        const btn=p.button('',()=>{p.feedTabs.set('orders',key);p.render(p.state);},tab===key?'selected':'');
        btn.append(p.icon(categoryIcon[key]||'cart'),p.el('span','',label),p.el('small','',String(key==='all'?items.length:items.filter(item=>item.category===key).length)));btn.setAttribute('aria-pressed',String(tab===key));return btn;
    }));
    const shopBanner = p.el('section', 'tk-hero-card',
        p.el('div', 'tk-hero-copy',
            p.el('strong', '', '闪购投喂台'),
            p.small('给正在忙碌、熬夜或生病的 TA 点杯热饮，或者看看 TA 有没有偷偷投喂你。')
        ),
        p.el('div', 'tk-hero-actions',
            p.button('给 TA 点单投喂', () => openTakeoutShop(p, state), 'primary tk-hero-btn'),
            p.button('看看 TA 有没有投喂我', () => p.action('surpriseTakeout', { scope: state.scope }), 'outline tk-hero-btn')
        )
    );
    return p.el('div','screen life-screen life-orders',p.heading('生活订单','',p.el('div','actions',p.helpButton?.('生活订单','只做剧情记录，不会真的下单、查快递或扣款。订单金额独立记录，不自动计入钱包。','点「给 TA 点单投喂」可模拟外卖配送并在送达时触发角色微信回复；也可点记录上的「选入正文」。'),p.iconButton('add','新增生活卡片',()=>orderEditor(p,state,null,tab==='all'?'takeout':tab)))),shopBanner,tabs,p.el('div','life-inline-actions',linkEntry(p,state,'orders'),queueEntry(p,state)),
        groupTitle(p,tab==='all'?'生活票夹':ORDER_CATEGORIES[tab],`${filtered.length} 条记录`),filtered.length?p.el('div','life-order-list',...filtered.map(item=>orderRow(p,state,item))):empty(p,'orders','票夹暂时空着','点上方「给 TA 点单投喂」，或手动记录外卖、包裹和票根。'));
}

function weatherEditor(p,state) {
    const current=state.weather||{};
    const loc=textInput(p,current.location,'如：城南书店',60);
    const cond=textInput(p,current.condition,'如：小雨',40);
    const temp=textInput(p,current.temp,'如：18°C',20);
    const tip=textArea(p,current.tip,'记下场景氛围或提示',140);
    lifeDialog(p,state,'设置剧情天气',p.el('div','form',field(p,'剧情地点',loc),field(p,'天气',cond),field(p,'温度（选填）',temp),field(p,'氛围备注（选填）',tip),
        saveButton(p,'保存并联动桌面',()=>save(p,state,'weather','save',{item:{location:loc.value,condition:cond.value,temp:temp.value,tip:tip.value}})),
        saveButton(p,'恢复自动读取',()=>save(p,state,'weather','reset')),p.small('手动设置会一直用到你恢复自动读取为止。退回到更早的楼层时不生效。')));
}
function weatherKind(condition='') {
    if (/雷|闪电|thunder/i.test(condition)) return 'storm';
    if (/雪|霰|snow|sleet/i.test(condition)) return 'snow';
    if (/雨|rain|shower/i.test(condition)) return 'rain';
    if (/阴|云|雾|霾|cloud|fog|mist|overcast/i.test(condition)) return 'cloud';
    if (/晴|sunny|clear/i.test(condition)) return 'sun';
    return 'unknown';
}
function weatherView(p,state) {
    const current=state.weather||{},kind=weatherKind(current.condition);
    const visual=p.el('span',`life-weather-visual life-weather-${kind}`,p.icon(`sky-${kind}`));
    return p.el('div','screen life-screen life-weather',p.heading('剧情天气','',p.el('div','actions',p.helpButton?.('剧情天气','只读正文里写明的天气，不读取现实天气或设备定位。','手动设置的天气会联动桌面时钟，也可点「选入正文」带给模型。'),p.iconButton('edit','设置剧情天气',()=>weatherEditor(p,state)))),
        p.el('section',`life-hero weather-hero sky-${kind}`,
            p.el('div','life-hero-top',p.el('div','life-order-kind',p.icon('location'),current.location||'尚未明确地点'),p.el('span','life-pill',current.source||'尚未识别')),
            p.el('div','life-weather-main',p.el('div','life-weather-value',p.el('strong','life-hero-value',current.temp||'—'),p.el('span','',current.condition||'天气未知')),visual),
            p.el('p','life-order-detail',current.tip||[current.date,current.time].filter(Boolean).join(' ')||'等待剧情明确天气或手动设置。')),
        p.el('section','life-card life-weather-info',groupTitle(p,'当前场景','剧情联动'),
            p.el('div','life-info-row',p.icon('calendar'),p.el('span','','剧情时间'),p.el('strong','',state.rpTime||'未明确')),
            p.el('div','life-info-row',p.icon('sync'),p.el('span','','识别方式'),p.el('strong','',current.source==='手动设置'?'手动设置':'自动读取')),
            p.el('div','life-info-row',p.icon('home'),p.el('span','','桌面时钟'),p.el('strong','','同步显示')),
            p.button(current.source==='手动设置'?'修改手动天气 / 恢复自动':'手动设置剧情天气',()=>weatherEditor(p,state),'outline')),
        p.el('div','life-inline-actions',groupTitle(p,'生活联动'),queueEntry(p,state)),lifeNoteText(state.life,'weather','weather',state.trail)?stageButton(p,state,'weather','weather'):null,linkEntry(p,state));
}

const STATUS_LABEL={settled:'已确认',pending:'待处理',returned:'已退回 / 取消',unknown:'待核实'};
function walletView(p,state) {
    const wallet=state.wallet||{entries:[],income:0,expense:0,net:0,pendingCount:0,unknownCount:0};
    const filter=p.feedTabs.get('wallet')||'all';
    const entries=wallet.entries.filter(item=>filter==='all'||(filter==='unconfirmed'?['pending','unknown'].includes(item.status):item.status===filter));
    const key=state.scope+':'+filter;
    if(p.walletPageKey!==key){p.walletPageKey=key;p.walletPage=0;}
    const pageSize=40,pages=Math.max(1,Math.ceil(entries.length/pageSize));p.walletPage=Math.max(0,Math.min(p.walletPage||0,pages-1));
    const setPage=page=>{p.walletPage=page;p.render(p.state);p.content.scrollTop=0;};
    const tabs=p.el('div','life-tabs',...[['all','全部'],['settled','已确认'],['unconfirmed','待核实'],['returned','退回']].map(([value,label])=>{
        const button=p.button(label,()=>{p.feedTabs.set('wallet',value);p.render(p.state);},filter===value?'selected':'');button.setAttribute('aria-pressed',String(filter===value));return button;
    }));
    const list=p.el('div','list life-list');
    for(const item of entries.slice(p.walletPage*pageSize,(p.walletPage+1)*pageSize)){
        const button=p.button('',()=>p.navigate('chat',item.thread),`list-row life-wallet-row life-money-${item.status}`);
        const kind=item.type==='red'?'红包':'转账';
        const amount=item.amount==null?'金额未知':(item.status==='settled'?(item.own?'−':'+'):'')+moneyText(item.amount);
        button.append(p.el('span',`life-money-icon${item.type==='red'?' red':''}`,p.icon(item.type==='red'?'envelope':'transfer')),
            p.el('span','list-info',p.el('strong','',`${item.own?'发给':'来自'} ${item.peer}`),p.el('small','',[kind,item.state||STATUS_LABEL[item.status],item.note,item.rpTime].filter(Boolean).join(' · '))),
            p.el('span',`life-wallet-amount${item.status==='settled'?(item.own?' outgoing':' incoming'):''}`,p.el('strong','',amount),p.el('small','small',STATUS_LABEL[item.status])));
        list.append(button);
    }
    if(!entries.length)list.append(empty(p,'wallet','没有相关账单','剧情聊天中的红包与转账会自动显示在这里。'));
    const previous=p.button('上一页',()=>setPage(p.walletPage-1),'outline');previous.disabled=p.walletPage===0;
    const next=p.button('下一页',()=>setPage(p.walletPage+1),'outline');next.disabled=p.walletPage>=pages-1;
    return p.el('div','screen life-screen life-wallet',p.heading('钱包','',p.helpButton?.('钱包','只统计当前剧情里你收发的红包和转账。待领取、退回或金额/收款人不明的记录不计入净额。','点击任意账单可回到对应聊天记录。')),
        p.el('section','life-hero life-wallet-hero',p.el('div','life-hero-top',p.el('span','life-kicker','零钱账单'),p.el('div','actions',p.helpButton?.('钱包','只统计当前剧情里你收发的红包和转账。待领取、退回或金额/收款人不明的记录不计入净额。','点击任意账单可回到对应聊天记录。'),p.el('span','life-hero-mark',p.icon('wallet')))),
            p.el('small','life-kicker','已确认收支 · 人民币'),p.el('strong','life-hero-value',`${wallet.net>=0?'+':'−'}${moneyText(Math.abs(wallet.net))}`),
            p.el('div','life-wallet-stats',p.el('div','',p.el('small','','收入'),p.el('strong','',moneyText(wallet.income))),p.el('div','',p.el('small','','支出'),p.el('strong','',moneyText(wallet.expense))))),
        p.el('div','life-wallet-summary',p.el('div','',p.el('strong','',String(wallet.entries.length)),p.el('small','','全部账单')),p.el('div','',p.el('strong','',String(wallet.pendingCount)),p.el('small','','待处理')),p.el('div','',p.el('strong','',String(wallet.unknownCount)),p.el('small','','待核实'))),
        groupTitle(p,'交易明细','自动关联聊天'),tabs,list,pages>1?p.el('div','life-pagination',previous,p.small(`${p.walletPage+1} / ${pages}`),next):null);
}
function diaryEditor(p,state,item,mode='private'){
    const title=textInput(p,item?.title,'给今天留个标题',80),body=textArea(p,item?.body,'写下想保存的心情或剧情记录…',1500);
    body.rows=6;
    const type=p.select([['private','私人日记'],['anonymous','匿名树洞']],item?.mode||mode);
    const mood=p.select(['平静','开心','低落','烦躁','想念'].map(value=>[value,value]),item?.mood||'平静');
    lifeDialog(p,state,item?'编辑记录':'写下心情',p.el('div','form',field(p,'记录类型',type),field(p,'标题',title),field(p,'心情',mood),field(p,'内容',body),p.small('只保存在当前角色聊天，不会发到网上，也不会自动带进正文。'),saveButton(p,'保存记录',()=>save(p,state,'diary',item?'edit':'add',{id:item?.id,item:{title:title.value,body:body.value,mode:type.value,mood:mood.value}}))));
}
function treeInteractions(p,state,item){
    const identity=state.life?.identity||anonymousIdentity(state.scope),rows=(state.treeRows||[]).filter(row=>row.target===item.id);
    const likes=rows.filter(row=>row.kind==='like'),comments=rows.filter(row=>row.kind==='comment').reverse(),liked=likes.some(row=>row.speakerId===identity.id);
    const action=(data)=>p.action('lifeTreeInteract',scoped(state,{id:item.id,...data}));
    const like=p.button((liked?'已赞':'赞')+' '+likes.length,async()=>{like.disabled=true;try{await action({kind:'like'});}finally{like.disabled=false;}},'link');
    like.setAttribute('aria-pressed',String(liked));
    const comment=p.button('评论 '+comments.length,()=>{
        const input=textArea(p,'','写一条匿名评论',180);
        const who=p.select([['self',identity.name],['guest','模拟另一位匿名访客']],'self');
        lifeDialog(p,state,'匿名评论',p.el('div','form',field(p,'匿名身份',who),field(p,'评论',input),p.small('评论只留在树洞里，不会带进正文，角色也不知道是谁写的。'),saveButton(p,'发布评论',()=>action({kind:'comment',visitor:who.value==='guest',text:input.value}))));
    },'link');
    return p.el('div','treehole-interactions',p.el('div','life-row-actions',like,comment),...comments.slice(-3).map(row=>p.el('div','treehole-comment',p.el('strong','',row.speaker),p.el('span','',row.text))),comments.length>3?p.button('查看全部评论',()=>lifeDialog(p,state,'树洞评论',p.el('div','form',...comments.map(row=>p.el('div','treehole-comment',p.el('strong','',row.speaker),p.el('span','',row.text))))),'link'):null);
}
function treeholeView(p,state){
    const mode=p.feedTabs.get('treehole')||'private';
    const all=lifeItems(state.life,'diary',state.trail),items=all.filter(row=>row.mode===mode);
    const tabs=p.el('div','life-tabs',...[['private','私人日记'],['anonymous','匿名树洞']].map(([key,label])=>p.button(label,()=>{p.feedTabs.set('treehole',key);p.render(p.state);},key===mode?'selected':'')));
    return p.el('div','screen life-screen life-diary',p.heading('树洞日记','',p.el('div','actions',p.helpButton?.('树洞日记','匿名树洞使用独立昵称，点赞和评论只留在树洞内，不会自动带进正文。','记录未加密，导出的聊天备份中可见。'),p.iconButton('spark','更新角色日记',()=>p.batchPhoneEditor(state,['diary:'+mode])),p.iconButton('add','新增记录',()=>diaryEditor(p,state,null,mode)))),
        tabs,p.el('div','life-diary-intro',p.el('small','',mode==='private'?'仅保存在当前聊天的日记':'使用独立匿名身份的心情记录'),queueEntry(p,state)),groupTitle(p,mode==='private'?'私人日记':'匿名心情',items.length+' 篇'),
        ...(items.length?items.map(item=>p.el('article','life-card life-diary-card',p.el('div','life-diary-meta',p.el('span','life-pill',item.mood),p.small([item.mode==='anonymous'?(state.life?.identity||anonymousIdentity(state.scope)).name:'',item.rpTime||'剧情记录'].filter(Boolean).join(' · '))),p.el('h3','',item.title),p.el('p','life-diary-body',item.body),item.mode==='anonymous'?treeInteractions(p,state,item):null,p.el('div','life-row-actions',p.button('更多',()=>lifeDialog(p,state,'记录操作',p.el('div','form',p.button('编辑记录',()=>diaryEditor(p,state,item),'outline'),p.button('选入正文',()=>stageLife(p,state,'diary',item.id),'outline'),p.button('移除记录',()=>removeItem(p,state,'diary',item),'outline danger'))),'link')))):[empty(p,'treehole','还没有写下的心事','点击 ＋ 留下一篇私人日记或匿名记录。')]));
}
function callEditor(p,state,direction){
    const peers=contacts(state);
    if(!peers.length){lifeDialog(p,state,'剧情通话',p.small('请先添加联系人。'));return;}
    const peer=p.select(peers.map(person=>[person.id,person.name]),peers[0].id);
    const status=p.select(['已接听','未接听','已拒绝'].map(value=>[value,value]),'已接听');
    const summary=textArea(p,'','用一句话写下聊了什么（最多100字）',100);
    const seconds=p.input('number','');seconds.min='0';seconds.max='86400';seconds.placeholder='选填';
    const sync=()=>{summary.disabled=status.value!=='已接听';seconds.disabled=summary.disabled;};status.onchange=sync;
    lifeDialog(p,state,direction==='incoming'?'模拟剧情来电':'记录剧情拨出',p.el('div','form life-call-form',p.el('div','life-call-symbol',p.icon('phoneCalls')),field(p,'联系人',peer),field(p,'接听结果',status),field(p,'聊了什么',summary),field(p,'通话秒数',seconds),saveButton(p,'确认通话记录',()=>p.action('lifeCall',scoped(state,{peer:peer.value,direction,status:status.value,text:summary.value,seconds:seconds.disabled?'':seconds.value})))));
}
function simulateCall(p,state,direction){
    const peers=contacts(state);
    if(p.callIsland.session){lifeDialog(p,state,'剧情通话',p.small('当前已有模拟通话，请先挂断。'));return;}
    if(!peers.length){lifeDialog(p,state,'剧情通话',p.small('请先添加联系人。'));return;}
    const peer=p.select(peers.map(person=>[person.id,person.name]),peers[0].id);
    const summary=textArea(p,'','选填：打算聊什么，最多100字',100);
    lifeDialog(p,state,direction==='incoming'?'模拟剧情来电':'模拟剧情拨出',p.el('div','form',field(p,'联系人',peer),field(p,'打算聊什么',summary),p.button('开始通话',()=>{if(p.callIsland.start(state,peers.find(person=>person.id===peer.value),direction,summary.value,{fullscreen:true}))p.closeDialog();},'primary')));
}
function callsView(p,state){
    const rows=state.calls||[];
    const callAction=(label,icon,direction)=>{
        const button=p.button('',()=>simulateCall(p,state,direction),'life-call-action',label);
        button.append(p.el('span','',p.icon(icon)),p.el('strong','',label));return button;
    };
    return p.el('div','screen life-screen life-calls',p.heading('电话','',p.el('div','actions',p.helpButton?.('电话','显示你能看到的最近 80 条剧情通话，点击任意记录可回到对应聊天。','模拟来电会在灵动岛展示，不拨打真实电话。'),p.iconButton('add','补记通话',()=>lifeDialog(p,state,'补记通话',p.el('div','form',p.button('补记来电',()=>callEditor(p,state,'incoming'),'outline'),p.button('补记拨出',()=>callEditor(p,state,'outgoing'),'outline')))))),
        p.el('div','life-call-actions',callAction('模拟来电','call-incoming','incoming'),callAction('模拟拨出','call-outgoing','outgoing')),
        groupTitle(p,'最近通话',rows.length+' 条'),rows.length?p.el('div','list life-list',...rows.map(row=>{
            const peer=(state.people||[]).find(person=>person.id!==PLAYER&&row.participants?.includes(person.id));
            const part=row.calls?.[0],status=part?.state||'通话记录';
            const direction=part?.type==='incoming'?'来电':part?.type==='outgoing'?'拨出':row.speakerId===PLAYER?'拨出':'来电';
            const button=p.button('',()=>p.navigate('chat',row.thread),'list-row life-wallet-row life-call-row');
            button.append(p.el('span','life-money-icon',p.icon('phoneCalls')),p.el('span','list-info',p.el('strong','',peer?.name||row.names?.join('、')||'剧情联系人'),p.el('small','',[direction,status,part?.sec?part.sec+' 秒':'',row.rpTime].filter(Boolean).join(' · ')),p.el('small','life-call-description',row.text||'')),p.icon('right'));return button;
        })):empty(p,'phoneCalls','暂无通话','可手动创建剧情通话；已有明确通话记录也会显示。'));
}
const LIFE_VIEWS={wallet:walletView,wishlist:wishlistView,orders:ordersView,weather:weatherView,treehole:treeholeView,phoneCalls:callsView};
module.exports={LIFE_VIEWS,weatherKind,stageButton,queueEntry,wishlistEditor,orderEditor};
