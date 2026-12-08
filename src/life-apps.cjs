const { lifeItems, ORDER_CATEGORIES, ORDER_STATES, wishRef } = require('./life-data.cjs');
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
    if (!item.link) return p.el('small','life-origin','手动记录');
    const details=p.el('details','life-evidence',p.el('summary','',p.icon('link'),`剧情原文 · 第 ${item.link.anchor.length} 楼`),p.el('blockquote','',item.link.quote));
    return details;
}
function linkEntry(p,state,section='all') {
    const button=p.button('',()=>storyExtract(p,state,section),'life-link-entry','从近期剧情提取生活记录');
    button.append(p.el('span','life-link-icon',p.icon('spark')),p.el('span','life-link-copy',p.el('strong','','从剧情提取'),p.el('small','','查看原文依据，确认后保存')),p.icon('right'));
    return button;
}
function storyExtract(p,state,section) {
    const choose=p.select([['all','共同清单与生活订单'],['wishlist','仅共同清单'],['orders','仅生活订单']],section);
    const feedback=p.el('p','small','');
    const run=p.button('读取近期剧情（AI）',async()=>{
        const opened=p.pop;
        run.disabled=true; choose.disabled=true; feedback.textContent='正在提取，未写入任何记录…';
        try {
            const result=await p.action('lifeSuggest',scoped(state,{section:choose.value}));
            if (p.pop!==opened) return;
            if (result===false) { feedback.textContent='本次未能提取，请查看手机提示。'; return; }
            if (!result?.items.length) { feedback.textContent=result?.noSource?'没有找到符合当前正文标签设置的近期剧情。':`没有新的有效候选。${result?.duplicates?` 已跳过 ${result.duplicates} 条重复记录。`:''}${result?.rejected?` ${result.rejected} 条缺少有效依据。`:''}`; return; }
            storyPreview(p,state,result);
        } finally { run.disabled=false; choose.disabled=false; }
    },'primary');
    lifeDialog(p,state,'剧情生活联动',p.el('div','form life-extract-form',p.small('仅在点击时使用当前小手机 API，请求最近最多 8 条有效正文（上限 12000 字符）。不读取世界书、角色私人手机或思考区，不会修改正文。'),field(p,'提取范围',choose),p.small('AI 只提出候选；需要你核对原文、勾选确认。钱包金额与剧情天气仍由原有明确记录联动，不由 AI 编造。'),feedback,run));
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
        rows.append(p.el('article','life-candidate',p.el('label','life-candidate-head',check,p.el('span','',p.el('small','life-origin',candidate.kind==='wishlist'?'共同清单':'生活订单'),p.el('strong','life-item-title',item.title))),p.el('p','life-order-detail',meta.filter(Boolean).join(' · ')||'无额外字段'),
            similar?p.small('已有同名记录，请核对是否为同一事项。保存将新增一条，不覆盖现有记录。'):null,
            p.el('div','life-candidate-evidence',p.el('small','',`原文 · 第 ${candidate.link.anchor.length} 楼`),p.el('blockquote','',candidate.link.quote))));
    }
    const all=p.button('全选 / 清空',()=>{const next=selected.size!==result.items.length;for(const [check,id] of checkboxes){check.checked=next;if(next)selected.add(id);else selected.delete(id);}syncSelection();},'link');
    lifeDialog(p,state,'核对剧情候选',p.el('div','form life-extract-form',p.small('以下为 AI 提取建议，并非已确认事实。核对原文与内容后，仅保存你选中的记录。'),result.rejected||result.duplicates?p.small(`过滤 ${result.rejected||0} 条无效候选，跳过 ${result.duplicates||0} 条重复记录。`):null,
        p.el('div','life-order-meta',summary,all),rows,submit));
}
function wishlistEditor(p,state,item) {
    const title = textInput(p,item?.title,'例如：一起去海边看日落',120);
    const note = textArea(p,item?.note,'记录约定或愿望的细节',200);
    const date = p.input('date',item?.targetDate || ''); date.min='0001-01-01'; date.max='9999-12-31';
    lifeDialog(p,state,item ? '编辑共同约定' : '新增共同约定',p.el('div','form',field(p,'愿望 / 约定',title),field(p,'备注（选填）',note),field(p,'目标日期（选填）',date),
        p.small('完整日期可关联桌面倒计时；不确定年份时可以留空。'),item?.link?evidence(p,item):null,
        saveButton(p,'保存愿望',() => save(p,state,'wishlist',item ? 'edit' : 'add',{id:item?.id,item:{title:title.value,note:note.value,targetDate:date.value}}))));
}
function wishlistRow(p,state,item) {
    const check=p.input('checkbox',item.done);
    check.setAttribute('aria-label',`${item.done?'取消完成':'完成'}：${item.title}`);
    check.onchange=async()=>{check.disabled=true;const ok=await save(p,state,'wishlist','toggle',{id:item.id,done:check.checked});if(!ok)check.checked=item.done;check.disabled=false;};
    const copy=p.button('',()=>wishlistEditor(p,state,item),'life-item-copy',`编辑 ${item.title}`);
    copy.append(p.el('strong','life-item-title',item.title),item.note?p.el('small','small',item.note):null);
    const ref=wishRef(state.scope,item.id), linked=p.settings.homeWidgets.some(widget=>widget.wishRef?.id===ref.id&&widget.wishRef.scopeKey===ref.scopeKey);
    const widget=item.targetDate?p.button(linked?'已关联桌面':'添加倒计时',()=>p.action('lifeWidget',scoped(state,{id:item.id})),'life-widget-button'):null;
    if (widget) widget.disabled=linked;
    const countdown=item.targetDate?countdownSummary(item.targetDate,'story',state.rpTime):null;
    return p.el('article',`life-wish-card${item.done?' is-done':''}`,p.el('div','life-wish-row',check,copy,p.iconButton('trash','移除约定',()=>removeItem(p,state,'wishlist',item))),
        countdown?p.el('div','life-date-row',p.el('span','',p.icon('calendar'),item.targetDate),p.el('strong','',item.done?'已完成':countdown.main),widget):null,evidence(p,item));
}
function wishlistView(p,state) {
    const items=lifeItems(state.life,'wishlist',state.trail),done=items.filter(item=>item.done).length;
    const progress=p.el('progress','life-progress');progress.max=Math.max(1,items.length);progress.value=done;progress.setAttribute('aria-label','共同清单完成度');
    const hero=p.el('section','life-hero life-wish-hero',p.el('div','life-hero-top',p.el('span','life-kicker','OUR LITTLE PROMISES'),p.el('span','life-hero-mark',p.icon('heart'))),
        p.el('div','life-wish-progress-text',p.el('strong','life-hero-value',`${done} / ${items.length}`),p.el('span','','已经一起完成')),progress,p.small(items.length?`还有 ${items.length-done} 件想一起做的事`:'把平凡的小事，慢慢变成共同回忆。'));
    const pending=items.filter(item=>!item.done),finished=items.filter(item=>item.done);
    return p.el('div','screen life-screen life-wishlist',p.heading('共同清单','',p.iconButton('add','新增约定',()=>wishlistEditor(p,state))),hero,linkEntry(p,state,'wishlist'),
        items.length?null:empty(p,'heart','收藏你们的约定','点击 ＋ 新建，或从剧情提取。'),
        pending.length?groupTitle(p,'想要一起完成',String(pending.length)):null,...pending.map(item=>wishlistRow(p,state,item)),
        finished.length?groupTitle(p,'已经完成',String(finished.length)):null,...finished.map(item=>wishlistRow(p,state,item)),
        p.small('手动记录按聊天保存；剧情提取记录随有效分支显示。'));
}

function orderEditor(p,state,item,category='takeout') {
    const cat=p.select(Object.entries(ORDER_CATEGORIES),item?.category||category);
    const title=textInput(p,item?.title,'例如：热拿铁 × 2 / 晚场电影票',80);
    const detail=textArea(p,item?.detail,'商品、座位号、物流或其他说明',240);
    const status=p.select(ORDER_STATES[cat.value].map(value=>[value,value]),item?.status||ORDER_STATES[cat.value][0]);
    const amount=textInput(p,item?.amount==null?'':(item.amount/100).toFixed(2),'选填，例如 38.00',20);amount.inputMode='decimal';
    cat.onchange=()=>status.replaceChildren(...ORDER_STATES[cat.value].map(value=>{const option=p.el('option','',value);option.value=value;return option;}));
    lifeDialog(p,state,item?'编辑生活卡片':'新增生活卡片',p.el('div','form',field(p,'分类',cat),field(p,'标题',title),field(p,'详情（选填）',detail),field(p,'状态',status),field(p,'金额 · ¥（选填）',amount),item?.link?evidence(p,item):null,
        p.small('仅剧情记录，不会下单、扣款或跟踪真实物流。'),
        saveButton(p,'保存卡片',()=>save(p,state,'orders',item?'edit':'add',{id:item?.id,item:{category:cat.value,title:title.value,detail:detail.value,status:status.value,amount:amount.value}}))));
}
function orderProgress(p,item) {
    const steps=ORDER_STATES[item.category].filter(status=>!['已取消','状态未知'].includes(status));
    const index=steps.indexOf(item.status);
    if (index<0) return null;
    return p.el('div','life-order-progress',...steps.map((label,i)=>p.el('span',`life-order-step${i<=index?' reached':''}${i===index?' current':''}`,p.el('i',''),p.el('small','',label))));
}
function orderRow(p,state,item) {
    return p.el('article',`life-receipt life-receipt-${item.category}`,
        p.el('div','life-receipt-head',p.el('span','life-receipt-icon',p.icon(categoryIcon[item.category])),p.el('div','life-receipt-title',p.el('small','',ORDER_CATEGORIES[item.category]),p.el('strong','life-item-title',item.title)),p.el('span',`life-pill${item.status==='已取消'?' cancelled':''}`,item.status)),
        item.detail?p.el('p','life-order-detail',item.detail):null,orderProgress(p,item),
        p.el('div','life-receipt-total',p.el('div','',p.el('small','life-kicker','记录金额'),p.el('strong','',item.amount==null?'未明确':moneyText(item.amount))),p.el('small','small',item.rpTime||'剧情记录')),
        p.el('div','life-receipt-footer',evidence(p,item),p.el('div','life-row-actions',p.button('编辑',()=>orderEditor(p,state,item),'link'),p.button('移除',()=>removeItem(p,state,'orders',item),'link danger'))));
}
function ordersView(p,state) {
    const tab=p.feedTabs.get('orders')||'all',items=lifeItems(state.life,'orders',state.trail);
    const filtered=items.filter(item=>tab==='all'||item.category===tab);
    const tabs=p.el('div','life-order-categories',...[['all','全部'],...Object.entries(ORDER_CATEGORIES)].map(([key,label])=>{
        const btn=p.button('',()=>{p.feedTabs.set('orders',key);p.render(p.state);},tab===key?'selected':'');
        btn.append(p.icon(categoryIcon[key]||'cart'),p.el('span','',label),p.el('small','',String(key==='all'?items.length:items.filter(item=>item.category===key).length)));btn.setAttribute('aria-pressed',String(tab===key));return btn;
    }));
    return p.el('div','screen life-screen life-orders',p.heading('生活订单','',p.iconButton('add','新增生活卡片',()=>orderEditor(p,state,null,tab==='all'?'takeout':tab))),tabs,linkEntry(p,state,'orders'),
        groupTitle(p,tab==='all'?'生活票夹':ORDER_CATEGORIES[tab],`${filtered.length} 条记录`),filtered.length?p.el('div','life-order-list',...filtered.map(item=>orderRow(p,state,item))):empty(p,'orders','票夹暂时空着','记录剧情里的外卖、包裹和出行观演。'),
        p.small('剧情记录 · 不产生真实订单或钱包扣款。订单状态可手动编辑。'));
}

function weatherEditor(p,state) {
    const current=state.weather||{};
    const loc=textInput(p,current.location,'如：城南书店',60);
    const cond=textInput(p,current.condition,'如：小雨',40);
    const temp=textInput(p,current.temp,'如：18°C',20);
    const tip=textArea(p,current.tip,'记下场景氛围或提示',140);
    lifeDialog(p,state,'设置剧情天气',p.el('div','form',field(p,'剧情地点',loc),field(p,'天气',cond),field(p,'温度（选填）',temp),field(p,'氛围备注（选填）',tip),
        saveButton(p,'保存并联动桌面',()=>save(p,state,'weather','save',{item:{location:loc.value,condition:cond.value,temp:temp.value,tip:tip.value}})),
        saveButton(p,'恢复自动读取',()=>save(p,state,'weather','reset')),p.small('手动设置只在当前有效剧情分支生效，后续同一分支继续使用，直到恢复自动读取。')));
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
    return p.el('div','screen life-screen life-weather',p.heading('剧情天气','',p.iconButton('edit','设置剧情天气',()=>weatherEditor(p,state))),
        p.el('section',`life-hero weather-hero sky-${kind}`,
            p.el('div','life-hero-top',p.el('div','life-order-kind',p.icon('location'),current.location||'尚未明确地点'),p.el('span','life-pill',current.source||'尚未识别')),
            p.el('div','life-weather-main',p.el('div','life-weather-value',p.el('strong','life-hero-value',current.temp||'—'),p.el('span','',current.condition||'天气未知')),visual),
            p.el('p','life-order-detail',current.tip||[current.date,current.time].filter(Boolean).join(' ')||'等待剧情明确天气或手动设置。')),
        p.el('section','life-card life-weather-info',groupTitle(p,'当前场景','不使用现实天气'),
            p.el('div','life-info-row',p.icon('calendar'),p.el('span','','剧情时间'),p.el('strong','',state.rpTime||'未明确')),
            p.el('div','life-info-row',p.icon('sync'),p.el('span','','识别方式'),p.el('strong','',current.source==='手动设置'?'手动覆盖':'自动读取')),
            p.el('div','life-info-row',p.icon('home'),p.el('span','','桌面时钟'),p.el('strong','','同步显示')),
            p.button(current.source==='手动设置'?'修改手动天气 / 恢复自动':'手动设置剧情天气',()=>weatherEditor(p,state),'outline')),
        groupTitle(p,'生活联动'),linkEntry(p,state),p.small('只读取当前分支明确的场景天气，不猜测未来天气，不读取设备定位。'));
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
    return p.el('div','screen life-screen life-wallet',p.heading('钱包',''),
        p.el('section','life-hero life-wallet-hero',p.el('div','life-hero-top',p.el('span','life-kicker','SELENE · 剧情钱包'),p.el('span','life-hero-mark',p.icon('wallet'))),
            p.el('small','life-kicker','已确认卡片净额 · CNY'),p.el('strong','life-hero-value',`${wallet.net>=0?'+':'−'}${moneyText(Math.abs(wallet.net))}`),
            p.el('div','life-wallet-stats',p.el('div','',p.el('small','','收入'),p.el('strong','',moneyText(wallet.income))),p.el('div','',p.el('small','','支出'),p.el('strong','',moneyText(wallet.expense))))),
        p.el('div','life-wallet-summary',p.el('div','',p.el('strong','',String(wallet.entries.length)),p.el('small','','全部账单')),p.el('div','',p.el('strong','',String(wallet.pendingCount)),p.el('small','','待处理')),p.el('div','',p.el('strong','',String(wallet.unknownCount)),p.el('small','','待核实'))),
        groupTitle(p,'交易明细','自动关联聊天'),tabs,list,pages>1?p.el('div','life-pagination',previous,p.small(`${p.walletPage+1} / ${pages}`),next):null,
        p.small('仅汇总当前可见剧情分支中明确属于玩家的红包与转账。待领取、金额或收款人不明、退款不计入净额；不同卡片不自动推断关联，不代表真实钱包余额。'));
}
const LIFE_VIEWS={wallet:walletView,wishlist:wishlistView,orders:ordersView,weather:weatherView};
module.exports={LIFE_VIEWS,weatherKind};
