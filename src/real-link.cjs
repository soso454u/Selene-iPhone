// Real-world helpers for the opt-in 同频 app. Nothing here runs until the user taps.
const PLACE_KEY = 'selene_phone_real_place_v1';
const WEATHER_TTL = 30 * 60 * 1000;
const FETCH_TIMEOUT = 10000;
const WEATHER_CODES = [
    [[0], '晴'], [[1], '大致晴朗'], [[2], '多云'], [[3], '阴'], [[45, 48], '雾'],
    [[51, 53, 55, 56, 57], '毛毛雨'], [[61, 80], '小雨'], [[63, 81], '中雨'], [[65, 82], '大雨'], [[66, 67], '冻雨'],
    [[71, 77, 85], '小雪'], [[73], '中雪'], [[75, 86], '大雪'], [[95, 96, 99], '雷雨'],
];
const weatherLabel = code => WEATHER_CODES.find(([codes]) => codes.includes(code))?.[1] || '';

function cleanPlace(value) {
    const lat = Number(value?.lat), lon = Number(value?.lon);
    if (typeof value?.name !== 'string' || !value.name.trim() || value.lat == null || value.lon == null || !(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 180)) return null;
    // City-level precision is enough for a forecast and avoids keeping an exact position.
    return { name: value.name.trim().slice(0, 40), lat: Math.round(lat * 10) / 10, lon: Math.round(lon * 10) / 10 };
}
// The city stays in this browser. It is never part of settings, backups or character cards.
function readPlace(host) {
    try { return cleanPlace(JSON.parse(host.localStorage.getItem(PLACE_KEY))); } catch { return null; }
}
function savePlace(host, value) {
    const place = cleanPlace(value);
    if (place) host.localStorage.setItem(PLACE_KEY, JSON.stringify(place)); else host.localStorage.removeItem(PLACE_KEY);
    return place;
}

async function getJson(host, url) {
    const abort = new host.AbortController();
    const timer = host.setTimeout(() => abort.abort(), FETCH_TIMEOUT);
    try {
        const response = await host.fetch(url, { signal: abort.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
        if (!response.ok) throw new Error(`天气服务暂时不可用（${response.status}）。`);
        return await response.json();
    } catch (error) {
        if (abort.signal.aborted) throw new Error('天气服务超时，请稍后再试。');
        if (error instanceof host.TypeError || error instanceof TypeError) throw new Error('连接不到天气服务，请检查网络。');
        throw error;
    } finally { host.clearTimeout(timer); }
}
async function findPlaces(host, query) {
    const name = String(query || '').trim().slice(0, 40);
    if (!name) throw new Error('请输入城市名。');
    const data = await getJson(host, `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=6&language=zh&format=json`);
    return (Array.isArray(data?.results) ? data.results : []).flatMap(row => {
        const place = cleanPlace({ name: row.name, lat: row.latitude, lon: row.longitude });
        return place ? [{ ...place, region: [row.admin1, row.country].filter(value => typeof value === 'string' && value && value !== row.name).join(' · ') }] : [];
    });
}
function parseWeather(data, now = Date.now()) {
    const temp = data?.current?.temperature_2m, label = weatherLabel(data?.current?.weather_code);
    if (!Number.isFinite(temp) || !label) throw new Error('天气服务返回了无法识别的内容。');
    const round = value => Number.isFinite(value) ? Math.round(value) : null;
    return { label, temp: Math.round(temp), feels: round(data.current.apparent_temperature), high: round(data.daily?.temperature_2m_max?.[0]), low: round(data.daily?.temperature_2m_min?.[0]), rain: round(data.daily?.precipitation_probability_max?.[0]), at: now };
}
async function fetchWeather(host, place) {
    return parseWeather(await getJson(host, `https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}&current=temperature_2m,apparent_temperature,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=1`));
}
const weatherText = weather => `${weather.label}，${weather.temp}°C${weather.feels != null && Math.abs(weather.feels - weather.temp) >= 2 ? `，体感 ${weather.feels}°C` : ''}`;

const remaining = (item, now = Date.now()) => Math.max(0, item.startedAt + item.minutes * 60000 - now);
const clockText = ms => { const total = Math.ceil(ms / 1000); return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`; };

// Android browsers only allow notifications through a service worker, hence the second attempt.
async function systemNotify(host, { title, body, tag, open }) {
    if (host.Notification?.permission !== 'granted') return false;
    try {
        const note = new host.Notification(title, { body, tag });
        note.onclick = () => { note.close(); host.focus?.(); open(); };
        return true;
    } catch {
        try {
            const worker = await host.navigator.serviceWorker?.getRegistration();
            if (!worker) return false;
            await worker.showNotification(title, { body, tag });
            return true;
        } catch { return false; }
    }
}

const icsText = value => String(value || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
// RFC 5545 limits a line to 75 octets. Split on characters so CJK text stays valid UTF-8.
function foldLine(line) {
    const encoder = new TextEncoder(), parts = [];
    let part = '', size = 0;
    for (const char of line) {
        const bytes = encoder.encode(char).length;
        if (size + bytes > (parts.length ? 74 : 75)) { parts.push(part); part = ''; size = 0; }
        part += char; size += bytes;
    }
    return [...parts, part].join('\r\n ');
}
const icsStamp = date => date.toISOString().replace(/[-:]|\.\d{3}/g, '');
function calendarFile({ id, title, note = '', date, time = '', remind = 0 }, now = new Date()) {
    const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date || ''), clock = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time || '');
    const start = day && new Date(+day[1], +day[2] - 1, +day[3], clock ? +clock[1] : 0, clock ? +clock[2] : 0);
    if (!String(title || '').trim()) throw new Error('请填写标题。');
    if (!day || start.getMonth() !== day[2] - 1 || start.getDate() !== +day[3]) throw new Error('请选择有效的日期。');
    if (time && !clock) throw new Error('请选择有效的时间。');
    const local = value => `${value.getFullYear()}${String(value.getMonth() + 1).padStart(2, '0')}${String(value.getDate()).padStart(2, '0')}`;
    const floating = value => `${local(value)}T${String(value.getHours()).padStart(2, '0')}${String(value.getMinutes()).padStart(2, '0')}00`;
    const minutes = Math.max(0, Math.round(Number(remind) || 0));
    const end = clock ? new Date(start.getTime() + 3600000) : new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
    return [
        'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Selene//Phone//ZH', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
        `UID:${icsText(id)}@selene-phone`, `DTSTAMP:${icsStamp(now)}`,
        ...(clock ? [`DTSTART:${floating(start)}`, `DTEND:${floating(end)}`] : [`DTSTART;VALUE=DATE:${local(start)}`, `DTEND;VALUE=DATE:${local(end)}`]),
        `SUMMARY:${icsText(String(title).trim())}`, ...(note.trim() ? [`DESCRIPTION:${icsText(note.trim())}`] : []),
        // An all-day event starts at midnight, so its reminder lands at 09:00 that day.
        'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(String(title).trim())}`, `TRIGGER:${clock ? `-PT${minutes}M` : 'PT9H'}`, 'END:VALARM',
        'END:VEVENT', 'END:VCALENDAR', '',
    ].map(foldLine).join('\r\n');
}

// Prefer the system share sheet on phones: iOS and in-app browsers often ignore <a download>.
async function deliverFile(host, blob, name, coarse = host.matchMedia?.('(pointer: coarse)').matches) {
    const file = host.File ? new host.File([blob], name, { type: blob.type }) : null;
    if (coarse && file && host.navigator.canShare?.({ files: [file] })) {
        try { await host.navigator.share({ files: [file] }); return 'shared'; }
        catch (error) { if (error?.name === 'AbortError') return 'cancelled'; }
    }
    const url = host.URL.createObjectURL(blob), anchor = host.document.createElement('a');
    anchor.href = url; anchor.download = name; anchor.click();
    host.setTimeout(() => host.URL.revokeObjectURL(url), 10000);
    return 'downloaded';
}

function wrapText(measure, text, width) {
    const lines = [];
    for (const paragraph of String(text).split('\n')) {
        let line = '';
        for (const token of paragraph.match(/[A-Za-z0-9'’-]+|\s+|[\s\S]/gu) || ['']) {
            // Closing punctuation hangs on the line it ends instead of starting the next one.
            if (line && measure(line + token) > width && !/^[，。！？、；：”’）》…,.!?;:)]$/u.test(token)) { lines.push(line.trimEnd()); line = token.trimStart(); }
            else line += token;
        }
        lines.push(line);
    }
    return lines;
}
async function quoteImage(host, { text, speaker, when }) {
    await host.document.fonts?.ready;
    const width = 1080, margin = 108, canvas = host.document.createElement('canvas'), pen = canvas.getContext('2d');
    if (!pen) throw new Error('当前浏览器无法生成图片。');
    const family = '"Songti SC","Noto Serif CJK SC","Source Han Serif SC","SimSun",serif';
    const size = text.length <= 40 ? 68 : text.length <= 140 ? 52 : 40, leading = Math.round(size * 1.72);
    pen.font = `${size}px ${family}`;
    const lines = wrapText(value => pen.measureText(value).width, text, width - margin * 2);
    canvas.width = width; canvas.height = Math.max(1080, margin * 2 + 230 + lines.length * leading + 190);
    pen.fillStyle = '#22323a'; pen.fillRect(0, 0, width, canvas.height);
    pen.fillStyle = '#efe6cf'; pen.beginPath(); pen.arc(margin + 46, margin + 46, 46, 0, Math.PI * 2); pen.fill();
    pen.fillStyle = '#22323a'; pen.beginPath(); pen.arc(margin + 24, margin + 36, 42, 0, Math.PI * 2); pen.fill();
    pen.fillStyle = '#f3f0e6'; pen.font = `${size}px ${family}`; pen.textBaseline = 'top';
    lines.forEach((line, index) => pen.fillText(line, margin, margin + 230 + index * leading));
    const bottom = canvas.height - margin;
    pen.textBaseline = 'alphabetic'; pen.fillStyle = '#efe6cf'; pen.font = `36px ${family}`; pen.fillText(speaker, margin, bottom - (when ? 48 : 0));
    if (when) { pen.fillStyle = '#a9b8bf'; pen.font = '28px system-ui,sans-serif'; pen.fillText(when, margin, bottom); }
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    canvas.width = canvas.height = 0;
    if (!blob) throw new Error('图片生成失败，请重试。');
    return blob;
}

module.exports = { PLACE_KEY, WEATHER_TTL, weatherLabel, cleanPlace, readPlace, savePlace, findPlaces, parseWeather, fetchWeather, weatherText, remaining, clockText, systemNotify, calendarFile, deliverFile, wrapText, quoteImage };
