// Consistent 24px optical grid for Selene-owned apps; platform marks stay intact.
const line = body => `<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${body}</g>`;
const LAUNCHER_ART = {
    notes: '<path d="M5 3.5h14v12l-5 5H5z" fill="#fff7d6" stroke="none"/><path d="M14 15.5h5l-5 5z" fill="#e8bd5b" stroke="none"/>'+line('<path d="M8 8h8M8 11.5h6" stroke="#967032"/>'),
    fortune: '<rect x="5.5" y="3" width="13" height="18" rx="3.3" fill="#fff4e8" stroke="none"/>'+line('<path d="m12 7 1.4 3.6L17 12l-3.6 1.4L12 17l-1.4-3.6L7 12l3.6-1.4z" fill="#de6954" stroke="none"/><path d="M9 5.4h6" stroke="#dcba97"/>'),
    sleep: '<path d="M15.3 3.5A8.6 8.6 0 1 0 21 15a7.6 7.6 0 0 1-5.7-11.5Z" fill="#ffe8a2" stroke="none"/><path d="m18.8 4 .7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" fill="#fff" stroke="none"/>',
    hotsearch: '<path d="M13 2.5c.5 4-3.2 5.1-3.4 8.5-1.4-.8-1.6-2-1.5-3.2C5.3 10.2 4.7 12 5 14.6a7 7 0 0 0 14-.5C19 9 15 7.8 13 2.5Z" fill="#fff4e8" stroke="none"/><path d="M12.3 12c.4 2.2-2.8 3-2.8 5a2.7 2.7 0 0 0 5.4 0c0-2-1.4-3.1-2.6-5Z" fill="#f5ab60" stroke="none"/>',
    radar: line('<circle cx="12" cy="12" r="8.2" opacity=".95"/><circle cx="12" cy="12" r="4.5" opacity=".5"/><path d="M12 12 18 6"/><circle cx="16.9" cy="7.1" r="2" fill="#ffe5a1" stroke="none"/>'),
    highlights: '<rect x="4" y="4" width="16" height="16" rx="3" fill="#fff7ec" stroke="none"/><rect x="7" y="6.5" width="10" height="9" rx="1.4" fill="#b7cfbc" stroke="none"/><path d="m7 15.5 3.2-4 2.1 2.2 1.7-1.5 3 3.3z" fill="#6e997f" stroke="none"/><circle cx="14.5" cy="9" r="1.1" fill="#fff5cf" stroke="none"/>'+line('<path d="M9.5 18h5" stroke="#c8b6a4"/>'),
    messages: '<path d="M12 4C6.4 4 3 7.1 3 11.4c0 2.4 1.3 4.4 3.6 5.7L5.8 21l4-2.3 2.2.2c5.5 0 9-3.1 9-7.5S17.5 4 12 4Z" fill="#fff" stroke="none"/>',
    contacts: '<rect x="4" y="3" width="15.5" height="18" rx="3" fill="#fff7ed" stroke="none"/><path d="M19.5 7H21m-1.5 5H21m-1.5 5H21" stroke="#ead7b9" stroke-width="1.8" stroke-linecap="round"/><circle cx="11.7" cy="9" r="2.7" fill="#b89476" stroke="none"/><path d="M6.9 17a4.8 4.8 0 0 1 9.6 0Z" fill="#b89476" stroke="none"/>',
    moments: '<path d="M9.7 4C5.6 4 3 6.4 3 9.7c0 1.9 1 3.4 2.7 4.4L5 17l3.1-1.8 1.6.2c4 0 6.7-2.4 6.7-5.7S13.7 4 9.7 4Z" fill="#fff" stroke="none"/><path d="M14.5 10c4.2-.3 7 2 7 5.1 0 1.6-.9 3-2.5 4l.6 2.3-2.8-1.4c-4.1.7-7.3-1.5-7.3-4.8" fill="#e2f5eb" stroke="#32a978" stroke-width=".8"/>',
    settings: line('<path d="m9.7 3-.6 2.2-2 .9L5 5.4 3.4 8l1.6 1.6v2.7l-1.6 1.6L5 16.6l2.1-.7 2 .9.6 2.2h3.1l.6-2.2 2-.9 2.1.7 1.6-2.7-1.6-1.6V9.6L19.1 8l-1.6-2.6-2.1.7-2-.9L12.8 3z" transform="translate(.7 .7)"/><circle cx="12" cy="11.8" r="3.2"/>'),
    notifications: '<path d="M12 3.3a1.3 1.3 0 0 1 1.3 1.3v.5c3 .6 4.8 2.9 4.8 6v3.2l1.5 2.5c.3.6 0 1.2-.7 1.2H5.1c-.7 0-1-.6-.7-1.2l1.5-2.5v-3.2c0-3.1 1.8-5.4 4.8-6v-.5A1.3 1.3 0 0 1 12 3.3ZM9.6 19.4a2.5 2.5 0 0 0 4.8 0" fill="#fff" stroke="none"/>',
    music: '<path d="M10 5.7 19 3.5v12.4c0 2.7-5.7 4.2-5.7 1.3 0-1.7 2.2-2.7 4-2.8V7.6l-5.5 1.3v9.5c0 2.7-5.7 4.2-5.7 1.3 0-1.7 2.1-2.7 3.9-2.8Z" fill="#fff" stroke="none"/>',
    wallet: '<rect x="3" y="5" width="18" height="15" rx="3" fill="#f7fff7" stroke="none"/><path d="M5 5V4a1 1 0 0 1 1-1h11v2" fill="#b3dfce" stroke="none"/><path d="M16 10h5v6h-5a3 3 0 0 1 0-6Z" fill="#58ab8f" stroke="none"/><circle cx="16.7" cy="13" r=".9" fill="#fff" stroke="none"/>',
    wishlist: '<rect x="5" y="4" width="14" height="17" rx="2.7" fill="#fff8f3" stroke="none"/><rect x="9" y="2.8" width="6" height="3.5" rx="1.4" fill="#edc4ca" stroke="none"/>'+line('<path d="m8 11 1.5 1.5 3-3M13.5 11h2.5M8.5 17h7.5" stroke="#c7758e"/>'),
    orders: '<path d="M5 3h14v18l-2.3-1.7-2.4 1.7-2.3-1.7-2.3 1.7-2.4-1.7L5 21Z" fill="#fff8eb" stroke="none"/>'+line('<path d="M8 8h8M8 11.5h5M8 16h3m3 0h2" stroke="#c88d55"/>'),
    weather: '<circle cx="15.8" cy="7.6" r="4" fill="#ffdf8c" stroke="none"/><path d="M7.8 19h9a4.2 4.2 0 0 0 .6-8.4A5.5 5.5 0 0 0 7 10a4.5 4.5 0 0 0 .8 9Z" fill="#fff" stroke="none"/>',
    treehole: line('<path d="M6 4.5h12a2 2 0 0 1 2 2v14H7a3 3 0 0 1-3-3V6.5a2 2 0 0 1 2-2Z"/><path d="M7 4.5v16M10.5 9h6M10.5 12.5h4"/><path d="m16.5 2.5 1 2 2 1-2 1-1 2-1-2-2-1 2-1" fill="#eedcf9" stroke="none"/>'),
    phoneCalls: line('<path d="m6 3 3 4-2.1 2.4a14 14 0 0 0 7.7 7.7L17 15l4 3c-.5 2.3-2 3.5-4.3 3-7.6-1.7-12-6.1-13.7-13.7C2.5 5 3.7 3.5 6 3Z" fill="#fff" stroke="none"/>'),
    imagegen: '<path d="m12 2 2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8Z" fill="#fff" stroke="none"/><path d="m18 2 .7 1.8 1.8.7-1.8.7L18 7l-.7-1.8-1.8-.7 1.8-.7Z" fill="#e5d8ff" stroke="none"/>',
    debug: line('<rect x="3.5" y="4" width="17" height="16" rx="3"/><path d="m7 9 3 3-3 3m6 0h4"/>'),
    characterPhone: line('<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M10 5h4M10.5 18.7h3"/><circle cx="12" cy="10.2" r="2"/><path d="M8.8 15a3.3 3.3 0 0 1 6.4 0"/>'),
};
module.exports={LAUNCHER_ART};
