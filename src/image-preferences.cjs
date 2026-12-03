const IMAGE_CHARACTER_KEYS = ['niniSize', 'niniSteps', 'niniScale', 'niniCfg', 'niniSampler', 'openaiSize', 'openaiQuality'];
function imagePreferences(input = {}) {
    const profiles = {};
    for (const mode of ['tavern', 'direct', 'proxy']) {
        const source = input.profiles?.[mode];
        if (!source || typeof source !== 'object') continue;
        profiles[mode] = Object.fromEntries(IMAGE_CHARACTER_KEYS.filter(key => typeof source[key] === 'string').map(key => [key, source[key].slice(0, 80)]));
    }
    return { profiles, ...(typeof input.autoGenerate === 'boolean' ? { autoGenerate: input.autoGenerate } : {}) };
}
module.exports = { IMAGE_CHARACTER_KEYS, imagePreferences };
