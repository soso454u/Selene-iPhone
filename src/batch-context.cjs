const { PLAYER } = require('./domain.cjs');
const { savedSummary, cacheSummaries, readOnlyLore, loreType, withoutArtwork } = require('./story-sources.cjs');
const { loadModule } = require('./host.cjs');
// Bounded relevant excerpts, including matches near the end of large memories.
function excerpt(value, terms, limit) {
    const text=withoutArtwork(value); if(text.length<=limit)return text;
    const hits=terms.filter(t=>t&&t.length>=2).flatMap(t=>{const i=text.lastIndexOf(t);return i<0?[]:[Math.max(0,i-Math.min(100,Math.floor(limit/3)))];});
    const starts=[...new Set([...hits.reverse(),0])];let out='';
    for(const start of starts){if(out.length>=limit)break;const piece=text.slice(start,start+Math.min(400,limit-out.length));if(!out.includes(piece))out+=(out?'\n':'')+piece;}
    return out.slice(0,limit);
}
async function batchBackground(session, actor, {host,snapshot,loreSnapshot,loadLore=()=>loadModule(host,'scripts/world-info.js')}={}) {
    const {context,chat,trail,scope,settings,people}=session;
    const terms=[actor?.name,...people.filter(p=>p.id!==actor?.id).slice(0,12).map(p=>p.name)];
    const render=v=>String(v||'').replace(/\{\{char\}\}/gi,actor?.name||'').replace(/\{\{user\}\}/gi,context.name1||'玩家');
    const profile=p=>{if(!p)return '';const card=context.characters?.[p.index],d=card?.data||card;return render([d?.description||card?.description,d?.personality||card?.personality,d?.scenario||card?.scenario,p.notes].filter(Boolean).join('\n'));};
    const result={actor:excerpt(profile(actor),terms,1000),npc:[],memory:'',world:'',warnings:[]};
    let remaining=700;
    for(const p of people.filter(p=>p.id!==PLAYER&&p.id!==actor?.id)){const text=excerpt(profile(p),terms,Math.min(220,remaining));if(text){result.npc.push({id:p.id,name:p.name,profile:text});remaining-=text.length;}if(remaining<=0)break;}
    const memories=[];
    if(settings.dynamic){
        const saved=savedSummary(chat);if(saved)memories.push(saved.text);
        if(snapshot?.scope===scope&&snapshot.anchor?.key&&Number.isInteger(snapshot.anchor.length)&&trail.hashes[snapshot.anchor.length]===snapshot.anchor.key)memories.push(...(snapshot.memory||[]));
        memories.push(...cacheSummaries(context,chat).map(r=>r.text));
    }
    if(settings.lore){try{
        const lore=await loadLore(),ws=lore.getWorldInfoSettings?.()||{};
        const rows=chat.slice(-12).map(r=>String(r.mes||'').slice(-4000)).reverse();
        const observed=loreSnapshot?.scope===scope&&loreSnapshot.anchor?.key===trail.tail?loreSnapshot.entries:[];
        const entries=readOnlyLore(await lore.getSortedEntries(),ws,{context,rows,render,observed,parseRegex:lore.parseRegexFromString,taskText:{regular:terms.join(' '),im:'',social:'',stickers:''},scanFields:{matchCharacterDescription:profile(actor),matchCharacterPersonality:profile(actor),matchScenario:profile(actor)}});
        const world=[];
        for(const e of entries){const type=loreType(e);if(type==='summary'&&settings.dynamic)memories.push(render(e.content));else if(type==='lore')world.push(render(e.content));}
        result.world=excerpt(world.join('\n'),terms,800);
    }catch{result.warnings.push('世界书暂不可读取，本次未使用未验证条目。');}}
    result.memory=excerpt(memories.join('\n'),terms,1500);
    return result;
}
module.exports={excerpt,batchBackground};
