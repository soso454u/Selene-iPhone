// Consistent 24px optical grid for Selene-owned apps; platform marks stay intact.
const line = body => `<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${body}</g>`;
const LAUNCHER_ART = {
    x: '<path d="M5 3h4l11 18h-4L5 3Zm15 0L4 21" fill="#fff" stroke="#fff" stroke-width=".7"/>',
    album: '<g fill-opacity=".82" stroke="none"><ellipse cx="12" cy="6" rx="3.4" ry="5" fill="#ff786a"/><ellipse cx="12" cy="18" rx="3.4" ry="5" fill="#8d91e9"/><ellipse cx="6" cy="12" rx="5" ry="3.4" fill="#ef95bd"/><ellipse cx="18" cy="12" rx="5" ry="3.4" fill="#8cce8a"/><ellipse cx="8" cy="8" rx="3.4" ry="5" transform="rotate(-45 8 8)" fill="#ffb76c"/><ellipse cx="16" cy="8" rx="3.4" ry="5" transform="rotate(45 16 8)" fill="#e5d96e"/><ellipse cx="8" cy="16" rx="3.4" ry="5" transform="rotate(45 8 16)" fill="#ada1e5"/><ellipse cx="16" cy="16" rx="3.4" ry="5" transform="rotate(-45 16 16)" fill="#79c9dc"/></g>',
    redbook: '<text x="12" y="15.3" text-anchor="middle" fill="white" stroke="none" font-family="PingFang SC,Microsoft YaHei,sans-serif" font-size="7.5" font-weight="800">小红书</text>',
    douyin: '<path d="M14 3v12a4 4 0 1 1-4-4M14 3c0 4 3 6 6 6" stroke="white" stroke-width="3.6" fill="none"/>',
    weibo: '<path d="M4 12c2-5 6-7 8-4 5-3 10 0 9 5 0 5-6 8-12 7-6-1-8-5-5-8Z" fill="white" stroke="none"/><ellipse cx="11" cy="14" rx="5" ry="3.5" fill="#f47528" stroke="none"/><ellipse cx="10" cy="14" rx="2" ry="1.7" fill="white" stroke="none"/><path d="M15 3a7 7 0 0 1 7 7m-7-4a4 4 0 0 1 4 4" stroke="white" stroke-width="1.8" fill="none"/>',
    forum: '<g stroke="none"><path fill="#a1e2ff" d="M9 10h13v9h-2v3l-4-3H9z"/><path fill="#fff" d="M6 3h9q4 0 4 4v5q0 4-4 4H9l-5 4v-4q-2 0-2-4V7q0-4 4-4"/><path stroke="#3474d7" d="M6 8h9m-9 4h6"/></g>',
    inSync: line('<circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/>'),
    calendar: line('<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 9.5h16M8.5 3v3.5M15.5 3v3.5"/><circle cx="15.5" cy="15" r="1.6" fill="currentColor" stroke="none"/>'),
    notes: '<g stroke="none"><path fill="#ffdda6" d="m2 6 17-3 3 16-17 3z"/><path fill="#fffcdf" d="M4 4h16v12l-5 5H4z"/><path fill="#e6ad59" d="M15 16h5l-5 5z"/><circle cx="12" cy="4" r="2.3" fill="#e85d53"/><path stroke="#b5894b" stroke-width="1.35" d="M7 10h10M7 13.5h6"/></g>',
    fortune: '<g stroke="none"><rect x="3" y="5" width="12" height="16" rx="2" transform="rotate(-15 9 13)" fill="#f5bb89"/><rect x="7" y="3" width="13" height="18" rx="2.3" fill="#fff3da"/><path fill="#cd4854" d="M13.5 6q.8 5 5 6-4.2.8-5 6-.8-5.2-5-6 4.2-1 5-6"/><circle cx="17.8" cy="5.6" r=".85" fill="#e39148"/></g>',
    sleep: '<g stroke="none"><circle cx="12" cy="12" r="10" fill="#ccc5ff" opacity=".17"/><path fill="#ffe7a4" d="M13 3A9 9 0 1 0 21 15 8.6 8.6 0 0 1 13 3Z"/><path fill="#fff" d="m17 4 1.3 3.4L22 9l-3.7 1.3L17 14l-1.4-3.7L12 9l3.6-1.6Z"/><circle cx="21" cy="4" r=".8" fill="#fff"/></g>',
    hotsearch: '<path d="M13 2.5c.5 4-3.2 5.1-3.4 8.5-1.4-.8-1.6-2-1.5-3.2C5.3 10.2 4.7 12 5 14.6a7 7 0 0 0 14-.5C19 9 15 7.8 13 2.5Z" fill="#fff4e8" stroke="none"/><path d="M12.3 12c.4 2.2-2.8 3-2.8 5a2.7 2.7 0 0 0 5.4 0c0-2-1.4-3.1-2.6-5Z" fill="#f5ab60" stroke="none"/>',
    radar: line('<circle cx="12" cy="12" r="8.2" opacity=".95"/><circle cx="12" cy="12" r="4.5" opacity=".5"/><path d="M12 12 18 6"/><circle cx="16.9" cy="7.1" r="2" fill="#ffe5a1" stroke="none"/>'),
    highlights: '<g stroke="none"><rect x="2.5" y="5.5" width="18" height="15" rx="2" fill="#ffce98" transform="rotate(-13 12 13)"/><rect x="5" y="3" width="16" height="18" rx="2" fill="#fff9eb"/><path fill="#92c9cc" d="M7 5h12v11H7z"/><circle cx="15.8" cy="8.5" r="2" fill="#ffde92"/><path fill="#398a7b" d="m7 16 4-6 3 4 2-2 3 4Z"/></g>',
    messages: '<path d="M12 4C6.4 4 3 7.1 3 11.4c0 2.4 1.3 4.4 3.6 5.7L5.8 21l4-2.3 2.2.2c5.5 0 9-3.1 9-7.5S17.5 4 12 4Z" fill="#fff" stroke="none"/>',
    contacts: '<rect x="4" y="3" width="15.5" height="18" rx="3" fill="#fff7ed" stroke="none"/><path d="M19.5 7H21m-1.5 5H21m-1.5 5H21" stroke="#ead7b9" stroke-width="1.8" stroke-linecap="round"/><circle cx="11.7" cy="9" r="2.7" fill="#b89476" stroke="none"/><path d="M6.9 17a4.8 4.8 0 0 1 9.6 0Z" fill="#b89476" stroke="none"/>',
    moments: '<path d="M9.7 4C5.6 4 3 6.4 3 9.7c0 1.9 1 3.4 2.7 4.4L5 17l3.1-1.8 1.6.2c4 0 6.7-2.4 6.7-5.7S13.7 4 9.7 4Z" fill="#fff" stroke="none"/><path d="M14.5 10c4.2-.3 7 2 7 5.1 0 1.6-.9 3-2.5 4l.6 2.3-2.8-1.4c-4.1.7-7.3-1.5-7.3-4.8" fill="#e2f5eb" stroke="#32a978" stroke-width=".8"/>',
    settings: line('<path d="m9.7 3-.6 2.2-2 .9L5 5.4 3.4 8l1.6 1.6v2.7l-1.6 1.6L5 16.6l2.1-.7 2 .9.6 2.2h3.1l.6-2.2 2-.9 2.1.7 1.6-2.7-1.6-1.6V9.6L19.1 8l-1.6-2.6-2.1.7-2-.9L12.8 3z" transform="translate(.7 .7)"/><circle cx="12" cy="11.8" r="3.2"/>'),
    notifications: '<g stroke="none"><path fill="#fff" d="M5.5 11a6.5 6.5 0 0 1 13 0v3L21 18H3l2.5-4Z"/><path fill="#ffdf99" d="M9 19h6a3 3 0 0 1-6 0"/><circle cx="18" cy="6" r="3.5" fill="#ffd889" stroke="#c54c6c" stroke-width="1.15"/></g>',
    music: '<g stroke="none"><circle cx="12" cy="12" r="10.5" fill="#982447" opacity=".45"/><circle cx="12" cy="12" r="8" fill="none" stroke="#ffc2d5" stroke-width=".65" opacity=".6"/><path fill="white" d="M9 7.3 17.5 5v10q0 2.3-3 2.3c-3.6 0-2.6-4 1.3-3.7V8.8l-5 1.4v6q0 2.4-3.2 2.4c-3.6 0-2.6-4 1.4-3.8Z"/></g>',
    wallet: '<g stroke="none"><rect x="3" y="6" width="18" height="14" rx="3" fill="#12494c"/><path d="m5 6 12-3 1 4H5Z" fill="#ffe1a1"/><rect x="3" y="7" width="18" height="13.5" rx="3" fill="#e4fff3"/><path d="M21.5 11H16a3 3 0 0 0 0 6h5.5Z" fill="#319981"/><circle fill="#fff4bf" cx="16.5" cy="14" r="1.2"/></g>',
    wishlist: '<rect x="5" y="4" width="14" height="17" rx="2.7" fill="#fff8f3" stroke="none"/><rect x="9" y="2.8" width="6" height="3.5" rx="1.4" fill="#edc4ca" stroke="none"/>'+line('<path d="m8 11 1.5 1.5 3-3M13.5 11h2.5M8.5 17h7.5" stroke="#c7758e"/>'),
    orders: '<g stroke="none"><path fill="#ffeac5" d="m2 7 10-5 10 5-10 5Z"/><path fill="#fff" d="m2 8 9 4.7V22l-9-5Z"/><path fill="#ffd495" d="m22 8-9 4.7V22l9-5Z"/><path d="m6 5 10 5v4l2-1V9L8 4Z" fill="#c27947"/></g>',
    weather: '<g stroke="none"><circle cx="15.5" cy="8.2" r="5.4" fill="#ffda75"/><path fill="#c2ecff" d="M7 20c-6 0-6-8 0-8a6 6 0 0 1 11 0c5 0 5 8 0 8Z"/><path d="M6 18c-6 0-5-8 0-8a5 5 0 0 1 10 1c5 0 5 7 0 7Z" fill="white"/></g>',
    treehole: line('<path d="M6 4.5h12a2 2 0 0 1 2 2v14H7a3 3 0 0 1-3-3V6.5a2 2 0 0 1 2-2Z"/><path d="M7 4.5v16M10.5 9h6M10.5 12.5h4"/><path d="m16.5 2.5 1 2 2 1-2 1-1 2-1-2-2-1 2-1" fill="#eedcf9" stroke="none"/>'),
    phoneCalls: line('<path d="m6 3 3 4-2.1 2.4a14 14 0 0 0 7.7 7.7L17 15l4 3c-.5 2.3-2 3.5-4.3 3-7.6-1.7-12-6.1-13.7-13.7C2.5 5 3.7 3.5 6 3Z" fill="#fff" stroke="none"/>'),
    browser: '<g stroke="none"><circle cx="12" cy="12" r="9.6" fill="#fff"/><circle cx="12" cy="12" r="8.1" fill="#2f80ed"/><path d="M12 4.6v1.6M12 17.8v1.6M4.6 12h1.6M17.8 12h1.6" stroke="#b9d8ff" stroke-width="1.2" stroke-linecap="round"/><path d="m16.6 7.4-2.8 6.4-6.4 2.8 2.8-6.4Z" fill="#fff"/><path d="m16.6 7.4-2.8 6.4-3.6-3.6Z" fill="#ff5b4d"/></g>',
    imagegen: '<g stroke="none"><rect x="3" y="6.5" width="18" height="13.5" rx="3.4" fill="#e9ecf2"/><rect x="8.2" y="4.2" width="7.6" height="3.2" rx="1.4" fill="#cfd5df"/><circle cx="12" cy="13.2" r="4.8" fill="#2c313b"/><circle cx="12" cy="13.2" r="3.4" fill="#4f6fa8"/><circle cx="12" cy="13.2" r="1.9" fill="#18202c"/><circle cx="10.9" cy="12" r=".85" fill="#fff" opacity=".82"/><circle cx="17.6" cy="9.4" r="1" fill="#ff9f43"/></g>',
    debug: line('<rect x="3.5" y="4" width="17" height="16" rx="3"/><path d="m7 9 3 3-3 3m6 0h4"/>'),
    characterPhone: line('<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M10 5h4M10.5 18.7h3"/><circle cx="12" cy="10.2" r="2"/><path d="M8.8 15a3.3 3.3 0 0 1 6.4 0"/>'),
    coupleSpace: '<g stroke="none"><rect x="4" y="3" width="16" height="18" rx="3.4" fill="#fff7f9"/><rect x="4" y="3" width="3.8" height="18" rx="1.6" fill="#d97592"/><path fill="#e36d8d" d="M16.2 9.4c-.9-.9-2.2-.8-2.8.1-.6-.9-1.9-1-2.8-.1-1 1-.6 2.5.5 3.5l2.3 2 2.3-2c1.1-1 1.5-2.5.5-3.5Z"/><rect x="9.6" y="16.5" width="7.4" height="1.5" rx=".75" fill="#e6b2c2"/></g>',
};
// Miniature handset on the 56px launcher grid; themed through --mini-* in launcher.css.
const cell = (x, y, index, size = 6) => `<rect class="mini-app mini-${index}" x="${x}" y="${y}" width="${size}" height="${size}" rx="${size * .3}"/>`;
const LAUNCHER_PHONE = `<g stroke="none">
    <rect class="mini-body" x="12" y="1.5" width="32" height="53" rx="8.5"/>
    <rect class="mini-wall" x="14.5" y="4" width="27" height="48" rx="6.2"/>
    <path class="mini-moon" d="M27.2 9.2A6 6 0 1 0 33.6 17.6 6.2 6.2 0 0 1 27.2 9.2Z"/>
    ${cell(17, 25, 1)}${cell(25, 25, 2)}${cell(33, 25, 3)}${cell(17, 33, 4)}${cell(25, 33, 5)}${cell(33, 33, 6)}
    <rect class="mini-dock" x="16.2" y="42" width="23.6" height="8" rx="3.2"/>
    ${cell(18.2, 43.6, 7, 4.8)}${cell(25.6, 43.6, 8, 4.8)}${cell(33, 43.6, 9, 4.8)}
</g>`;
module.exports={LAUNCHER_ART,LAUNCHER_PHONE};
