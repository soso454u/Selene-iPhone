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
module.exports = { imageAdapter };
