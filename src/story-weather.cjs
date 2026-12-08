const { dialogue, clip } = require('./domain.cjs');
const { sceneSource } = require('./story-time.cjs');
const { manualWeather } = require('./life-data.cjs');

function weatherFields(location, condition, temperature = '') {
    const match = (temperature || condition).match(/(?<!\d)([-−+]?\d{1,3}(?:\.\d)?)\s*(?:°\s*C|℃|摄氏度|度)(?![\w])/i);
    const temp = match ? match[1].replace('−','-') + '°C' : clip(temperature,20);
    return { location: clip(location.replace(/^(?:当前|剧情)?地点\s*[:：]\s*/,''),60),
        condition: clip(condition.replace(/^(?:当前|剧情)?天气\s*[:：]\s*/,'').replace(match && !temperature ? match[0] : /$^/, '').replace(/^[\s,，、·/]+|[\s,，、·/]+$/g,''),40), temp };
}
function messageWeather(source, settings) {
    const { body, scene } = sceneSource(source, settings);
    if (scene) return { ...weatherFields(scene.location,scene.weather), date: scene.date, time: scene.time, source: '场景栏' };
    // Standalone explicitly labelled present-scene fields only. Do not infer
    // weather from a quoted remark, a past scene, a forecast, or thoughts.
    const fields = {};
    for (const line of body.split(/\r?\n/)) {
        const match = line.match(/^\s*(?:\*{1,2})?(?:当前|剧情)?(地点|天气|温度)\s*[:：]\s*([^<>「」『』“”"\r\n]{1,100}?)\s*(?:\*{1,2})?\s*$/);
        if (!match || /昨天|明天|预测|预计|回忆|曾经|如果|假如|例如|预报/.test(match[2])) continue;
        fields[match[1]] = match[2].trim();
    }
    if (!Object.keys(fields).length) return null;
    return { ...weatherFields(fields.地点 || '',fields.天气 || '',fields.温度 || ''), source: '正文明确字段' };
}
const cache = new WeakMap();
function storyWeather(chat, settings = {}) {
    const parser = JSON.stringify([settings.storyTags,settings.excludeTags,settings.eventTag,settings.jsonTag]);
    // Limit this lookup to recent story messages; an old scene is not a forecast.
    const length = chat?.length || 0;
    for (let i = length - 1; i >= Math.max(0,length - 40); i--) {
        const row = chat[i];
        if (!dialogue(row) || row.is_user) continue;
        let entry = cache.get(row);
        if (!entry || entry.source !== row.mes || entry.parser !== parser) {
            entry = { source: row.mes, parser, weather: messageWeather(row.mes,settings) };
            cache.set(row,entry);
        }
        if (entry.weather) return entry.weather;
    }
    return null;
}
function resolveWeather(life, trail, chat, settings) {
    const manual = manualWeather(life,trail);
    return manual ? { location: manual.location, condition: manual.condition, temp: manual.temp, tip: manual.tip, source: '手动设置' } : storyWeather(chat,settings);
}
module.exports = { storyWeather, resolveWeather };
