const { digest, before } = require('./domain.cjs');
const { cleanLife, mutateLife } = require('./life-data.cjs');
const { importLifeSuggestions } = require('./life-story.cjs');
// Local, per-chat recovery copies. These are never part of the model prompt.
class BatchDrafts {
    constructor(ledger) { this.ledger=ledger; }
    key(scope) { return `${scope}:batch-drafts`; }
    async list(scope) { return Object.values(await this.ledger.readMeta(this.key(scope))||{}).filter(d=>d?.scope===scope).sort((a,b)=>b.created-a.created); }
    async get(scope,id) { const draft=(await this.ledger.readMeta(this.key(scope)))?.[id];return draft?.scope===scope?draft:null; }
    async put(scope,draft) {
        if(draft.scope!==scope||!draft.id)throw new Error('生成草稿的聊天不匹配。');
        await this.ledger.updateMeta(this.key(scope),rows=>({...rows,[draft.id]:structuredClone(draft)}));
        return draft;
    }
    async autoStatus(scope,id,status,error='') {
        await this.ledger.updateMeta(this.key(scope),rows=>{
            const draft=rows?.[id];if(draft?.scope!==scope)return;
            return {...rows,[id]:{...draft,autoState:status,autoError:error}};
        });
    }
    async markSaved(scope,id,ids) {
        await this.ledger.updateMeta(this.key(scope),rows=>{
            const draft=rows?.[id];if(draft?.scope!==scope)return;
            return {...rows,[id]:{...draft,savedIds:[...new Set([...(draft.savedIds||[]),...ids])]}};
        });
    }
}
const draftPreview=draft=>({id:draft.id,
    failedSections:draft.failedSections||[],repaired:!!draft.repaired,salvaged:!!draft.salvaged,
    retry:{actor:draft.plan?.actor?.id,profile:draft.plan?.profile,hint:draft.plan?.hint,publicFacts:draft.plan?.publicFacts},
    items:draft.items.filter(item=>!draft.savedIds?.includes(item.id)).map(({id,section,title,description})=>({id,section,title,description})),raw:draft.raw,error:draft.error||'',changed:!!draft.changed});
function applyDraftLife(value,items,{trail,stamp,rpTime,draftId}) {
    const linked=items.filter(i=>trail.hashes[i.link.anchor.length]===i.link.anchor.key);
    const result=linked.length?importLifeSuggestions(value,linked,{trail,stamp,rpTime}):{life:cleanLife(value),added:0};
    for(const item of items.filter(i=>!linked.includes(i))){
        const id='draft:'+digest(JSON.stringify([draftId,item.id]));
        if(Object.hasOwn(result.life[item.kind],id))continue;
        result.life=mutateLife(result.life,{kind:item.kind,operation:'add',item:{...item.item,...(item.kind==='wishlist'?{referenceOnly:true,note:'保留自先前剧情生成 · '+(item.item.note||'')}:{detail:'保留自先前剧情生成 · '+(item.item.detail||'')})}},{id,stamp:stamp+result.added,rpTime,anchor:before(trail),trail});
        result.added++;
    }
    return result;
}
module.exports={BatchDrafts,draftPreview,applyDraftLife};
