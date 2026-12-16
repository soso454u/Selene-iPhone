// A snapshot includes its named likes. Only add reactions that aren't already named.
function parseLikes(input) {
    const match = String(input ?? '').replace(/[,，\s]/g,'').match(/^(\d+(?:\.\d+)?)(万|亿|k|m|w)?\+?$/i);
    if (!match) return null;
    const factor = {万:1e4, 亿:1e8, k:1e3, m:1e6, w:1e4}[match[2]?.toLowerCase()] || 1;
    const count = Math.round(Number(match[1]) * factor);
    return Number.isSafeInteger(count) ? count : null;
}
function postLikes(payload = {}, reactions = []) {
    const raw = payload?.likes;
    const names = typeof raw === 'string' && parseLikes(raw) === null ? raw.split(/[、,，;；\n]/).map(name=>name.trim()).filter(Boolean) : [];
    const known = new Set(names);
    const snapshot = Array.isArray(payload?.counts) ? payload.counts.find(row=>row?.kind === '点赞')?.text : null;
    const base = parseLikes(snapshot) ?? parseLikes(payload?.likeCount) ?? parseLikes(raw) ?? 0;
    const additions = reactions.filter(row => !known.has(row.speaker));
    return { count: Math.max(base, known.size) + additions.length, names: [...new Set([...known, ...additions.map(row=>row.speaker).filter(Boolean)])] };
}
// Only newly simulated, public posts use these estimates. Never rewrite source cards.
function publicMetrics(payload, text, seed, hot = false) {
    const popular = hot || /路透|明星营业|粉丝应援|爆火|爆款|热搜|顶流/.test(text);
    const known = postLikes(payload).count;
    if (!popular) return payload;
    const n = Array.from(String(seed)).reduce((h,ch)=>(31*h + ch.charCodeAt(0))>>>0,0);
    const likeCount = known >= 10000 ? known : 20000 + n % 480000;
    const counts = Array.isArray(payload.counts) ? payload.counts.filter(c=>c?.kind!=='点赞' && c?.kind!=='评论') : [];
    return { ...payload, hot:true, likeCount, counts:[...counts,{kind:'点赞',text:String(likeCount)}] };
}
// Keep the visible count tied to actual rows, without retrying a paid request.
function publicReplies(post, replies, excluded = []) {
    if (post.payload?.visibility !== 'public' || !post.payload.hot || replies.length >= 15) return replies;
    const result = replies.slice();
    const seen = new Set(result.map(c=>c.text));
    const reserved = new Set([post.speaker,...excluded,...result.map(c=>c.nickname)]);
    const text = [post.text,post.payload.title,post.payload.tags].join(' ');
    const phrases = [
        ...(/路透|片场|剧组/.test(text) ? ['这是在拍哪一部？','好奇正片会怎么剪','求个剧名，我去蹲预告','给我留点悬念啊啊啊','有人整理路透合集吗','开播了记得来踢我','只看造型，不猜剧情','这种现场感好戳我'] : []),
        ...(/咖啡|浓缩|美式|拿铁/.test(text) ? ['隔着屏幕都清醒了','我先去续杯了','这含咖啡因量😂','今晚还睡得着吗'] : []),
        ...(/周末|周六|周日|上班|加班|财报/.test(text) ? ['打工人的沉默震耳欲聋','划走了，今天不想上班','原来忙的不止我一个','谁来管管我的作息'] : []),
        ...(post.payload.media?.length ? ['这个构图我喜欢','能求个原图吗','有谁和我一样在放大看细节','好想看拍摄花絮','氛围感拉满了','镜头感真好'] : []),
    ];
    const casual = ['我怎么才刷到','这条居然这么多人看！','评论区比我想的还热闹','我朋友刚转给我，首页又刷到了','蹲个后续','刷了两遍才看懂😂','好奇点进主页看了一圈','等一下，让我缓缓','从推荐页来的，有人给我补课吗','这条必须转给我姐妹','本来只想看一眼，结果一直翻评论','好真实哈哈哈','先收藏，晚点再看','我就知道评论里会有同感的','关注了，等更新','来晚了，还有位置吗','居然刷到了原帖','也太会了吧','今天的首页终于懂我了','默默点个赞就走'];
    const names = ['青提冰','晚风来信','小禾','momo','路过的橘猫','桃子汽水','木木','盐焗月亮','阿七','今日宜躺平','栗子','一只鱼','话梅糖','Luna','山茶','醒醒','晴天','橘子皮','乌龙半糖','冬眠中','米粒','蜗牛快跑','白桃酥','小顾同学','早八战士','薄荷叶','梨涡'];
    const seed = Array.from(post.id).reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,0);
    const rotate = list => list.length ? list.slice(seed%list.length).concat(list.slice(0,seed%list.length)) : [];
    const pool = rotate(names).filter(n=>!reserved.has(n));
    for (const line of [...rotate(phrases),...rotate(casual)]) {
        if (result.length >= 15) break;
        if (seen.has(line)) continue;
        const nickname = pool.shift() || '网友'+(seed+result.length);
        result.push({id:'viewer-'+nickname,nickname,text:line});
    }
    return result;
}
module.exports = { parseLikes, postLikes, publicMetrics, publicReplies };
