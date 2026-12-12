// Selene 小手机 · 统一 SVG 线性图标（24×24，currentColor），替代界面上随意堆叠的 Emoji
(function (root) {
  'use strict';

  const P = {
    pan: '<path d="M2 12h14q0 7-7 7t-7-7zm14 0 6-4M6 9q-3-2 0-5m5 5q-3-2 0-5"/>',
    tasks: '<path d="M9 5H5v16h14V5h-4M9 3h6v4H9zM8 13l3 3 5-6"/>',
    box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10M8 5l9 4v4"/>',
    book: '<path d="M12 6Q8 3 3 5v14q5-2 9 1 4-3 9-1V5q-5-2-9 1v14"/>',
    shop: '<path d="M4 11v9h16v-9M5 4h14l3 6q-2 4-5 1-2 3-5 0-3 3-5 0-3 3-5-1zM9 20v-5h6v5"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 3q-1 .5-1 2m0 3h.01"/>',
    water: '<path d="M12 3Q5 11 5 14a7 7 0 1 0 14 0q0-3-7-11zM9 14q0 2 2 3"/>',
    basket: '<path d="M2 10h20l-3 10H5zM6 10l4-6m8 6-4-6m-4 10v2m4-2v2"/>',
    flask: '<path d="M9 3h6M10 3v6L4 19q0 2 2 2h12q2 0 2-2L14 9V3M8 13q4-1 8 1"/>',
    spade: '<path d="M15 3l6 6q-5 4-8 1t2-7zM13 10l-5 5M5 12l7 7q-3 3-9 2 0-6 2-9z"/>',
    train: '<rect x="5" y="3" width="14" height="14" rx="4"/><path d="M5 10h14M9 17l-4 5m10-5 4 5M8 14h1m6 0h1M7 20h10"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    home: '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/>',
    pause: '<rect x="7" y="5" width="3.5" height="14" rx="1"/><rect x="13.5" y="5" width="3.5" height="14" rx="1"/>',
    play: '<path d="M8 5l11 7-11 7z"/>',
    restart: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4h4"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    coin: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.5 10h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4"/>',
    star: '<path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.3L12 16l-4.9 2.6 1.1-5.3-4-3.7 5.4-.6z"/>',
    shield: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/>',
    bolt: '<path d="M13 3L5 13h6l-1 8 8-10h-6z"/>',
    magnet: '<path d="M6 4v8a6 6 0 0 0 12 0V4h-4v8a2 2 0 0 1-4 0V4z"/><path d="M6 8h4M14 8h4"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20h6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    swap: '<path d="M7 7h11l-3-3M17 17H6l3 3"/>',
    sound: '<path d="M5 9h3l5-4v14l-5-4H5z"/><path d="M16 9a4 4 0 0 1 0 6"/>',
    mute: '<path d="M5 9h3l5-4v14l-5-4H5z"/><path d="M17 9l4 6M21 9l-4 6"/>',
    gift: '<rect x="4" y="9" width="16" height="11" rx="1"/><path d="M4 13h16M12 9v11M12 9S10 4 7.5 5.5 9 9 12 9zM12 9s2-5 4.5-3.5S15 9 12 9z"/>',
    badge: '<circle cx="12" cy="9" r="5"/><path d="M9 13l-2 7 5-2 5 2-2-7"/>',
    paw: '<circle cx="7" cy="10" r="1.8"/><circle cx="10.5" cy="6.5" r="1.8"/><circle cx="14.5" cy="6.5" r="1.8"/><circle cx="18" cy="10" r="1.8"/><path d="M12 12c-3 0-5 3-5 5 0 1.5 1.5 2.2 3 1.6l2-.8 2 .8c1.5.6 3-.1 3-1.6 0-2-2-5-5-5z"/>',
    pin: '<path d="M9 4h6l-1 5 3 3H7l3-3z"/><path d="M12 12v8"/>',
    calendar: '<rect x="4" y="5" width="16" height="15" rx="1.5"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    flame: '<path d="M12 21c-4 0-6-2.8-6-6 0-4 4-6 4-10 3 2 4 4 4 6 1-1 1.5-2 1.5-3 2 2 2.5 4.5 2.5 7 0 3.2-2 6-6 6z"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    right: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
    sword: '<path d="M14 4h6v6L9 21l-2-2-2 2-2-2 2-2-2-2z"/><path d="M12 12l2 2"/>',
    joystick: '<circle cx="12" cy="7" r="3"/><path d="M12 10v6M5 18h14l-1.5 3h-11z"/>',
    puzzle: '<path d="M5 8h4a2 2 0 1 1 4 0h4v4a2 2 0 1 1 0 4v4H5v-4a2 2 0 1 0 0-4z"/>',
    candy: '<circle cx="12" cy="12" r="4"/><path d="M8.5 9.5L4 7l1 4-1 2 4.5-.5M15.5 14.5L20 17l-1-4 1-2-4.5.5"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18 16l.8 2.2L21 19l-2.2.8L18 22l-.8-2.2L15 19l2.2-.8z"/>',
    farm: '<path d="M3 20h18M5 20v-8l7-6 7 6v8"/><path d="M9 20v-5h6v5"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>',
  };
  const FILLED = new Set(['play', 'pause', 'heart', 'star', 'bolt', 'flame']);

  function icon(name, opts = {}) {
    const body = P[name];
    if (!body) return '';
    const size = opts.size || 18;
    const fill = opts.fill !== undefined ? opts.fill : FILLED.has(name);
    const cls = opts.cls ? ` class="${opts.cls}"` : '';
    return `<svg${cls} width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${opts.stroke || 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  root.SeleneUI = { icon, ICON_NAMES: Object.keys(P) };
})(typeof window !== 'undefined' ? window : globalThis);
