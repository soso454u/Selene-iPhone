(function(root){
  'use strict';
  const colors=['#83ece5','#ff8b91','#cba5fb','#ffc578','#99e6a8','#91b6ff'];
  const names=['你','夜鸦','紫藤','烬羽','青荧','雾蓝'];
  const short={human:'真人',npc:'本地',char:'Char','smart-npc':'模型'};
  const roles={human:'真人',npc:'本地 NPC',char:'酒馆 Char','smart-npc':'模型 NPC'};
  const esc=value=>String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const clean=(value,len=16)=>String(value||'').replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,len);
  const button=(id,text,cls='',disabled=false)=>
    `<button type="button" data-dr="${id}" class="${cls}" ${disabled?'disabled':''}>${text}</button>`;
  // Small illustrated masks remain visible under loading or unavailable thumbnails.
  const masks=[
    'M5 13Q2 2 16 10Q30 2 27 13L23 24L16 29L9 24Z',
    'M3 4L14 10L24 5L28 17L16 30L4 18L9 13Z',
    'M8 12Q1 -1 11 3L16 12L21 3Q31 -1 24 12Q32 26 16 28Q0 26 8 12Z',
    'M3 5L14 11L16 6L19 11L29 5L24 16L28 21L16 29L4 21L8 16Z',
    'M8 13L3 3L10 7L9 2L14 11H19L24 2L23 8L29 4L24 14L22 23L16 28L10 23Z',
    'M3 10L11 11L16 3L21 11L29 10L25 24L16 28L7 24Z',
  ];
  function portrait(p) {
    const i=/^s\d+$/.test(p.id)?Number(p.id.slice(1)):Array.from(p.id).reduce((n,c)=>(n+c.charCodeAt(0))>>>0,0)%colors.length,color=colors[i];
    return `<span class="dr-face" style="--ink:${color}"><svg viewBox="0 0 32 32" aria-hidden="true">
      <path d="${masks[i]}" fill="currentColor"/><path d="M6 14Q16 8 26 14L21 22L16 27L11 22Z" fill="#172638"/>
      <path d="M8 14Q13 14 14 19Q10 19 8 14M24 14Q19 14 18 19Q22 19 24 14M16 18L18 21L16 25L14 21Z" fill="#fff2c4"/>
      <path d="M16 9L18 13L16 16L14 13Z" fill="currentColor"/></svg>
      ${p.avatar?`<img alt="" src="${esc(p.avatar)}" referrerpolicy="no-referrer">`:''}</span>`;
  }
  function roster(bridge) {
    const cards=bridge?.cards||[];
    const slots=names.map((name,i)=>({id:'s'+i,name,kind:i?'npc':'human',avatar:i?'':bridge?.avatar}));
    let count=2;
    const seats=()=>slots.slice(0,count);
    function set(i,kind,card,custom,bio) {
      const base=kind==='human'?'玩家'+(i+1):names[i];
      const raw=clean(card?.name||custom)||base;
      const name=slots.some((s,j)=>j!==i && s.name===raw)?raw+'·'+(i+1):raw;
      slots[i]={id:'s'+i,name,kind,key:card?.key,avatar:card?.avatar,bio:clean(bio,160)};
    }
    function editor(i) {
      const p=slots[i];
      return `<label>席位身份<select class="dr-kind">${Object.entries(roles).map(([k,v])=>
        `<option value="${k}" ${k===p.kind?'selected':''} ${!bridge&&['smart-npc','char'].includes(k)||k==='char'&&!cards.length?'disabled':''}>${v}</option>`).join('')}</select></label>
        <label data-field="card">选择角色卡<select class="dr-card">${cards.map((c,j)=>
          `<option value="${j}" ${c.key===p.key?'selected':''} ${seats().some(s=>s!==p && s.key===c.key)?'disabled':''}>${esc(c.name)}${c.member?' · 当前聊天':''}</option>`).join('')}</select></label>
        <label data-field="name">桌上称呼<input class="dr-name" maxlength="16" value="${esc(p.name)}"></label>
        <label data-field="bio">这位 NPC 的性格与心愿（可选）<textarea maxlength="160" placeholder="比如，想和紫藤结盟，又担心她反悔。">${esc(p.bio||'')}</textarea></label>
        <p class="dr-note"></p>${button('save'+i,'确认席位','primary')}`;
    }
    function adjust(sheet,change=false) {
      const kind=sheet.querySelector('select').value;
      const name=sheet.querySelector('.dr-name');
      const index=Number(sheet.querySelector('[data-dr^=save]').dataset.dr.slice(-1));
      if(change) name.value=kind==='human'?'玩家'+(index+1):names[index];
      for(const field of sheet.querySelectorAll('[data-field]'))
        field.hidden=field.dataset.field==='card'?kind!=='char':field.dataset.field==='bio'?kind!=='smart-npc':kind==='char';
      sheet.querySelector('.dr-note').textContent={
        human:'同机轮流操作，换手时遮屏。',
        npc:'每局生成独立倾向。根据经历调整选择，无模型请求。',
        char:'使用所选角色卡。只有当前聊天成员可带入相应的近期正文。每张卡仅限一席。',
        'smart-npc':'用小手机文字模型决策，不读取角色卡或剧情。留空时根据个人倾向与局势行动。',
      }[kind];
      const card=sheet.querySelector('.dr-card');
      if (card.selectedIndex<0 || card.selectedOptions[0].disabled) card.selectedIndex=Array.from(card.options).findIndex(o=>!o.disabled);
      sheet.querySelector('[data-dr^=save]').disabled=kind==='char' && card.selectedIndex<0;
    }
    function configure(id,sheet) {
      const i=Number(id.slice(-1));
      if (id==='solo') for(let j=1;j<6;j++) set(j,'npc');
      else if (id==='char') {
        const card=cards.find(c=>!seats().slice(2).some(s=>s.key===c.key));
        if(card) set(1,'char',card);
      } else if (id.startsWith('count')) {
        if (i<count) for(let j=i;j<count;j++) set(j,'npc');
        count=i;
      } else if (id.startsWith('save')) {
        const kind=sheet.querySelector('.dr-kind').value;
        const card=kind==='char'?cards[sheet.querySelector('.dr-card').value]:null;
        set(i,kind,card,sheet.querySelector('.dr-name').value,kind==='smart-npc'?sheet.querySelector('textarea').value:'');
      }
    }
    function menu() {
      const model=seats().some(root.RouletteTable.modelSeat);
      const quick=cards.some(c=>!seats().slice(2).some(s=>s.key===c.key));
      return `<div class="dr-row dr-count"><strong>入席</strong>${[2,3,4,5,6].map(n=>button('count'+n,n,n===count?'active':'')).join('')}</div>
        <div class="dr-lineup">${seats().map((p,i)=>button('edit'+i,portrait(p)+'<span>'+esc(p.name)+'</span><small>'+(i?short[p.kind]+' ›':'主位')+'</small>','',!i)).join('')}</div>
        <div class="dr-info">${model?'将请求文字模型，最多 '+root.RouletteTable.limit+' 次。Char 会使用角色卡与可见剧情。':'点头像安排同机真人、Char 或 NPC。当前全程本地。'}</div>
        <div class="dr-row dr-go">${model?button('solo','全本地'):button('char','邀请 Char','',!quick)}${button('start','开启星盘　✧','primary')}</div>`;
    }
    return {seats,menu,editor,adjust,configure};
  }
  root.RouletteSeats={roster,portrait,button,colors,esc,roles};
})(window);
