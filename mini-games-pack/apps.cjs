// Keys are also stored by Selene's desktop, Dock, search and shortcut widgets.
const GAME_APPS = {
    arcade: ['摸鱼游戏厅', 'violet', '16 款小游戏与挑战记录'],
    farm: ['萌宠农场', 'green', '种植、收获与宠物照料'],
    kitchen: ['小熊食堂', 'sunset', '用农场食材招待客人'],
    atelier: ['Q版形象', 'rose', '形象工坊与衣橱'],
    blindbox: ['奇迹盲盒', 'blue', '抽取装扮与萌宠馆'],
    nameplates: ['铭牌柜', 'sunset', '成就进度与铭牌佩戴'],
    buddy: ['悬浮桌宠', 'violet', '桌面小人和随行宠物'],
};
const GAME_ICONS = {
    arcade: '<path d="M7 6h10q3 0 4 5l1 6q-1 5-6-1H8q-5 6-6 1l1-6q1-5 4-5Z"/><path d="M6 11h4m-2-2v4m7-1h.1m2-2h.1"/>',
    farm: '<path d="m2 11 10-8 10 8M5 9v12h14V9M9 21v-7h6v7m-6-7 6 7m0-7-6 7M11 9h2"/>',
    kitchen: '<path d="M6 14a5 5 0 1 1 2-9 5 5 0 0 1 8 0 5 5 0 1 1 2 9v7H6Zm0 3h12m-8-4v-3m4 3v-3"/>',
    atelier: '<path d="m8 4-6 4 3 5 2-1v9h10v-9l2 1 3-5-6-4a4 4 0 0 1-8 0Z"/>',
    blindbox: '<path d="M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8Q4 8 6 4t6 4q4-8 6-4t-6 4"/>',
    nameplates: '<circle cx="12" cy="9" r="6.5"/><path d="M8 14 6 22l6-3 6 3-2-8m-7-5 2 2 4-4"/>',
    buddy: '<ellipse cx="8" cy="5.5" rx="1.6" ry="2.5"/><ellipse cx="16" cy="5.5" rx="1.6" ry="2.5"/><circle cx="3.5" cy="11" r="1.6"/><circle cx="20.5" cy="11" r="1.6"/><path d="M12 11q-3 0-6 5t6 4q9 1 6-4t-6-5Z"/>',
};
module.exports = { GAME_APPS, GAME_ICONS };
