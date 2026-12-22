// Desktop geometry also drives CSS, so the view and page allocator agree.
const SKINS = Object.freeze({
    default: { label: '默认', columns: 4 },
    lunar: { label: '月白', columns: 4 },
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
// Fraction of the synodic month since new moon: 0 new, .25 first quarter, .5 full.
const moonPhase = (now = Date.now()) => (((now - Date.UTC(2000, 0, 6, 18, 14)) / (29.530588853 * 86400000)) % 1 + 1) % 1;
// Lit half-disc closed by an elliptical terminator, over a faint full disc so new moon stays visible.
function moonArt(now) {
    const phase = moonPhase(now), waxing = phase <= .5, edge = Math.cos(2 * Math.PI * phase);
    const lit = `M50 2A48 48 0 0 1 50 98A${(48 * Math.abs(edge)).toFixed(2)} 48 0 0 ${edge > 0 ? 0 : 1} 50 2Z`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#fff" fill-opacity=".09"/><path fill="#efe6cf" d="${lit}"${waxing ? '' : ' transform="matrix(-1 0 0 1 100 0)"'}/></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
module.exports = { SKINS, normalizeSkin, skinGeometry, moonPhase, moonArt };
