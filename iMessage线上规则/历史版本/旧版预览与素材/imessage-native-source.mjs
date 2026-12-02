import fs from 'node:fs';
import assert from 'node:assert/strict';

// Build from the latest full feature pack; keep its component IDs and message syntax.
const rules = JSON.parse(fs.readFileSync(new URL('./regex-imessage-translation-theme.json', import.meta.url), 'utf8'));
const hhmm = '(?:[01]\\d|2[0-3]):[0-5]\\d';
const body = '(?:(?!<\\/?im\\b)[\\s\\S])*?';
const im = `<im\\s+sender="(?:user|char|npc)"\\s+name="[^"]+"\\s+time="${hhmm}"\\s*>${body}<\\/im>`;
const user = `<im\\s+sender="user"\\s+name="[^"]+"\\s+time="${hhmm}"\\s*>${body}<\\/im>`;
const info = `(?:<date>[\\s\\S]*?<\\/date>|<sys\\s+time="${hhmm}"\\s*>[\\s\\S]*?<\\/sys>)`;
const token = `(?:${im}|${info})`;
let css = `.im-chat{display:block;width:100%;min-width:0;box-sizing:border-box;padding:0 10px 12px;margin:10px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC',sans-serif;text-shadow:none;}
.im-chat .im-contact{display:flex;flex-direction:column;align-items:center;gap:4px;margin:0 0 24px;padding:6px 0 0;}
.im-chat .im-contact-avatar{display:grid;place-items:center;width:54px;height:54px;flex:none;border-radius:50%;overflow:hidden;background:linear-gradient(145deg,#77718c,#48405f);color:#fff;font-size:26px;font-weight:600;line-height:1;}
.im-chat .im-contact-initial,.im-chat .im-contact-image{grid-area:1/1;}
.im-chat .im-contact-user-image{display:none!important;}
.im-chat[data-contact="user"] .im-contact-user-image{display:block!important;}
.im-chat[data-contact="user"] .im-contact-char-image{display:none;}
.im-chat .im-contact-image{display:block;width:54px;height:54px;max-width:none;margin:0;border:0;border-radius:50%;object-fit:cover;}
.im-chat[data-contact="npc"] .im-contact-image{display:none;}
.im-chat .im-contact-label{display:flex;align-items:center;gap:5px;max-width:100%;padding:4px 12px;border-radius:999px;background:rgba(88,86,92,.72);color:#fff;font-size:13px;font-weight:600;line-height:18px;}
.im-chat .im-contact-name{overflow-wrap:anywhere;}
.im-chat .im-contact-name:empty::before,.im-chat .im-contact-initial:empty::before{content:"{{char}}";}
.im-chat .im-contact-chevron{font-size:20px;line-height:14px;opacity:.55;font-weight:500;}
.im-chat .im-date{margin:18px 0 12px!important;}
.im-chat .im-message,.im-chat .im-content{min-width:0;}
.im-chat .im-bubble,.im-chat .im-voice>summary{box-shadow:none!important;-webkit-text-fill-color:currentColor;}
.im-chat .im-bubble{font-weight:var(--im-font-weight,400);text-align:left;}
.im-chat .im-bubble,.im-chat .im-voice>summary{opacity:1!important;outline:none;outline-offset:0;}
.im-chat .im-bubble>span:not(.im-glass-surface):not(.im-quote-outline),.im-chat .im-voice>summary>span,.im-chat .im-voice>summary>span>span{color:var(--im-color,#fff)!important;-webkit-text-fill-color:var(--im-color,#fff)!important;opacity:1!important;text-shadow:none!important;}
.im-chat .im-glass-surface{-webkit-backdrop-filter:none!important;backdrop-filter:none!important;}
.im-chat .im-sequence{display:flex;flex-direction:column;gap:4px;margin:0 0 8px;}
.im-chat .im-sequence>.im-entry>.im-message{margin:0!important;}
.im-chat .im-sequence>.im-entry:not(:first-child)>.im-timestamp,.im-chat .im-sequence>.im-entry:not(:first-child) .im-name{display:none!important;}
.im-chat .im-sequence>.im-entry:not(:last-child)>.im-message>.im-content>.im-bubble,.im-chat .im-sequence>.im-entry:not(:last-child)>.im-message>.im-content>.im-translation>.im-bubble,.im-chat .im-sequence>.im-entry:not(:last-child)>.im-message>.im-content>details.im-voice>summary{--im-tail-mask:linear-gradient(transparent,transparent);}
.im-chat .im-date+.im-entry>.im-timestamp,.im-chat .im-date+style+.im-sequence>.im-entry:first-child>.im-timestamp,.im-chat .im-date+.im-sequence>.im-entry:first-child>.im-timestamp{display:none!important;}`.replaceAll('\n', '');
// Derive contrast from the existing theme text, while preserving real wallpaper
// pixels through a single translucent mask. No image sampling, scripts or prompts.
const themeMix = 'clamp(0, calc((r + g + b - 540) / 60), 1)';
const themeSource = 'var(--SmartThemeBodyColor,#fff)';
css += `.im-chat{--im-auto-incoming-bg:rgba(80,80,88,.52);--im-auto-incoming-color:#fff;--im-auto-own-quote-bg:#fff;--im-auto-own-quote-color:#3294ff;--im-auto-own-quote-border:#a1c9ff;}
@supports(color:rgb(from white r g b)){.im-chat{--im-auto-incoming-bg:rgb(from ${themeSource} calc(48 + 32 * ${themeMix}) calc(48 + 32 * ${themeMix}) calc(52 + 36 * ${themeMix}) / calc(.12 + .40 * ${themeMix}));--im-auto-incoming-color:rgb(from ${themeSource} calc(28 + 227 * ${themeMix}) calc(28 + 227 * ${themeMix}) calc(30 + 225 * ${themeMix}));--im-auto-own-quote-bg:rgb(from var(--SmartThemeBodyColor,#8e8e93) calc(255 * (1 - ${themeMix})) calc(255 - 86 * ${themeMix}) calc(255 - 11 * ${themeMix}));--im-auto-own-quote-color:rgb(from var(--SmartThemeBodyColor,#8e8e93) calc(50 + 205 * ${themeMix}) calc(148 + 107 * ${themeMix}) 255);--im-auto-own-quote-border:rgb(from var(--SmartThemeBodyColor,#8e8e93) 161 201 255 / calc(1 - ${themeMix}));}}`.replaceAll('\n','');
function contactHeader(owner, peer, initial, name, content) {
  return `<style>${css}</style><div class="im-chat" data-owner="${owner}" data-contact="${peer}"><div class="im-contact"><div class="im-contact-avatar"><span class="im-contact-initial" aria-hidden="true">${initial}</span><img class="im-contact-image im-contact-char-image" src="{{charAvatarPath}}" alt=""><img class="im-contact-image im-contact-user-image" src="{{userAvatarPath}}" alt=""></div><div class="im-contact-label"><span class="im-contact-name">${name}</span><span class="im-contact-chevron" aria-hidden="true">›</span></div></div>${content}</div>`;
}
// Keep explicit chat blocks intact until the context rule consumes them. An im inside
// a chat has a closing chat ahead of it before any other opening chat.
const outsideChat = '(?!(?:(?!<\\/?chat\\b)[\\s\\S])*?<\\/chat>)';
const headerRule = {
  ...rules[0], id:'3d98c368-d9c4-4c09-a232-6273315cdab5', scriptName:'00｜iMessage｜顶部联系人 · 无侧边头像',
  // Look ahead only within this uninterrupted chat block; user-only blocks use the character macros.
  findRegex:`/${outsideChat}(?:(?=(?:${user}\\s*|${info}\\s*)*<im\\s+sender="(char|npc)"\\s+name="([^"])([^"]*)")|)(${token}(?:\\s*${token})*)/gi`,
  replaceString:'',
};

// Adjacent messages from the same person form one group, including across minute changes.
rules[0].scriptName = '01｜iMessage｜连续消息 · 同人末条短尾';
rules[0].findRegex = `/(<im\\s+sender="(user|char|npc)"\\s+name="([^"]+)"\\s+time="${hhmm}"\\s*>${body}<\\/im>(?:\\s*<im\\s+sender="\\2"\\s+name="\\3"\\s+time="${hhmm}"\\s*>${body}<\\/im>)+)/gi`;
rules[0].replaceString = '<div class="im-sequence" style="width:100%;">$1</div>';

// The reference tail sits INSIDE the horizontal bubble bounds and drops 6–7px below it.
// Keep a single mask union: no wallpaper-colored cutout and no overlapping translucent seams.
const oldTail = 'M7 0C7 8 5.5 13 .8 17.5C.1 18 .4 18.7 1.3 18.6C7.5 18.3 12.5 15.5 15 14L24 14L24 0Z';
const newTail = 'M0 0H24V13C17 15 12 20 3 23C1 23.7 .2 23 .9 21.7C4 17 4.5 14 2.5 10C1 7.2 .2 3.5 0 0Z';
const encoded = value => encodeURIComponent(value).replaceAll("'", '%27');
// Keep the outgoing blue solid and let the incoming surface transmit wallpaper through one seamless mask.
for (const rule of rules) {
  rule.replaceString = rule.replaceString
    .replaceAll(encoded(oldTail), encoded(newTail))
    .replaceAll('viewBox%3D%220%200%2024%2020%22', 'viewBox%3D%220%200%2024%2024%22')
    .replaceAll('height%3D%2220%22', 'height%3D%2224%22')
    .replaceAll('inset:0 -7px -2px;', 'inset:0 0 -7px;')
    .replaceAll('calc(100% - 14px) calc(100% - 2px)', '100% calc(100% - 7px)')
    .replaceAll('/ 24px 20px no-repeat', '/ 24px 24px no-repeat')
    .replaceAll('left bottom', 'left 7px bottom 0px')
    .replaceAll('right bottom', 'right 7px bottom 0px')
    .replaceAll('linear-gradient(180deg,rgba(66,70,77,.68),rgba(60,64,71,.68))', '#707070')
    .replaceAll('linear-gradient(180deg,rgba(0,170,255,.96),rgba(0,151,247,.94))', '#00a9f4')
    .replaceAll('rgba(60,64,71,.68)', '#707070')
    .replaceAll('--im-bg:#707070;', '--im-bg:var(--im-incoming-bg,var(--im-auto-incoming-bg,rgba(48,48,52,.52)));')
    .replaceAll('--im-color:rgba(255,255,255,.96);', '--im-color:var(--im-incoming-color,var(--im-auto-incoming-color,#fff));--im-font-weight:400;')
    .replaceAll('--im-color:#fff;', '--im-color:#fff;--im-font-weight:500;')
    .replaceAll('21px 21px 21px 7px', '22px').replaceAll('21px 21px 7px 21px', '22px')
    .replaceAll('22px 22px 22px 7px', '22px').replaceAll('22px 22px 7px 22px', '22px')
    .replaceAll('box-shadow:0 2px 6px rgba(0,0,0,.055);', 'box-shadow:none;')
    .replaceAll('-webkit-backdrop-filter:blur(22px) saturate(135%);backdrop-filter:blur(22px) saturate(135%);', '')
    .replaceAll('padding:8px 14px;font-size:16px;line-height:1.45;', 'padding:8px 16px;font-size:17px;line-height:1.35;');
}
// Reuse directional tail masks, color and alignment variables without any side avatar column.
for (const [index, sender, name, content, time] of [[18,'char','$1','$3','$2'], [19,'npc','$1$2','$4','$3'], [20,'user','$1','$3','$2']]) {
  const rule = rules[index];
  const vars = rule.replaceString.match(/data-sender="[^"]+" style="([\s\S]*?);display:flex;/)[1];
  const stamp = rule.replaceString.match(/<div class="im-timestamp"[\s\S]*?<\/div>/)[0];
  assert(stamp.includes(time));
  const right = sender === 'user';
  const label = sender === 'npc' ? `<div class="im-name" style="margin:0 12px 4px;color:var(--SmartThemeBodyColor,#808080);font-size:11px;line-height:16px;">${name}</div>` : '';
  rule.replaceString = `<div class="im-entry" style="width:100%;box-sizing:border-box;">${stamp}<div class="im-message" data-sender="${sender}" style="${vars};display:flex;justify-content:${right?'flex-end':'flex-start'};width:100%;margin:4px 0 8px;padding:0;box-sizing:border-box;"><div class="im-content" style="display:flex;flex-direction:column;align-items:${right?'flex-end':'flex-start'};width:fit-content;max-width:min(560px,84%);min-width:0;">${label}${content}</div></div></div>`;
}
// Only the phone owner's identity is outgoing. Override all direction variables,
// including translation placement, voice transcript placement and the SVG tail.
const direction = Object.fromEntries([['left',rules[18]],['right',rules[20]]].map(([side, rule]) => {
  const vars = rule.replaceString.match(/data-sender="[^"]+" style="([\s\S]*?);display:flex;/)[1];
  return [side, vars.split(';').filter(v=>v.startsWith('--')).map(v=>v+'!important').join(';')+';'];
}));
for (const sender of ['user','char','npc']) {
  const outgoing = sender === 'char';
  const side = outgoing ? 'right' : 'left';
  const align = outgoing ? 'flex-end' : 'flex-start';
  const selector = `.im-chat[data-owner="char"] .im-message[data-sender="${sender}"]`;
  css += `${selector}{${direction[side]}justify-content:${align}!important;}${selector}>.im-content{align-items:${align}!important;}`;
}
// A reply spans the chat width; its quote and response have independent edges.
// Scope the width expansion to reply entries, leaving ordinary bubbles unchanged.
css += `.im-chat .im-content:has(>.im-reply-thread){width:100%!important;max-width:100%!important;}
.im-chat .im-reply-thread{position:relative;display:grid;grid-template-columns:minmax(0,1fr);width:100%;max-width:100%;min-width:0;gap:14px;align-self:stretch;box-sizing:border-box;}
.im-chat .im-reply-quote{grid-area:1/1;justify-self:var(--reply-rail-align,start);width:fit-content;max-width:min(560px,84%);min-width:0;--im-bg:var(--im-reply-quote-bg,var(--SmartThemeBlurTintColor,#fff))!important;--im-color:var(--im-reply-quote-color,var(--SmartThemeBodyColor,#8e8e93));--im-radius:18px;}
.im-chat .im-reply-quote>.im-bubble{padding:5px 11px!important;font-size:13px!important;line-height:1.4!important;color:var(--im-color);}
.im-chat .im-reply-quote .im-quote-outline{filter:drop-shadow(.6px 0 0 var(--im-reply-quote-border,rgba(142,142,147,.35))) drop-shadow(-.6px 0 0 var(--im-reply-quote-border,rgba(142,142,147,.35))) drop-shadow(0 .6px 0 var(--im-reply-quote-border,rgba(142,142,147,.35))) drop-shadow(0 -.6px 0 var(--im-reply-quote-border,rgba(142,142,147,.35)));}
.im-chat .im-reply-response{grid-area:2/1;position:relative;z-index:1;display:flex;flex-direction:column;align-items:var(--im-align,flex-start);width:fit-content;max-width:min(560px,84%);min-width:0;min-height:40px;margin-left:var(--im-margin-left,0);margin-right:var(--im-margin-right,auto);padding:0;box-sizing:border-box;}
.im-chat .im-reply-connector{grid-area:2/1;justify-self:var(--reply-rail-align,start);align-self:stretch;display:block;width:36px;min-height:26px;margin:0 17px 5px;border-left:var(--reply-left-width,3px) solid var(--im-reply-rail-color,color-mix(in srgb,var(--SmartThemeBlurTintColor,#707070) 85%,var(--SmartThemeBodyColor,#fff)));border-right:var(--reply-right-width,0px) solid var(--im-reply-rail-color,color-mix(in srgb,var(--SmartThemeBlurTintColor,#707070) 85%,var(--SmartThemeBodyColor,#fff)));border-bottom:3px solid var(--im-reply-rail-color,color-mix(in srgb,var(--SmartThemeBlurTintColor,#707070) 85%,var(--SmartThemeBodyColor,#fff)));border-radius:var(--reply-curve,0 0 0 28px);pointer-events:none;box-sizing:border-box;}`.replaceAll('\n','');
const quoteMasks = Object.fromEntries([['left',rules[18]],['right',rules[20]]].map(([side, rule])=>[side, rule.replaceString.match(/--im-tail-mask:([\s\S]*?);--im-tail-position/)[1]]));
for (const owner of ['user','char']) {
  for (const sender of ['user','char','npc','']) {
    const right = sender === owner;
    const q = `.im-chat[data-owner="${owner}"] .im-reply-thread[data-from="${sender}"]`;
    css += `${q}{--reply-rail-align:${right?'end':'start'};--reply-left-width:${right?'0px':'3px'};--reply-right-width:${right?'3px':'0px'};--reply-curve:${right?'0 0 28px 0':'0 0 0 28px'};}${q}>.im-reply-quote{--im-tail-mask:${quoteMasks[right?'right':'left']}!important;--im-tail-position:${right?'right':'left'} 7px bottom 0px!important;}`;
    if (right) css += `${q}>.im-reply-quote{--im-bg:var(--im-own-quote-bg,var(--im-auto-own-quote-bg,#fff))!important;--im-color:var(--im-own-quote-color,var(--im-auto-own-quote-color,#3294ff));--im-reply-quote-border:var(--im-own-quote-border,var(--im-auto-own-quote-border,#a1c9ff));}`;
  }
}
rules[2].scriptName = '03｜iMessage｜引用回复 · 两侧贴边弧线';
const quotedBubble = rules[15].replaceString.replace(/(<span class="im-glass-surface"[\s\S]*?<\/span>)/, '<span class="im-quote-outline" style="position:absolute;inset:0;pointer-events:none;">$1</span>');
rules[2].replaceString = `<div class="im-reply-thread" data-from="$2"><div class="im-reply-quote" aria-label="引用的原消息">${quotedBubble}</div><span class="im-reply-connector" aria-hidden="true"></span><div class="im-reply-response"><bubble>$3</bubble></div></div>`;
headerRule.replaceString = contactHeader('user','$1','$2','$2$3','$4');
const contextRule = {
  ...headerRule, id:'582c850d-ea29-4f70-9a03-ec9f230f8881', scriptName:'00b｜iMessage｜会话视角 · 手机主人与联系人',
  findRegex: '/<chat\\s+owner="(user|char)"\\s+peer="(?!\\1")(user|char|npc)"\\s+name="([^"])([^"]*)"\\s*>((?:(?!<\\/?chat\\b)[\\s\\S])*?)<\\/chat>/gi',
  replaceString: contactHeader('$1','$2','$3','$3$4','$5'),
};
rules[18].scriptName = '19｜iMessage｜角色消息 · 跟随会话视角';
rules[20].scriptName = '21｜iMessage｜用户消息 · 跟随会话视角';
rules.unshift(headerRule, contextRule);
fs.writeFileSync(new URL('./regex-imessage-native.json', import.meta.url), JSON.stringify(rules, null, 2)+'\n');

export function render(input, macros = true) {
  let result = input;
  for (const rule of rules) {
    const end = rule.findRegex.lastIndexOf('/');
    result = result.replace(new RegExp(rule.findRegex.slice(1,end), rule.findRegex.slice(end+1)), rule.replaceString);
  }
  if (macros) {
    const avatar = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80'%3E%3Crect width='80' height='80' fill='%23554d6c'/%3E%3Ctext x='40' y='54' text-anchor='middle' font-size='40' fill='white' font-family='sans-serif'%3E袁%3C/text%3E%3C/svg%3E";
    result = result.replaceAll('{{charAvatarPath}}', avatar).replaceAll('{{userAvatarPath}}', avatar.replaceAll('袁','我')).replaceAll('{{char}}', '袁湘琴');
  }
  return result;
}
const sample = `<im sender="user" name="我" time="12:10">清水剧情</im>
<im sender="user" name="我" time="12:10">只是因为有这俩条目</im>
<im sender="user" name="我" time="12:10">好不容易上个酒馆</im>
<im sender="user" name="我" time="12:11">退役了</im>
<im sender="user" name="我" time="12:11">继续打游戏</im>
<date>今天 12:12</date>
<im sender="char" name="袁湘琴" time="12:12">好好笑</im>
<im sender="char" name="袁湘琴" time="12:12">是不是好吃</im>
<im sender="char" name="袁湘琴" time="12:12">我也喜欢</im>`;
const perspectiveSample = `<chat owner="char" peer="npc" name="唐歆">
<date>今天 09:41</date>
<im sender="npc" name="唐歆" time="09:41">宝 我订到窗边了 十二点半</im>
<im sender="npc" name="唐歆" time="09:41">他们家可颂只卖到一点 不准迟到</im>
<date>今天 10:16</date>
<im sender="char" name="袁湘琴" time="10:16">收到 我十一点出门</im>
<im sender="char" name="袁湘琴" time="10:16">给我留一个可颂 我要杏仁的</im>
<im sender="npc" name="唐歆" time="10:17"><trans zh="我会等你。">I'll wait for you.</trans></im>
<im sender="char" name="袁湘琴" time="10:18"><voice sec="6">好，到了给你发消息。</voice></im>
<im sender="npc" name="唐歆" time="10:19"><reply quote="收到 我十一点出门" from="char">那我先过去。</reply></im>
</chat>`;
const replySample = `<chat owner="user" peer="char" name="袁湘琴">
<date>今天 13:10</date>
<im sender="user" name="我" time="13:10"><reply quote="发给我一下内容" from="char">我看看引用啥样</reply></im>
<im sender="char" name="袁湘琴" time="13:11"><reply quote="我看看引用啥样" from="user">这次引用在两边了。</reply></im>
</chat>`;
const wallpaperSample = `<chat owner="user" peer="char" name="青青">
<date>今天 13:10</date>
<im sender="char" name="青青" time="13:10">收到的气泡会透出后面的背景。</im>
<im sender="user" name="我" time="13:10">想吃个螺蛳粉</im>
<im sender="char" name="青青" time="13:11"><reply quote="想吃个螺蛳粉" from="user">未来 one 有家旁果坊的螺蛳粉挺好吃的</reply></im>
<im sender="user" name="我" time="13:12"><reply quote="新桥那边有家炒螺蛳粉好吃" from="char">还有炒螺蛳粉</reply></im>
<im sender="char" name="青青" time="13:13">对啊，之前吃了好几次。</im>
</chat>`;
const wallpaperFixtures = [
  {id:'wallpaper-white',label:'白色背景 · 蓝字浅蓝描边引用',className:'wallpaper-white',image:null},
  {id:'wallpaper-sunrise',label:'日出背景 · 同一组消息',className:'wallpaper-photo',image:'日出背景.jpeg'},
  {id:'wallpaper-ice',label:'冰块背景 · 同一组消息',className:'wallpaper-photo',image:'冰块背景.jpeg'},
];
for (const fixture of wallpaperFixtures) if (fixture.image) assert(fs.existsSync(new URL('./'+fixture.image,import.meta.url)));
const wallpaperPanels = wallpaperFixtures.map(fixture => `<section class="wallpaper-panel ${fixture.className}"${fixture.image?` style="background-image:url('${encodeURIComponent(fixture.image)}')"`:''}><div class="preview-label">${fixture.label}</div><div class="screen" id="${fixture.id}">${render(wallpaperSample)}</div></section>`).join('');
fs.writeFileSync(new URL('./iMessage原生气泡版-测试消息.txt', import.meta.url), sample+'\n\n会话视角示例：\n'+perspectiveSample+'\n\n两侧引用示例：\n'+replySample+'\n\n真实壁纸对照示例：\n'+wallpaperSample+'\n\n旧格式组件兼容：\n'+fs.readFileSync(new URL('./iMessage苹果风精修版-测试消息.txt', import.meta.url),'utf8')+'\n'+fs.readFileSync(new URL('./iMessage翻译主题版-测试消息.txt', import.meta.url),'utf8'));
const features = fs.readFileSync(new URL('./iMessage苹果风精修版-测试消息.txt', import.meta.url),'utf8')+'\n'+fs.readFileSync(new URL('./iMessage翻译主题版-测试消息.txt', import.meta.url),'utf8');
const preview = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>iMessage · 原生气泡版</title><style>body{margin:0;background:#eeeae7;color:#38343c;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC',sans-serif}body>header{max-width:1440px;margin:auto;padding:28px 24px 20px}h1{font-size:22px;margin:0 0 8px}p{font-size:13px;line-height:1.7;margin:0;color:#77717a}main{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,390px);gap:24px;max-width:1440px;margin:0 auto;padding:0 24px 40px;align-items:start}section{min-width:0;overflow:hidden;border-radius:22px;background:radial-gradient(ellipse at 15% 35%,#fcf9f8 0,transparent 50%),radial-gradient(ellipse at 85% 65%,#eee1e8 0,transparent 50%),linear-gradient(130deg,#d9d6d7,#f5f2ef 55%,#d9d7dd);--SmartThemeBodyColor:#807980}.preview-label{padding:16px 20px 0;font-size:11px;color:#8b818a;letter-spacing:1px}.screen{padding:8px 10px 20px;min-width:0}.secondary{background:linear-gradient(140deg,#242733,#45404f);--SmartThemeBodyColor:#e0dce4;--SmartThemeBlurTintColor:rgba(50,46,58,.9)}.secondary .preview-label{color:#bcb4c3}.reply-white{background:#fff;--SmartThemeBodyColor:#2c2c2e;--SmartThemeBlurTintColor:#fff;--im-reply-quote-border:#d1d1d6;--im-reply-rail-color:#e9e9eb}.reply-wallpaper{background:radial-gradient(ellipse at 20% 20%,#ede3e9,transparent 60%),linear-gradient(120deg,#8b8998,#c0b1bc 45%,#88848e);--SmartThemeBodyColor:#fff;--SmartThemeBlurTintColor:rgba(70,67,72,.82);--im-reply-quote-border:transparent;--im-reply-rail-color:#626166}.wallpaper-comparison{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;max-width:1440px;margin:0 auto;padding:0 24px 30px;align-items:stretch}.wallpaper-panel{background-size:cover;background-position:center;min-height:620px}.wallpaper-white{background:#fff;--SmartThemeBodyColor:#2c2c2e;--SmartThemeBlurTintColor:#fff;--im-reply-rail-color:#e9e9eb}.wallpaper-photo{--SmartThemeBodyColor:#fff;--SmartThemeBlurTintColor:rgba(48,48,52,.52);--im-reply-rail-color:rgba(48,48,52,.6)}.wallpaper-photo .preview-label{color:#fff;text-shadow:0 1px 4px #333}.wallpaper-comparison .im-contact{margin-bottom:14px}.wallpaper-comparison .screen{padding:8px 6px 20px}@media(max-width:1000px){.wallpaper-comparison{grid-template-columns:1fr;max-width:720px}.wallpaper-panel{min-height:580px}}@media(max-width:760px){main{grid-template-columns:1fr;padding:0 12px 24px;gap:16px}body>header{padding:20px}.screen{padding:8px 4px 16px}}@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto}}</style></head><body><header><h1>iMessage · 原生气泡</h1><p>白底、日出、冰块使用同一组消息 · 半透明收到气泡 · 按会话视角区分自己的引用</p></header><div class="wallpaper-comparison">${wallpaperPanels}</div><main><section><div class="preview-label">参考图消息 / 浅色背景</div><div class="screen" id="reference">${render(sample)}</div></section><section class="secondary"><div class="preview-label">char 的手机 / 与 NPC 唐歆聊天</div><div class="screen" id="perspective">${render(perspectiveSample)}</div></section><section class="reply-white"><div class="preview-label">两侧引用 / 白色背景</div><div class="screen" id="reply-white">${render(replySample)}</div></section><section class="reply-wallpaper"><div class="preview-label">两侧引用 / 背景与深色主题</div><div class="screen" id="reply-wallpaper">${render(replySample)}</div></section><section class="secondary"><div class="preview-label">翻译、引用、语音与贴纸 / 旧格式兼容</div><div class="screen" id="features">${render(features)}</div></section></main></body></html>`;
fs.writeFileSync(new URL('./imessage-native-preview.html', import.meta.url), preview);

// Verify actual JS replacement behavior, including header isolation and cross-minute groups.
assert.equal(rules.length,23);
assert(!JSON.stringify(rules).includes(encoded(oldTail)));
assert(JSON.stringify(rules).includes(encoded(newTail)));
assert(!JSON.stringify(rules).includes('calc(100% - 53px)'));
assert(!JSON.stringify(rules).includes('inset:0 -7px -2px;'));
assert.equal(new Set(rules.map(r=>r.id)).size,23);
const output = render(sample);
assert.equal((output.match(/class="im-chat"/g)||[]).length,1);
assert.equal((output.match(/class="im-contact-name">袁湘琴/g)||[]).length,1);
assert.equal((output.match(/class="im-sequence"/g)||[]).length,2);
assert.equal((output.match(/class="im-entry"/g)||[]).length,8);
assert(!/class="im-avatar"/.test(output));
assert(!/<\/?(?:im|bubble|trans|voice|reply|sticker)\b/.test(output));
for (const file of ['iMessage原生气泡版-测试消息.txt','iMessage完整版-测试消息.txt']) {
  const actual = render(fs.readFileSync(new URL('./'+file,import.meta.url),'utf8'));
  assert(!/<\/?(?:chat|im|bubble|trans|voice|reply|sticker|photo|video|loc|pay|red|call|file|link|date|sys)\b/.test(actual), `Unprocessed tags in ${file}`);
}
const separated = render('<im sender="char" name="甲" time="12:00">一</im>\n剧情旁白。\n<im sender="npc" name="乙" time="12:01">二</im>');
assert.equal((separated.match(/class="im-chat"/g)||[]).length,2);
assert(separated.includes('data-contact="npc"'));
const solo = render('<im sender="user" name="我" time="12:00">你好</im>');
assert.equal((solo.match(/class="im-chat"/g)||[]).length,1);
assert.equal((render('<date>今天</date>').match(/class="im-chat"/g)||[]).length,1);
assert(direction.right.includes('--im-bg:#00a9f4!important'));
assert(direction.right.includes('--im-tail-position:right 7px bottom 0px!important'));
assert(direction.right.includes('--im-align:flex-end!important'));
assert(direction.left.includes('--im-bg:var(--im-incoming-bg,var(--im-auto-incoming-bg,rgba(48,48,52,.52)))!important'));
assert(direction.left.includes('--im-color:var(--im-incoming-color,var(--im-auto-incoming-color,#fff))!important'));
assert(direction.left.includes('--im-tail-position:left 7px bottom 0px!important'));
assert(css.includes('.im-chat[data-owner=\"char\"] .im-message[data-sender=\"char\"]{'+direction.right));
assert(css.includes('.im-chat[data-owner=\"char\"] .im-message[data-sender=\"user\"]{'+direction.left));
const contextual = render(perspectiveSample);
assert.equal((contextual.match(/class="im-chat"/g)||[]).length,1, 'Explicit chats must not get a legacy header inside');
assert(contextual.includes('data-owner="char" data-contact="npc"'));
assert(contextual.includes('class="im-contact-name">唐歆</span>'));
assert(!/<\/?chat\b/.test(contextual));
for (const [owner, peer] of [['user','char'],['user','npc'],['char','user'],['char','npc']]) {
  for (const sender of [owner,peer]) {
    const single = render(`<chat owner="${owner}" peer="${peer}" name="对方"><im sender="${sender}" name="发件人" time="12:00">单条消息</im></chat>`);
    assert.equal((single.match(/class="im-chat"/g)||[]).length,1);
    assert(single.includes(`data-owner="${owner}" data-contact="${peer}"`));
    assert(single.includes('class="im-contact-name">对方</span>'));
  }
}
const adjacent = render(perspectiveSample + '\n<chat owner="user" peer="char" name="袁湘琴"><im sender="user" name="我" time="10:30">你好</im></chat>');
assert.equal((adjacent.match(/class="im-chat"/g)||[]).length,2);
assert.equal((adjacent.match(/class="im-contact-name">唐歆/g)||[]).length,1);
assert.equal((adjacent.match(/class="im-contact-name">袁湘琴/g)||[]).length,1);
const mixed = render(sample + '\n' + perspectiveSample + '\n' + sample);
assert.equal((mixed.match(/class="im-chat"/g)||[]).length,3);
assert(!/<\/?(?:chat|im)\b/.test(mixed));
const replies = render(replySample);
assert.equal((replies.match(/class="im-reply-thread"/g)||[]).length,2);
assert(!replies.includes('width:480px'));
assert(!replies.includes('padding:0 27px'));
assert(css.includes('.im-content:has(>.im-reply-thread){width:100%!important;max-width:100%!important;}'));
for (const owner of ['user','char']) {
  for (const from of ['user','char','npc','']) {
    const expected = from === owner ? 'end' : 'start';
    assert(css.includes(`.im-chat[data-owner="${owner}"] .im-reply-thread[data-from="${from}"]{--reply-rail-align:${expected};`));
    const fromAttr = from ? ` from="${from}"` : '';
    const actual = render(`<chat owner="${owner}" peer="npc" name="联系人"><im sender="${owner}" name="本人" time="12:00"><reply quote="被引用原文"${fromAttr}>实际回复</reply></im></chat>`);
    assert.equal((actual.match(/class="im-reply-quote"/g)||[]).length,1);
    assert.equal((actual.match(/class="im-reply-response"/g)||[]).length,1);
    assert(!/<\/?(?:reply|bubble|chat|im)\b/.test(actual));
    assert(!actual.includes('个回复'));
    assert(!actual.includes('已送达'));
  }
}
console.log('Built 23 rules and preview. Legacy, owner/peer, components and edge-aligned replies in both directions passed.');

for (const owner of ['user','char']) {
  const own = `.im-chat[data-owner="${owner}"] .im-reply-thread[data-from="${owner}"]>.im-reply-quote{--im-bg:var(--im-own-quote-bg`;
  assert(css.includes(own));
}
assert(!direction.left.includes('--im-bg:#707070'));
assert(direction.right.includes('--im-bg:#00a9f4!important'));
assert.equal((wallpaperPanels.match(/class="im-chat"/g)||[]).length,3);
assert(wallpaperPanels.includes(encodeURIComponent('日出背景.jpeg')));
assert(wallpaperPanels.includes(encodeURIComponent('冰块背景.jpeg')));
console.log('White/sunrise/ice fixtures use the same messages; outgoing quotes and translucent incoming direction checks passed.');

assert(css.includes('opacity:1!important;text-shadow:none!important;'));
console.log('Brightness: opaque text and lifted translucent fill retained; no separate body outline at the tail join.');

assert(!css.includes('outline:1px solid var(--im-edge'));
assert(css.includes('opacity:1!important;outline:none;outline-offset:0;'));
