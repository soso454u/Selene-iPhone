// Desktop geometry also drives CSS, so the view and page allocator agree.
const SKINS = Object.freeze({
    default: { label: '默认', columns: 4 },
    obsidian: { label: '曜石拟物', columns: 2 },
    journal: { label: '手账拍立得', columns: 4 },
    jelly: { label: '千禧果冻', columns: 4 },
    handheld: { label: '复古掌机', columns: 1 },
});
const normalizeSkin = value => typeof value === 'string' && Object.hasOwn(SKINS, value) ? value : 'default';
function skinGeometry(skin) {
    const columns = SKINS[normalizeSkin(skin)].columns;
    return { columns, rows: 4, small: Math.max(1, columns / 2) };
}
module.exports = { SKINS, normalizeSkin, skinGeometry };
