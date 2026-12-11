// Select sections of a multi-category preset without changing its saved text.
function scenePreset(value,task){
    if(!value||!task.singleFrame)return value||'';
    const text=String(value).replace(/\\[ \t]*(?=\r?\n|$)/g,'');
    const pattern=/(?:^|\n)\s*(?:【|\[)?(人物与画风核心|风景|物品|宠物|饰品|纹身与穿孔|电子屏幕|服装|真实书本|真实美食)\s*(?:[（(][^\n）)]*[）)])?\s*[：:]/g;
    const headers=[...text.matchAll(pattern)];if(!headers.length)return value;
    const scene=[task.description,task.prompt].filter(Boolean).join(' ');
    const human=/人物|男人|女人|男性|女性|男孩|女孩|人像|自拍|合照|穿着|身穿|西装|\b(?:woman|man|girl|boy|person|portrait|selfie|suit)\b/i.test(scene);
    const food=/美食|食物|餐盘|料理|饭菜|面条|\b(?:food|meal|dish|pasta|noodles|salad)\b/i.test(scene);
    const pet=/宠物|猫|狗|动物|\b(?:pet|cat|dog|animal)\b/i.test(scene);
    const scenery=/风景|山景|海景|森林|山脉|\b(?:landscape|scenery|forest|mountains|ocean view)\b/i.test(scene);
    const match={
        人物与画风核心:human,风景:scenery,物品:!human&&!food&&!pet&&!scenery,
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
            if(/未露脸|不露脸|颈部以下|脖子以下|\b(?:neck down|cropped face|face out of frame)\b/i.test(scene))body=body.replace(/\[Character Details\][\s\S]*/i,'');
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
module.exports={scenePreset,framePositive,frameNegative};
