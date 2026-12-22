// Use civil calendar dates, not elapsed milliseconds across a DST change.
function normalizeDate(value) {
    const match = typeof value === 'string' && value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return '';
    const [, y, m, d] = match.map(Number);
    if (!y || m < 1 || m > 12 || d < 1) return '';
    const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
    if (d > [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]) return '';
    return value;
}
const civilDate = (year, month, day) => normalizeDate([String(year).padStart(4, '0'), String(month).padStart(2, '0'), String(day).padStart(2, '0')].join('-'));
function storyDate(rpTime) {
    const match = typeof rpTime === 'string' && rpTime.match(/(?<!\d)(\d{4})\s*(?:年|[-/.])\s*(\d{1,2})\s*(?:月|[-/.])\s*(\d{1,2})(?:日)?(?!\d)/);
    return match ? civilDate(...match.slice(1)) : '';
}
function dayNumber(value) {
    const [y,m,d] = value.split('-').map(Number);
    const date = new Date(0);
    date.setUTCFullYear(y,m-1,d);
    return date.getTime() / 86400000;
}
function countdownSummary(targetDate, mode = 'story', rpTime = '', now = new Date()) {
    const target = normalizeDate(targetDate);
    const today = mode === 'device' ? civilDate(now.getFullYear(), now.getMonth() + 1, now.getDate()) : storyDate(rpTime);
    if (!target) return { main: '未设置日期', sub: '选择纪念日或目标日期' };
    if (!today) return { main: '日期未知', sub: '剧情须明确年份、月份、日期' };
    const days = dayNumber(target) - dayNumber(today);
    return { main: days > 0 ? `还剩 ${days} 天` : days < 0 ? `已过 ${-days} 天` : '就是今天', sub: `${mode === 'device' ? '设备' : '剧情'} · ${target}`, days };
}
module.exports = { normalizeDate, civilDate, dayNumber, storyDate, countdownSummary };
