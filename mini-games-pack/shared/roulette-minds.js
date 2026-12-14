// One short-lived perspective per seat. No references to the rule instance or other minds.
(function(root){
  'use strict';
  const clamp = (n,lo=0,hi=1) => Math.min(hi,Math.max(lo,n));
  const brief = value => typeof value==='string' ? value.replace(/\s+/g,' ').trim().slice(0,36) : '';
  function mind(id, seed) {
    // Vary continuous dispositions once, never inject random errors at decision time.
    const trait=()=>.1+.8*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const t={curiosity:trait(),care:trait(),warmth:trait(),voice:trait(),reactivity:trait(),drive:trait()};
    return {id,t,interest:trait(),stress:.08,delight:0,focus:'',want:'',mood:'',memory:[],bonds:new Map(),addressed:null,encounter:null,
      feedback:{},spoken:new Set(),lastSpeech:-10,turns:0};
  }
  function bond(m,id) {
    if (!m.bonds.has(id)) m.bonds.set(id,{trust:0,pressure:0,attention:0,pact:0});
    return m.bonds.get(id);
  }
  function feeling(m) {
    return m.stress>.66?'绷紧':m.delight>.45?'兴起':m.stress>.32?'警觉':'从容';
  }
  function observe(m, events, speech) {
    const t=m.t;
    m.stress*=.91; m.delight*=.84;
    for (const b of m.bonds.values()) {
      b.pressure*=.86; b.attention*=.9; b.pact=Math.max(0,b.pact-1);
    }
    for (const {type,actorSeatId:who,data:d} of events) {
      if (!['shot','item-used','turn-skipped'].includes(type)) continue;
      const to=d.targetSeatId;
      const effect=d.item || (type==='shot'?'揭印 −'+d.damage:'跳过');
      m.memory.push([who,effect,to]);
      if (type==='turn-skipped') continue;
      if (who===m.id) {
        m.turns++;
        m.addressed=null;
        if (to && to!==who) m.encounter={对象:to,上次交手:'我对对方',结果:effect};
        const key=d.item || (to===who?'self':'other');
        if (type==='shot') {
          const reward=to===who ? (d.damage?-1:.55) : (d.damage ? .65:-.16);
          m.feedback[key]=(m.feedback[key]||0)*.6+reward*.4;
          m.delight=clamp(m.delight+Math.max(0,reward)*(.25+t.curiosity*.5));
          if (to===who) m.stress=clamp(m.stress+d.damage*.33);
        } else if (key==='cigarettes') m.stress*=.55;
        continue;
      }
      if (!to || to===who) continue;
      const b=bond(m,who);
      if (to===m.id) {
        m.encounter={对象:who,上次交手:'对方对我',结果:effect,此前有合作意向:!!b.pact};
        const weight=d.item ? .54:d.damage ? .82:.29;
        m.stress=clamp(m.stress+weight*t.reactivity);
        b.pressure=clamp(b.pressure+weight);
        b.trust=clamp(b.trust-weight*(b.pact?1.6:1-t.warmth*.55),-1,1);
        b.pact=0; b.attention=1; m.focus=who;
      } else {
        // Help against a perceived rival and pressure against a friend are
        // appraised differently; neither proves an alliance.
        const recipient=bond(m,to);
        b.trust=clamp(b.trust+(recipient.pressure-recipient.trust)*t.warmth*.32,-1,1);
        b.attention=clamp(b.attention+.13+t.curiosity*.15);
      }
    }
    if (speech?.line) {
      const {from,to,intent,line}=speech;
      m.memory.push([from,'说',to,line]);
      if (from!==m.id && to===m.id) {
        m.addressed={来自:from,原话:line,语气:intent==='offer'?'提议合作':intent==='challenge'?'挑战':'搭话'};
        const b=bond(m,from);
        b.attention=1; m.focus=from;
        if (intent==='offer' && b.trust+t.warmth>b.pressure+.32) {
          b.pact=6; b.trust=clamp(b.trust+.32*t.warmth,-1,1);
        }
        if (intent==='challenge') b.pressure=clamp(b.pressure+.25*t.reactivity);
      }
      if (from===m.id && to && intent==='offer') bond(m,to).pact=6;
    }
    m.memory=m.memory.slice(-8);
  }

  function rank(view,opts,m) {
    const {players,you,shotgun}=view;
    const me=players.find(p=>p.id===m.id),t=m.t;
    const alive=players.filter(p=>p.alive);
    const next=alive[(alive.indexOf(me)+1)%alive.length];
    const urgent=1-me.health/me.maxHealth;
    const guard=t.care+urgent*.62+m.stress*.44;
    const play=t.curiosity*(1+m.delight*.5);
    const drive=t.drive+.36*m.stress*t.reactivity;
    const known=you.currentShell;
    const curiosity=alive.filter(p=>p!==me);
    const intriguing=curiosity[Math.floor(m.interest*curiosity.length)];
    const scored=opts.map(action=>{
      const to=action.targetSeatId;
      const p=alive.find(row=>row.id===to);
      let score, attention=0;
      if (action.item==='glass') score=known?-3:.43+.49*guard+.34*t.curiosity;
      else if (action.item==='cigarettes') score=.4+urgent+.45*guard;
      else if (action.item==='knife') score=known==='blank'?-2:.27+.81*drive+(known ? .5:0);
      else if (action.item==='drink') score=known==='blank'?-.5:.25+.45*play+.24*m.stress+(known&&alive.length>2 ? .12:0);
      else if (to===m.id) {
        // Never make taking damage a display of attachment. Only uncertainty,
        // curiosity and previous first-hand outcomes influence this gamble.
        score=known==='blank'?2.8:known?-3:.08+.76*play-.68*guard+(m.feedback.self||0)*.4-(shotgun.sawedOff ? .6:0);
      } else {
        const b=bond(m,to);
        const rival=drive*(.45+.48*(1-p.health/p.maxHealth));
        const protect=t.warmth*(b.trust+(b.pact ? .88:0)+.34*(1-p.health/p.maxHealth));
        const respond=b.pressure*(.3+t.reactivity)+b.attention*play*.18;
        const challenge=play*.38*p.health/p.maxHealth;
        score=.18+rival+challenge+respond-protect+(p===intriguing ? .23*play:0);
        if (action.item==='handcuffs') score+=p===next ? .32*guard-.12:-.34;
        else score+=(m.feedback.other||0)*.3+(known==='live' ? .48:known==='blank'?-1:0);
        attention=b.attention+(to===m.focus ? .35:0)+(p===next ? .14:0);
      }
      if (action.item) attention+=t.care*.45;
      return {action,score,attention};
    });
    // Search salient options first. Under pressure an acceptable option
    // can end deliberation before the highest scoring alternative is seen.
    // Keep personal gambles independent of social pressure to spare someone.
    const gamble=scored.find(entry=>entry.action.targetSeatId===m.id);
    if (!known && gamble && gamble.score<.48) gamble.score=-3;
    const threshold=.81+t.care*.56-m.stress*t.reactivity*.39;
    const first=scored.slice().sort((a,b)=>b.attention-a.attention).find(x=>x.score>=threshold);
    const best=scored.sort((a,b)=>b.score-a.score)[0];
    return (known==='blank' ? best : first||best)?.action;
  }

  function speak(m,view,action) {
    if (view.you.currentShell || m.turns-m.lastSpeech<2 || m.t.voice+.5*m.stress+.3*m.delight<.56) return;
    const rivals=view.players.filter(p=>p.alive && p.id!==m.id);
    const friend=rivals.find(p=>bond(m,p.id).pact && action.targetSeatId!==p.id);
    const rival=rivals.find(p=>p.id===m.focus);
    const chosen=rivals.find(p=>p.id===action.targetSeatId);
    const ally=rivals.length>1 && rivals.find(p=>p!==chosen && bond(m,p.id).trust>.05);
    const addressee=friend || ally || rival || chosen;
    if (!addressee) return;
    const b=bond(m,addressee.id);
    let line,intent='talk';
    if (friend && chosen) line='这回我挑别人。';
    else if (ally && !friend && m.t.warmth>.5) {
      intent='offer'; line=m.t.voice>.72?'刚才挺默契，再搭一次？':'这一轮咱们互不干扰？';
    }
    else if (rival===addressee && b.pressure>.6) {
      intent='challenge'; line=m.stress>.6?'等等，你是认准我了？':'刚才那一手，我可还记着。';
    } else if (rivals.length>1 && rival===addressee && m.t.warmth>.52 && rival.id!==action.targetSeatId) {
      intent='offer'; line='先歇战一轮，怎么样？';
    } else if (m.delight>.35 && m.t.curiosity>.52) line='再来一次？我刚找到点感觉。';
    else if (action.item==='handcuffs' && chosen===addressee) line='借你一回合。';
    else if (b.attention>.36 && m.t.curiosity>.6) line='你是不是在等谁先动？';
    if (line && !m.spoken.has(line)) return {to:addressee.id,intent,line};
  }
  function remember(m,reply) {
    // The acting model can express its present priorities for subsequent
    // local actions, without setting anyone else's traits or rule state.
    const adaptive={explore:'curiosity',guard:'care',compete:'drive',connect:'warmth'};
    if (Object.hasOwn(adaptive,reply.priority)) {
      const key=adaptive[reply.priority];
      m.t[key]+=(1-m.t[key])*.48;
    }
    if (reply.want) m.want=brief(reply.want);
    if (reply.mood) m.mood=brief(reply.mood);
    if (reply.line) {m.lastSpeech=m.turns; m.spoken.add(reply.line);}
  }
  // Only compare public dialogue. Keep the legal choice even if its line repeats.
  const wording=line=>String(line||'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}]/gu,'');
  function freshLine(m,line,recent=[]) {
    const key=wording(line);
    if(!key || [...m.spoken].some(old=>wording(old)===key))return '';
    if(recent.some(old=>wording(old)===key))return '';
    return line;
  }
  function perspective(m,fromCard) {
    const t=m.t;
    return {
      上次心情:m.mood,局势感受:feeling(m),私人打算:m.want,
      上次交手:m.encounter||undefined,刚才对我说:m.addressed||undefined,
      上次开口:[...m.spoken].at(-1),
      // A card supplies its own voice. Only unprofiled NPCs need style cues.
      即兴参考:fromCard?undefined:[
        t.voice<.35?'惜字，常用行动回应':t.voice>.65?'爱接话，也会主动开话题':'有在意的事才开口',
        t.warmth>.6?'留意谁在帮谁':t.reactivity>.6?'对挑衅很敏感':'先观察再表态',
        t.curiosity>t.care?'好奇别人下一步的反应':t.drive>t.warmth?'在乎能否扳回一局':'想掌握自己的节奏',
      ],
      倾向:fromCard?undefined:Object.fromEntries(Object.entries({好奇:t.curiosity,审慎:t.care,亲和:t.warmth,表达:t.voice,敏感:t.reactivity,竞争:t.drive}).map(([k,v])=>[k,Math.round(v*10)])),
      本人感受:[...m.bonds].map(([id,b])=>[id,b.trust>.15?'亲近':b.trust<-.2?'提防':'未定',b.pressure>.32?'有压力':'',b.pact?'暂时愿合作':'']),
      所见所闻:m.memory,
    };
  }
  root.RouletteMinds={mind,observe,rank,speak,remember,perspective,feeling,freshLine};
})(window);
