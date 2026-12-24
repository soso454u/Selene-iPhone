const asset=file=>new URL('./assets/'+file,import.meta.url).href;
export default function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){
addStyle("/* 恶魔轮盘 · 月蚀牌桌。\n   舞台是暗场，面板是一张纸质菜单：细线、衬线标题、只用酒红一个主色。 */\n.mg-body.dr-host.no-scroll { padding:0; background:#0d070a; container-type:size; }\n.dr {\n  --paper:#f6eddb; --ink:#2a1a1e; --ink-soft:#6b5560; --wine:#8c2f3c; --wine-deep:#5f1f2a;\n  --gold:#d9b279; --line:#c9a77a33;\n  position:relative; display:flex; flex-direction:column; flex:1; min-height:0;\n  font:13px/1.45 system-ui,sans-serif; overflow:auto; overscroll-behavior:contain; isolation:isolate;\n  color:#efe2c8; background:#0b0508;\n}\n.dr button {\n  cursor:pointer; font:inherit; font-weight:600; color:inherit; padding:7px 9px;\n  border:1px solid #e2bf8a33; border-radius:10px; background:transparent; min-width:0;\n  white-space:nowrap; overflow:hidden; text-overflow:ellipsis; touch-action:manipulation;\n}\n.dr button:disabled { opacity:.4; cursor:default; }\n.dr button:enabled:active { transform:scale(.97); }\n.dr header,.dr-row { display:flex; align-items:center; gap:7px; }\n.dr header { padding:8px 14px; font-size:12px; border-bottom:1px solid var(--line); background:#0b1213; }\n.dr header span { flex:1; letter-spacing:1px; color:#efcf9d; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; font:600 13px system-ui; }\n.dr header button { border:0; border-radius:4px; color:#d9c3a6; background:none; font-size:12px; padding:6px 9px; }\n.dr-stage { position:relative; flex:1 0 130px; min-height:130px; overflow:hidden;\n  background:\n    radial-gradient(ellipse at 50% 95%,#050308 9%,transparent 48%),\n    radial-gradient(ellipse at 80% -20%,#39406175,transparent 55%),\n    radial-gradient(ellipse at 30% 15%,#8c41463d,transparent 57%),\n    repeating-linear-gradient(92deg,#250e1b50 0,#10081075 11px,#260e1940 24px),#10070e; }\n.dr-stage:before { content:\"\"; position:absolute; inset:0; opacity:.55; pointer-events:none;\n  background:repeating-radial-gradient(circle at 50% 52%,transparent 0 48px,#d9b2791c 49px,transparent 50px 53px,#d9b2791c 54px,transparent 55px 68px),\n    repeating-conic-gradient(from 0deg at 50% 52%,#e2b77c2b 0deg,transparent 1deg,transparent 15deg);\n  mask-image:radial-gradient(ellipse,#000,transparent 74%); -webkit-mask-image:radial-gradient(ellipse,#000,transparent 74%); }\n.dr-stage canvas[data-renderer=three] { background-color:#091412; background-size:cover; background-repeat:no-repeat }\n.dr-stage:after { content:\"\"; position:absolute; inset:0; pointer-events:none; background:radial-gradient(ellipse at 50% 48%,transparent 46%,#010406a6 100%) }\n.dr-seat .dr-num { margin-right:3px; font:italic 11px Georgia; opacity:.8 }\n.dr-stage canvas { position:absolute; width:100%; height:100%; inset:0; touch-action:none; cursor:grab; }\n.dr-stage canvas:active { cursor:grabbing; }\n.dr .dr-overhead,.dr .dr-reset { position:absolute; z-index:1; right:10px; bottom:8px; font-size:11px; padding:5px 11px; border-radius:99px;\n  background:#0b0508a6; color:#d9c6a8; border:1px solid #c9a77a33; }\n.dr .dr-overhead { left:10px; right:auto; }\n.dr-stamp { position:absolute; inset:10px 0 auto; z-index:1; pointer-events:none; display:grid; justify-items:center; text-shadow:0 2px 8px #0a0408; }\n.dr-stamp b,.dr-result { font:600 25px/1.3 \"Songti SC\",STSong,serif; letter-spacing:.34em; text-indent:.34em; color:#f2ddba; text-align:center; }\n.dr-stamp b::after { content:\"\"; display:block; width:72%; margin:9px auto 0; border-top:1px solid #c9a77a66; }\n.dr-stamp small { margin-top:7px; font:10px Georgia,serif; letter-spacing:.34em; color:#b08c62; }\n.dr-seals,.dr-check { font-weight:650; font-variant-numeric:tabular-nums; color:#f0ddb8; font-size:12px; letter-spacing:1px;\n  padding:4px 12px; background:#0d060ab3; border-radius:99px; }\n.dr-check { color:var(--gold); border:1px solid #d8b57a99; }\n\n/* —— 纸质菜单面板 —— */\n.dr-panel { position:relative; display:grid; grid-template-columns:minmax(0,1fr); gap:12px; padding:18px 14px 16px;\n  color:var(--ink); background:var(--paper); border-radius:22px 22px 0 0;\n  box-shadow:0 -12px 28px #00000066; }\n.dr-panel::before { content:\"\"; position:absolute; left:16px; right:16px; top:8px; border-top:1px dashed #c9b08d; }\n.dr-panel button { color:var(--ink); border-color:#cdb794; background:#fffaf0; border-radius:999px; }\n.dr-panel button.primary { background:var(--wine); border-color:var(--wine); color:#fbf1de; font-weight:800;\n  box-shadow:0 2px 0 #4a1520, 0 8px 18px #5a1c2833; }\n.dr-panel button.active { background:var(--ink); border-color:var(--ink); color:var(--paper); }\n.dr-panel small { color:var(--ink-soft); }\n.dr-panel .dr-row { justify-content:space-between; }\n.dr-row button,.dr-sheet button { flex:1; min-height:42px; }\n.dr-row button.primary { flex:1.35; }\n\n.dr-panel .dr-modes { padding:0; gap:0; border:0; border-bottom:1px solid #d6bf9d; border-radius:0; background:none; }\n.dr-panel .dr-modes button { flex:1; min-height:42px; border:0; border-radius:0; background:none; color:var(--ink-soft); font-size:14px; letter-spacing:.08em; }\n.dr-panel .dr-modes button.active { background:none; color:var(--wine); border-bottom:2px solid var(--wine); margin-bottom:-1px; }\n\n.dr-count { justify-content:flex-start; gap:4px; }\n.dr-count strong { margin-right:6px; font-size:12px; letter-spacing:.2em; color:var(--ink-soft); font-weight:600; }\n.dr-count button { flex:0 0 38px; min-height:38px; padding:0; border-radius:50%; font:600 16px/1 Georgia,serif; color:var(--ink-soft); border-color:transparent; background:transparent; }\n.dr-count button.active { background:var(--ink); border-color:var(--ink); color:var(--paper); }\n\n.dr-lineup { display:flex; align-items:flex-start; justify-content:space-around; gap:6px; padding:4px 0 2px; }\n.dr-lineup button { flex:1; display:grid; grid-template-columns:minmax(0,1fr); justify-items:center; gap:3px; padding:6px 0; border:0; border-radius:14px; background:none; color:var(--ink); }\n.dr-lineup button:disabled { opacity:1; }\n.dr-lineup button>span:not(.dr-face), .dr-lineup small { overflow:hidden; max-width:100%; text-overflow:ellipsis; white-space:nowrap; }\n.dr-lineup span:not(.dr-face) { font-size:13.5px; font-weight:700; letter-spacing:.04em; }\n.dr-lineup small { color:var(--ink-soft); font-size:10.5px; font-weight:500; }\n.dr-info { text-align:center; min-height:0; font-size:11.5px; color:var(--ink-soft); }\n\n.dr-face { position:relative; flex:none; display:inline-grid; place-items:center; width:38px; height:38px; border-radius:50%;\n  background:#fbf3e3; border:1px solid #c9a77a; color:var(--ink); overflow:hidden; box-shadow:0 0 0 3px var(--paper),0 0 0 4px #d9c3a1; }\n.dr-face svg { width:88%; }\n.dr-face img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }\n.dr-lineup .dr-face { margin:4px 0; width:32px; width:clamp(30px,10cqw,46px); height:auto; aspect-ratio:1; }\n\n/* —— 对局中 —— */\n.dr-seats { display:grid; grid-template-columns:repeat(var(--cols),minmax(0,1fr)); gap:6px; }\n.dr-seats .dr-seat { position:relative; display:grid; grid-template-columns:auto minmax(0,1fr); align-items:center; padding:9px 8px; column-gap:8px; text-align:left; font-size:12px; line-height:1.4; color:var(--ink); background:#fffaf0; border:1px solid #dcc7a5; border-radius:14px; }\n.dr-seat .dr-face { grid-row:1/3; align-self:center; width:28px; height:28px; box-shadow:none; }\n.dr-seat span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-weight:700; }\n.dr-seat b { color:var(--wine); font-size:11px; }\n.dr-seat small { position:absolute; right:6px; bottom:5px; font-size:9px; color:var(--ink-soft); font-weight:500; }\n.dr-seats .turn { background:#f1e2c8; border-color:var(--wine); }\n.dr-seats .turn small,.dr-seats .turn b { color:var(--wine-deep); }\n.dr-seats .dr-seat.active :is(small,b) { color:#ffcfac; font-weight:700; }\n.dr-seats .dr-seat.active { border-color:#bd804e; box-shadow:inset 0 0 0 2px #e2ba8059 }\n.dr-seats .dr-seat.turn { box-shadow:inset 3px 0 var(--wine) }\n.dr-seats .dr-seat .dr-face { box-shadow:0 0 0 2px var(--seat-color),0 1px 4px #3512284d }\n.dr-seats.compact .dr-seat { padding:6px 4px; column-gap:4px; }\n.dr-seats.compact .dr-face { width:22px; height:22px; margin-left:2px; }\n.dr-seats.compact small { position:static; grid-column:2; line-height:1.15; overflow:hidden; text-overflow:ellipsis; white-space:nowrap }\n.dr-seats.compact .dr-face { grid-row:1/4 }\n.dr-seats.compact b { letter-spacing:0; }\n\n.dr-feed { display:flex; align-items:center; gap:10px; min-height:42px; font-size:12px; color:var(--ink); overflow-wrap:anywhere; }\n.dr-feed .dr-face { width:30px; height:30px; margin-left:3px; box-shadow:none; }\n.dr-feed q { display:block; color:var(--wine); quotes:none; }\n.dr-feed em,.dr-tip { font-style:normal; color:var(--wine-deep); }\n.dr-tip { font-size:12px; overflow-wrap:anywhere; }\n\n.dr-items { gap:5px; }\n.dr-items button { display:grid; justify-items:center; gap:4px; font-size:11px; padding:8px 0; border-radius:12px; background:#fffaf0; color:var(--ink); border-color:#dcc7a5; }\n.dr-items button.active { background:var(--ink); color:var(--paper); border-color:var(--ink); }\n.dr-items svg { stroke:var(--wine); fill:none; stroke-width:1.65; stroke-linejoin:round; stroke-linecap:round; width:22px; height:22px; }\n.dr-items button.active svg { stroke:var(--paper); }\n.dr-items button:enabled svg { filter:drop-shadow(0 1px 1px #bc764860) }\n.dr-items button:enabled:not(.active) { background:linear-gradient(150deg,#fffdf6,#f2dfbd); box-shadow:inset 0 0 0 2px #fff8e5 }\n.dr-wait { min-height:42px; justify-content:center; color:var(--ink-soft); }\n.dr-wait button { flex:0 0 auto; }\n.dr-result { display:flex; align-items:center; justify-content:center; gap:14px; padding:10px; font-size:21px; overflow-wrap:anywhere;\n  color:var(--wine); border-top:1px dashed #c9b08d; border-bottom:1px dashed #c9b08d; }\n\n/* —— 弹层同样用纸 —— */\n.dr-sheet:not([hidden]) { position:absolute; inset:0; display:grid; align-items:end; z-index:2; grid-template-rows:minmax(0,1fr); background:#0b0508cc; }\n.dr-sheet article { min-height:0; max-height:96%; display:flex; flex-direction:column; gap:10px; padding:18px 16px; border-radius:20px 20px 0 0;\n  background:var(--paper); color:var(--ink); border:1px solid #c9a77a55; border-bottom:0; }\n.dr-sheet h3,.dr-sheet b { margin:0; color:var(--wine); font-family:\"Songti SC\",STSong,serif; letter-spacing:.06em; }\n.dr-sheet article div { overflow:auto; overflow-wrap:anywhere; overscroll-behavior:contain; }\n.dr-sheet p { margin:4px 0 12px; line-height:1.65; }\n.dr-sheet button { flex:none; color:var(--ink); border-color:#cdb794; background:#fffaf0; border-radius:999px; }\n.dr-sheet button.primary { background:var(--wine); border-color:var(--wine); color:#fbf1de; }\n.dr-sheet hr { border:0; border-top:1px solid #d9c3a1; }\n.dr-sheet label { display:grid; gap:6px; margin-bottom:12px; color:var(--ink-soft); font-size:12px; }\n.dr-sheet label[hidden] { display:none; }\n.dr-sheet :is(input,textarea,select) { width:100%; background:#fffdf8; border:1px solid #c9b08d; color:var(--ink); padding:9px; border-radius:10px; font:16px system-ui; }\n.dr-sheet textarea { min-height:78px; resize:vertical; }\n.dr-sheet div>button { width:100%; }\n.dr-sheet nav { display:flex; align-items:center; justify-content:space-between; gap:8px; }\n.dr-sheet nav button { flex:1; }\n.dr-sheet.pass:not([hidden]) { background:#0b0508; align-items:center; text-align:center; }\n.dr-sheet.pass article { border:0; background:none; color:#f1e6d6; }\n.dr-sheet.pass h3 { color:var(--gold); }\n.dr-sheet.pass .dr-face { margin:20px; width:76px; height:76px; box-shadow:none; }\n\n/* —— 联机 —— */\n.dr-modes { padding:4px; border:1px solid var(--line); border-radius:9px; background:#07142488; }\n.dr-service-info { color:var(--wine); font-size:12px; text-align:center; overflow-wrap:anywhere; }\n.dr-service-info:empty { display:none; }\n.dr-online-config { border:1px dashed #c9b08d; border-radius:12px; padding:10px 12px; color:var(--ink-soft); }\n.dr-online-config summary { cursor:pointer; color:var(--wine); min-height:28px; }\n.dr-online-config label,.dr-invite-label { display:grid; gap:5px; margin:8px 0; font-size:12px; color:var(--ink-soft); }\n.dr-panel :is(.dr-server,.dr-access,.dr-player-name,.dr-invite) { width:100%; box-sizing:border-box; background:#fffdf8; border:1px solid #c9b08d; color:var(--ink); padding:9px; border-radius:10px; font:16px system-ui; }\n.dr-invite { text-transform:uppercase; letter-spacing:5px; text-align:center; }\n.dr .dr-online-status { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:10px 12px; border-radius:12px;\n  background:#f1e5cf; color:var(--ink); overflow-wrap:anywhere; font-size:12px; }\n.dr-online-status b { color:var(--wine); font:700 22px Georgia,serif; letter-spacing:5px; }\n.dr-online-status.online { border-left:3px solid #4f7d5e; }\n.dr-online-status.error { border-left:3px solid #b5404c; }\n.dr-online-roster { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:6px; }\n.dr-online-seat { display:flex; align-items:center; gap:7px; min-width:0; padding:7px; border:1px solid #dcc7a5; border-radius:12px; background:#fffaf0; }\n.dr-online-seat>span:not(.dr-face) { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }\n.dr-online-seat small { display:block; color:var(--ink-soft); font-size:10px; white-space:normal; }\n.dr-online-seat .dr-face { width:28px; height:28px; box-shadow:none; }\n.dr .dr-online-seat button { min-height:40px; min-width:36px; margin-left:auto; }\n.dr-public-tools label,.dr-hall-list section { display:flex; align-items:center; justify-content:space-between; gap:8px; }\n.dr-public-tools label { margin-top:9px; color:var(--ink-soft); }\n.dr-visibility { font:16px system-ui; color:var(--ink); padding:7px; background:#fffdf8; border:1px solid #c9b08d; border-radius:10px; }\n.dr-hall-list section { padding:10px 0; border-bottom:1px solid #d9c3a1; }\n.dr-hall-list small { display:block; color:var(--ink-soft); }\n.dr-hall-pages:empty { display:none; }\n\n/* —— 舞台上的浮字与动效 —— */\n.dr-fx { display:flex; align-items:center; gap:8px; color:#f8ecd8; position:absolute; top:66px; font:700 21px STSong,serif; letter-spacing:3px;\n  padding:8px 18px; background:linear-gradient(90deg,transparent,#0d060ae6 18% 82%,transparent); opacity:0; }\n.dr-fx.hit { color:#ff9f92; }\n.dr-fx svg { width:24px; height:24px; fill:none; stroke:currentColor; stroke-width:1.5; }\n.dr-card-art { display:flex; justify-content:center; }\n.dr-card-art img { display:block; max-width:100%; max-height:54vh; border-radius:12px; border:1px solid #c9a06355; box-shadow:0 10px 24px #05060a66; }\n@media (prefers-reduced-motion:no-preference) {\n  .dr-fx { animation:dr-flash 1s both; }\n  .dr-result,.dr-feed.reveal { animation:dr-appear .34s ease-out; }\n  .dr-seat.turn .dr-face { animation:dr-breathe .62s ease-in-out 2 alternate; }\n  .dr button { transition:background-color .2s,color .2s,transform .12s; }\n}\n@keyframes dr-flash { 0% { opacity:0; transform:translateY(12px) scale(.85) } 16%,64% { opacity:1; } 100% { opacity:0; transform:translateY(-12px); } }\n@keyframes dr-appear { from { opacity:.1; transform:translateY(5px) } }\n@keyframes dr-breathe { to { box-shadow:0 0 0 5px #8c2f3c40; } }\n@container (max-height:540px) {\n  .dr header { padding:4px 10px; }\n  .dr-stamp small { display:none; }\n  .dr-seat span,.dr-seat b { font-size:11px; }\n  .dr-stage { flex-basis:112px; min-height:112px; }\n  .dr-panel { gap:8px; padding:12px 10px 10px; }\n  .dr-count button { min-height:32px; flex-basis:32px; }\n  .dr-feed { min-height:34px; }\n  .dr-seat small { font-size:10px; }\n  .dr-items button { min-height:44px; padding:4px 0; }\n  .dr-stamp b { font-size:20px; }\n}\n".replace(/\.\.?\/assets\/([\w.-]+)/g,(_,file)=>asset(file)));
/*  */
window.RouletteCore = (function(module){const exports=module.exports;
'use strict';

const ITEMS = Object.freeze(['knife', 'handcuffs', 'cigarettes', 'glass', 'drink']);
const SEAT_KINDS = Object.freeze(['human', 'npc', 'char', 'smart-npc']);
const MAX_EVENTS = 300;

class RuleError extends Error {
    constructor(code, message, status = 400) {
        super(message);
        this.name = 'RuleError';
        this.code = code;
        this.status = status;
    }
}

function requireRule(condition, code, message, status = 400) {
    if (!condition) throw new RuleError(code, message, status);
}

function cleanName(value) {
    const name = String(value ?? '').trim().replace(/\s+/g, ' ');
    requireRule(name && name.length <= 32 && !/[\u0000-\u001f\u007f]/.test(name), 'INVALID_NAME', '座位名称需为 1–32 个可见字符。');
    return name;
}

function randomIndex(rng, length) {
    const value = rng();
    requireRule(Number.isFinite(value) && value >= 0 && value < 1, 'INVALID_RANDOM_SOURCE', '随机源必须返回 [0, 1) 之间的数值。', 500);
    return Math.floor(value * length);
}

function randomInt(rng, min, max) {
    return min + randomIndex(rng, max - min + 1);
}

function shuffled(values, rng) {
    const result = [...values];
    for (let index = result.length - 1; index > 0; index--) {
        const other = randomIndex(rng, index + 1);
        [result[index], result[other]] = [result[other], result[index]];
    }
    return result;
}

function emptyItems() {
    return Object.fromEntries(ITEMS.map(item => [item, 0]));
}

function publicPlayer(player) {
    return {
        id: player.id,
        name: player.name,
        kind: player.kind,
        health: player.health,
        maxHealth: player.maxHealth,
        alive: player.alive,
        skipTurns: player.skipTurns,
        items: { ...player.items },
    };
}

/**
 * Authoritative, UI-agnostic game state. The chamber and private inspection
 * results never leave this module through projectState().
 */
class DemonRouletteGame {
    constructor({ id, seats, maxSeats = 6, health = 3, rng }) {
        requireRule(typeof id === 'string' && id.length > 0 && id.length <= 80, 'INVALID_GAME_ID', '对局 ID 无效。');
        requireRule(Number.isInteger(maxSeats) && maxSeats >= 2 && maxSeats <= 6, 'INVALID_MAX_SEATS', '座位数需为 2–6。');
        requireRule(Number.isInteger(health) && health >= 1 && health <= 6, 'INVALID_HEALTH', '生命值需为 1–6。');
        requireRule(typeof rng === 'function', 'INVALID_RANDOM_SOURCE', '必须提供随机源。', 500);
        this.rng = rng;
        this.initialHealth = health;
        this.state = {
            schema: 1,
            id,
            phase: 'lobby',
            revision: 0,
            maxSeats,
            round: 0,
            currentSeatId: null,
            winnerSeatId: null,
            players: [],
            shotgun: { chamber: [], sawedOff: false },
            private: { inspected: {} },
            events: [],
            nextEventId: 1,
        };
        for (const seat of seats || []) this.addSeat(seat);
    }

    addSeat(seat) {
        requireRule(this.state.phase === 'lobby', 'GAME_ALREADY_STARTED', '对局开始后不能加入座位。', 409);
        requireRule(this.state.players.length < this.state.maxSeats, 'ROOM_FULL', '房间座位已满。', 409);
        const id = String(seat?.id ?? '');
        requireRule(/^[a-zA-Z0-9_-]{1,64}$/.test(id), 'INVALID_SEAT_ID', '座位 ID 无效。');
        requireRule(!this.player(id), 'SEAT_ALREADY_EXISTS', '座位已存在。', 409);
        const kind = seat.kind || 'human';
        requireRule(SEAT_KINDS.includes(kind), 'INVALID_SEAT_KIND', '座位类型无效。');
        const player = {
            id,
            name: cleanName(seat.name),
            kind,
            health: this.state.players[0]?.maxHealth || 3,
            maxHealth: this.state.players[0]?.maxHealth || 3,
            alive: true,
            skipTurns: 0,
            items: emptyItems(),
        };
        // The first player establishes the room's configured health.
        if (!this.state.players.length) player.health = player.maxHealth = this.initialHealth;
        this.state.players.push(player);
        this.emit('seat-joined', id, { player: publicPlayer(player) });
        this.state.revision++;
        return player;
    }

    start() {
        requireRule(this.state.phase === 'lobby', 'GAME_ALREADY_STARTED', '对局已经开始。', 409);
        requireRule(this.state.players.length >= 2, 'NOT_ENOUGH_PLAYERS', '至少需要两个座位才能开始。', 409);
        this.state.phase = 'playing';
        this.state.round = 1;
        this.state.currentSeatId = this.state.players[0].id;
        this.emit('game-started', null, { currentSeatId: this.state.currentSeatId });
        this.loadShells(true);
        this.state.revision++;
    }

    player(id) {
        return this.state.players.find(player => player.id === id);
    }

    livingPlayers() {
        return this.state.players.filter(player => player.alive);
    }

    emit(type, actorSeatId, data = {}, audience = 'public') {
        this.state.events.push({ id: this.state.nextEventId++, type, actorSeatId, audience, data });
        if (this.state.events.length > MAX_EVENTS) this.state.events.splice(0, this.state.events.length - MAX_EVENTS);
    }

    loadShells(initial = false) {
        const total = randomInt(this.rng, 2, 8);
        const chamber = ['live', 'blank'];
        while (chamber.length < total) chamber.push(randomIndex(this.rng, 2) === 0 ? 'live' : 'blank');
        this.state.shotgun.chamber = shuffled(chamber, this.rng);
        this.state.shotgun.sawedOff = false;
        this.state.private.inspected = {};
        this.emit('shells-loaded', null, { remaining: total });
        for (const player of this.livingPlayers()) {
            const capacity = 8 - ITEMS.reduce((sum, item) => sum + player.items[item], 0);
            const count = Math.min(capacity, randomInt(this.rng, initial ? 1 : 0, 4));
            const drawn = [];
            for (let index = 0; index < count; index++) {
                const item = ITEMS[randomIndex(this.rng, ITEMS.length)];
                player.items[item]++;
                drawn.push(item);
            }
            this.emit('items-drawn', player.id, { seatId: player.id, items: drawn });
        }
    }

    requireTurn(seatId) {
        requireRule(this.state.phase === 'playing', 'GAME_NOT_PLAYING', '当前对局不在进行中。', 409);
        const actor = this.player(seatId);
        requireRule(actor?.alive, 'SEAT_NOT_ALIVE', '行动座位不存在或已经淘汰。', 403);
        requireRule(this.state.currentSeatId === seatId, 'NOT_YOUR_TURN', '还没有轮到该座位行动。', 409);
        return actor;
    }

    applyAction(seatId, action) {
        const actor = this.requireTurn(seatId);
        requireRule(action && typeof action === 'object', 'INVALID_ACTION', '行动格式无效。');
        if (action.type === 'shoot') this.shoot(actor, action.targetSeatId);
        else if (action.type === 'use-item') this.useItem(actor, action.item, action.targetSeatId);
        else throw new RuleError('INVALID_ACTION', '行动类型必须是 shoot 或 use-item。');
        this.state.revision++;
        return this.state.revision;
    }

    shoot(actor, targetSeatId) {
        const target = this.player(targetSeatId);
        requireRule(target?.alive, 'INVALID_TARGET', '开枪目标不存在或已经淘汰。');
        requireRule(this.state.shotgun.chamber.length > 0, 'EMPTY_CHAMBER', '弹仓为空，无法开枪。', 409);
        const shell = this.state.shotgun.chamber.shift();
        const damage = shell === 'live' ? (this.state.shotgun.sawedOff ? 2 : 1) : 0;
        this.state.shotgun.sawedOff = false;
        this.state.private.inspected = {};
        target.health = Math.max(0, target.health - damage);
        if (!target.health) target.alive = false;
        this.emit('shot', actor.id, {
            targetSeatId: target.id,
            shell,
            damage,
            targetHealth: target.health,
            targetAlive: target.alive,
        });
        if (this.livingPlayers().length === 1) {
            this.finish();
            return;
        }
        // A blank shot at yourself keeps the turn; every other shot passes it.
        if (!(shell === 'blank' && target.id === actor.id)) this.advanceTurn(actor.id);
        if (!this.state.shotgun.chamber.length) this.loadShells();
    }

    useItem(actor, item, targetSeatId) {
        requireRule(ITEMS.includes(item), 'INVALID_ITEM', '道具类型无效。');
        requireRule(actor.items[item] > 0, 'ITEM_NOT_OWNED', '该座位没有这个道具。');
        requireRule(this.state.shotgun.chamber.length > 0 || item === 'cigarettes', 'EMPTY_CHAMBER', '弹仓为空，无法使用这个道具。', 409);
        const target = targetSeatId ? this.player(targetSeatId) : null;
        if (item === 'knife') requireRule(!this.state.shotgun.sawedOff, 'ITEM_NOT_USABLE', '枪管已经锯短，不能重复使用。', 409);
        if (item === 'cigarettes') requireRule(actor.health < actor.maxHealth, 'ITEM_NOT_USABLE', '生命值已满，不能使用香烟。', 409);
        if (item === 'handcuffs') {
            requireRule(target?.alive && target.id !== actor.id, 'INVALID_TARGET', '手铐需要选择另一名存活玩家。');
            requireRule(target.skipTurns === 0, 'ITEM_NOT_USABLE', '目标已经被手铐限制。', 409);
        }

        actor.items[item]--;
        let privateResult;
        if (item === 'knife') this.state.shotgun.sawedOff = true;
        if (item === 'handcuffs') target.skipTurns = 1;
        if (item === 'cigarettes') actor.health++;
        if (item === 'glass') {
            privateResult = this.state.shotgun.chamber[0];
            this.state.private.inspected[actor.id] = privateResult;
        }
        if (item === 'drink') {
            // Intentionally do not disclose the ejected shell. Only the changed
            // remaining total is visible, matching the reference rules.
            this.state.shotgun.chamber.shift();
            this.state.private.inspected = {};
        }
        this.emit('item-used', actor.id, { item, targetSeatId: target?.id || null });
        if (privateResult) this.emit('shell-inspected', actor.id, { shell: privateResult }, actor.id);
        if (item === 'drink' && !this.state.shotgun.chamber.length) this.loadShells();
    }

    // The room supplies only seats whose controller explicitly left.
    forfeit(seatIds) {
        const state = this.state;
        requireRule(state.phase === 'playing', 'NOT_PLAYING', '当前没有进行中的对局。', 409);
        for (const id of seatIds) {
            const player = this.player(id);
            player.alive = false;
            player.health = 0;
            delete state.private.inspected[id];
            this.emit('seat-left', id);
        }
        if (this.livingPlayers().length <= 1) this.finish();
        else if (seatIds.includes(state.currentSeatId)) {
            state.shotgun.sawedOff = false;
            this.advanceTurn(state.currentSeatId);
        }
        state.revision++;
    }

    advanceTurn(fromSeatId) {
        const players = this.state.players;
        const start = players.findIndex(player => player.id === fromSeatId);
        for (let step = 1; step <= players.length * 2; step++) {
            const candidate = players[(start + step) % players.length];
            if (!candidate.alive) continue;
            if (candidate.skipTurns > 0) {
                candidate.skipTurns--;
                this.emit('turn-skipped', candidate.id, { seatId: candidate.id, reason: 'handcuffs' });
                continue;
            }
            this.state.currentSeatId = candidate.id;
            this.emit('turn-changed', null, { currentSeatId: candidate.id });
            return;
        }
        throw new RuleError('NO_AVAILABLE_TURN', '没有可行动的玩家。', 500);
    }

    finish() {
        this.state.phase = 'finished';
        this.state.currentSeatId = null;
        this.state.winnerSeatId = this.livingPlayers()[0]?.id || null;
        this.state.shotgun.sawedOff = false;
        this.state.private.inspected = {};
        this.emit('game-finished', null, { winnerSeatId: this.state.winnerSeatId });
    }

    projectState(seatId) {
        const viewer = this.player(seatId);
        requireRule(viewer, 'SEAT_NOT_FOUND', '座位不存在。', 404);
        const chamber = this.state.shotgun.chamber;
        return {
            schema: this.state.schema,
            id: this.state.id,
            phase: this.state.phase,
            revision: this.state.revision,
            maxSeats: this.state.maxSeats,
            round: this.state.round,
            currentSeatId: this.state.currentSeatId,
            winnerSeatId: this.state.winnerSeatId,
            players: this.state.players.map(publicPlayer),
            shotgun: { remaining: chamber.length, sawedOff: this.state.shotgun.sawedOff },
            you: { seatId, currentShell: this.state.private.inspected[seatId] || null },
            events: this.state.events
                .filter(event => event.audience === 'public' || event.audience === seatId)
                .map(event => ({ id: event.id, type: event.type, actorSeatId: event.actorSeatId, data: event.data })),
        };
    }
}

function createGame(options) {
    return new DemonRouletteGame(options);
}

module.exports = { DemonRouletteGame, RuleError, ITEMS, SEAT_KINDS, createGame, projectState: (game, seatId) => game.projectState(seatId) };

return module.exports; })({exports:{}});
;
// One short-lived perspective per seat. No references to the rule instance or other minds.
(function(root){
  'use strict';
  const clamp = (n,lo=0,hi=1) => Math.min(hi,Math.max(lo,n));
  const brief = value => typeof value==='string' ? value.replace(/\s+/g,' ').trim().slice(0,36) : '';
  function mind(id, seed) {
    // Vary continuous dispositions once, never inject random errors at decision time.
    const trait=()=>.1+.8*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const t={curiosity:trait(),care:trait(),warmth:trait(),voice:trait(),reactivity:trait(),drive:trait()};
    return {id,t,interest:trait(),stress:.08,delight:0,focus:'',want:'',mood:'',memory:[],bonds:new Map(),addressed:null,encounter:null,
      feedback:{},spoken:new Set(),lastSpeech:-10,turns:0};
  }
  function bond(m,id) {
    if (!m.bonds.has(id)) m.bonds.set(id,{trust:0,pressure:0,attention:0,pact:0});
    return m.bonds.get(id);
  }
  function feeling(m) {
    return m.stress>.66?'绷紧':m.delight>.45?'兴起':m.stress>.32?'警觉':'从容';
  }
  function observe(m, events, speech) {
    const t=m.t;
    m.stress*=.91; m.delight*=.84;
    for (const b of m.bonds.values()) {
      b.pressure*=.86; b.attention*=.9; b.pact=Math.max(0,b.pact-1);
    }
    for (const {type,actorSeatId:who,data:d} of events) {
      if (!['shot','item-used','turn-skipped'].includes(type)) continue;
      const to=d.targetSeatId;
      const effect=d.item || (type==='shot'?'揭印 −'+d.damage:'跳过');
      m.memory.push([who,effect,to]);
      if (type==='turn-skipped') continue;
      if (who===m.id) {
        m.turns++;
        m.addressed=null;
        if (to && to!==who) m.encounter={对象:to,上次交手:'我对对方',结果:effect};
        const key=d.item || (to===who?'self':'other');
        if (type==='shot') {
          const reward=to===who ? (d.damage?-1:.55) : (d.damage ? .65:-.16);
          m.feedback[key]=(m.feedback[key]||0)*.6+reward*.4;
          m.delight=clamp(m.delight+Math.max(0,reward)*(.25+t.curiosity*.5));
          if (to===who) m.stress=clamp(m.stress+d.damage*.33);
        } else if (key==='cigarettes') m.stress*=.55;
        continue;
      }
      if (!to || to===who) continue;
      const b=bond(m,who);
      if (to===m.id) {
        m.encounter={对象:who,上次交手:'对方对我',结果:effect,此前有合作意向:!!b.pact};
        const weight=d.item ? .54:d.damage ? .82:.29;
        m.stress=clamp(m.stress+weight*t.reactivity);
        b.pressure=clamp(b.pressure+weight);
        b.trust=clamp(b.trust-weight*(b.pact?1.6:1-t.warmth*.55),-1,1);
        b.pact=0; b.attention=1; m.focus=who;
      } else {
        // Help against a perceived rival and pressure against a friend are
        // appraised differently; neither proves an alliance.
        const recipient=bond(m,to);
        b.trust=clamp(b.trust+(recipient.pressure-recipient.trust)*t.warmth*.32,-1,1);
        b.attention=clamp(b.attention+.13+t.curiosity*.15);
      }
    }
    if (speech?.line) {
      const {from,to,intent,line}=speech;
      m.memory.push([from,'说',to,line]);
      if (from!==m.id && to===m.id) {
        m.addressed={来自:from,原话:line,语气:intent==='offer'?'提议合作':intent==='challenge'?'挑战':'搭话'};
        const b=bond(m,from);
        b.attention=1; m.focus=from;
        if (intent==='offer' && b.trust+t.warmth>b.pressure+.32) {
          b.pact=6; b.trust=clamp(b.trust+.32*t.warmth,-1,1);
        }
        if (intent==='challenge') b.pressure=clamp(b.pressure+.25*t.reactivity);
      }
      if (from===m.id && to && intent==='offer') bond(m,to).pact=6;
    }
    m.memory=m.memory.slice(-8);
  }

  function rank(view,opts,m) {
    const {players,you,shotgun}=view;
    const me=players.find(p=>p.id===m.id),t=m.t;
    const alive=players.filter(p=>p.alive);
    const next=alive[(alive.indexOf(me)+1)%alive.length];
    const urgent=1-me.health/me.maxHealth;
    const guard=t.care+urgent*.62+m.stress*.44;
    const play=t.curiosity*(1+m.delight*.5);
    const drive=t.drive+.36*m.stress*t.reactivity;
    const known=you.currentShell;
    const curiosity=alive.filter(p=>p!==me);
    const intriguing=curiosity[Math.floor(m.interest*curiosity.length)];
    const scored=opts.map(action=>{
      const to=action.targetSeatId;
      const p=alive.find(row=>row.id===to);
      let score, attention=0;
      if (action.item==='glass') score=known?-3:.43+.49*guard+.34*t.curiosity;
      else if (action.item==='cigarettes') score=.4+urgent+.45*guard;
      else if (action.item==='knife') score=known==='blank'?-2:.27+.81*drive+(known ? .5:0);
      else if (action.item==='drink') score=known==='blank'?-.5:.25+.45*play+.24*m.stress+(known&&alive.length>2 ? .12:0);
      else if (to===m.id) {
        // Never make taking damage a display of attachment. Only uncertainty,
        // curiosity and previous first-hand outcomes influence this gamble.
        score=known==='blank'?2.8:known?-3:.08+.76*play-.68*guard+(m.feedback.self||0)*.4-(shotgun.sawedOff ? .6:0);
      } else {
        const b=bond(m,to);
        const rival=drive*(.45+.48*(1-p.health/p.maxHealth));
        const protect=t.warmth*(b.trust+(b.pact ? .88:0)+.34*(1-p.health/p.maxHealth));
        const respond=b.pressure*(.3+t.reactivity)+b.attention*play*.18;
        const challenge=play*.38*p.health/p.maxHealth;
        score=.18+rival+challenge+respond-protect+(p===intriguing ? .23*play:0);
        if (action.item==='handcuffs') score+=p===next ? .32*guard-.12:-.34;
        else score+=(m.feedback.other||0)*.3+(known==='live' ? .48:known==='blank'?-1:0);
        attention=b.attention+(to===m.focus ? .35:0)+(p===next ? .14:0);
      }
      if (action.item) attention+=t.care*.45;
      return {action,score,attention};
    });
    // Search salient options first. Under pressure an acceptable option
    // can end deliberation before the highest scoring alternative is seen.
    // Keep personal gambles independent of social pressure to spare someone.
    const gamble=scored.find(entry=>entry.action.targetSeatId===m.id);
    if (!known && gamble && gamble.score<.48) gamble.score=-3;
    const threshold=.81+t.care*.56-m.stress*t.reactivity*.39;
    const first=scored.slice().sort((a,b)=>b.attention-a.attention).find(x=>x.score>=threshold);
    const best=scored.sort((a,b)=>b.score-a.score)[0];
    return (known==='blank' ? best : first||best)?.action;
  }

  function speak(m,view,action) {
    if (view.you.currentShell || m.turns-m.lastSpeech<2 || m.t.voice+.5*m.stress+.3*m.delight<.56) return;
    const rivals=view.players.filter(p=>p.alive && p.id!==m.id);
    const friend=rivals.find(p=>bond(m,p.id).pact && action.targetSeatId!==p.id);
    const rival=rivals.find(p=>p.id===m.focus);
    const chosen=rivals.find(p=>p.id===action.targetSeatId);
    const ally=rivals.length>1 && rivals.find(p=>p!==chosen && bond(m,p.id).trust>.05);
    const addressee=friend || ally || rival || chosen;
    if (!addressee) return;
    const b=bond(m,addressee.id);
    let line,intent='talk';
    if (friend && chosen) line='这回我挑别人。';
    else if (ally && !friend && m.t.warmth>.5) {
      intent='offer'; line=m.t.voice>.72?'刚才挺默契，再搭一次？':'这一轮咱们互不干扰？';
    }
    else if (rival===addressee && b.pressure>.6) {
      intent='challenge'; line=m.stress>.6?'等等，你是认准我了？':'刚才那一手，我可还记着。';
    } else if (rivals.length>1 && rival===addressee && m.t.warmth>.52 && rival.id!==action.targetSeatId) {
      intent='offer'; line='先歇战一轮，怎么样？';
    } else if (m.delight>.35 && m.t.curiosity>.52) line='再来一次？我刚找到点感觉。';
    else if (action.item==='handcuffs' && chosen===addressee) line='借你一回合。';
    else if (b.attention>.36 && m.t.curiosity>.6) line='你是不是在等谁先动？';
    if (line && !m.spoken.has(line)) return {to:addressee.id,intent,line};
  }
  function remember(m,reply) {
    // The acting model can express its present priorities for subsequent
    // local actions, without setting anyone else's traits or rule state.
    const adaptive={explore:'curiosity',guard:'care',compete:'drive',connect:'warmth'};
    if (Object.hasOwn(adaptive,reply.priority)) {
      const key=adaptive[reply.priority];
      m.t[key]+=(1-m.t[key])*.48;
    }
    if (reply.want) m.want=brief(reply.want);
    if (reply.mood) m.mood=brief(reply.mood);
    if (reply.line) {m.lastSpeech=m.turns; m.spoken.add(reply.line);}
  }
  // Only compare public dialogue. Keep the legal choice even if its line repeats.
  const wording=line=>String(line||'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}]/gu,'');
  function freshLine(m,line,recent=[]) {
    const key=wording(line);
    if(!key || [...m.spoken].some(old=>wording(old)===key))return '';
    if(recent.some(old=>wording(old)===key))return '';
    return line;
  }
  function perspective(m,fromCard) {
    const t=m.t;
    return {
      上次心情:m.mood,局势感受:feeling(m),私人打算:m.want,
      上次交手:m.encounter||undefined,刚才对我说:m.addressed||undefined,
      上次开口:[...m.spoken].at(-1),
      // A card supplies its own voice. Only unprofiled NPCs need style cues.
      即兴参考:fromCard?undefined:[
        t.voice<.35?'惜字，常用行动回应':t.voice>.65?'爱接话，也会主动开话题':'有在意的事才开口',
        t.warmth>.6?'留意谁在帮谁':t.reactivity>.6?'对挑衅很敏感':'先观察再表态',
        t.curiosity>t.care?'好奇别人下一步的反应':t.drive>t.warmth?'在乎能否扳回一局':'想掌握自己的节奏',
      ],
      倾向:fromCard?undefined:Object.fromEntries(Object.entries({好奇:t.curiosity,审慎:t.care,亲和:t.warmth,表达:t.voice,敏感:t.reactivity,竞争:t.drive}).map(([k,v])=>[k,Math.round(v*10)])),
      本人感受:[...m.bonds].map(([id,b])=>[id,b.trust>.15?'亲近':b.trust<-.2?'提防':'未定',b.pressure>.32?'有压力':'',b.pact?'暂时愿合作':'']),
      所见所闻:m.memory,
    };
  }
  root.RouletteMinds={mind,observe,rank,speak,remember,perspective,feeling,freshLine};
})(window);

;
// No access to the authority. Each decision uses only that seat's projection.
(function (root) {
  'use strict';
  const items = {
    glass: ['窥镜', '仅自己看见下一印，换印即失效', 'M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0M7 11q4-6 8 0-4 6-8 0'],
    knife: ['裂纹', '下一次揭印若为蚀印则扣两点，揭后复原', 'M14 2 4 14h7l-1 8 10-13h-7z'],
    handcuffs: ['锁链', '让所选对手跳过一次行动，不能叠加', 'M9 15l6-6M7 11l-2 2a4 4 0 0 0 6 6l2-2M11 7l2-2a4 4 0 1 1 6 6l-2 2'],
    cigarettes: ['心火', '回一点生命，满血时不可用', 'M12 22C-1 15 11 8 10 2q7 4 6 10l3-3q5 9-7 13M12 21q-4-3 1-8 4 6-1 8'],
    drink: ['流沙', '移除下一印且不交出回合', 'M5 3h14M5 21h14M7 3c0 10 10 8 10 18M17 3c0 10-10 8-10 18M9 19h6'],
  };

  function choices(view) {
    const me = view.players.find(p => p.id === view.you.seatId);
    if (view.phase !== 'playing' || me.id !== view.currentSeatId) return [];
    const alive = view.players.filter(p => p.alive);
    const list = alive.map(p => ({type:'shoot',targetSeatId:p.id}));
    for (const item of Object.keys(items)) {
      if (!me.items[item]) continue;
      if (item === 'knife' && view.shotgun.sawedOff) continue;
      if (item === 'cigarettes' && me.health === me.maxHealth) continue;
      if (item === 'handcuffs') {
        for (const p of alive) if (p !== me && !p.skipTurns) list.push({type:'use-item',item,targetSeatId:p.id});
      } else list.push({type:'use-item',item});
    }
    return list;
  }

  const minds = root.RouletteMinds;
  function strategy(view, self=minds.mind(view.you.seatId,view.revision*3419)) {
    return minds.rank(view,choices(view),self) || null;
  }

  // Keep the model's vocabulary separate from the service protocol. Never
  // send the human's activity log (it can contain a private inspection).
  function prompt(view, opts, self) {
    const {shotgun:s, you} = view;
    return {
      规则:'最后存活者赢。蚀印扣1，空印无损。对自己揭出空印可继续，否则顺位交接。用道具后继续。印耗尽自动刷新。',
      道具:Object.fromEntries(Object.entries(items).map(([k,[name,tip]]) => [name,tip])),
      席位:view.players.map(p => ({编号:p.id,名字:p.name,生命:p.health,上限:p.maxHealth,跳过:p.skipTurns,
        持有:Object.entries(p.items).filter(([,n])=>n).map(([k,n])=>items[k][0]+'×'+n)})),
      你:you.seatId, 剩余:s.remaining, 双倍:s.sawedOff,
      私有查验:you.currentShell ? (you.currentShell === 'live' ? '蚀印' : '空印') : '未知',
      个人视角:self ? minds.perspective(self,view.players.find(p=>p.id===you.seatId).kind==='char') : undefined,
      可选:opts.map((a,choice) => ({choice,行动:a.item ? items[a.item][0] : '揭印',目标:a.targetSeatId})),
    };
  }

  function decode(reply, opts) {
    if (!Number.isInteger(reply?.choice) || !opts[reply.choice]) throw Error('无效选择');
    const line = typeof reply.line === 'string' ? reply.line.replace(/\s+/g,' ').trim().slice(0,60) : '';
    return {action:opts[reply.choice],line,to:reply.to,
      intent:['offer','challenge'].includes(reply.intent)?reply.intent:'talk',
      want:reply.want,mood:reply.mood,priority:reply.priority};
  }
  root.RoulettePlayers = {items, choices, strategy, prompt, decode};
})(window);

;
// Session authority. Only a human projection reaches the board. Speech and
// relationships are not rule events and cannot influence the random source.
(function(root) {
  'use strict';
  const {mind,observe,remember,speak,freshLine} = root.RouletteMinds;
  const {choices,strategy,prompt,decode,items} = root.RoulettePlayers;
  const limit=18;
  const modelSeat=p=>p.kind==='char'||p.kind==='smart-npc';
  function table(seats,id) {
    const game=root.RouletteCore.createGame({id,maxSeats:seats.length,seats,rng:Math.random});
    game.start();
    const minds=new Map(seats.map((s,i)=>[s.id,mind(s.id,(Date.now()+i*104729+id.length*919)>>>0)]));
    const local=new Set();
    const history=['星盘开启'],recentLines=[];
    let viewer=seats[0].id, calls=0, queried='', lastEvent=game.projectState(viewer).events.at(-1).id;
    let view, handoff=false, last=null;
    function refresh() {
      const raw=game.projectState(viewer);
      const turn=raw.players.find(p=>p.id===raw.currentSeatId);
      handoff=turn?.kind==='human' && turn.id!==viewer;
      view={...raw,events:undefined,you:{seatId:viewer,currentShell:!handoff && turn?.id===viewer?raw.you.currentShell:null}};
    }
    refresh();
    const current=()=>seats.find(p=>p.id===view.currentSeatId);
    const name=id=>seats.find(p=>p.id===id)?.name || '';
    const watching=()=>!view.players.some(p=>p.kind==='human' && p.alive);
    const automated=p=>local.has(p.id)||watching()||calls>=limit;
    function log(text) {history.push(text); if (history.length>80) history.shift();}
    function describe(events) {
      const result=[];
      for(const {type,actorSeatId:who,data:d} of events) {
        if(type==='shot') result.push(name(who)+' → '+name(d.targetSeatId)+' · '+(d.damage?'蚀印 −'+d.damage:'空印')+(!d.targetAlive?' · 出局':''));
        if(type==='item-used') result.push(name(who)+' 使用'+items[d.item][0]+(d.targetSeatId?' → '+name(d.targetSeatId):''));
        if(type==='turn-skipped') result.push(name(who)+' 跳过');
        if(type==='shells-loaded') result.push('星盘刷新');
      }
      return result.join(' · ');
    }
    function commit(action,revision,reply={}) {
      if (!action || view.revision!==revision || view.phase!=='playing' || handoff) return false;
      const actor=current(), self=minds.get(actor.id);
      const privateTurn=game.projectState(actor.id).you.currentShell;
      game.applyAction(actor.id,action);
      // Explicitly whitelist public outcomes, even for the screen owner's turn.
      const events=game.projectState(viewer).events.filter(e=>e.id>lastEvent && ['shot','item-used','turn-skipped','shells-loaded'].includes(e.type));
      lastEvent=events.at(-1).id;
      let speech=null;
      const line=actor.kind==='human'?reply.line:freshLine(self,reply.line,recentLines);
      if (!privateTurn && line) {
        const recipient=view.players.find(p=>p.id===reply.to && p.alive && p.id!==actor.id);
        speech={from:actor.id,to:recipient?.id,line,intent:reply.intent};
        recentLines.push(line);if(recentLines.length>6)recentLines.shift();
        log(actor.name+(recipient?' 对 '+recipient.name:'')+'「'+line+'」');
      }
      // A response based on an inspection may select an action, but no text
      // from that response is retained or shared, even through later prompts.
      if (!privateTurn && actor.kind!=='human') remember(self,{...reply,line:speech?.line});
      for(const p of view.players) if (p.alive && p.kind!=='human') observe(minds.get(p.id),events,speech);
      const outcome=events[0].data;
      last={from:actor.id,to:action.targetSeatId,item:action.item,damage:outcome.damage,
        text:describe(events),speech,repeat:action.type==='shoot' && action.targetSeatId===actor.id && !outcome.damage};
      log(last.text);
      refresh();
      if (actor.id!==view.currentSeatId || action.type==='shoot') queried='';
      return true;
    }
    function plan() {
      const actor=current();
      if (!actor || actor.kind==='human') return;
      const state=game.projectState(actor.id), self=minds.get(actor.id);
      const opts=choices(state), revision=state.revision;
      // One model decision per sequence, then local continuation. Inspection
      // permits one extra private decision because the available evidence changed.
      const key=state.you.currentShell?'inspection':'open';
      if (modelSeat(actor) && !automated(actor) && (!queried || (key==='inspection' && queried==='open'))) {
        calls++; queried=key;
        if (calls===limit) log('本局模型请求已达上限，此后使用本地策略');
        return {actor,revision,turn:prompt(state,opts,self),resolve:raw=>decode(raw,opts)};
      }
      const action=strategy(state,self);
      const speech=actor.kind==='npc'?speak(self,state,action):null;
      return {actor,revision,action,...speech};
    }
    return {
      get view(){return view;},get last(){return last;},get handoff(){return handoff;},
      get calls(){return calls;},get limit(){return limit;},get local(){return local;},
      seats,history,current,name,watching,plan,commit,
      canControl(id){return !handoff&&id===viewer;},isMain(id){return id===seats[0].id;},waitingRemote(){return false;},
      pass(){if(handoff){viewer=current().id;refresh();}},
      takeover(reason){local.add(current().id); log(reason);},
      retry(){queried='';},
    };
  }
  root.RouletteTable={table,modelSeat,limit};
})(window);

;
// Network credentials are game-only. Model profiles and API keys never enter it.
(function(root) {
  'use strict';
  const DIRECTORY='https://gcore.jsdelivr.net/gh/soso454u/Selene-iPhone@main/demon-roulette/official.json';
  const MAINTENANCE='服务器维护中，请稍后再试';
  const KEY='selene_phone_demon_roulette_online_v1';
  const escInvite=value=>String(value||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
  function randomName(){
    const pick=list=>list[Math.floor(Math.random()*list.length)];
    return pick(['月下','星野','晚风','晴空','雾里','流光','微雨','长夜','落雪','南风','青山','花间'])+
      pick(['白鹿','夜猫','小熊','飞鸟','云雀','旅人','海棠','小狐','锦鲤','星星','水母','萤火'])+pick('零一二三四五六七八九');
  }
  function normalizeServer(value) {
    const url=new URL(String(value||'').trim());
    if(!['http:','https:','ws:','wss:'].includes(url.protocol)||url.username||url.password||url.search||url.hash)
      throw Error('服务器地址需为 http(s) 或 ws(s) URL，不含账号、查询或锚点');
    url.protocol=url.protocol.replace(/^ws/,'http');
    if(url.protocol==='http:'&&!['localhost','127.0.0.1','[::1]'].includes(url.hostname))throw Error('远程服务器需要 HTTPS');
    return url.href.replace(/\/$/,'');
  }
  function read(storage) {
    try {
      const value=JSON.parse(storage.getItem(KEY)||'{}');
      return value&&typeof value==='object'&&!Array.isArray(value)?value:{};
    } catch {return {};}
  }
  // The non-exportable key stays in this browser's origin, outside phone backups.
  async function deviceKey() {
    if(!globalThis.crypto?.subtle||!globalThis.indexedDB)throw Error('加密存储不可用');
    const candidate=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
    return new Promise((resolve,reject)=>{
      const open=indexedDB.open(KEY,1);
      open.onupgradeneeded=()=>open.result.createObjectStore('keys');
      open.onerror=()=>reject(open.error);
      let blocked=false;
      open.onblocked=()=>{blocked=true;reject(Error('存储被占用'));};
      open.onsuccess=()=>{
        const db=open.result;
        if(blocked){db.close();return;}
        let tx,keys,get;
        try{tx=db.transaction('keys','readwrite');keys=tx.objectStore('keys');get=keys.get('device');}
        catch(error){db.close();reject(error);return;}
        get.onsuccess=()=>{if(!get.result)keys.put(candidate,'device');};
        tx.oncomplete=()=>{db.close();resolve(get.result||candidate);};
        tx.onabort=()=>{db.close();reject(tx.error);};
      };
    });
  }
  function create({storage,onChange=()=>{},onInfo=()=>{}}) {
    const saved=read(storage);
    let retryable=false,watchId=0,locked=false;
    let maintenance=false,maintenanceRevision=0,publicLobby=false;
    let alternate=null,info='',infoTimer,visible=false,epoch=0,renewing,discovery;
    let config={official:!saved.serverUrl&&!saved.session,serverUrl:saved.serverUrl||'',accessToken:saved.accessToken||'',playerName:saved.playerName||'你'};
    let session=saved.session&&typeof saved.session==='object'?saved.session:null;
    let socket,active=false,attempts=0,reconnectTimer,sequence=0,status='idle',detail='',states={};
    let leaving=false,leaveHandshake;
    const requests=new Map();
    const notify=()=>onChange({status,detail});
    let key,queue=Promise.resolve(),loading=!!saved.data,volatile=false,disposed=false;
    async function restore(){
      try{
        key=await deviceKey();
        const bytes=Uint8Array.from(atob(saved.data),c=>c.charCodeAt(0));
        const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12));
        ({config,session,alternate=null}=JSON.parse(new TextDecoder().decode(plain)));
      }catch{key=null;locked=true;detail='此浏览器无法解锁上次的座位';}
      loading=false;notify();if(visible)watch(true);
    }
    function save() {
      if(locked)return Promise.resolve();
      const snapshot=JSON.stringify({config,session,alternate});
      queue=queue.then(async()=>{
        const bytes=new TextEncoder().encode(snapshot);
        key=key||await deviceKey();
        const iv=crypto.getRandomValues(new Uint8Array(12));
        const data=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,bytes));
        let encoded='';for(const chunk of [iv,data])for(const n of chunk)encoded+=String.fromCharCode(n);
        storage.setItem(KEY,JSON.stringify({data:btoa(encoded)}));
      }).catch(()=>{volatile=true;notify();});
      return queue;
    }
    if(loading)restore();else if(saved.session||saved.accessToken)save();
    function nickname(){
      if(config.official&&!session&&!loading&&!config.nicknameSet&&(!config.playerName||config.playerName==='你')){
        config.playerName=randomName();config.nicknameSet=true;
        if(!saved.data||key)save();
      }
      return config.playerName;
    }
    function setStatus(value,text='') {
      status=value;detail=text;
      if(leaving){
        if(value==='online'||value==='error')leaveHandshake?.(value==='online');
        return;
      }
      notify();
    }
    function switchMode(official) {
      if(loading||leaving||!!config.official===official||['creating','joining'].includes(status))return;
      suspend();epoch++;renewing=discovery=null;
      const old={config,session};
      config=alternate?.config||{official,serverUrl:'',accessToken:'',playerName:'你'};
      session=alternate?.session||null;alternate=old;publicLobby=false;states={};attempts=0;info='';retryable=false;
      save();setStatus('idle');watch(true);
    }
    // Use the host's fetch, including TT's cross-origin delegate. Keep the
    // deadline active until the body has been read, even on older WebViews.
    const pendingFetches=new Set();
    async function fetchJSON(stage,url,options={},timeout=10000){
      if(typeof root.fetch!=='function')throw Error(stage+'失败：缺少 Fetch API');
      if(typeof AbortController!=='function')throw Error(stage+'失败：缺少 AbortController API');
      const controller=new AbortController();
      pendingFetches.add(controller);
      let expired=false,response;
      const timer=setTimeout(()=>{expired=true;controller.abort();},timeout);
      try{
        response=await root.fetch(url,{...options,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:controller.signal});
        const data=await response.json();
        if(!data||typeof data!=='object'||Array.isArray(data))throw new SyntaxError();
        return {response,data};
      }catch(error){
        if(expired)throw Error(stage+'超时');
        if(response&&!response.ok)throw Error(stage+'失败（HTTP '+response.status+'）');
        if(error?.name==='SyntaxError')throw Error(stage+'失败：响应格式不兼容');
        if(error?.name==='NotSupportedError')throw Error(stage+'失败：网络 API 不兼容');
        throw Error(stage+'失败，原因未明');
      }finally{clearTimeout(timer);pendingFetches.delete(controller);}
    }
    async function readPublic(stage,url){
      const {response,data}=await fetchJSON(stage,url,{},8000);
      if(!response.ok)throw Error(stage+'失败（HTTP '+response.status+'）');
      return data;
    }
    async function discover(){
      if(!config.official||discovery)return discovery;
      const current=config;
      discovery=readPublic('官方目录加载',DIRECTORY).then(data=>{
        if(config!==current)return;
        if(!data.url)throw Error('官方服务尚未开放，可切换自建服务器');
        let url;try{url=normalizeServer(data.url);}catch{throw Error('官方服务地址无效');}
        if(!url.startsWith('https://'))throw Error('官方服务地址无效');
        if(current.serverUrl!==url){
          if(session)throw Error('官方地址已更换，原凭证不会转发');
          current.serverUrl=url;delete current.guest;
        }
      }).catch(error=>{if(config===current)discovery=null;throw error;});
      return discovery;
    }
    function checkMaintenance(current,error){
      if(current!==config||!current.official||disposed)return;
      if(error?.code==='MAINTENANCE'){
        maintenance=true;maintenanceRevision++;
        info=MAINTENANCE;
        if(visible)onInfo(info);
      }
      if(maintenance)throw Object.assign(Error(MAINTENANCE),{code:'MAINTENANCE'});
    }
    async function watch(show){
      const id=++watchId;visible=show;clearTimeout(infoTimer);
      if(!show||disposed||loading)return;
      if(session&&!active&&!leaving&&['idle','offline'].includes(status))resume();
      const current=config;
      try{
        if(current.official)await discover();
        if(id!==watchId||config!==current||!visible||disposed)return;
        if(!current.serverUrl)return;
        const revision=maintenanceRevision;
        const health=await readPublic('健康检查',current.serverUrl+'/health');
        if(id!==watchId||config!==current)return;
        if(current.official&&typeof health.guestMode!=='boolean')throw Error('健康检查失败：服务 API 不兼容');
        retryable=false;
        publicLobby=!!(current.official&&health.guestMode&&health.publicLobby);
        if(current.official&&revision===maintenanceRevision)maintenance=health.maintenance===true;
        if(current.official&&maintenance)info=MAINTENANCE;
        else if(health.maintenance)info='服务器维护中';
        else if(current.official&&!health.guestMode)info='官方服务暂不可用';
        else info=Number.isInteger(health.onlinePlayers)?'在线 '+health.onlinePlayers+' 人':'服务器可用';
      }catch(error){
        if(id!==watchId||config!==current)return;
        retryable=true;
        info=error.message;
      }
      if(id===watchId&&config===current&&visible&&!disposed){
        onInfo(info);
        clearTimeout(infoTimer);infoTimer=setTimeout(()=>watch(true),30000);
      }
    }
    function configure(next) {
      if(config.official){
        const name=String(next.playerName||'').trim().slice(0,32);
        if(name&&name!==config.playerName){config.playerName=name;config.nicknameSet=true;save();}
        return;
      }
      const serverUrl=normalizeServer(next.serverUrl);
      if(config.serverUrl&&serverUrl!==config.serverUrl&&config.accessToken&&next.accessToken===config.accessToken)
        throw Error('地址已更换，请先清空旧服务器口令再保存');
      config={serverUrl,accessToken:String(next.accessToken||''),playerName:String(next.playerName||'你').trim().slice(0,32)||'你'};
      info='';retryable=false;save();if(visible)watch(true);return config;
    }
    async function authenticate(){
      if(!config.official)return config.accessToken;
      const current=config;
      await discover();
      if(config!==current||disposed)throw Error('联机已暂停');
      checkMaintenance(current);
      if(current.guest?.expiresAt>Date.now()+15000)return current.guest.guestToken;
      if(renewing)return renewing;
      const refreshToken=current.guest?.refreshToken;
      if(!refreshToken&&session)throw Error('无法恢复访客身份，请退出房间后重新加入');
      renewing=(async()=>{
        try{
          const issue=refreshToken=>fetchJSON('访客认证',current.serverUrl+'/v1/guests',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({refreshToken})});
          let {response:res,data}=await issue(refreshToken);
          // Only a seat-free profile may start over with a new identity.
          if(res.status===401)checkMaintenance(current);
          if(res.status===401&&refreshToken&&!session&&current===config&&!disposed)({response:res,data}=await issue());
          if(!res.ok){
            checkMaintenance(current,data.error);
            if(res.status===401&&session)throw Error('访客身份失效，无法恢复原座位。退出房间后可重新加入。');
            throw Error(data.error?.message||'访客认证失败，请稍后重试');
          }
          if(!data.guestToken||!data.refreshToken||!Number.isFinite(data.expiresAt))throw Error('访客认证响应无效');
          if(current!==config||disposed)throw Error('联机已暂停');
          current.guest=data;await save();return data.guestToken;
        }finally{if(config===current)renewing=null;}
      })();
      return renewing;
    }
    async function request(path,{method='GET',body,seatToken}={}) {
      const current=config,token=await authenticate();
      if(current!==config||disposed)throw Error('联机已暂停');
      const base=normalizeServer(config.serverUrl);
      const {response,data:result}=await fetchJSON('房间请求',base+path,{method,headers:{
        ...(body?{'Content-Type':'application/json'}:{}),
        'X-Selene-Access':token,
        ...(seatToken?{Authorization:'Bearer '+seatToken}:{}),
      },body:body?JSON.stringify(body):undefined});
      if(!response.ok) {
        checkMaintenance(current,result.error);
        if(current===config&&current.official&&result.error?.code==='GUEST_EXPIRED'&&current.guest)current.guest.expiresAt=0;
        const error=Error(result.error?.message||'联机请求失败');error.code=result.error?.code;error.currentRevision=result.error?.currentRevision;throw error;
      }
      return result;
    }
    async function adopt(result) {
      session={matchId:result.state.id,inviteCode:result.inviteCode,seatId:result.seatId,seatToken:result.seatToken,controlled:{},mainAvatar:session?.mainAvatar||''};
      states={[result.seatId]:result.state};await save();if(visible&&!disposed&&!document.hidden){active=true;connect();}else if(!disposed)setStatus('offline','已保留座位，返回后自动连接');
    }
    async function listRooms(page){
      if(!config.official||!publicLobby||session||!visible)throw Error('公共大厅暂不可用');
      return request('/v1/rooms/public?page='+page);
    }
    async function createRoom(isPublic=false) {
      if(isPublic&&!publicLobby)throw Error('公共大厅暂不可用');
      setStatus('creating','正在创建房间');
      try {await adopt(await request('/v1/rooms',{method:'POST',body:{name:config.playerName,maxSeats:6,requireReady:true,...(publicLobby&&isPublic?{public:true}:{})}}));}
      catch(error){
        if(config.official&&error.code==='MAINTENANCE')return setStatus('idle');
        setStatus('error',error.message);throw error;
      }
    }
    async function joinRoom(invite,quick=false) {
      if(quick&&(!config.official||!publicLobby))throw Error('快速匹配暂不可用');
      const inviteCode=escInvite(invite);if(!quick&&inviteCode.length!==6)throw Error('邀请码是六位字母或数字');
      setStatus('joining',quick?'正在寻找公开房间':'正在加入房间');
      try {await adopt(await request(quick?'/v1/rooms/match':'/v1/rooms/'+inviteCode+'/join',{method:'POST',body:{name:config.playerName,kind:'human'}}));}
      catch(error){
        if(config.official&&error.code==='MAINTENANCE')return setStatus('idle');
        setStatus('error',error.message);throw error;
      }
    }
    function hello(accessToken) {
      return {type:'hello',accessToken,inviteCode:session.inviteCode,seatId:session.seatId,seatToken:session.seatToken,
        seats:Object.entries(session.controlled||{}).map(([seatId,seat])=>({seatId,seatToken:seat.seatToken}))};
    }
    function trackMatch(state){
      if(session.matchId===state.id)return;
      if(session.matchId){session.calls=0;delete session.pendingAI;}
      session.matchId=state.id;save();
    }
    async function recover() {
      const original=session;
      try{
        const state=await request('/v1/rooms/'+original.inviteCode+'/state?seatId='+encodeURIComponent(original.seatId),{seatToken:original.seatToken});
        if(leaving||!active||session!==original||status!=='reconnecting'||state.revision<(states[original.seatId]?.revision||0))return;
        trackMatch(state);states[original.seatId]=state;setStatus('reconnecting','HTTP 已同步 · 只读，正在重连 '+(config.serverUrl.startsWith('https:')?'WSS':'WS'));
      }catch{/* The socket reconnect remains scheduled. */}
    }
    async function connect() {
      if(disposed||!active||!session||socket&&(socket.readyState===0||socket.readyState===1))return;
      clearTimeout(reconnectTimer);setStatus(attempts?'reconnecting':'connecting',attempts?'正在恢复原座位':'正在连接服务器');
      const attempt=++epoch;
      let token;
      try{token=await authenticate();}
      catch(error){
        if(disposed||!active||attempt!==epoch)return;
        setStatus('error',error.message);
        if(!leaving&&attempts>0)reconnectTimer=setTimeout(connect,15000);
        return;
      }
      if(disposed||!active||attempt!==epoch)return;
      const wsUrl=normalizeServer(config.serverUrl).replace(/^http/,'ws')+'/v1/ws';
      const protocol=wsUrl.startsWith('wss:')?'WSS':'WS';
      if(typeof root.WebSocket!=='function')return setStatus('error','缺少 WebSocket API');
      try {socket=new root.WebSocket(wsUrl);} catch{return setStatus('error',protocol+' 连接失败');}
      const current=socket;
      current.onopen=()=>{if(current===socket)current.send(JSON.stringify(hello(token)));};
      current.onmessage=event=>{
        if(current!==socket)return;
        let message;try{message=JSON.parse(event.data);}catch{return;}
        if(message.type==='ready')return;
        if(message.type==='sync'){
          const next=message.states?.[session.seatId];
          if(!next||next.revision<(states[session.seatId]?.revision||0))return;
          if(!leaving&&status!=='online'&&visible)watch(true);
          trackMatch(next);attempts=0;states=message.states;setStatus('online','实时同步');return;
        }
        if(message.type==='seat-ready'||message.type==='action-result'){
          const pending=requests.get(message.requestId);if(pending){requests.delete(message.requestId);clearTimeout(pending.timer);pending.resolve(message);}return;
        }
        if(message.type==='pong')return;
        if(message.type==='error'){
          const pending=requests.get(message.requestId);const error=Error(message.error?.message||'联机操作失败');
          error.code=message.error?.code;error.currentRevision=message.error?.currentRevision;
          if(pending){requests.delete(message.requestId);clearTimeout(pending.timer);pending.reject(error);}
          else{detail=error.message;notify();}
        }
      };
      current.onclose=event=>{
        if(current!==socket)return;socket=null;rejectRequests(Error('连接已断开'));
        if(leaving){leaveHandshake?.(false);return;}
        if(!active)return;
        if([4001,4401,4403,4404].includes(event.code)){active=false;setStatus('error',event.reason||'认证失败或座位已在别处恢复');return;}
        if(event.code===4408&&config.guest)config.guest.expiresAt=0;
        const delay=event.code===4429?30000:Math.min(15000,800*2**Math.min(attempts++,4))+Math.floor(Math.random()*400);
        setStatus('reconnecting',(event.code===4429?'连接频繁，':protocol+' 连接失败，')+Math.ceil(delay/1000)+' 秒后恢复原座位');
        recover();reconnectTimer=setTimeout(connect,delay);
      };
      current.onerror=()=>{if(current===socket&&status!=='online')setStatus(status,protocol+' 连接失败');};
    }
    function rejectRequests(error) {for(const pending of requests.values()){clearTimeout(pending.timer);pending.reject(error);}requests.clear();}
    function send(type,data={}) {
      if((leaving&&type!=='leave')||status!=='online'||!socket||socket.readyState!==1)return Promise.reject(Error('实时连接尚未就绪'));
      const requestId='r'+(++sequence);
      return new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>{requests.delete(requestId);reject(Error('操作未确认，正在重新同步'));socket?.close();},type==='leave'?5000:12000);
        requests.set(requestId,{resolve,reject,timer});
        socket.send(JSON.stringify({type,requestId,...data}));
      });
    }
    async function addSeat(meta) {
      if(!session)throw Error('请先创建或加入房间');
      const original=session;
      const result=await request('/v1/rooms/'+session.inviteCode+'/join',{method:'POST',seatToken:session.seatToken,body:{name:meta.name,kind:meta.kind,ownerSeatId:session.seatId}});
      if(session!==original)return;
      session.controlled=session.controlled||{};
      session.controlled[result.seatId]={seatToken:result.seatToken,kind:meta.kind,name:meta.name,key:meta.key||'',bio:meta.bio||'',avatar:meta.avatar||''};
      states[result.seatId]=result.state;await save();
      if(socket?.readyState===1)await send('attach-seat',{seatId:result.seatId,seatToken:result.seatToken});
      notify();return result;
    }
    async function leaveSeat(targetSeatId){
      await send('leave',{targetSeatId});
      if(!session)return;
      delete session.controlled[targetSeatId];delete states[targetSeatId];await save();notify();
    }
    function disconnect() {
      epoch++;active=false;clearTimeout(reconnectTimer);rejectRequests(Error('联机已暂停'));
      if(socket){const old=socket;socket=null;old.close(1000,'客户端暂停');}
    }
    function suspend(){
      if(leaving)return;
      disconnect();setStatus(session?'offline':'idle',session?'座位已保留':'');
    }
    function resume(){
      if(!session||leaving||active)return;
      active=true;connect();
    }
    // One bounded recovery, using the regular authenticated hello. Normal retries
    // and AI actions stay paused until the server acknowledges leave or we give up.
    async function leaveRoom(){
      if(!session||leaving)return;
      leaving=true;clearTimeout(reconnectTimer);notify();
      let confirmed=false;
      try{
        if(status==='online'&&socket?.readyState===1){
          try{await send('leave');confirmed=true;}
          catch(error){if(error.code)throw error;}
        }
        if(!confirmed&&!disposed){
          disconnect();active=true;
          const restored=await new Promise(resolve=>{
            const timer=setTimeout(()=>leaveHandshake?.(false),6000);
            leaveHandshake=ok=>{clearTimeout(timer);leaveHandshake=null;resolve(ok);};
            connect();
          });
          if(restored){
            try{await send('leave');confirmed=true;}
            catch(error){if(error.code)throw error;}
          }
        }
      }catch(error){
        leaving=false;notify();throw error;
      }
      disconnect();session=null;states={};attempts=0;
      await save();
      leaving=false;
      setStatus('idle',confirmed?'已退出房间':'未能确认服务器离席，已在本机退出。原座位将由服务器回收。');
    }
    function setMainAvatar(avatar){if(session){session.mainAvatar=String(avatar||'');save();}}
    return {
      get config(){return {...config};},get session(){return session;},get status(){return leaving?'leaving':status;},get loading(){return loading;},get detail(){return [detail,locked?'原凭证未解锁，未覆盖旧档':volatile?'加密存储不可用，凭证仅本次有效':''].filter(Boolean).join(' · ');},
      get connected(){return !leaving&&status==='online';},get primaryState(){return session?states[session.seatId]:null;},
      state(seatId){return states[seatId]||null;},
      controls(seatId){return Boolean(session&&(session.seatId===seatId||session.controlled?.[seatId]));},
      get publicLobby(){return publicLobby;},nickname,listRooms,match:()=>joinRoom('',true),
      rematch:()=>send('rematch',{matchId:states[session.seatId]?.id}),
      get maintenance(){return !!config.official&&maintenance;},get info(){return info;},get retryable(){return retryable;},
      retry(){
        if(!retryable||!visible||disposed)return;
        retryable=false;info='正在重试…';onInfo(info);
        if(session&&status==='error'&&!socket)connect();
        return watch(true);
      },watch,switchMode,configure,createRoom,joinRoom,addSeat,suspend,leaveRoom,setMainAvatar,
      prepare(ready){return send('prepare',{ready});},leaveSeat,save,
      start(){return send('start');},
      act(seatId,action,expectedRevision,speech){return send('action',{seatId,action,expectedRevision,speech});},
      destroy(){disposed=true;watch(false);for(const controller of pendingFetches)controller.abort();leaveHandshake?.(false);disconnect();},
    };
  }
  root.RouletteOnline={create,read,normalizeServer,escInvite,KEY};
})(window);

;
// Public events and private per-seat projections from the authoritative server.
(function(root) {
  'use strict';
  const {mind,observe,remember,speak,freshLine}=root.RouletteMinds;
  const {choices,strategy,prompt,decode,items}=root.RoulettePlayers;
  const limit=18,modelSeat=p=>p.kind==='char'||p.kind==='smart-npc';
  function onlineTable(client) {
    const minds=new Map(),local=new Set(),history=['联机星盘已连接'];
    let view,seats=[],last=null,lastEvent=-1,lastSpeech=0,calls=client.session.calls||0,queried='';
    const seed=id=>Array.from(id).reduce((n,c)=>(n*33+c.charCodeAt(0))>>>0,5381);
    function mindFor(id){if(!minds.has(id))minds.set(id,mind(id,seed(id)));return minds.get(id);}
    function describe(events) {
      const result=[];
      for(const {type,actorSeatId:who,data:d} of events){
        if(type==='shot')result.push(name(who)+' → '+name(d.targetSeatId)+' · '+(d.damage?'蚀印 −'+d.damage:'空印')+(!d.targetAlive?' · 出局':''));
        if(type==='item-used')result.push(name(who)+' 使用'+items[d.item][0]+(d.targetSeatId?' → '+name(d.targetSeatId):''));
        if(type==='turn-skipped')result.push(name(who)+' 跳过');
        if(type==='shells-loaded')result.push('星盘刷新');
      }return result.join(' · ');
    }
    function log(text){if(!text)return;history.push(text);if(history.length>80)history.shift();}
    function sync() {
      const raw=client.primaryState;if(!raw)return false;
      seats=raw.players.map(p=>{
        const localSeat=client.session.controlled?.[p.id];
        if(localSeat)return {...p,key:localSeat.key,bio:localSeat.bio,avatar:localSeat.avatar};
        return p.id===client.session.seatId?{...p,avatar:client.session.mainAvatar}:p;
      });
      view={...raw,events:undefined};
      if(raw.phase==='lobby')return true;
      const events=raw.events.filter(e=>e.id>lastEvent&&['shot','item-used','turn-skipped','shells-loaded'].includes(e.type));
      lastEvent=raw.events.at(-1)?.id||lastEvent;
      const speeches=(raw.roomSpeech||[]).filter(s=>s.id>lastSpeech);
      if(speeches.length)lastSpeech=speeches.at(-1).id;
      for(const speech of speeches){log(name(speech.from)+(speech.to?' 对 '+name(speech.to):'')+'「'+speech.line+'」');}

      for(const p of raw.players)if((events.length||speeches.length)&&client.controls(p.id)&&p.alive&&p.kind!=='human')observe(mindFor(p.id),events,speeches.at(-1));
      for(const event of events)log(describe([event]));
      let index=events.length-1;
      while(index>=0&&!['shot','item-used'].includes(events[index].type))index--;
      if(index>=0){
        const recent=events.slice(index);
        const outcome=recent[0].data,actor=recent[0].actorSeatId;
        const speech=speeches.find(s=>s.revision===raw.revision)||null;
        last={from:actor,to:outcome.targetSeatId,item:outcome.item,damage:outcome.damage,
          text:describe(recent),speech,repeat:recent[0].type==='shot'&&outcome.targetSeatId===actor&&!outcome.damage};
      }
      return true;
    }
    const current=()=>seats.find(p=>p.id===view?.currentSeatId)||null;
    const name=id=>seats.find(p=>p.id===id)?.name||view?.players.find(p=>p.id===id)?.name||'';
    function plan() {
      const actor=current();if(!actor||actor.kind==='human'||!client.controls(actor.id))return null;
      const state=client.state(actor.id),self=mindFor(actor.id);if(!state)return null;
      const opts=choices(state),revision=state.revision,key=state.you.currentShell?'inspection':'open';
      if(modelSeat(actor)&&(local.has(actor.id)===false)&&calls<limit&&(!queried||(key==='inspection'&&queried==='open'))){
        client.session.calls=++calls;client.save();queried=key;if(calls===limit)log('本机模型请求已达上限，此后使用本地策略');
        return {actor,revision,turn:prompt(state,opts,self),resolve:raw=>decode(raw,opts)};
      }
      const action=strategy(state,self),speech=actor.kind==='npc'?speak(self,state,action):null;
      return {actor,revision,action,...speech};
    }
    return {
      get view(){return view;},get last(){return last;},
      get calls(){return calls;},get limit(){return limit;},get local(){return local;},
      get seats(){return seats;},history,current,name,sync,plan,
      watching(){return false;},waitingRemote(){return current()&&!client.controls(current().id);},
      canControl(id){return client.controls(id);},isMain(id){return id===client.session.seatId;},
      async commit(action,revision,reply={}){
        const actor=current();if(!actor||!client.controls(actor.id))return false;
        const state=client.state(actor.id);if(!action||state?.revision!==revision||state.phase!=='playing')return false;
        const to=state.players.find(p=>p.alive&&p.id!==actor.id&&p.id===reply.to)?.id;
        // A dropped acknowledgement must never trigger a second automated move.
        if(actor.kind!=='human'){
          client.session.pendingAI=revision;
          await client.save();
          if(!client.connected||client.state(actor.id)?.revision!==revision)throw Error('等待重新同步');
        }
        const line=actor.kind==='human'?reply.line:freshLine(mindFor(actor.id),reply.line,(state.roomSpeech||[]).slice(-6).map(s=>s.line));
        await client.act(actor.id,action,revision,!state.you.currentShell&&line?{line,to,intent:reply.intent}:null);
        if(actor.kind!=='human'){delete client.session.pendingAI;client.save();}
        if(actor.kind!=='human'&&!state.you.currentShell)remember(mindFor(actor.id),{...reply,line});
        if(action.type==='shoot'||view.currentSeatId!==actor.id)queried='';return true;
      },
      takeover(reason){local.add(current().id);log(reason);},retry(){queried='';},
    };
  }
  root.RouletteOnlineTable={onlineTable};
})(window);

;
(function(root){
  'use strict';
  const colors=['#83ece5','#ff8b91','#cba5fb','#ffc578','#99e6a8','#91b6ff'];
  const names=['你','夜鸦','紫藤','烬羽','青荧','雾蓝'];
  const short={human:'真人',npc:'本地',char:'Char','smart-npc':'模型'};
  const roles={human:'真人',npc:'本地 NPC',char:'酒馆 Char','smart-npc':'模型 NPC'};
  const esc=value=>String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const clean=(value,len=16)=>String(value||'').replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,len);
  const button=(id,text,cls='',disabled=false)=>
    `<button type="button" data-dr="${id}" class="${cls}" ${disabled?'disabled':''}>${text}</button>`;
  // Small illustrated masks remain visible under loading or unavailable thumbnails.
  const masks=[
    'M5 13Q2 2 16 10Q30 2 27 13L23 24L16 29L9 24Z',
    'M3 4L14 10L24 5L28 17L16 30L4 18L9 13Z',
    'M8 12Q1 -1 11 3L16 12L21 3Q31 -1 24 12Q32 26 16 28Q0 26 8 12Z',
    'M3 5L14 11L16 6L19 11L29 5L24 16L28 21L16 29L4 21L8 16Z',
    'M8 13L3 3L10 7L9 2L14 11H19L24 2L23 8L29 4L24 14L22 23L16 28L10 23Z',
    'M3 10L11 11L16 3L21 11L29 10L25 24L16 28L7 24Z',
  ];
  function portrait(p) {
    const i=/^s\d+$/.test(p.id)?Number(p.id.slice(1)):Array.from(p.id).reduce((n,c)=>(n+c.charCodeAt(0))>>>0,0)%colors.length,color=colors[i];
    return `<span class="dr-face" style="--ink:${color}"><svg viewBox="0 0 32 32" aria-hidden="true">
      <path d="${masks[i]}" fill="currentColor"/><path d="M6 14Q16 8 26 14L21 22L16 27L11 22Z" fill="#172638"/>
      <path d="M8 14Q13 14 14 19Q10 19 8 14M24 14Q19 14 18 19Q22 19 24 14M16 18L18 21L16 25L14 21Z" fill="#fff2c4"/>
      <path d="M16 9L18 13L16 16L14 13Z" fill="currentColor"/></svg>
      ${p.avatar?`<img alt="" src="${esc(p.avatar)}" referrerpolicy="no-referrer">`:''}</span>`;
  }
  function roster(bridge) {
    const cards=bridge?.cards||[];
    const slots=names.map((name,i)=>({id:'s'+i,name,kind:i?'npc':'human',avatar:i?'':bridge?.avatar}));
    let count=2;
    const seats=()=>slots.slice(0,count);
    function set(i,kind,card,custom,bio) {
      const base=kind==='human'?'玩家'+(i+1):names[i];
      const raw=clean(card?.name||custom)||base;
      const name=slots.some((s,j)=>j!==i && s.name===raw)?raw+'·'+(i+1):raw;
      slots[i]={id:'s'+i,name,kind,key:card?.key,avatar:card?.avatar,bio:clean(bio,160)};
    }
    function editor(i) {
      const p=slots[i];
      return `<label>席位身份<select class="dr-kind">${Object.entries(roles).map(([k,v])=>
        `<option value="${k}" ${k===p.kind?'selected':''} ${!bridge&&['smart-npc','char'].includes(k)||k==='char'&&!cards.length?'disabled':''}>${v}</option>`).join('')}</select></label>
        <label data-field="card">选择角色卡<select class="dr-card">${cards.map((c,j)=>
          `<option value="${j}" ${c.key===p.key?'selected':''} ${seats().some(s=>s!==p && s.key===c.key)?'disabled':''}>${esc(c.name)}${c.member?' · 当前聊天':''}</option>`).join('')}</select></label>
        <label data-field="name">桌上称呼<input class="dr-name" maxlength="16" value="${esc(p.name)}"></label>
        <label data-field="bio">这位 NPC 的性格与心愿（可选）<textarea maxlength="160" placeholder="比如，想和紫藤结盟，又担心她反悔。">${esc(p.bio||'')}</textarea></label>
        <p class="dr-note"></p>${button('save'+i,'确认席位','primary')}`;
    }
    function adjust(sheet,change=false) {
      const kind=sheet.querySelector('select').value;
      const name=sheet.querySelector('.dr-name');
      const index=Number(sheet.querySelector('[data-dr^=save]').dataset.dr.slice(-1));
      if(change) name.value=kind==='human'?'玩家'+(index+1):names[index];
      for(const field of sheet.querySelectorAll('[data-field]'))
        field.hidden=field.dataset.field==='card'?kind!=='char':field.dataset.field==='bio'?kind!=='smart-npc':kind==='char';
      sheet.querySelector('.dr-note').textContent={
        human:'同机轮流操作，换手时遮屏。',
        npc:'每局生成独立倾向。根据经历调整选择，无模型请求。',
        char:'使用所选角色卡。只有当前聊天成员可带入相应的近期正文。每张卡仅限一席。',
        'smart-npc':'用小手机文字模型决策，不读取角色卡或剧情。留空时根据个人倾向与局势行动。',
      }[kind];
      const card=sheet.querySelector('.dr-card');
      if (card.selectedIndex<0 || card.selectedOptions[0].disabled) card.selectedIndex=Array.from(card.options).findIndex(o=>!o.disabled);
      sheet.querySelector('[data-dr^=save]').disabled=kind==='char' && card.selectedIndex<0;
    }
    function configure(id,sheet) {
      const i=Number(id.slice(-1));
      if (id==='solo') for(let j=1;j<6;j++) set(j,'npc');
      else if (id==='char') {
        const card=cards.find(c=>!seats().slice(2).some(s=>s.key===c.key));
        if(card) set(1,'char',card);
      } else if (id.startsWith('count')) {
        if (i<count) for(let j=i;j<count;j++) set(j,'npc');
        count=i;
      } else if (id.startsWith('save')) {
        const kind=sheet.querySelector('.dr-kind').value;
        const card=kind==='char'?cards[sheet.querySelector('.dr-card').value]:null;
        set(i,kind,card,sheet.querySelector('.dr-name').value,kind==='smart-npc'?sheet.querySelector('textarea').value:'');
      }
    }
    function menu() {
      const model=seats().some(root.RouletteTable.modelSeat);
      const quick=cards.some(c=>!seats().slice(2).some(s=>s.key===c.key));
      return `<div class="dr-row dr-count"><strong>入席</strong>${[2,3,4,5,6].map(n=>button('count'+n,n,n===count?'active':'')).join('')}</div>
        <div class="dr-lineup">${seats().map((p,i)=>button('edit'+i,portrait(p)+'<span>'+esc(p.name)+'</span><small>'+(i?short[p.kind]+' ›':'主位')+'</small>','',!i)).join('')}</div>
        <div class="dr-info">${model?'将请求文字模型，最多 '+root.RouletteTable.limit+' 次。Char 会使用角色卡与可见剧情。':'点头像安排同机真人、Char 或 NPC。当前全程本地。'}</div>
        <div class="dr-row dr-go">${model?button('solo','全本地'):button('char','邀请 Char','',!quick)}${button('start','开启星盘　✧','primary')}</div>`;
    }
    return {seats,menu,editor,adjust,configure};
  }
  root.RouletteSeats={roster,portrait,button,colors,esc,roles};
})(window);

;
// Keep the original dial active until the optional 3D table is ready.
(function (root) {
  'use strict';
  const tau = Math.PI * 2;
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const azimuth = (i,n) => n === 2 ? (i-.5)*Math.PI : i*tau/n;
  // 月蚀牌面：漆底上刻骨白细线，十二罗马数字、放射扇区与中心月蚀。
  function dial(canvas,size) {
    canvas.width = canvas.height = size;
    const c = canvas.getContext('2d');
    c.scale(size/768,size/768);
    c.translate(384, 384);
    c.beginPath(); c.arc(0, 0, 384, 0, tau); c.clip();
    const grd = c.createRadialGradient(0, 0, 24, 0, 0, 384);
    grd.addColorStop(0, '#51202b'); grd.addColorStop(.42, '#2c1019');
    grd.addColorStop(.8, '#190b11'); grd.addColorStop(1, '#0c0609');
    c.fillStyle = grd; c.fillRect(-384, -384, 768, 768);
    for (let i = 0; i < 24; i++) {
      if (i % 2) continue;
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 349, i * tau / 24, (i + 1) * tau / 24);
      c.closePath(); c.fillStyle = '#e8d3ac0f'; c.fill();
    }
    c.strokeStyle = '#e4cda4';
    for (const [r, w] of [[74, 1.4], [86, 1.4], [140, 1], [172, 1.6], [214, 1.4], [286, 2.6], [300, 1.2], [352, 1], [372, 1.6]]) {
      c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, tau); c.stroke();
    }
    for (let i = 0; i < 144; i++) {
      c.rotate(tau / 144);
      c.lineWidth = 1; c.beginPath(); c.moveTo(0, 354); c.lineTo(0, i % 6 ? 363 : 371); c.stroke();
    }
    c.lineWidth = 1; c.strokeStyle = '#c9a77a44';
    for (let i = 0; i < 24; i++) { c.rotate(tau / 24); c.beginPath(); c.moveTo(0, 176); c.lineTo(0, 284); c.stroke(); }
    c.fillStyle = '#e9d3a9'; c.font = '26px Georgia,serif'; c.textAlign = 'center';
    ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'].forEach((n, i) => {
      c.save(); c.rotate(i * tau / 12); c.translate(0, -330); c.rotate(Math.PI); c.fillText(n, 0, 0); c.restore();
    });
    for (let i = 0; i < 12; i++) {
      c.save(); c.rotate(i * tau / 12 + tau / 24); c.translate(0, -196);
      c.fillStyle = '#f4d9a4'; c.beginPath();
      c.moveTo(0, -5); c.lineTo(1.6, -1.6); c.lineTo(5, 0); c.lineTo(1.6, 1.6); c.lineTo(0, 5);
      c.lineTo(-1.6, 1.6); c.lineTo(-5, 0); c.lineTo(-1.6, -1.6); c.closePath(); c.fill();
      c.restore();
    }
    c.beginPath(); c.arc(0, 0, 62, 0, tau); c.fillStyle = '#0c0609'; c.fill();
    c.lineWidth = 2; c.strokeStyle = '#e9c98f'; c.beginPath(); c.arc(0, 0, 66, 0, tau); c.stroke();
    c.strokeStyle = '#e9c98f55'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, 58, 0, tau); c.stroke();
    return canvas;
  }

  function fallback(canvas, face) {
    const c = canvas.getContext('2d');
    let points = [];
    return {
      resize(w,h) {
        if (canvas.width!==w) canvas.width=w;
        if (canvas.height!==h) canvas.height=h;
      },
      hit(x,y) { return points.findIndex(([u,v]) => Math.hypot(u-x*canvas.width,v-y*canvas.height)<canvas.height*.11); },
      draw({angle,tilt,zoom,seats,pulse}) {
        const w=canvas.width,h=canvas.height,r=Math.min(w*.43,h*.53)*zoom,sy=Math.sin(tilt);
        c.clearRect(0,0,w,h); c.save(); c.translate(w/2,h*.59);
        c.save(); c.scale(1,sy); c.rotate(angle); c.drawImage(face,-r,-r,2*r,2*r); c.restore();
        c.save(); c.translate(0,-r*.28); c.rotate(.25);
        c.strokeStyle='#f3cf98'; c.beginPath(); c.arc(0,0,r*.42,0,tau); c.stroke();
        c.fillStyle='#e7c48a'; c.beginPath(); c.arc(0,0,r*.35,1.18,tau-1.18);
        c.arc(.133*r,0,r*.324,-Math.PI/2,Math.PI/2,true); c.fill();
        const shine=c.createRadialGradient(0,-r*.09,1,r*.08,0,r*.19);
        shine.addColorStop(0,'#fff6e6'); shine.addColorStop(.32,'#f0b46a'); shine.addColorStop(.86,'#5a2438'); shine.addColorStop(1,'#ffdca6');
        c.fillStyle=shine; c.beginPath(); c.arc(.08*r,0,r*(.17+pulse*.03),0,tau); c.fill(); c.restore();
        points=seats.map((p,i)=>{
          const a=azimuth(i,seats.length)-angle,x=Math.sin(a)*r*.72,y=Math.cos(a)*r*.72*sy;
          c.beginPath(); c.arc(x,y,r*.075,0,tau); c.fillStyle=p.color; c.fill();
          c.lineWidth=p.selected||p.turn?3:1; c.strokeStyle=p.turn?'#ffe4b0':'#f6d79b'; c.stroke();
          c.beginPath(); c.arc(x-r*.025,y-r*.026,r*.023,0,tau); c.fillStyle='#fff9'; c.fill();
          return [x+w/2,y+h*.59];
        });
        c.restore();
      },
      destroy() {},
    };
  }

  root.rouletteScene = function (stage, select) {
    const mobile = root.matchMedia('(any-pointer: coarse)').matches;
    const face = dial(document.createElement('canvas'),mobile?512:768);
    const flat = stage.querySelector('canvas');
    flat.dataset.renderer = 'canvas';
    const backup = fallback(flat,face);
    let engine=backup, canvas=flat;
    const state = {angle:0,tilt:.53,zoom:1,seats:[],pulse:0};
    const reduced = root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fingers = new Map();
    let frame=0,last=0,until=0,dead=false,width=0,height=0;
    let distance=0,drag=false, generation=0, failed=false, mounted=false;
    const seatFields=['alive','color','selected','turn','hit'];
    const span = () => {
      const [a,b] = fingers.values(); return Math.hypot(a.x-b.x,a.y-b.y);
    };
    function queue() {
      if (!dead && !document.hidden && !frame && width && height) frame=requestAnimationFrame(tick);
    }
    function tick(now) {
      frame=0;
      if (dead || document.hidden || !width || !height) return;
      if (last && now-last < 1000/(engine.fps || (mobile?30:60))-1) return queue();
      last=now;
      state.pulse=clamp((until-now)/820,0,1);
      try { engine.draw(state,now); }
      catch (error) { if (engine===backup) throw error; restore(); return; }
      if (state.pulse) queue();
    }
    function update(patch) {
      if (dead) return;
      const seats=patch.seats;
      let changed=seats && (seats.length!==state.seats.length ||
        seats.some((seat,i)=>seatFields.some(key=>seat[key]!==state.seats[i][key])));
      for (const key of ['angle','tilt','zoom','hot','icon']) {
        if (key in patch && state[key]!==patch[key]) changed=true;
      }
      if (patch.pulse && !reduced && !document.hidden) { until=performance.now()+820; changed=true; }
      else if ('pulse' in patch && (until || state.pulse)) { until=0; changed=true; }
      Object.assign(state,patch);
      if (changed) queue();
    }
    function resize() {
      if (dead || document.hidden) return;
      const w=stage.clientWidth, h=stage.clientHeight;
      if (!w || !h) { width=height=0; return; }
      const scale=engine===backup?Math.min(root.devicePixelRatio||1,mobile?1.35:1.65,800/w):1;
      const x=Math.round(w*scale), y=Math.round(h*scale);
      if (width===x && height===y) return;
      width=x; height=y;
      engine.resize(width,height);
      queue();
    }
    function swap(next,view) {
      fingers.clear();
      canvas.replaceWith(next);
      canvas=next; engine=view;
      width=height=0;
      resize();
    }
    function release() {
      generation++;
      if (engine===backup) return;
      engine.destroy();
      swap(flat,backup);
    }
    function restore() {
      if (dead) return;
      failed=true;
      Object.assign(state,{angle:0,tilt:.53,zoom:1});
      release();
      queue();
    }
    // Only retire the view. The match, socket and latest seat state stay live.
    async function mount() {
      if (!root.loadVisual || dead || failed || document.hidden || engine!==backup) return;
      const id=++generation;
      try {
        const {roulette}=await root.loadVisual('roulette');
        if (dead || document.hidden || id!==generation) return;
        const next=flat.cloneNode(false);
        const view=roulette(next,azimuth,()=>{ if (id===generation) restore(); });
        next.dataset.renderer='three';
        if (!mounted) Object.assign(state,{angle:-.26,tilt:.34,zoom:1});
        mounted=true;
        swap(next,view);
      } catch { if (id===generation) restore(); }
    }
    const observer = typeof ResizeObserver==='function' ? new ResizeObserver(resize) : null;
    if (observer) observer.observe(stage);
    else root.addEventListener('resize',resize);
    function down(e) {
      if (e.target!==canvas || e.button!==0) return;
      try { canvas.setPointerCapture(e.pointerId); } catch {}
      fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      drag=fingers.size>1;
      if (drag) distance=span();
    }
    function zoom(k) { update({zoom:clamp(state.zoom*k,.72,1.65)}); }
    function move(e) {
      const p=fingers.get(e.pointerId); if (!p) return;
      const dx=e.clientX-p.x,dy=e.clientY-p.y;
      if (!drag && Math.hypot(dx,dy)<4) return;
      drag=true; p.x=e.clientX; p.y=e.clientY;
      if (fingers.size>1) { const d=span(); if(distance) zoom(d/distance); distance=d; }
      else update({angle:state.angle-dx*.014,tilt:clamp(state.tilt+dy*.009,.14,1.36)});
    }
    function up(e) {
      if (!fingers.delete(e.pointerId) || drag || e.type!=='pointerup') return;
      const b=canvas.getBoundingClientRect();
      const index=engine.hit((e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height);
      if (index>=0) select(index);
    }
    function wheel(e) {if(e.target===canvas){e.preventDefault(); zoom(Math.exp(-e.deltaY*.002));}}
    const input={pointerdown:down,pointermove:move,pointerup:up,lostpointercapture:up,pointercancel:up,wheel};
    for (const [name,fn] of Object.entries(input)) stage.addEventListener(name,fn,{passive:false});
    function visibility() {
      fingers.clear();
      if (document.hidden) {
        cancelAnimationFrame(frame);
        frame=last=until=state.pulse=0;
        release();
      } else { resize(); queue(); mount(); }
    }
    document.addEventListener('visibilitychange',visibility);
    resize(); mount();
    return {
      update, overhead:()=>update({angle:0,tilt:1.14,zoom:1.05}), reset:()=>update(engine===backup?{angle:0,tilt:.53,zoom:1}:{angle:-.26,tilt:.34,zoom:1}),
      destroy() {
        dead=true; observer?.disconnect(); cancelAnimationFrame(frame);
        if (!observer) root.removeEventListener('resize',resize);
        for (const [name,fn] of Object.entries(input)) stage.removeEventListener(name,fn);
        fingers.clear();
        document.removeEventListener('visibilitychange',visibility);
        engine.destroy();
        canvas.remove();
      },
    };
  };
})(window);

;
(function (root) {
  'use strict';
  const {items,choices}=root.RoulettePlayers;
  const {roster,portrait,button,colors,esc,roles}=root.RouletteSeats;
  const {table,modelSeat}=root.RouletteTable;
  const num=n=>Math.max(0,Math.trunc(Number(n)||0));
  const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${items[k][2]}"/></svg>`;

  function create({container,getRecord,onSaveRecord}) {
    container.classList.add('dr-host');
    container.innerHTML=`<section class="dr">
      <header></header>
      <div class="dr-stage"><canvas aria-label="牌桌，拖动旋转，双指或滚轮缩放"></canvas>
        <div class="dr-stamp"></div>${button('overhead','俯视','dr-overhead')}${button('reset','⟲ 复位','dr-reset')}
      </div>
      <div class="dr-panel"></div>
      <div class="dr-sheet" hidden></div>
    </section>`;
    const el=container.querySelector('.dr'), find=s=>el.querySelector(s);
    const panel=find('.dr-panel'), sheet=find('.dr-sheet'), stamp=find('.dr-stamp');
    let shownEvent=null;
    const scene=root.rouletteScene(find('.dr-stage'),select);
    let bridge=root.rouletteChar?.(), setup=roster(bridge), game, target, serial=0;
    let timer,timeout,request,deferred,remark,dead=false,overlay='',item='',notice='';
    let mode='local',onlineGame=false,submitting=false,recorded='';
    let hallTimer,hallPage=1,hallEpoch=0;
    const online=root.RouletteOnline.create({storage:localStorage,onChange:onlineChanged,onInfo:text=>{
      const label=find('.dr-service-info');if(label)label.textContent=text;
      const retry=find('.dr-retry');if(retry)retry.hidden=!online.retryable;
      const tools=find('.dr-public-tools');if(tools)tools.hidden=!online.publicLobby;
      if((online.maintenance||!online.publicLobby)&&['hall','no-match'].includes(overlay))close();
      for(const button of panel.querySelectorAll('[data-dr="online-create"],[data-dr="online-join"],.dr-public-tools button'))
        button.disabled=online.maintenance;
    }});
    const human=()=>game?.current()?.kind==='human' && game.canControl(game.current().id) && !submitting && (!onlineGame||online.connected);
    const pendingAI=()=>onlineGame&&game?.view?.revision===online.session?.pendingAI&&game?.current()?.kind!=='human';
    const paused=()=>onlineGame&&(!online.connected||pendingAI()) || dead || document.hidden || !!overlay;
    const player=id=>game.seats.find(s=>s.id===id);
    el.addEventListener('error',e=>{if(e.target.tagName==='IMG') e.target.remove();},true);

    function menu() {
      const rec=getRecord();
      el.classList.add('dr-home');
      find('header').innerHTML=`<span>☾　${num(rec.wins)} 胜 · ${num(rec.games)} 局</span>${button('help','玩法')}`;
      stamp.innerHTML='<b>恶魔轮盘</b><small>✧　E C L I P S E　✧</small>';
      panel.innerHTML=modeTabs()+(mode==='local'?setup.menu():onlineMenu());
      const preview=mode==='local'?setup.seats():online.primaryState?.players||[];
      shownEvent=null;
      scene.update({seats:preview.map((_,i)=>({color:colors[i]})),hot:false,pulse:0});
    }
    function modeTabs() {
      return `<div class="dr-row dr-modes">${button('mode-local','本地对局',mode==='local'?'active':'')}${button('mode-online','在线联机',mode==='online'?'active':'')}</div>`;
    }
    function serverModes(){
      const official=online.config.official;
      return `<div class="dr-row dr-modes">${button('server-official','官方公共服',official?'active':'')}${button('server-custom','自建服务器',official?'':'active')}</div>
        <div class="dr-service-info" role="status">${esc(online.info||(official?'正在查询官方服务…':'填写自己的服务器地址和访问口令'))}</div>
        <div class="dr-retry" ${online.retryable?'':'hidden'}>${button('server-retry','重新检测')}</div>`;
    }
    function onlineForm() {
      const config=online.config,locked=!!online.session;
      if(config.official)return locked?'':`<div class="dr-online-config"><label>桌上称呼<input class="dr-player-name" maxlength="32" value="${esc(online.nickname())}"></label>
        <small>查看大厅、建房或加入时获取访客身份。称呼、行动和公开对白会存入房档。</small></div>`;
      return `<details class="dr-online-config" ${locked?'':'open'}><summary>服务器与玩家身份</summary>
        <label>服务器地址<input class="dr-server" type="url" placeholder="https://roulette.example.com" value="${esc(config.serverUrl)}" ${locked?'disabled':''}></label>
        <label>服务器访问口令<input class="dr-access" type="password" autocomplete="off" value="${esc(config.accessToken)}"></label>
        <label>桌上称呼<input class="dr-player-name" maxlength="32" value="${esc(config.playerName)}"></label>
        ${button('online-save','保存连接设置')}</details>`;
    }
    function onlineMenu() {
      const session=online.session,state=online.primaryState;
      if(online.loading)return '<div class="dr-online-status">正在恢复本机凭证</div>';
      if(['creating','joining'].includes(online.status))return '<div class="dr-online-status">'+esc(online.detail)+'</div>';
      if(!session)return `${serverModes()}${onlineForm()}<div class="dr-online-status ${esc(online.status)}">${esc(online.detail||'2–6 台设备可直接真人联机，Char / NPC 均为可选，不强制请求模型。')}</div>
        ${online.config.official?`<div class="dr-public-tools" ${online.publicLobby?'':'hidden'}>
          <div class="dr-row">${button('hall','公共大厅','',online.maintenance)}${button('quick','快速匹配','',online.maintenance)}</div>
          <label>创建房间<select class="dr-visibility"><option value="private">仅邀请码</option><option value="public">公开房间</option></select></label></div>`:''}
        <label class="dr-invite-label">邀请码<input class="dr-invite" maxlength="6" autocapitalize="characters" placeholder="ABC123"></label>
        <div class="dr-row">${button('online-create','创建房间','primary',online.maintenance)}${button('online-join','输入邀请码加入','',online.maintenance)}</div>`;
      const status=`<div class="dr-online-status ${esc(online.status)}"><b>${esc(session.inviteCode)}</b><span>${esc(online.detail||online.status)}</span></div>`;
      const management='<div class="dr-row">'+button('quit-room','退出房间')+'</div>';
      if(!state)return serverModes()+onlineForm()+status+management;
      const lobby=state.phase==='lobby',host=state.hostSeatId===session.seatId;
      const roster=state.players.map((p,i)=>{
        const tag=p.id===state.hostSeatId?'房主':p.ready?'已准备':'待准备';
        const remove=lobby&&session.controlled[p.id]?button('remove-'+i,'移除','',!online.connected):'';
        return `<div class="dr-online-seat">${portrait({...p,...session.controlled[p.id]})}<span>${esc(p.name)}<small>${i+1} 席 · ${roles[p.kind]} · ${p.connected?'在线':'离线'} · ${tag}</small></span>${remove}</div>`;
      }).join('');
      const controls=lobby?`<div class="dr-row">${button('online-add','添加 Char / NPC','',!online.connected||state.players.length>=state.maxSeats)}${host?
        button('online-start','开始对局','primary',state.players.length<2||!online.connected||state.players.some(p=>!p.connected||!p.ready)):
        button('online-ready',state.players.find(p=>p.id===session.seatId)?.ready?'取消准备':'准备','primary',!online.connected)}</div>`:
        button('online-return','返回对局','primary',!online.connected);
      const invite=lobby?`<div class="dr-row">${button('copy-code','复制邀请码')}${button('share-code','分享')}</div>`:'';
      return serverModes()+onlineForm()+status+(lobby&&online.config.official?'<small>'+(state.public?'公开房间 · 大厅可见':'仅邀请码')+'</small>':'')+invite+`<div class="dr-online-roster">${roster}</div>${controls}${management}`;
    }
    async function shareCode(share){
      const code=online.session.inviteCode;
      if(share&&root.navigator.share)return root.navigator.share({text:'Selene 恶魔轮盘 · 邀请码 '+code});
      await root.navigator.clipboard.writeText(code);
      const label=find('.dr-online-status span');if(label)label.textContent='邀请码已复制';
    }
    function saveOnline() {
      if(online.config.official){online.configure({playerName:find('.dr-player-name').value});return;}
      const old=online.config.serverUrl;
      const next=root.RouletteOnline.normalizeServer(find('.dr-server').value);
      if(online.session&&old!==next)throw Error('更换服务器前请先移除本机房间凭证');
      online.configure({serverUrl:find('.dr-server').value,accessToken:find('.dr-access').value,playerName:find('.dr-player-name').value});
      online.setMainAvatar(bridge?.avatar||'');
    }
    async function onlineCreate(isPublic=find('.dr-visibility')?.value==='public'){
      saveOnline();close();await online.createRoom(isPublic);
    }
    async function onlineJoin(invite=find('.dr-invite').value){
      saveOnline();close();await online.joinRoom(invite);
    }
    async function quickMatch(){
      saveOnline();close();
      try{await online.match();}
      catch(error){
        if(dead||mode!=='online'||!online.config.official)return;
        if(error.code!=='NO_MATCH')throw error;
        overlay='no-match';el.scrollTop=0;sheet.hidden=false;
        sheet.innerHTML='<article><h3>暂时没有可加入的房间</h3><p>创建后，其他访客可以看到你的昵称并加入。</p>'+
          button('create-public','创建公开房间','primary')+button('close','取消')+'</article>';
      }
    }
    function stopHall(){clearTimeout(hallTimer);hallEpoch++;}
    async function refreshHall(page){
      stopHall();
      if(dead||document.hidden||overlay!=='hall'||online.maintenance)return;
      const epoch=hallEpoch,list=find('.dr-hall-list'),refresh=find('[data-dr="hall-refresh"]');
      refresh.disabled=true;
      try{
        const result=await online.listRooms(page);
        if(epoch!==hallEpoch)return;
        hallPage=result.page;
        const rows=result.rooms.map(r=>`<section><span>${esc(r.hostName)}<small>${r.count} / ${r.maxSeats} 席 · 等待中</small></span>
          ${button('join-'+esc(r.inviteCode),'加入')}</section>`).join('');
        const html=rows||'<p>暂时没有可加入的房间</p>';
        if(list.innerHTML!==html)list.innerHTML=html;
        find('.dr-hall-pages').innerHTML=hallPage>1||result.hasMore?
          button('hall-prev','上一页','',hallPage===1)+'第 '+hallPage+' 页'+button('hall-next','下一页','',!result.hasMore):'';
      }catch(error){if(epoch===hallEpoch)list.textContent=error.message;}
      finally{
        if(epoch===hallEpoch){
          refresh.disabled=false;
          hallTimer=setTimeout(()=>refreshHall(hallPage),30000);
        }
      }
    }
    function openHall(){
      saveOnline();overlay='hall';el.scrollTop=0;sheet.hidden=false;
      sheet.innerHTML='<article><h3>公共大厅</h3><div class="dr-hall-list">正在查找房间…</div>'+
        '<nav class="dr-hall-pages"></nav><nav>'+button('hall-refresh','刷新')+button('quick','快速匹配','primary')+button('close','返回')+'</nav></article>';
      refreshHall(1);
    }
    function beginOnline() {
      if(!online.primaryState||online.primaryState.phase==='lobby')return;
      el.classList.remove('dr-home');onlineGame=true;game=root.RouletteOnlineTable.onlineTable(online);
      remark=null;item='';notice='';recorded='';game.sync();target=game.view.players.find(p=>p.id!==game.view.you.seatId)?.id;
      render();schedule();
    }
    function onlineChanged() {
      if(dead||mode!=='online')return;
      if(online.status==='leaving'){
        stop();close();el.scrollTop=0;
        panel.innerHTML='<div class="dr-online-status">正在退出房间…</div>';return;
      }
      if(onlineGame&&game){
        if(!online.session){stop();close();onlineGame=false;game=null;menu();return;}
        if(online.primaryState&&game.view.id!==online.primaryState.id){
          stop();close();beginOnline();return;
        }
        if(!online.connected)stop();
        const before=game.view.revision;
        game.sync();
        if(game.view.revision!==before){
          item='';remark=null;notice='';
          if(!game.view.players.some(p=>p.id===target&&p.alive&&p.id!==online.session.seatId))
            target=game.view.players.find(p=>p.alive&&p.id!==online.session.seatId)?.id;
        }
        render();schedule();
      }
      else if(online.connected&&online.primaryState?.phase!=='lobby'&&online.primaryState){close();beginOnline();}
      else menu();
    }
    function start() {
      if (setup.seats().some(modelSeat) && !bridge?.valid()) {
        leave(); return show('stale');
      }
      el.classList.remove('dr-home');
      game=table(setup.seats(),'local-'+(++serial));
      onlineGame=false;recorded='';remark=null; item=''; notice=''; target='s1';
      render();
    }
    function select(i) {
      if (!human() || paused() || !game.view.players[i]?.alive || game.view.players[i].id===game.current().id) return;
      target=game.view.players[i].id; render();
    }
    function seat(p,i) {
      const active=game.view.currentSeatId===p.id;
      const selected=human() && target===p.id;
      const role=game.local.has(p.id)?'本地接管':roles[p.kind];
      const flag=active?'行动':selected?'目标':p.skipTurns?'锁定':'';
      const status=p.alive?'♥'.repeat(p.health)+'♡'.repeat(p.maxHealth-p.health)+(p.skipTurns?' ⊘':''):'出局';
      return button('seat'+i,`${portrait(game.seats[i])}<span><i class="dr-num">${i+1}</i>${esc(p.name)}</span><b>${status}</b>
        <small>${p.left?'已退出':onlineGame&&!p.connected?'离线 · '+roles[p.kind]:flag||role}</small>`,'dr-seat'+(selected?' active':'')+(active?' turn':''),!p.alive);
    }
    function feedback() {
      const last=game.last;
      if (!last) return '<div class="dr-feed">选择目标，再揭印或使用道具。</div>';
      const talk=last.speech;
      return `<div class="dr-feed" aria-live="polite">
        ${portrait(player(last.from))}<div><span>${esc(last.text)}${last.repeat?' · 继续':''}</span>
        ${talk?'<q>'+esc(game.name(last.from)+(talk.to?' 对 '+game.name(talk.to):'')+'「'+talk.line+'」')+'</q>':''}
        ${notice?'<em>'+esc(notice)+'</em>':''}</div></div>`;
    }
    function controls() {
      const {players,winnerSeatId:winner}=game.view;
      if(onlineGame&&game.view.phase==='finished'){
        const result=winner?portrait(player(winner))+'<strong>'+esc(game.name(winner))+' 获胜</strong>':'<strong>本局结束 · 无人获胜</strong>';
        const vote=online.config.official&&game.view.rematch;
        const {votes,total,voted}=vote||{};
        const message=total<2?'至少需要两位真人才能再开局':votes===total?'等待所有座位重新连接':'再开一局 · '+votes+' / '+total+' 位真人同意';
        return '<div class="dr-result">'+result+'</div>'+
          (vote?'<div class="dr-service-info dr-vote">'+message+'</div>':'')+
          '<div class="dr-row">'+(vote?button('rematch',voted?'已同意':'再来一局','primary',!online.connected||voted||total<2):'')+button('card','战绩卡')+button('quit-room','退出房间')+'</div>';
      }
      if (winner) return `<div class="dr-result">${portrait(player(winner))}<strong>${esc(game.name(winner))} 获胜</strong></div>
        <div class="dr-row">${button('leave','重新组桌')}${button('card','战绩卡')}${button('start','再来一局','primary')}</div>`;
      const actor=game.current(),me=players.find(p=>p.id===actor.id);
      const bag=Object.keys(items).map(k=>button('item-'+k,`${icon(k)}<span>${items[k][0]} ${me.items[k]}</span>`,
        item===k?'active':'',!human()||!me.items[k])).join('');
      let row;
      if(pendingAI()&&online.connected){
        row=button('continue-ai','上次行动未确认 · 重新决策','primary',submitting);
      }else if (!human()) {
        const state=request?'正在思考':game.waitingRemote()?'等待远端玩家':game.watching()?'本地观战':modelSeat(actor) && (game.local.has(actor.id)||game.calls>=game.limit)?'本地接管':'正在行动';
        row=`<span>${esc(actor.name)} · ${state}</span>${request?button('auto','此席本地接管'):''}`;
      } else if (item) {
        const can=choices(game.view).some(a=>a.item===item && (!a.targetSeatId || a.targetSeatId===target));
        row=button('cancel','取消')+button('use',can?'使用'+items[item][0]:'暂不可用','primary',!can);
      } else row=button('self','对自己揭印')+button('other','对 '+esc(game.name(target))+' 揭印','primary');
      const aside=remark?'<div class="dr-tip">给 '+esc(game.name(remark.to))+' · '+esc(remark.line)+'</div>':'';
      return `${aside}<div class="dr-row dr-items">${bag}</div>${item?'<div class="dr-tip">'+items[item][1]+'</div>':''}
        <div class="dr-row ${human()?'':'dr-wait'}">${row}</div>`;
    }
    function render(reveal=false) {
      const {players,shotgun:s,you,winnerSeatId,id,round}=game.view;
      if(winnerSeatId&&recorded!==id+':'+round){
        recorded=id+':'+round;const rec=getRecord();
        if(!onlineGame||online.session.recorded!==recorded){
          if(onlineGame){online.session.recorded=recorded;online.save();}
          onSaveRecord({games:num(rec.games)+1,wins:num(rec.wins)+Number(game.isMain(winnerSeatId))});
        }
      }
      const actor=game.current();
      const title=winnerSeatId||game.view.phase==='finished'?'终局':notice&&!onlineGame?'本地接管 · '+actor.name:actor.name.slice(0,6)+' 行动';
      find('header').innerHTML=`<span>${esc(title)}</span>${human()&&!you.currentShell?button('say',remark?'改话':'搭话'):''}${button('log','记录')}${button('help','玩法')}${onlineGame?(game.view.phase==='playing'?button('quit-room','退出房间'):''):button('menu','换桌')}`;
      stamp.innerHTML=`<span class="dr-seals">余印　${s.remaining}　${'◆'.repeat(s.remaining)}${s.sawedOff?'　×2':''}</span>`+
        (you.currentShell?`<span class="dr-check">仅你可见 · ${you.currentShell==='live'?'蚀印':'空印'}</span>`:'');
      panel.innerHTML=(onlineGame&&online.connected?'<div class="dr-service-info">'+esc(online.info)+'</div>':'')+(onlineGame&&!online.connected?'<div class="dr-online-status">'+esc(online.detail)+'</div>':'')+`<div class="dr-seats ${players.length>=3?'compact':''}" style="--cols:${Math.min(3,players.length)}">${players.map(seat).join('')}</div>
        ${feedback()}${controls()}`;
      panel.querySelectorAll('.dr-seat').forEach((el,i)=>el.style.setProperty('--seat-color',colors[i]));
      if (reveal) {
        const last=game.last;
        const fx=document.createElement('div');
        fx.className='dr-fx '+(last.damage?'hit':'');
        fx.innerHTML=last.item ? icon(last.item)+items[last.item][0] : last.damage?'蚀印　−'+last.damage:'空印';
        stamp.append(fx);
        find('.dr-feed').classList.add('reveal');
      }
      const event=game.last;
      const changed=event!==shownEvent;
      shownEvent=event;
      scene.update({hot:s.sawedOff, icon:items[event?.item]?.[2],
        ...(changed ? {pulse:event?1:0} : {}),seats:players.map((p,i)=>({
        alive:p.alive,color:p.alive?colors[i]:'#364051',selected:human() && p.id===target,turn:p.id===(actor?.id || winnerSeatId),
        hit:p.id===event?.to,
      }))});
      if(game.handoff)show('pass');
    }
    async function apply(result,revision) {
      if (paused()||submitting||!game)return;
      const original=game;submitting=true;let committed=false,failed=null;
      try {
        committed=await game.commit(result.action,revision,result);
        if(!committed||game!==original)return;
        remark=null; item=''; notice='';
        const {players}=game.view;
        if (!onlineGame&&!players.some(p=>p.id===target && p.alive && p.id!==game.current()?.id))
          target=players.find(p=>p.alive && p.id!==game.current()?.id)?.id;
      } catch(error) {failed=error;}
      finally {submitting=false;}
      if(!game||original!==game||online.status==='leaving')return;
      if(failed){notice=failed.message;render();schedule();return;}
      if(committed){render(true);schedule();}
    }
    function stop() {
      clearTimeout(timer); clearTimeout(timeout); deferred=null;
      if (request) {request=null; bridge.cancel();}
    }
    function local(reason) {
      stop(); notice=game.current().name+' · '+reason+'，此席改为本地决策';
      game.takeover(notice); render(); schedule();
    }
    async function act() {
      if (paused() || submitting || game?.handoff || !game?.current() || human() || request || game.waitingRemote())return;
      const task=game.plan();
      if(!task)return;
      if (!task.turn) return apply(task,task.revision);
      request=task; render();
      timeout=setTimeout(()=>local('请求超时'),30000);
      let result;
      try {
        result=task.resolve(await bridge.choose(task.actor,task.turn));
      } catch {
        if (request===task) local('未获得有效选择');
        return;
      }
      if (request!==task) return;
      request=null; clearTimeout(timeout);
      if (overlay) deferred={result,revision:task.revision};
      else apply(result,task.revision);
    }
    function schedule() {
      clearTimeout(timer);
      if (paused() || submitting || game?.handoff || !game?.current() || human() || request || game.waitingRemote())return;
      if (deferred) {
        const {result,revision}=deferred; deferred=null;
        if (!bridge.valid()) return local('聊天已切换');
        return apply(result,revision);
      }
      timer=setTimeout(act,game.watching()?700:game.last?.speech?1850:1120);
    }
    function onlineAddEditor() {
      const cards=bridge?.cards||[];
      return `<label>席位身份<select class="dr-online-kind">${['npc','char','smart-npc'].map(k=>`<option value="${k}">${roles[k]}</option>`).join('')}</select></label>
        <label data-online-field="card">选择角色卡<select class="dr-online-card">${cards.map((c,i)=>`<option value="${i}">${esc(c.name)}${c.member?' · 当前聊天':''}</option>`).join('')}</select></label>
        <label data-online-field="name">桌上称呼<input class="dr-online-name" maxlength="32" value="夜鸦"></label>
        <label data-online-field="bio">模型 NPC 设定（可选）<textarea class="dr-online-bio" maxlength="160"></textarea></label>
        <p>此席由本机 Selene 管理。服务器只收到称呼、类型和最终行动，不会收到角色卡、剧情或模型密钥。</p>${button('online-add-save','确认并入席','primary')}`;
    }
    function adjustOnlineAdd() {
      const kind=sheet.querySelector('.dr-online-kind').value;
      sheet.querySelector('[data-online-field="card"]').hidden=kind!=='char';
      sheet.querySelector('[data-online-field="bio"]').hidden=kind!=='smart-npc';
      sheet.querySelector('[data-online-field="name"]').hidden=kind==='char';
      sheet.querySelector('[data-dr="online-add-save"]').disabled=kind==='char'&&!sheet.querySelector('.dr-online-card').options.length;
    }
    async function saveOnlineSeat() {
      if(sheet.querySelector('.dr-online-kind').value!=='npc'&&!bridge?.valid())throw Error('酒馆聊天已变化，请重新打开席位选择');
      const kind=sheet.querySelector('.dr-online-kind').value;
      const card=kind==='char'?bridge?.cards?.[sheet.querySelector('.dr-online-card').value]:null;
      const name=kind==='char'?card?.name:sheet.querySelector('.dr-online-name').value;
      if(card&&Object.values(online.session.controlled).some(p=>p.key===card.key))throw Error('该角色已入席');
      await online.addSeat({kind,name:name||'NPC',key:card?.key,avatar:card?.avatar,bio:sheet.querySelector('.dr-online-bio').value});
      if(!game){close();menu();}
    }
    function run(task) {Promise.resolve(task).catch(error=>{if(dead||online.status==='leaving'||error.name==='AbortError')return;
      if(game){notice=error.message;render();}
      else {const field=find('.dr-sheet:not([hidden]) p')||find('.dr-online-status span')||find('.dr-online-status');if(field)field.textContent=error.message;}});}
    // 终局战绩卡：用 canvas 画成一张可保存、可分享的图片，不影响牌局状态。
    function showCard() {
      if (!game) return;
      const view = game.view, winner = view.winnerSeatId;
      const won = !!winner && game.isMain(winner);
      const rec = getRecord(), w = 720, h = 960;
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const c = canvas.getContext('2d');
      const bg = c.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#2b1421'); bg.addColorStop(1, '#120a12');
      c.fillStyle = bg; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#c9a063'; c.lineWidth = 3; c.strokeRect(28, 28, w - 56, h - 56);
      c.globalAlpha = .55; c.lineWidth = 1; c.strokeRect(42, 42, w - 84, h - 84); c.globalAlpha = 1;
      c.textAlign = 'center'; c.fillStyle = '#e9c78d';
      c.font = '700 64px "Songti SC",STSong,serif';
      [...'恶魔轮盘'].forEach((ch, i) => c.fillText(ch, w / 2 + (i - 1.5) * 86, 168));
      c.font = '20px Georgia,serif'; c.fillStyle = '#bb9a72';
      c.fillText('E C L I P S E', w / 2, 212);
      c.beginPath(); c.moveTo(w / 2 - 120, 244); c.lineTo(w / 2 + 120, 244);
      c.strokeStyle = '#c9a06388'; c.lineWidth = 1; c.stroke();
      c.font = '800 96px "Songti SC",STSong,serif';
      c.fillStyle = won ? '#f3dcae' : '#9c7484';
      c.fillText(won ? '胜利' : '惜败', w / 2, 372);
      c.font = '600 30px system-ui,sans-serif'; c.fillStyle = '#f1e6d6';
      if (winner) c.fillText(game.name(winner) + ' 获胜', w / 2, 428);
      const rows = view.players || [];
      const top = 500, step = Math.min(66, 380 / Math.max(rows.length, 1));
      rows.forEach((p, i) => {
        const y = top + i * step;
        c.beginPath(); c.arc(w / 2 - 170, y - 10, 9, 0, Math.PI * 2);
        c.fillStyle = p.alive || p.id === winner ? colors[i % colors.length] : '#5a4a55'; c.fill();
        c.textAlign = 'left'; c.font = '600 28px system-ui,sans-serif'; c.fillStyle = '#f1e6d6';
        c.fillText(String(game.name(p.id)).slice(0, 12), w / 2 - 140, y);
        c.textAlign = 'right'; c.font = '600 24px system-ui,sans-serif'; c.fillStyle = '#c09b74';
        c.fillText(p.alive || p.id === winner ? '♥'.repeat(Math.max(0, p.health)) || '—' : '出局', w / 2 + 180, y);
      });
      c.textAlign = 'center';
      c.beginPath(); c.moveTo(w / 2 - 120, 846); c.lineTo(w / 2 + 120, 846);
      c.strokeStyle = '#c9a06388'; c.lineWidth = 1; c.stroke();
      c.font = '600 24px system-ui,sans-serif'; c.fillStyle = '#c9a984';
      c.fillText(`第 ${num(view.round)} 轮  ·  本机 ${num(rec.wins)} 胜 / ${num(rec.games)} 局`, w / 2, 884);
      c.font = '14px Georgia,serif'; c.fillStyle = '#8d7358';
      c.fillText('SELENE · DEMON ROULETTE', w / 2, 922);
      const uri = canvas.toDataURL('image/png');
      overlay = 'card'; clearTimeout(timer);
      sheet.innerHTML = `<article><h3>战绩卡</h3><div class="dr-card-art"><img alt="恶魔轮盘战绩卡" src="${uri}"></div>
        <div class="dr-row">${button('share-card','分享 / 保存','primary')}${button('close','返回')}</div></article>`;
      sheet.hidden = false;
    }

    async function shareCard() {
      const img = sheet.querySelector('.dr-card-art img');
      if (!img) return;
      try {
        const blob = await (await fetch(img.src)).blob();
        const file = new File([blob], 'demon-roulette.png', { type: 'image/png' });
        if (root.navigator?.share && root.navigator.canShare?.({ files: [file] })) {
          await root.navigator.share({ files: [file], title: '恶魔轮盘战绩卡' });
        } else {
          const a = document.createElement('a');
          a.href = img.src; a.download = 'demon-roulette.png'; a.click();
        }
      } catch { /* 用户取消分享或浏览器不支持文件分享时保持页面不变 */ }
    }

    function show(which) {
      if(which==='online-add') {
        overlay=which;clearTimeout(timer);
        sheet.innerHTML='<article><h3>添加本机管理席位</h3><div>'+onlineAddEditor()+'</div>'+button('close','返回')+'</article>';
        sheet.hidden=false;adjustOnlineAdd();return;
      }
      overlay=which; clearTimeout(timer); el.scrollTop=0;
      const edit=which.startsWith('edit'),pass=which==='pass';
      const title=which==='say'?'对 '+esc(game.name(remark?.to||target))+' 说':edit?'安排第 '+(Number(which.slice(-1))+1)+' 席':{pass:'请传给下一位',log:'本局记录',help:'星盘规则',menu:'离开这桌？',resume:'角色行动已暂停',stale:'酒馆聊天已变化'}[which];
      let html;
      if (which==='say') {
        html=`<label>语气<select class="dr-intent">${[['talk','闲聊'],['offer','提议合作'],['challenge','发起挑战']].map(([k,v])=>'<option value="'+k+'" '+(remark?.intent===k?'selected':'')+'>'+v+'</option>').join('')}</select></label>
          <label>公开发言<input maxlength="36" placeholder="想说的话，留空取消" value="${esc(remark?.line||'')}"></label>
          <p>随下一次行动说出，桌上所有人可见。模型席可在后续决策中读到，不会另发请求。</p>${button('ready','确认','primary')}`;
      } else if (which==='help') {
        html=`<p>每人 3 点生命，最后存活者获胜。只知道剩余印数。蚀印扣 1 点，空印无损。对自己揭出空印可再行动，否则交给下一席。用尽后星盘自动刷新。</p>
          <p>拖动牌桌旋转，双指缩放。用「俯视」查看全桌，点「复位」回到初始视角。点席位或桌上的座号选对手。点道具查看效果，使用后仍可行动。主位计入战绩，换桌不保留未结束的对局。</p>
          <p>本地对局支持同机换手、Char 和 NPC。在线房间支持 2–6 台设备全部真人，Char / NPC 均为可选；本机添加的 AI 席仍由本机 Selene 决策。模型席每局最多 18 次请求，超限后由本地策略续行。</p>
          ${Object.keys(items).map(k=>`<p><b>${items[k][0]}</b>　${items[k][1]}</p>`).join('')}`;
      } else if (which==='log') {
        html='<p>模型请求 '+game.calls+' / '+game.limit+' · 只记公开行动</p>'+game.history.slice().reverse().map(x=>'<p>'+esc(x)+'</p>').join('')+'<hr>'+game.view.players.map(p=>'<p>'+esc(p.name)+' · '+(Object.keys(items).filter(k=>p.items[k]).map(k=>items[k][0]+'×'+p.items[k]).join(' ')||'无道具')+'</p>').join('');
      } else if (edit) html=setup.editor(Number(which.slice(-1)));
      else if(pass)html=portrait(game.current())+'<p>'+esc(game.current().name)+'，确认由你操作后再继续。</p>';
      else if (which==='stale') html='席位已刷新，请重新选择本局角色。';
      else if (which==='menu') html='<p>本局进度会丢失，已结算的战绩保留。</p>'+button('leave','离开对局');
      else html='<p>请求已取消。继续会重新请求一次文字模型，也可改由本地 AI 完成此席。</p>'+button('auto','此席本地接管');
      sheet.classList.toggle('pass',pass);
      sheet.innerHTML=`<article><h3>${title}</h3><div>${html}</div>${button('close',pass?'我已接手':which==='resume'?'继续请求':'返回',edit?'':'primary')}</article>`;
      sheet.hidden=false;
      if (edit) setup.adjust(sheet);
    }
    function close() {
      stopHall();sheet.hidden=true; sheet.replaceChildren(); overlay='';
    }
    function leave() {
      stop(); close(); game=null;onlineGame=false;remark=null;
      if (!bridge?.valid()) {bridge=root.rouletteChar?.(); setup=roster(bridge);}
      menu();
    }
    function visibility() {
      if(mode==='online') {
        online.watch(!document.hidden);
        if(overlay==='hall'){
          if(document.hidden)stopHall();else refreshHall(hallPage);
          return;
        }
        if(!online.session)return;
        if(document.hidden){stop();online.suspend();}
        else schedule();
        return;
      }
      if (document.hidden) {
        if (request) {stop(); render(); show('resume');}
        else clearTimeout(timer);
      } else schedule();
    }
    sheet.onchange=e=>{if(e.target.matches('.dr-kind'))setup.adjust(sheet,true);if(e.target.matches('.dr-online-kind'))adjustOnlineAdd();};
    panel.oninput=e=>{
      if(!e.isComposing&&online.config.official&&e.target.matches('.dr-player-name'))online.configure({playerName:e.target.value});
    };
    el.onclick=e=>{
      const id=e.target.closest('[data-dr]')?.dataset.dr;
      if (!id || document.hidden || dead || online.status==='leaving' || (overlay && !sheet.contains(e.target))) return;
      if(id==='mode-local'||id==='mode-online') {mode=id==='mode-online'?'online':'local';close();if(mode==='local'&&online.session)online.suspend();menu();online.watch(mode==='online');return;}
      if(id==='server-retry')return online.retry();
      if(id==='server-official'||id==='server-custom'){online.switchMode(id==='server-official');return;}
      if(id==='continue-ai'&&pendingAI()){delete online.session.pendingAI;online.save();notice='';render();schedule();return;}
      if(id==='copy-code'||id==='share-code')return run(shareCode(id==='share-code'));
      if(id==='hall')return openHall();
      if(id==='hall-refresh'||id==='hall-next'||id==='hall-prev')return refreshHall(hallPage+(id==='hall-next'?1:id==='hall-prev'?-1:0));
      if(id.startsWith('join-'))return run(onlineJoin(id.slice(5)));
      if(id==='quick')return run(quickMatch());
      if(id==='create-public')return run(onlineCreate(true));
      if(id==='rematch')return run(online.rematch());
      if(id==='quit-room')return run(online.leaveRoom());
      if(id.startsWith('remove-'))return run(online.leaveSeat(online.primaryState.players[Number(id.slice(7))].id));
      if(id==='online-ready')return run(online.prepare(!online.primaryState.players.find(p=>p.id===online.session.seatId).ready));
      if(id==='online-save')return run((async()=>{saveOnline();menu();})());
      if(id==='online-create')return run(onlineCreate());
      if(id==='online-join')return run(onlineJoin());
      if(id==='online-add')return show('online-add');
      if(id==='online-add-save'){
        const btn=sheet.querySelector('[data-dr="online-add-save"]');btn.disabled=true;
        return run(saveOnlineSeat().finally(()=>{btn.disabled=false;}));
      }
      if(id==='online-start')return run(online.start());
      if(id==='online-return')return beginOnline();
      if (id==='leave') return leave();
      if (id==='auto' || id==='close') {
        const prior=overlay; close();
        if (id==='auto') return local('手动接管');
        if(prior==='pass'){game.pass();render();}
        if (prior==='resume') game.retry();
        schedule(); return;
      }
      if (id==='overhead') return scene.overhead();
      if (id==='reset') return scene.reset();
      if (id==='ready' && overlay==='say') {
        const line=sheet.querySelector('input').value.trim();
        remark=line?{line,to:remark?.to||target,intent:sheet.querySelector('select').value}:null;
        close(); return render();
      }
      if (id==='say' && human() && !game.view.you.currentShell) return show('say');
      if (id==='card') return showCard();
      if (id==='share-card') return shareCard();
      if (['help','log','menu'].includes(id) || id.startsWith('edit')) return show(id);
      if (id==='start') return start();
      if (!game) {
        setup.configure(id,sheet); close(); return menu();
      }
      if (!human()) return;
      if (id.startsWith('seat')) return select(Number(id.slice(-1)));
      if (id==='cancel'||id.startsWith('item-')) {
        item=id==='cancel'||item===id.slice(5)?'':id.slice(5); return render();
      }
      const to=id==='self'?game.current().id:target;
      const action=choices(game.view).find(a=>id==='use'?a.item===item && (!a.targetSeatId || a.targetSeatId===to):
        ['other','self'].includes(id) && a.type==='shoot' && a.targetSeatId===to);
      apply({action,...remark},game.view.revision);
    };
    document.addEventListener('visibilitychange',visibility);
    menu();
    return {destroy(){
      dead=true; stopHall();stop();online.destroy();scene.destroy(); game=null;
      document.removeEventListener('visibilitychange',visibility);
      el.onclick=panel.oninput=sheet.onchange=null; container.classList.remove('dr-host');
    }};
  }

  root.MG_GAMES = root.MG_GAMES || {};
  root.MG_GAMES['demon-roulette'] = {
    id: 'demon-roulette',
    name: '恶魔轮盘',
    badge: '3D',
    desc: '牌桌对决 · 本地 / 在线联机',
    gradient: 'linear-gradient(145deg,#34757d,#141932)',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="8"/><path d="m12 4 2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="currentColor"/></svg>',
    formatStat: rec => Number(rec?.games) ? (Number(rec.wins)||0)+' 胜 / '+Number(rec.games)+' 局' : '本地 AI · Char · 在线房间',
    create: create,
  };
})(window);


}
