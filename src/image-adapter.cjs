// Transport compatibility does not identify the underlying image model.
function imageAdapter(config = {}, mode = 'direct', nativeSource = '') {
    const model = String(config.model || '').toLowerCase();
    let host = ''; try { host = new URL(config.endpoint).hostname; } catch {}
    const nini = mode === 'direct' && /(^|\.)ninijoker-api\.com$/i.test(host);
    const nai = /(?:nai[-_]?diffusion|novelai)/i.test(model) || mode === 'proxy' && config.provider === 'novelai';
    const sd = /(?:stable[-_ ]?diffusion|\bsdxl\b|\bsd[13][._ -]|pony|illustrious)/i.test(model);
    const natural = /(?:flux|gpt[-_ ]?image|dall[-_ ]?e|midjourney|\bmj[-_ ]|imagen)/i.test(model);
    const openai = mode === 'direct' ? config.format === 'openai' : mode === 'proxy' ? config.provider === 'openai' : /openai|dall|gpt.image/i.test(nativeSource);
    const tags = config.promptSystem === 'tags' || config.promptSystem !== 'natural' && (nai || sd || !natural && !openai);
    const negative = !openai ? 'separate' : config.openaiNegative === 'negative_prompt' ? 'separate'
        : config.openaiNegative === 'none' ? 'none' : config.openaiNegative === 'instruction' ? 'instruction'
        : nini && nai ? 'separate' : 'instruction';
    return { tags, negative, niniNai: nini && nai && config.format === 'openai', label: tags ? '标签 / 短语' : '自然语言' };
}
const SIZE_OPTIONS = {
    niniSize: {portrait:'832x1216', landscape:'1216x832', square:'1024x1024'},
    openaiSize: {portrait:'1024x1536', landscape:'1536x1024', square:'1024x1024'},
};
function imageSizeKey(config,mode=config.mode,adapter=imageAdapter(config,mode)) {
    const compatible = mode==='direct' && config.format==='openai' || mode==='proxy' && config.provider==='openai';
    return compatible && !adapter.niniNai ? 'openaiSize' : 'niniSize';
}
// Only allow orientation hints from prose. Never pass model-generated dimensions through.
function imageAspect(task={}) {
    const value = typeof task.aspect==='string' ? task.aspect.trim().toLowerCase() : '';
    if (Object.hasOwn(SIZE_OPTIONS.niniSize,value)) return value;
    const text = [task.prompt,task.description].filter(Boolean).join(' ');
    const ratio = text.match(/\b(\d{1,2})\s*[:：]\s*(\d{1,2})\b/);
    if (ratio && ['1:1','4:3','3:4','2:3','3:2','16:9','9:16','4:5','5:4'].includes(ratio[1]+':'+ratio[2])) {
        return ratio[1]===ratio[2] ? 'square' : +ratio[1]>+ratio[2] ? 'landscape' : 'portrait';
    }
    if (/方图|正方形构图|方形画幅|\bsquare (?:composition|frame|format|aspect)/i.test(text)) return 'square';
    if (/竖[版幅图屏向]|\b(?:vertical|portrait) (?:composition|frame|format|orientation)/i.test(text)) return 'portrait';
    if (/横[版幅图屏向]|全景|广角风景|多人合照|\b(?:landscape|panorama|panoramic|wide shot|widescreen|group photo|horizontal composition)\b/i.test(text)) return 'landscape';
    if (/头像|产品特写|静物|\b(?:avatar|profile picture|still life|product shot)\b/i.test(text)) return 'square';
    return 'portrait';
}
function imageSize(config,task,key=imageSizeKey(config)) {
    return config[key]==='auto' ? SIZE_OPTIONS[key][imageAspect(task)] : config[key];
}
module.exports = { imageAdapter, imageSizeKey, imageAspect, imageSize };
