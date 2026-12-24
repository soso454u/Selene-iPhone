// First-run 3-step onboarding presets and eligibility helpers.
// Safe defaults: never auto-triggers for users who already saved settings.

const PLAYSTYLE_PRESETS = Object.freeze([
    {
        id: 'lite',
        title: '轻量纯聊',
        badge: '省 Token · 极简上手',
        summary: '只保留聊天、通讯录与基础工具，折叠扩展应用与子游戏图标，日常发消息最轻快。',
        highlights: ['启用精简聚合桌面与游戏收纳', '关闭扩展应用包与现实联动', '开启手机 ↔ 正文自动同步'],
        patch: Object.freeze({
            extraApps: false,
            realLink: false,
            lifeHub: false,
            mergedApps: true,
            compactGames: true,
            sync: 'auto',
            reverse: true,
            lifeSync: true,
            storyAuto: false,
            compactContext: true,
        }),
    },
    {
        id: 'social',
        title: '社交吃瓜',
        badge: '推荐 · 平衡体验',
        summary: '开启微信、朋友圈、小红书、微博、抖音、论坛、X 与扩展应用包，适合刷动态与互动。',
        highlights: ['开启 6 大社交平台与扩展应用包（热搜/冰箱贴/胶卷等）', '收纳小游戏保持桌面清爽', '开启手机 ↔ 正文自动同步'],
        patch: Object.freeze({
            extraApps: true,
            realLink: false,
            lifeHub: false,
            mergedApps: false,
            compactGames: true,
            sync: 'auto',
            reverse: true,
            lifeSync: true,
            storyAuto: false,
            compactContext: true,
        }),
    },
    {
        id: 'full',
        title: '全功能沉浸',
        badge: '全部开启',
        summary: '开启全部生活/扩展应用、手帐空间聚合、现实同频联动与小游戏，完整体验所有玩法。',
        highlights: ['开启扩展应用包、现实联动与手帐空间聚合', '展示完整应用与小游戏入口', '开启手机 ↔ 正文自动同步'],
        patch: Object.freeze({
            extraApps: true,
            realLink: true,
            lifeHub: true,
            mergedApps: false,
            compactGames: false,
            sync: 'auto',
            reverse: true,
            lifeSync: true,
            storyAuto: false,
            compactContext: true,
        }),
    },
]);

function getPlaystylePreset(id) {
    return PLAYSTYLE_PRESETS.find(item => item.id === id) || null;
}

function presetPatch(id, extra = {}) {
    const preset = getPlaystylePreset(id);
    if (!preset) return null;
    return { ...preset.patch, ...extra, onboardingDone: true };
}

function shouldShowOnboarding(settings = {}, rawStored = null) {
    if (settings?.onboardingDone) return false;
    if (rawStored && typeof rawStored === 'object') {
        const existingKeys = Object.keys(rawStored).filter(k => k !== 'onboardingDone');
        if (existingKeys.length > 0) return false;
    }
    return true;
}

module.exports = {
    PLAYSTYLE_PRESETS,
    getPlaystylePreset,
    presetPatch,
    shouldShowOnboarding,
};
