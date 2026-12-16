// Story cards only carry presentation data. Resolve every write against the active chat.
const { PLAYER, visibleInPhone } = require('./domain.cjs');
const { PLATFORMS, SocialIndex } = require('./media.cjs');
const { parseLikes } = require('./social-counts.cjs');

const actions = { 点赞:'like', 收藏:'collect', 转发:'repost', 分享:'repost' };
const clean = text => (text || '').replace(/\s+/g,'');
// The template comes only from the packaged rule, never from the message.
function ensureControls(card) {
    if (card.dataset.seleneControls) return;
    const body = card.querySelector('.sn-body');
    const markup = require('./bundled.cjs').socialRegexes.find(rule=>rule.replaceString.startsWith('<button type="button" aria-label="$1" class="sn-count"'))?.replaceString;
    if (!body || !markup) return;
    let stats = body.querySelector('.sn-stats');
    if (!stats) {
        stats = card.ownerDocument.createElement('div');
        stats.className = 'sn-stats';
        body.append(stats);
    }
    for (const label of ['转发','评论','点赞']) {
        if (stats.querySelector('[data-kind="'+label+'"]') || (label==='转发' && stats.querySelector('[data-kind="分享"]'))) continue;
        const total = label==='评论' ? card.querySelectorAll('.sn-comment').length : 0;
        stats.insertAdjacentHTML('beforeend',markup.replaceAll('$1',label).replaceAll('$2',total?String(total):''));
    }
    card.dataset.seleneControls='true';
}

function storyCards(doc, index, session, accepts) {
    const cards = doc.querySelectorAll('.mes[mesid] .sn-card[data-platform]');
    const matches = new Map();
    if (!cards.length) return matches;
    const visible = row => visibleInPhone(row,session) && accepts(session,row);
    const posts = new Map();
    for (const row of index.storyPosts.values()) {
        if (row.kind !== 'post' || row.origin !== 'tavern' || !visible(row)) continue;
        const key = row.floor + '/' + PLATFORMS[row.thread];
        if (!posts.has(key)) posts.set(key,[]);
        posts.get(key).push(row);
    }
    for (const card of cards) {
        ensureControls(card);
        const floor = card.closest('.mes[mesid]').getAttribute('mesid');
        const name = clean(card.querySelector('.sn-name')?.textContent);
        const text = clean((card.querySelector('.sn-text') || card.querySelector('.sn-title'))?.textContent);
        const candidates = (posts.get(floor+'/'+card.dataset.platform)||[]).filter(row =>
            name === clean(row.speaker) && (!text || text === clean(row.text)));
        if (candidates.length !== 1) continue;
        const post = candidates[0];
        const related = index.related('target',new Set([post.id,post.reference].filter(Boolean)),visible);
        const social = new SocialIndex(related.map(id=>index.rows.get(id)));
        const active = kind => social.reactions(post,kind).some(r=>r.speakerId===PLAYER);
        matches.set(card,{post,active});
        for (const node of card.querySelectorAll('.sn-count')) {
            const kind = actions[node.dataset.kind];
            if (!kind) continue;
            const count = node.querySelector('.sn-count-value');
            if (!count) continue;
            const on = active(kind);
            const base = count.dataset.initial ?? count.textContent;
            count.dataset.initial = base;
            count.textContent = on ? String((parseLikes(base) ?? 0)+1) : base;
            node.setAttribute('aria-pressed',String(on));
        }
    }
    return matches;
}

function bindStorySocial(doc, interact, fail) {
    const root = doc.documentElement;
    root.classList.add('selene-social-live');
    const click = async event => {
        const node = event.target?.closest?.('.sn-stats .sn-count');
        const card = node?.closest('.mes[mesid] .sn-card');
        if (!card || !event.isTrusted) return;
        event.preventDefault();
        event.stopPropagation();
        let status = card.querySelector('.sn-action-status');
        if (!status) {
            status = doc.createElement('div');
            status.className = 'sn-action-status';
            status.setAttribute('role','status');
            card.querySelector('.sn-body')?.append(status);
        }
        status.textContent = '';
        if (node.dataset.kind==='评论') {
            const panel = card.querySelector('details.sn-comments');
            if (panel) {
                panel.open = !panel.open;
                node.setAttribute('aria-expanded',String(panel.open));
            } else status.textContent = '正文没有提供评论内容。';
            return;
        }
        const kind = actions[node.dataset.kind];
        if (!Object.hasOwn(actions,node.dataset.kind) || card.hasAttribute('aria-busy')) return;
        card.setAttribute('aria-busy','true');
        try {
            await interact(card,kind);
            if (kind==='repost') status.textContent = '已在剧情内转发';
        }
        catch (error) { status.textContent = '未能互动，请检查正文同步和社交正则。'; fail(error); }
        finally { card.removeAttribute('aria-busy'); }
    };
    doc.addEventListener('click',click);
    return () => {
        root.classList.remove('selene-social-live');
        doc.removeEventListener('click',click);
    };
}
module.exports = { storyCards, bindStorySocial };
