function sceneHasPerson(task={}) {
    const text=[task.description,task.prompt].filter(Boolean).join(' ');
    if(/没有人物|无人物|空无一人|\bno (?:humans|people)\b/i.test(text))return false;
    return Boolean(task.character||task.characters?.length)||/人物|男人|女人|男性|女性|男孩|女孩|人像|自拍|合照|穿着|身穿|西装|他(?:穿|戴|站|坐|躺)|她(?:穿|戴|站|坐|躺)|瑜伽|运动内衣|黑衬衫|(?:lying|sitting|standing) on (?:a )?(?:yoga mat|bed|sofa)|sports bra|flushed face|\b(?:[1-9]\d*(?:girls?|boys?|women|men|people)|woman|man|girl|boy|person|portrait|selfie|suit|couple)\b/i.test(text)||(/\bsolo\b/i.test(text)&&!/\b(?:cat|dog|animal|food|landscape)\b/i.test(text));
}
function pictureCharacters(task,people,owner) {
    const scene=[task.description,task.prompt].filter(Boolean).join(' ');
    const named=[],spans=[];
    for(const person of [...people].sort((a,b)=>(b.name||'').length-(a.name||'').length)){
        const name=person.name||'';if([...name].length<2)continue;
        const escaped=name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
        const latin=/^[\p{Script=Latin}\p{Number} _.'’-]+$/u.test(name);
        const regex=new RegExp(latin?`(?<![\\p{Script=Latin}\\p{Number}_])${escaped}(?![\\p{Script=Latin}\\p{Number}_])`:escaped,'gu');
        for(const m of scene.matchAll(regex)){const end=m.index+m[0].length;if(spans.some(([a,b])=>m.index<b&&end>a))continue;named.push(name);spans.push([m.index,end]);break;}
    }
    return named.length?named:sceneHasPerson(task)&&owner?[owner]:[];
}
// Select sections of a multi-category preset without changing its saved text.
function scenePreset(value,task){
    if(!value||!task.singleFrame)return value||'';
    const text=String(value).replace(/\\[ \t]*(?=\r?\n|$)/g,'');
    const pattern=/(?:^|\n)\s*(?:【|\[)?(人物与画风核心|风景|物品|宠物|饰品|纹身与穿孔|电子屏幕|服装|真实书本|真实美食)\s*(?:[（(][^\n）)]*[）)])?\s*[：:]/g;
    const headers=[...text.matchAll(pattern)];if(!headers.length)return value;
    const scene=[task.description,task.prompt].filter(Boolean).join(' ');
    const human=sceneHasPerson(task);
    const food=/美食|食物|餐盘|料理|饭菜|面条|\b(?:food|meal|dish|pasta|noodles|salad)\b/i.test(scene);
    const pet=/宠物|猫|狗|动物|\b(?:pet|cat|dog|animal)\b/i.test(scene);
    const scenery=/风景|山景|海景|森林|山脉|\b(?:landscape|scenery|forest|mountains|ocean view)\b/i.test(scene);
    const match={
        人物与画风核心:true,风景:scenery,物品:!human&&!food&&!pet&&!scenery,
        宠物:pet,饰品:/饰品|首饰|戒指|项链|耳环|\b(?:jewelry|ring|necklace|earring)\b/i.test(scene),
        纹身与穿孔:/纹身|穿孔|\b(?:tattoo|piercing)\b/i.test(scene),
        电子屏幕:/截图|截屏|屏幕(?:上|显示|内容)|\b(?:screenshot|screen capture|monitor display)\b/i.test(scene),
        服装:human&&/穿|服装|西装|裙|裤|鞋|\b(?:suit|dress|wearing|clothing|outfit|loafers)\b/i.test(scene),
        真实书本:/书本|书页|书籍|\b(?:book|pages|hardcover)\b/i.test(scene),真实美食:food,
    };
    const result=[text.slice(0,headers[0].index).trim()];
    for(let i=0;i<headers.length;i++){
        const header=headers[i],kind=header[1];if(!match[kind])continue;
        let body=text.slice(header.index+header[0].length,headers[i+1]?.index??text.length).trim().replace(/[】\s]+$/,'');
        if(kind==='人物与画风核心'){
            // A fixed scene already supplies its camera. Random view menus invite contact sheets.
            body=body.replace(/\[Camera\s*&\s*Environment\][\s\S]*?(?=\[Character Details\]|$)/i,'');
            if(!human||/未露脸|不露脸|颈部以下|脖子以下|\b(?:neck down|cropped face|face out of frame)\b/i.test(scene))body=body.replace(/\[Character Details\][\s\S]*/i,'');
            else if(!/腹肌|裸露上身|\b(?:bare torso|shirtless|exposed abs)\b/i.test(scene))body=body.replace(/\([^)]*(?:abdominal muscles|muscle lines)[^)]*\)/gi,'');
        }
        if(body)result.push(body);
    }
    return result.filter(Boolean).join('\n');
}
const FRAME_NEGATIVE='collage, contact sheet, split screen, multiple views, multi-panel, comic panels';
function framePositive(task){
    if(!task.singleFrame)return '';
    const scene=[task.description,task.prompt].filter(Boolean).join(' ');
    return /截图|截屏|屏幕|界面|screenshot|screen capture|app interface/i.test(scene)
        ? 'one standalone screenshot of the described interface'
        : /对镜|镜子自拍|mirror selfie/i.test(scene)?'one image, one continuous scene, one camera angle, single reflected subject in the mirror':'one image, one continuous scene, one camera angle';
}
function frameNegative(config,task){return [config.negativePrompt,task.singleFrame?FRAME_NEGATIVE:''].filter(Boolean).join(', ');}
// Offline fallback for missing model metadata. Match only visible details from this item.
const VISUAL_TAGS = [
    [/对镜自拍|镜子自拍/, 'mirror selfie'], [/聊天截图|聊天截屏/, 'chat screenshot'],
    [/天空|蓝天/, 'sky'], [/云朵|白云/, 'clouds'], [/月亮|月光/, 'moonlight'], [/烟花/, 'fireworks'],
    [/地铁/, 'subway'], [/音乐会|演唱会/, 'concert'], [/红毯/, 'red carpet'], [/化妆间/, 'dressing room'],
    [/话筒|麦克风/, 'microphone'], [/相机/, 'camera'], [/吉他/, 'guitar'], [/钢琴/, 'piano'],
    [/奶茶/, 'milk tea'], [/咖啡馆|咖啡店/, 'cafe'], [/餐桌/, 'dining table'], [/餐盘/, 'plate'],
    [/书架/, 'bookshelf'], [/沙发/, 'sofa'], [/床边/, 'bedside'], [/戒指/, 'ring'], [/项链/, 'necklace'],
    [/运动场|体育场/, 'sports field'], [/篮球/, 'basketball'], [/跑步/, 'running'], [/合照|合影|两人同框/, 'group portrait'],
    [/侧脸|侧颜|侧影/, 'face in profile'], [/背影|背对镜头/, 'seen from behind'],
    [/低头|垂眸|垂眼|垂着眼/, 'looking down'], [/抬眼|望向镜头|看向镜头/, 'looking toward the camera'],
    [/微笑|笑容|笑了|笑意/, 'smiling'], [/挥手/, 'waving'], [/跳舞|舞蹈/, 'dancing'],
    [/坐在|坐着/, 'seated'], [/站在|站着/, 'standing'], [/手指|指尖|手部/, 'fingers'],
    [/长发/, 'long hair'], [/短发/, 'short hair'], [/耳坠|耳环|耳钉/, 'earrings'],
    [/白衬衫|白色衬衫/, 'white shirt'], [/西装/, 'suit'], [/风衣/, 'trench coat'], [/针织衫/, 'knit top'],
    [/连衣裙|长裙/, 'dress'], [/剧本|台词本/, 'script pages'], [/平板(?:电脑)?/, 'tablet computer'],
    [/笔记本电脑/, 'laptop'], [/手机/, 'mobile phone'], [/咖啡杯/, 'coffee cup'], [/蛋糕/, 'cake'],
    [/花束|一束花|鲜花|一盆花|花朵|窗边的花|街角的花/, 'flowers'], [/芍药/, 'peonies'],
    [/企鹅/, 'penguin'], [/徽章|胸针/, 'pin badge'], [/猫咪|小猫|橘猫|白猫|黑猫/, 'cat'], [/小狗|狗狗|幼犬/, 'dog'],
    [/拍摄现场|片场|剧组路透/, 'on a film set'], [/舞台/, 'on stage'], [/机场/, 'at an airport'],
    [/车窗/, 'car window'], [/车内|后座|车厢/, 'car interior'], [/倒影|映出|反射出/, 'reflection'],
    [/落地窗/, 'floor-to-ceiling windows'], [/窗边|窗前|窗台/, 'by a window'], [/办公室/, 'office'],
    [/书房/, 'study room'], [/书桌|办公桌/, 'desk'], [/街角/, 'street corner'], [/街道|街头/, 'street'],
    [/海边|海岸|海滩/, 'seashore'], [/雪地|雪景/, 'snowy landscape'], [/夜景|夜色/, 'night scene'],
    [/夕阳|日落/, 'sunset'], [/晨光|清晨/, 'morning light'], [/阳光|日光/, 'sunlight'],
    [/路灯/, 'streetlights'], [/冷光/, 'cool light'], [/暖光/, 'warm light'], [/光斑/, 'spots of light'],
    [/特写/, 'close-up'], [/全身照/, 'full body shot'], [/俯拍/, 'high angle'], [/仰拍/, 'low angle'],
];
function localVisualPrompt(description, video) {
    const text = String(description || '').slice(0, 2000).replace(/https?:\/\/\S+/gi, '');
    if (!video && /^[a-z][a-z ,.'-]{3,400}$/i.test(text.trim())) return text.trim();
    const shots = video ? text.split(/随后|紧接着|然后|镜头切[至到换]|转场|下一秒|下一幕|最后切到/) : [text];
    let best = [];
    for (const shot of shots.slice(0, 12)) {
        const visible = shot.split(/[，。；！？\n]/).filter(line =>
            !/背景音|音效|旁白|配乐|响起|听见|传来|声音|声响|声$|没有|不见|看不到|未出现|并非/.test(line)).join('，');
        if (!visible.trim()) continue;
        const tags = VISUAL_TAGS.filter(([pattern]) => pattern.test(visible)).map(([, tag]) => tag);
        if (tags.length > best.length) best = tags;
    }
    return best.length ? ['single frame', ...best.slice(0, 16)].join(', ') : '';
}
module.exports={localVisualPrompt,scenePreset,framePositive,frameNegative,sceneHasPerson,pictureCharacters};
