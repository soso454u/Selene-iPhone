const { lifeItems, ORDER_CATEGORIES, ORDER_STATES } = require('./life-data.cjs');
const { moneyText } = require('./wallet.cjs');

const field = (p, label, control) => p.el('label','field',p.el('span','',label),control);
const textInput = (p, value, placeholder, max) => {
    const input = p.input('text', value || '', placeholder); input.maxLength = max; return input;
};
const textArea = (p,value,placeholder,max) => {
    const input = p.el('textarea'); input.value = value || ''; input.placeholder = placeholder; input.maxLength = max; input.rows = 3; return input;
};
const save = (p,state,kind,operation,extra={}) => p.action('lifeSave',{ scope:state.scope, tail:state.trail.tail, kind, operation, ...extra });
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
    p.dialog('移除此记录？',p.el('div','form',p.small(item.title),p.small('仅移除当前聊天的这条生活记录，不修改酒馆正文。'),saveButton(p,'确认移除',() => save(p,state,kind,'delete',{id:item.id}))));
}

function wishlistEditor(p,state,item) {
    const title = textInput(p,item?.title,'例如：一起去海边看日落',120);
    const note = textArea(p,item?.note,'记录约定或愿望的细节',200);
    p.dialog(item ? '编辑共同约定' : '新增共同约定',p.el('div','form',field(p,'愿望 / 约定',title),field(p,'备注（选填）',note),
        saveButton(p,'保存愿望',() => save(p,state,'wishlist',item ? 'edit' : 'add',{id:item?.id,item:{title:title.value,note:note.value}}))));
}
function wishlistView(p,state) {
    const items = lifeItems(state.life,'wishlist');
    const done = items.filter(item => item.done).length;
    const progress = p.el('progress','life-progress');
    progress.max = Math.max(1,items.length); progress.value = done; progress.setAttribute('aria-label','共同清单完成度');
    const hero = p.el('section','life-hero',p.el('small','life-kicker','一起完成的约定'),p.el('strong','life-hero-value',`${done} / ${items.length}`),progress,p.small(items.length ? `剩余 ${items.length - done} 项愿望` : '把你们想共同完成的事情记在这里。'));
    const list = p.el('div','list life-list');
    for (const item of items) {
        const check = p.input('checkbox',item.done);
        check.setAttribute('aria-label',`${item.done ? '取消完成' : '完成'}：${item.title}`);
        check.onchange = async () => {
            check.disabled = true;
            const ok = await save(p,state,'wishlist','toggle',{id:item.id,done:check.checked});
            if (!ok) check.checked = item.done;
            check.disabled = false;
        };
        const copy = p.button('',() => wishlistEditor(p,state,item),'life-item-copy',`编辑 ${item.title}`);
        copy.append(p.el('strong','life-item-title',item.title),p.el('small','small',item.note || item.rpTime || '共同约定'));
        list.append(p.el('div',`list-row life-wish-row${item.done ? ' is-done' : ''}`,check,copy,p.iconButton('trash','移除约定',() => removeItem(p,state,'wishlist',item))));
    }
    if (!items.length) list.append(p.el('p','empty','还没有共同清单，点右上角＋添加第一条愿望。'));
    return p.el('div','screen life-screen',p.heading('共同清单','',p.iconButton('add','新增约定',() => wishlistEditor(p,state))),hero,list,p.small('手动记录 · 当前聊天独立保存，可随账本备份。'));
}

function orderEditor(p,state,item,category='takeout') {
    const cat = p.select(Object.entries(ORDER_CATEGORIES),item?.category || category);
    const title = textInput(p,item?.title,'例如：热拿铁 × 2 / 晚场电影票',80);
    const detail = textArea(p,item?.detail,'商品、座位号、物流或其他说明',240);
    const status = p.select(ORDER_STATES[cat.value].map(value=>[value,value]),item?.status || ORDER_STATES[cat.value][0]);
    const amount = textInput(p,item?.amount == null ? '' : (item.amount / 100).toFixed(2),'选填，例如 38.00',20); amount.inputMode = 'decimal';
    cat.onchange = () => status.replaceChildren(...ORDER_STATES[cat.value].map(value => { const option = p.el('option','',value); option.value = value; return option; }));
    p.dialog(item ? '编辑生活卡片' : '新增生活卡片',p.el('div','form',field(p,'分类',cat),field(p,'标题',title),field(p,'详情（选填）',detail),field(p,'状态',status),field(p,'金额 · ¥（选填）',amount),
        p.small('仅剧情记录，不会下单、扣款或跟踪真实物流。'),
        saveButton(p,'保存卡片',() => save(p,state,'orders',item ? 'edit' : 'add',{id:item?.id,item:{category:cat.value,title:title.value,detail:detail.value,status:status.value,amount:amount.value}}))));
}
function ordersView(p,state) {
    const tab = p.feedTabs.get('orders') || 'all';
    const items = lifeItems(state.life,'orders');
    const filtered = items.filter(item => tab === 'all' || item.category === tab);
    const tabs = p.el('div','life-tabs',...[['all','全部'],...Object.entries(ORDER_CATEGORIES)].map(([key,label]) => {
        const btn = p.button(label,() => { p.feedTabs.set('orders',key); p.render(p.state); },tab===key ? 'selected' : '');
        btn.setAttribute('aria-pressed',String(tab===key)); return btn;
    }));
    const list = p.el('div','life-order-list');
    for (const item of filtered) {
        const icon = {takeout:'orders',express:'gift',ticket:'bookmark'}[item.category];
        list.append(p.el('article','card life-order-card',
            p.el('div','life-order-meta',p.el('span','life-order-kind',p.icon(icon),ORDER_CATEGORIES[item.category]),p.el('span','life-pill',item.status)),
            p.el('strong','life-item-title',item.title),item.detail ? p.el('p','life-order-detail',item.detail) : null,
            p.el('div','life-order-meta',p.el('small','small',[item.amount == null ? '' : moneyText(item.amount),item.rpTime].filter(Boolean).join(' · ') || '剧情记录'),
                p.el('div','life-row-actions',p.button('编辑',()=>orderEditor(p,state,item),'link'),p.button('移除',()=>removeItem(p,state,'orders',item),'link danger')))));
    }
    if (!filtered.length) list.append(p.el('p','empty','这一分类还没有生活卡片。'));
    return p.el('div','screen life-screen',p.heading('生活订单','',p.iconButton('add','新增生活卡片',()=>orderEditor(p,state,null,tab==='all'?'takeout':tab))),tabs,list,p.small('外卖、快递、电影及演出票根 · 剧情记录，不产生真实订单或钱包扣款。'));
}

function weatherEditor(p,state) {
    const current = state.weather || {};
    const loc = textInput(p,current.location,'如：城南书店',60);
    const cond = textInput(p,current.condition,'如：小雨',40);
    const temp = textInput(p,current.temp,'如：18°C',20);
    const tip = textArea(p,current.tip,'记下场景氛围或提示',140);
    p.dialog('设置剧情天气',p.el('div','form',field(p,'剧情地点',loc),field(p,'天气',cond),field(p,'温度（选填）',temp),field(p,'氛围备注（选填）',tip),
        saveButton(p,'保存并联动桌面',()=>save(p,state,'weather','save',{item:{location:loc.value,condition:cond.value,temp:temp.value,tip:tip.value}})),
        saveButton(p,'恢复自动读取',()=>save(p,state,'weather','reset')),p.small('手动设置只在当前有效剧情分支生效，后续同一分支继续使用，直到恢复自动读取。')));
}
function weatherView(p,state) {
    const current = state.weather || {};
    return p.el('div','screen life-screen',p.heading('剧情天气','',p.iconButton('edit','设置剧情天气',()=>weatherEditor(p,state))),
        p.el('section','life-hero weather-hero',
            p.el('div','life-order-kind',p.icon('location'),current.location || '尚未明确地点'),
            p.el('div','life-weather-value',p.el('strong','life-hero-value',current.temp || '—'),p.el('span','',current.condition || '天气未知')),
            p.el('small','life-pill',current.source || '尚未识别'),
            p.el('p','life-order-detail',current.tip || (current.date ? [current.date,current.time].filter(Boolean).join(' ') : '等待剧情明确天气或手动设置。'))),
        p.section('剧情联动',p.small('仅从当前分支最近正文的场景栏或明确地点、天气、温度字段读取。不猜测昨日天气、对话或番外。'),
            p.small('天气会显示在主屏幕系统时钟组件右侧，不读取设备定位，不查询现实天气。')));
}

const STATUS_LABEL = {settled:'已确认',pending:'待处理',returned:'已退回 / 取消',unknown:'待核实'};
function walletView(p,state) {
    const wallet = state.wallet || {entries:[],income:0,expense:0,net:0,pendingCount:0,unknownCount:0};
    const filter = p.feedTabs.get('wallet') || 'all';
    const entries = wallet.entries.filter(item=>filter==='all'||(filter==='unconfirmed'?['pending','unknown'].includes(item.status):item.status===filter));
    const key = state.scope + ':' + filter;
    if (p.walletPageKey !== key) { p.walletPageKey = key; p.walletPage = 0; }
    const pageSize=40, pages=Math.max(1,Math.ceil(entries.length/pageSize));
    p.walletPage=Math.max(0,Math.min(p.walletPage||0,pages-1));
    const setPage = page => { p.walletPage=page; p.render(p.state); p.content.scrollTop=0; };
    const tabs=p.el('div','life-tabs',...[['all','全部'],['settled','已确认'],['unconfirmed','待核实'],['returned','退回']].map(([value,label])=>{
        const button=p.button(label,()=>{p.feedTabs.set('wallet',value);p.render(p.state);},filter===value?'selected':''); button.setAttribute('aria-pressed',String(filter===value));return button;
    }));
    const list=p.el('div','list life-list');
    for (const item of entries.slice(p.walletPage*pageSize,(p.walletPage+1)*pageSize)) {
        const button=p.button('',()=>p.navigate('chat',item.thread),'list-row life-wallet-row');
        const kind=item.type==='red'?'红包':'转账';
        const amount=item.amount == null ? '金额未知' : (item.status==='settled'?(item.own?'−':'+'):'')+moneyText(item.amount);
        button.append(p.el('span','life-money-icon',p.icon(item.type==='red'?'envelope':'transfer')),
            p.el('span','list-info',p.el('strong','',`${item.own?'发给':'来自'} ${item.peer}`),p.el('small','', [kind,item.state||STATUS_LABEL[item.status],item.note,item.rpTime].filter(Boolean).join(' · '))),
            p.el('span','life-wallet-amount',p.el('strong','',amount),p.el('small','small',STATUS_LABEL[item.status])));
        list.append(button);
    }
    if (!entries.length) list.append(p.el('p','empty','没有符合条件的红包或转账记录。'));
    const previous=p.button('上一页',()=>setPage(p.walletPage-1),'outline');previous.disabled=p.walletPage===0;
    const next=p.button('下一页',()=>setPage(p.walletPage+1),'outline');next.disabled=p.walletPage>=pages-1;
    return p.el('div','screen life-screen',p.heading('钱包',''),
        p.el('section','life-hero',p.el('small','life-kicker','已确认卡片净额 · 人民币'),p.el('strong','life-hero-value',`${wallet.net>=0?'+':'−'}${moneyText(Math.abs(wallet.net))}`),
            p.el('div','life-wallet-stats',p.el('span','', '收入 '+moneyText(wallet.income)),p.el('span','', '支出 '+moneyText(wallet.expense))),
            p.small(`${wallet.entries.length} 笔记录 · ${wallet.pendingCount} 待处理 · ${wallet.unknownCount} 待核实`)),
        tabs,list,pages>1?p.el('div','life-pagination',previous,p.small(`${p.walletPage+1} / ${pages}`),next):null,
        p.small('只汇总当前可见剧情分支中明确属于玩家的红包和转账卡片。待领取、金额不明、收款人不明或退款不计入净额。不同卡片不自动推断关联；不代表真实钱包余额。'));
}
const LIFE_VIEWS={wallet:walletView,wishlist:wishlistView,orders:ordersView,weather:weatherView};
module.exports={LIFE_VIEWS};
