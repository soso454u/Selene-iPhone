// 社交动态展示：所有交互仅使用原生 details/summary，无脚本与外部依赖。
const svg = (paths, cls = '') => `<svg class="sn-icon ${cls}" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const icons = {
  heart: svg('<path d="M20.8 4.8a5.5 5.5 0 0 0-7.8 0L12 5.9l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.4a5.5 5.5 0 0 0 0-7.8Z"/>', 'sn-heart'),
  comment: svg('<path d="M21 11.5a8.4 8.4 0 0 1-9 8.5 10 10 0 0 1-4-.8L3 21l1.6-4.7A8 8 0 0 1 3 11.5 8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5Z"/>', 'sn-comment-icon'),
  star: svg('<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2-6.2 3.2L7 14.2 2 9.3l6.9-1Z"/>', 'sn-star'),
  share: svg('<path d="m14 3 7 6-7 6V11c-6 0-9 3-11 7 0-8 4-12 11-12Z"/>', 'sn-share'),
  image: svg('<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1.5"/><path d="m3 17 6-6 4 4 3-3 5 5"/>'),
  play: svg('<path d="m8 4 12 8-12 8Z"/>'),
  person: svg('<circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>'),
  pin: svg('<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>'),
  chevron: svg('<path d="m14 5-7 7 7 7"/>'),
  down: svg('<path d="m6 9 6 6 6-6"/>', 'sn-chevron'),
};

export const css = `
.sn-card{position:relative;display:block;width:100%;max-width:470px;min-width:0;margin:16px auto;border:1px solid #e4e6eb;border-radius:18px;overflow:hidden;background:#fff;color:#22252b;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC",sans-serif;font-size:14px;line-height:1.6;text-align:left;text-shadow:none;box-shadow:0 8px 28px rgba(30,38,55,.08);color-scheme:light;}
.sn-card,.sn-card *{box-sizing:border-box;}
.sn-card *{-webkit-text-fill-color:currentColor;}
.sn-card .sn-icon{display:inline-block;flex:0 0 auto;vertical-align:middle;margin:0;width:20px;height:20px;max-width:none;color:inherit;}
.sn-card .sn-top{height:48px;display:flex;align-items:center;justify-content:space-between;padding:0 16px;border-bottom:1px solid #edf0f3;background:#fff;}
.sn-card .sn-top-label{font-size:15px;font-weight:650;letter-spacing:.2px;}
.sn-card .sn-top-side{display:flex;align-items:center;gap:6px;width:45px;color:#737982;font-size:12px;}
.sn-card .sn-top-side:last-child{justify-content:flex-end;}
.sn-card .sn-header{display:flex;align-items:center;gap:11px;min-width:0;margin:16px 16px 12px;}
.sn-card .sn-avatar{display:flex;align-items:center;justify-content:center;flex:0 0 40px;width:40px;height:40px;border-radius:50%;background:linear-gradient(140deg,#d9e3eb,#a6bbc9);color:#fff;overflow:hidden;}
.sn-card .sn-avatar .sn-icon{width:25px;height:25px;}
.sn-card .sn-avatar-image{position:absolute;left:16px;top:64px;z-index:2;display:block;width:40px;height:40px;border-radius:50%;object-fit:cover;background:#e2e5e9;border:0;margin:0;}
.sn-card .sn-author{flex:1;min-width:0;}
.sn-card .sn-name{font-size:14px;font-weight:650;line-height:20px;overflow-wrap:anywhere;color:#262a31;}
.sn-card .sn-time{min-height:16px;font-size:11px;line-height:16px;color:#8a8e96;overflow-wrap:anywhere;}
.sn-card .sn-time:empty{display:none;}
.sn-card .sn-body{position:relative;display:flex;flex-direction:column;gap:11px;min-width:0;padding:0 16px 16px;}
.sn-card .sn-body>:last-child{margin-bottom:0;}
.sn-card .sn-text{margin:0;padding:0;font-size:14px;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere;color:inherit;}
.sn-card .sn-title{margin:0;padding:0;font-size:17px;line-height:1.5;font-weight:700;white-space:pre-wrap;overflow-wrap:anywhere;color:inherit;}
.sn-card .sn-tags{margin:0;font-size:13px;white-space:pre-wrap;overflow-wrap:anywhere;color:#4e6d9c;}
.sn-card .sn-location{display:flex;align-items:flex-start;gap:5px;margin:0;font-size:11px;line-height:18px;color:#7d8490;overflow-wrap:anywhere;}
.sn-card .sn-location .sn-icon{width:13px;height:16px;}
.sn-card .sn-gallery{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;width:100%;min-width:0;}
.sn-card .sn-gallery>.sn-media:only-child{grid-column:1/-1;}
.sn-card .sn-media{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;min-width:0;min-height:138px;margin:0;padding:22px 16px;border:1px solid #dfe5e9;border-radius:10px;background:linear-gradient(150deg,#edf2f4,#dce6eb);color:#586b78;text-align:center;overflow:hidden;}
.sn-card .sn-media>.sn-icon{width:36px;height:36px;opacity:.55;}
.sn-card .sn-media-kind{font-size:10px;letter-spacing:1px;opacity:.75;}
.sn-card .sn-media-description{position:relative;max-width:100%;font-size:12px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere;}
.sn-card .sn-image-real{display:block;min-height:0;padding:0;background:#eef0f2;}
.sn-card .sn-image-real img{display:block;width:100%;height:auto;max-width:100%;max-height:480px;object-fit:contain;border:0;margin:0;background:#eef0f2;}
.sn-card .sn-image-real figcaption{padding:8px 11px;color:#777f89;font-size:11px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;text-align:left;}
.sn-card .sn-image-real figcaption:empty{display:none;}
.sn-card .sn-video{min-height:260px;background:linear-gradient(150deg,#313b4c,#202836);color:#dce4ed;border-color:transparent;}
.sn-card .sn-video>.sn-icon{width:46px;height:46px;}
.sn-card .sn-stats{display:flex;align-items:center;flex-wrap:wrap;gap:17px;min-width:0;border-top:1px solid #edf0f3;padding-top:11px;color:#636973;}
.sn-card .sn-count{display:inline-flex;align-items:center;gap:5px;font-size:12px;line-height:20px;min-width:0;color:inherit;}
.sn-card .sn-count-value{overflow-wrap:anywhere;}
.sn-card .sn-count-label{font-size:10px;color:#8b9098;}
.sn-card .sn-count .sn-icon{display:none;}
.sn-card .sn-count[data-kind="点赞"]>.sn-heart,.sn-card .sn-count[data-kind="评论"]>.sn-comment-icon,.sn-card .sn-count[data-kind="收藏"]>.sn-star,.sn-card .sn-count[data-kind="分享"]>.sn-share,.sn-card .sn-count[data-kind="转发"]>.sn-share{display:inline-block;}
.sn-card .sn-likes{display:flex;align-items:flex-start;gap:7px;padding:10px 12px;border-radius:8px;background:#f3f5f7;color:#647899;font-size:12px;line-height:20px;}
.sn-card .sn-likes>.sn-icon{width:15px;height:18px;margin-top:1px;}
.sn-card .sn-likes-text{white-space:pre-wrap;overflow-wrap:anywhere;}
.sn-card .sn-comments{display:block;min-width:0;margin:0;padding:0;border:1px solid #e9ecf0;border-radius:10px;background:#fafbfc;color:#34383f;}
.sn-card .sn-comments>summary{display:flex;align-items:center;gap:7px;list-style:none!important;cursor:pointer;margin:0;padding:10px 12px;font-size:12px;font-weight:550;line-height:20px;color:#707986;}
.sn-card .sn-comments>summary::-webkit-details-marker{display:none!important;}
.sn-card .sn-comments>summary::marker{content:"";font-size:0;}
.sn-card .sn-comments>summary:focus-visible{outline:2px solid #6383bb;outline-offset:-3px;border-radius:9px;}
.sn-card .sn-comments>summary>.sn-icon:first-child{width:16px;height:16px;}
.sn-card .sn-comments>summary>.sn-chevron{margin-left:auto;width:15px;height:15px;transition:transform .15s;}
.sn-card .sn-comments[open]>summary>.sn-chevron{transform:rotate(180deg);}
.sn-card .sn-comments .sn-close{display:none;}
.sn-card .sn-comments[open] .sn-open{display:none;}
.sn-card .sn-comments[open] .sn-close{display:inline;}
.sn-card .sn-comment-total:empty{display:none;}
.sn-card .sn-comment-total:not(:empty)::before{content:"· ";}
.sn-card .sn-comment-total:not(:empty)::after{content:" 条";}
.sn-card .sn-comment-list{display:flex;flex-direction:column;gap:10px;padding:2px 12px 13px;min-width:0;}
.sn-card .sn-comment{display:block;min-width:0;font-size:12px;line-height:1.75;overflow-wrap:anywhere;}
.sn-card .sn-comment-name{color:#667c9d;font-weight:600;}
.sn-card .sn-reply:empty{display:none;}
.sn-card .sn-reply:not(:empty)::before{content:" 回复 ";color:#91969e;font-weight:400;}
.sn-card .sn-reply{color:#667c9d;font-weight:550;}
.sn-card .sn-comment-text{white-space:pre-wrap;}
.sn-moments .sn-top{background:#f7f8fa;}
.sn-moments .sn-avatar,.sn-moments .sn-avatar-image{border-radius:6px;}
.sn-moments .sn-name{color:#637da1;}
.sn-moments .sn-body{padding-left:67px;}
.sn-moments .sn-media{border-radius:4px;min-height:118px;padding:16px 10px;}
.sn-moments .sn-gallery>.sn-media:not(:only-child){aspect-ratio:1;min-height:0;}
.sn-moments .sn-gallery>.sn-media:not(:only-child) .sn-media-description{font-size:10px;line-height:1.4;}
.sn-moments .sn-gallery>.sn-media:not(:only-child)>.sn-icon{width:22px;height:22px;}
.sn-moments .sn-gallery>.sn-media:not(:only-child) .sn-media-kind{display:none;}
.sn-moments .sn-likes{background:#f2f2f2;border-radius:3px;padding:8px 10px;}
.sn-moments .sn-comments{border:0;border-radius:3px;background:#f2f2f2;}
.sn-moments .sn-comments>summary{color:#657a9a;padding:8px 10px;}
.sn-moments .sn-comment-list{padding:0 10px 10px;gap:4px;}
.sn-xhs .sn-top-label{color:#ff2442;font-size:16px;font-weight:750;}
.sn-xhs .sn-top-side{color:#70757e;}
.sn-xhs .sn-media{min-height:230px;background:linear-gradient(155deg,#f4eee6,#e7d8c5);border-color:#ede4d9;color:#86745f;border-radius:13px;}
.sn-xhs .sn-gallery{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;}
.sn-xhs .sn-gallery>.sn-media:not(:only-child){min-height:160px;padding:15px 10px;}
.sn-xhs .sn-title{font-size:18px;letter-spacing:.2px;}
.sn-xhs .sn-tags{color:#466b9c;}
.sn-xhs .sn-stats{padding:12px 0 2px;gap:18px;}
.sn-xhs .sn-count[data-kind="点赞"]>.sn-heart{color:#ff2442;}
.sn-xhs .sn-count[data-kind="收藏"]>.sn-star{color:#cf9b42;}
.sn-xhs .sn-comments{background:#fff;border-color:#eceef1;}
.sn-xhs .sn-comment-name{color:#686e77;}
.sn-xhs .sn-comment-text{display:block;color:#30343b;}
.sn-xhs .sn-comment:not(:last-child){padding-bottom:10px;border-bottom:1px solid #f0f1f3;}
.sn-douyin{background:#15161c;color:#f5f5f6;border-color:#272933;color-scheme:dark;}
.sn-douyin .sn-top{background:#15161c;border-color:#282a32;}
.sn-douyin .sn-top-label{font-weight:700;text-shadow:1px 0 #fe2c55,-1px 0 #25f4ee;}
.sn-douyin .sn-top-side{color:#8f929f;}
.sn-douyin .sn-name{color:#f5f5f6;}
.sn-douyin .sn-time{color:#8b8f9c;}
.sn-douyin .sn-name::before{content:"@";}
.sn-douyin .sn-body{padding:0 12px 14px;}
.sn-douyin .sn-video{aspect-ratio:9/11;min-height:300px;padding:50px 70px 50px 24px;border-radius:12px;background:radial-gradient(ellipse at 20% 15%,#334855,transparent 70%),linear-gradient(150deg,#21272d,#141820 70%);color:#d4dbe1;}
.sn-douyin .sn-video .sn-media-description{font-size:13px;line-height:1.8;}
.sn-douyin .sn-video .sn-media-kind{color:#9ca8b0;}
.sn-douyin .sn-video>.sn-icon{width:52px;height:52px;opacity:.65;}
.sn-douyin .sn-stats{position:absolute;top:95px;right:23px;display:flex;flex-direction:column;align-items:center;gap:15px;width:45px;padding:0;border:0;color:#f3f4f5;}
.sn-douyin .sn-count{display:flex;flex-direction:column;gap:2px;font-size:11px;line-height:16px;text-align:center;}
.sn-douyin .sn-count .sn-icon{width:26px;height:26px;}
.sn-douyin .sn-count-label{display:none;}
.sn-douyin .sn-count[data-kind="点赞"]>.sn-heart{color:#fe526d;}
.sn-douyin .sn-count[data-kind="收藏"]>.sn-star{color:#e9c47e;}
.sn-douyin .sn-tags{color:#c6d4e8;}
.sn-douyin .sn-location{color:#858e9d;}
.sn-douyin .sn-likes{background:#23262e;color:#c3cddd;border-radius:8px;}
.sn-douyin .sn-comments{background:#23242d;border-color:#30323c;color:#ececf0;}
.sn-douyin .sn-comments>summary{color:#c7c8d0;}
.sn-douyin .sn-comment-name,.sn-douyin .sn-reply{color:#aab5cb;}
.sn-douyin .sn-comment-text{display:block;color:#eeeeF2;}
.sn-douyin .sn-comment:not(:last-child){border-bottom:1px solid #33353f;padding-bottom:9px;}
.sn-card .sn-repost{min-width:0;padding:12px 13px;border-radius:8px;background:#f3f5f7;font-size:13px;line-height:1.7;}
.sn-card .sn-repost-author{margin-bottom:4px;color:#de8d26;font-weight:600;overflow-wrap:anywhere;}
.sn-card .sn-repost-author::before{content:"@";}
.sn-card .sn-repost-text{white-space:pre-wrap;overflow-wrap:anywhere;color:#626975;}
.sn-weibo .sn-top{background:#fffdf9;border-bottom-color:#f0e9df;}
.sn-weibo .sn-top-label{color:#ee8a19;font-weight:750;}
.sn-weibo .sn-name{color:#30343a;font-weight:700;}
.sn-weibo .sn-body{gap:12px;}
.sn-weibo .sn-tags{color:#de8628;}
.sn-weibo .sn-media{border-radius:8px;background:linear-gradient(145deg,#f3f0e9,#e7e8e1);color:#817c6c;}
.sn-weibo .sn-stats{display:flex;gap:0;justify-content:space-around;border-top:1px solid #edf0f3;border-bottom:1px solid #edf0f3;padding:10px 0;}
.sn-weibo .sn-count{flex:1;justify-content:center;gap:6px;font-size:12px;}
.sn-weibo .sn-count+.sn-count{border-left:1px solid #eceef1;}
.sn-weibo .sn-count-label{font-size:11px;color:#90959e;}
.sn-weibo .sn-count[data-kind="点赞"]>.sn-heart{color:#e7a034;}
.sn-weibo .sn-comments{border-color:#edf0f3;background:#fafbfc;}
.sn-weibo .sn-comment-name{color:#596a87;}
.sn-weibo .sn-comment-text{display:block;color:#363b44;}
.sn-weibo .sn-comment:not(:last-child){border-bottom:1px solid #e9ecf0;padding-bottom:9px;}
@media(max-width:360px){.sn-card{border-radius:13px;}.sn-card .sn-body{padding-right:12px;}.sn-moments .sn-body{padding-left:64px;}.sn-card .sn-stats{gap:12px;}.sn-moments .sn-gallery{grid-template-columns:repeat(2,minmax(0,1fr));}.sn-xhs .sn-media{min-height:200px;}.sn-douyin .sn-stats{gap:12px;right:19px;top:75px;}}
`;

const settings = {trimStrings:[],placement:[1,2],disabled:false,markdownOnly:true,promptOnly:false,runOnEdit:true,substituteRegex:0,minDepth:null,maxDepth:null};
const definitions = [
  ['正文', '/<s-text\\s*>([\\s\\S]*?)<\\/s-text>/gi', '<div class="sn-text">$1</div>'],
  ['笔记标题', '/<s-title\\s*>([\\s\\S]*?)<\\/s-title>/gi', '<div class="sn-title">$1</div>'],
  ['话题', '/<s-tags\\s*>([\\s\\S]*?)<\\/s-tags>/gi', '<div class="sn-tags">$1</div>'],
  ['发布位置', '/<s-location\\s*>([\\s\\S]*?)<\\/s-location>/gi', `<div class="sn-location">${icons.pin}<span>$1</span></div>`],
  ['图片 · 已有网址', '/<s-image\\s+src="(https?:\\/\\/[^"<>\\s]+)"\\s*>([\\s\\S]*?)<\\/s-image>/gi', '<figure class="sn-media sn-image-real"><img src="$1" alt="动态图片" loading="lazy" referrerpolicy="no-referrer"><figcaption>$2</figcaption></figure>'],
  ['图片 · 画面描述', '/<s-image\\s*>([\\s\\S]*?)<\\/s-image>/gi', `<div class="sn-media sn-image-description">${icons.image}<span class="sn-media-kind">图片内容</span><div class="sn-media-description">$1</div></div>`],
  ['视频 · 画面描述', '/<s-video\\s*>([\\s\\S]*?)<\\/s-video>/gi', `<div class="sn-media sn-video">${icons.play}<span class="sn-media-kind">视频画面</span><div class="sn-media-description">$1</div></div>`],
  ['配图排列', '/<s-gallery\\s*>([\\s\\S]*?)<\\/s-gallery>/gi', '<div class="sn-gallery">$1</div>'],
  ['作者头像 · 已有网址', '/<s-avatar\\s+src="(https?:\\/\\/[^"<>\\s]+)"\\s*>\\s*<\\/s-avatar>/gi', '<img class="sn-avatar-image" src="$1" alt="作者头像" loading="lazy" referrerpolicy="no-referrer">'],
  ['互动数字', '/<s-count\\s+kind="(点赞|评论|收藏|分享|转发)"\\s*>(\\d+(?:\\.\\d+)?(?:万|亿|[kKmM])?\\+?)<\\/s-count>/gi', `<span class="sn-count" data-kind="$1">${icons.heart}${icons.comment}${icons.star}${icons.share}<span class="sn-count-value">$2</span><span class="sn-count-label">$1</span></span>`],
  ['互动栏', '/<s-stats\\s*>([\\s\\S]*?)<\\/s-stats>/gi', '<div class="sn-stats">$1</div>'],
  ['点赞名单', '/<s-likes\\s*>([\\s\\S]*?)<\\/s-likes>/gi', `<div class="sn-likes">${icons.heart}<span class="sn-likes-text">$1</span></div>`],
  ['评论与回复', '/<s-comment\\s+name="([^"<>]+)"(?:\\s+reply="([^"<>]+)")?\\s*>([\\s\\S]*?)<\\/s-comment>/gi', '<div class="sn-comment"><span class="sn-comment-name">$1</span><span class="sn-reply">$2</span><span class="sn-comment-colon">： </span><span class="sn-comment-text">$3</span></div>'],
  ['评论区 · 展开收起', '/<s-comments(?:\\s+count="(\\d+)")?\\s*>([\\s\\S]*?)<\\/s-comments>/gi', `<details class="sn-comments"><summary>${icons.comment}<span class="sn-open">展开评论</span><span class="sn-close">收起评论</span><span class="sn-comment-total">$1</span>${icons.down}</summary><div class="sn-comment-list">$2</div></details>`],
  ['转发原文', '/<s-repost\\s+name="([^"<>]+)"\\s*>([\\s\\S]*?)<\\/s-repost>/gi', '<div class="sn-repost"><div class="sn-repost-author">$1</div><div class="sn-repost-text">$2</div></div>'],
];

const shell = (platform, type, label) => `<style>${css}</style><article class="sn-card sn-${type}" data-platform="${platform}"><div class="sn-top"><span class="sn-top-side">${icons.chevron}</span><span class="sn-top-label">${platform}</span><span class="sn-top-side">${label}</span></div><div class="sn-header"><span class="sn-avatar" aria-hidden="true">${icons.person}</span><div class="sn-author"><div class="sn-name">$1</div><div class="sn-time">$2</div></div></div><div class="sn-body">$3</div></article>`;
for (const [platform,type,label] of [['朋友圈','moments','动态'],['小红书','xhs','笔记'],['抖音','douyin','作品'],['微博','weibo','博文']]) {
  definitions.push([`${platform} · 动态外观`, `/<social\\s+platform="${platform}"\\s+name="([^"<>]+)"(?:\\s+time="([^"<>]*)")?\\s*>((?:(?!<\\/?social\\b)[\\s\\S])*?)<\\/social>/gi`, shell(platform,type,label)]);
}

const retainedShellIds = {'朋友圈 · 动态外观':15,'小红书 · 动态外观':16,'抖音 · 动态外观':17};
export const rules = definitions.map(([name,findRegex,replaceString],i)=>({
  id:`fa281760-9267-48db-9201-${String(retainedShellIds[name] ?? (name==='转发原文'?18:name==='微博 · 动态外观'?19:i+1)).padStart(12,'0')}`,
  scriptName:`${String(i+1).padStart(2,'0')}｜社交动态｜${name}`,findRegex,replaceString,...settings,
}));

export const examples = {
  moments: `<social platform="朋友圈" name="陆雾" time="5月9日 13:06">
<s-text>终于落地。\n有人说要来接我。</s-text>
<s-gallery><s-image>航站楼的玻璃窗，窗外停着飞机，远处天空阴沉。</s-image></s-gallery>
<s-location>上海浦东国际机场</s-location>
<s-likes>明玉、周远</s-likes>
<s-comments count="2"><s-comment name="明玉">在出口等我。</s-comment><s-comment name="陆雾" reply="明玉">好，不乱跑。</s-comment></s-comments>
</social>`,
  xhs: `<social platform="小红书" name="明玉" time="5月9日 16:20">
<s-gallery><s-image>木桌上的一杯冰拿铁，窗边落着一束阳光。</s-image></s-gallery>
<s-title>等人的下午，也可以过得很慢</s-title>
<s-text>咖啡还没喝完，人就到了。\n下次换你等我。</s-text>
<s-tags>#日常碎片 #咖啡</s-tags>
<s-location>上海</s-location>
<s-stats><s-count kind="点赞">128</s-count><s-count kind="收藏">16</s-count><s-count kind="评论">2</s-count></s-stats>
<s-comments count="2"><s-comment name="南风">这句话怎么有点甜。</s-comment><s-comment name="明玉" reply="南风">咖啡是真的不甜。</s-comment></s-comments>
</social>`,
  douyin: `<social platform="抖音" name="陆雾" time="5月9日 18:30">
<s-video>镜头从机场出口转向路边。明玉站在车旁挥手，随后镜头轻晃，视频结束。</s-video>
<s-text>来接我的人，比飞机还准时。</s-text>
<s-tags>#日常 #有人接机</s-tags>
<s-stats><s-count kind="点赞">520</s-count><s-count kind="评论">2</s-count><s-count kind="收藏">8</s-count><s-count kind="分享">3</s-count></s-stats>
<s-comments count="2"><s-comment name="周远">镜头晃什么，激动了？</s-comment><s-comment name="陆雾" reply="周远">手没拿稳。</s-comment></s-comments>
</social>`,
  weibo: `<social platform="微博" name="明玉" time="5月9日 19:10">
<s-text>被人接到的感觉，应该还不错吧。</s-text>
<s-repost name="陆雾">来接我的人，比飞机还准时。</s-repost>
<s-tags>#日常碎片#</s-tags>
<s-stats><s-count kind="转发">6</s-count><s-count kind="评论">2</s-count><s-count kind="点赞">38</s-count></s-stats>
<s-comments count="2"><s-comment name="周远">你俩能不能商量好只发一个平台。</s-comment><s-comment name="明玉" reply="周远">不能。</s-comment></s-comments>
</social>`,
};
export const sample = Object.values(examples).join('\n\n');

export function renderSocial(input) {
  return rules.reduce((text,r)=>{const m=r.findRegex.match(/^\/(.*)\/([a-z]*)$/s);return text.replace(new RegExp(m[1],m[2]),r.replaceString);},input);
}

export function createPreview() {
  const cells=Object.entries(examples).map(([kind,text])=>`<section data-example="${kind}">${renderSocial(text)}</section>`).join('');
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>社交动态 · 朋友圈 / 小红书 / 抖音 / 微博</title><style>body{margin:0;background:#edf0f4;color:#263247;font-family:system-ui}header{padding:24px 22px 6px;max-width:1800px;margin:auto}h1{font-size:24px;margin:0 0 8px}header p{font-size:13px;line-height:1.8;color:#6d7889;margin:0}main{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px;padding:0 18px 24px;max-width:1800px;margin:auto}section{min-width:0}@media(max-width:1100px){main{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:800px){main{grid-template-columns:1fr;max-width:520px;padding:0 10px 24px}header{max-width:520px;padding:20px 14px 0}}.preview-foot{font-size:12px;color:#778196;text-align:center;padding:0 14px 20px}</style></head><body><header><h1>社交动态</h1><p>朋友圈 · 小红书 · 抖音 · 微博<br>点开评论区，看看动态里的留言和回复。以下均为独立测试示例。</p></header><main>${cells}</main><div class="preview-foot">剧情展示版 · 点赞与评论来自消息中的已有信息</div></body></html>`;
}
