const asset=file=>new URL('./assets/'+file,import.meta.url).href;
export default function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){

// 弹幕幸存者 · 16-bit 像素弹幕肉鸽（无限卷轴地形 · 武器进化/宝箱 · 精英怪 · 双 Boss 登场演出 · 闪避无敌帧）
(function (root) {
  'use strict';

  const VW = 240;
  const VH = 360;
  const TILE = 32;
  const SURVIVE_GOAL = 120;
  const OUTLINE = '#120c1a';
  const FONT_NUM = 'ui-monospace, Menlo, Consolas, monospace';
  const FONT_CN = 'system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';

  const DIFF_CFG = {
    adv: { hp: 100, spawnMul: 1.0, enemyHpMul: 1.0, enemySpdMul: 1.0, eBulletSpd: 84, shootRateMul: 1.0, fanShots: 1 },
    hard: { hp: 90, spawnMul: 1.32, enemyHpMul: 1.28, enemySpdMul: 1.15, eBulletSpd: 102, shootRateMul: 1.25, fanShots: 3 },
    extreme: { hp: 75, spawnMul: 1.62, enemyHpMul: 1.58, enemySpdMul: 1.28, eBulletSpd: 120, shootRateMul: 1.48, fanShots: 3 },
  };

  const EDEF = {
    slime: { r: 7, hp: 30, spd: 36, dmg: 12, xp: 8, shootCd: 99, name: '毒液史莱姆' },
    bat: { r: 6, hp: 22, spd: 56, dmg: 10, xp: 9, shootCd: 99, name: '暗影蝙蝠' },
    mage: { r: 7, hp: 36, spd: 33, dmg: 12, xp: 14, shootCd: 1.5, name: '火焰术士' },
    charger: { r: 8, hp: 44, spd: 42, dmg: 18, xp: 16, shootCd: 2.1, name: '冲锋角魔' },
    oni: { r: 10, hp: 105, spd: 34, dmg: 22, xp: 26, shootCd: 2.2, name: '紫鬼' },
    miniboss: { r: 13, hp: 560, spd: 36, dmg: 24, xp: 90, shootCd: 1.35, name: '骸骨魔导' },
    finalboss: { r: 15, hp: 1150, spd: 40, dmg: 28, xp: 180, shootCd: 1.05, name: '深渊弹幕领主' },
  };

  const WEAPONS = {
    bolt: { name: '魔导飞弹', max: 4, intro: '自动瞄准最近敌人', up: '弹道 +1，伤害 +15%' },
    orb: { name: '环绕光刃', max: 4, intro: '旋转光刃持续切割', up: '光刃 +1，伤害 +15%' },
    lightning: { name: '链式落雷', max: 4, intro: '随机劈落强力雷击', up: '落雷 +1，冷却缩短' },
    nova: { name: '冰霜新星', max: 4, intro: '周期冲击波并减速', up: '范围与伤害提升' },
  };
  const PASSIVES = {
    haste: { name: '极速连射', max: 3, desc: '全部武器冷却 -14%' },
    swift: { name: '疾风步法', max: 3, desc: '移速 +12%，闪避冷却 -0.4s' },
    crit: { name: '穿透暴击', max: 3, desc: '暴击率 +15%，飞弹穿透 +1' },
    magnet: { name: '磁石护符', max: 3, desc: '拾取范围 +35%，经验 +10%' },
    armor: { name: '守护铠甲', max: 3, desc: '受到伤害 -2，生命上限 +10' },
  };
  const EVOS = {
    bolt: { pass: 'haste', name: '星爆魔弹', desc: '飞弹命中引发爆炸，射速大幅提升' },
    orb: { pass: 'swift', name: '星环风暴', desc: '光刃增至 6 枚，半径扩大，伤害 ×1.6' },
    lightning: { pass: 'crit', name: '雷霆审判', desc: '落雷在敌群间连锁弹射 3 次' },
    nova: { pass: 'magnet', name: '绝对零度', desc: '新星冻结敌人并击碎弹幕' },
  };

  const BIOMES = [
    { id: 'grass', name: '翡翠草原', color: '#86efac' },
    { id: 'stone', name: '石原遗迹', color: '#cbd5e1' },
    { id: 'dungeon', name: '深渊地牢', color: '#fca5a5' },
  ];

  // ---------- 像素精灵（字符像素图 → 离屏画布，自动 1px 描边 + 受击白闪 + 冰冻色） ----------
  const SPR_DATA = {
    slime: {
      pal: { a: '#1d6b34', b: '#38b552', c: '#7be38a', w: '#f0fff0', k: '#10301a', p: '#ff8fa3' },
      frames: [
        ['......aa......', '....aabbaa....', '...abccbbba...', '..abcwwbbbba..', '.abcwwbbbbbba.', '.abbbbbbbbbba.', 'abbbkbbbbkbbba', 'abbbkbbbbkbbba', 'abpbbbkkbbbpba', 'aabbbbbbbbbbaa', '.aaaaaaaaaaaa.'],
        ['..............', '......aa......', '...aabbbbaa...', '..abccwbbbba..', '.abcwwbbbbbba.', 'abbbkbbbbkbbba', 'abbbkbbbbkbbba', 'abpbbbkkbbbpba', 'abbbbbbbbbbbba', 'aaaaaaaaaaaaaa'],
      ],
    },
    bat: {
      pal: { a: '#3b1a5c', b: '#7b3fb8', c: '#b77de8', y: '#ffd84a', w: '#f4e8ff' },
      frames: [
        ['b..............b', 'ab....a..a....ba', 'abb..abbbba..bba', 'abbbabcbbcbabbba', '.abbbbyccybbbba.', '..abbbbccbbbba..', '...aa.bwwb.aa...', '......abba......'],
        ['................', '......a..a......', '.....abbbba.....', '....abcbbcba....', '.aabbbyccybbbaa.', 'abbbbbbccbbbbbba', 'abbaa.bwwb.aabba', 'ba....abba....ab'],
      ],
    },
    mage: {
      pal: { a: '#7a2a10', b: '#d4541a', c: '#ff9a3c', k: '#1a0f2e', y: '#ffe36b', s: '#6b4a2a', g: '#ffd24a', f: '#fff2a0' },
      frames: [
        ['.....a......', '....abb.....', '....abcb....', '...abccba...', '..abbbbbba.f', '..akkkkkka.g', '..akykkyka.s', '..akkkkkka.s', '.abbbbbbbbas', 'abcbbbbbbbbs', 'abcbbaabbbas', 'abbbbaabbba.', '.abbbbbbbba.', '.aabbbbbbaa.', '..aa....aa..'],
        ['......a.....', '.....abb....', '....abcb....', '...abccba.f.', '..abbbbbbag.', '..akkkkkkas.', '..akykkykas.', '..akkkkkkas.', '.abbbbbbbbas', 'abcbbbbbbbbs', 'abcbbaabbbas', 'abbbbaabbba.', '.abbbbbbbba.', '.aabbbbbbaa.', '...aa..aa...'],
      ],
    },
    charger: {
      pal: { a: '#6b1020', b: '#d23048', c: '#ff7088', h: '#f3e6c8', H: '#b8a78a', k: '#1a0508', y: '#fff27a', t: '#ffffff' },
      frames: [
        ['.h............h.', '.hh..........hh.', '..Hh.aaaaaa.hH..', '...Haabbbbaa H..', '...abbccccbba...', '..abbcbbbbcbba..', '..abykbbbbkyba..', '.abbbbbbbbbbbba.', '.abbbakkkkabbba.', '.abbtakkkkatbba.', '..abbbaaaabbba..', '..aab.....baa...', '..aa.......aa...'],
        ['.h............h.', '.hh..........hh.', '..Hh.aaaaaa.hH..', '...Haabbbbaa H..', '...abbccccbba...', '..abbcbbbbcbba..', '..abykbbbbkyba..', '.abbbbbbbbbbbba.', '.abbbakkkkabbba.', '.abbtakkkkatbba.', '..abbbaaaabbba..', '...aab...baa....', '....aa...aa.....'],
      ],
    },
    oni: {
      pal: { a: '#3c1460', b: '#8a3fd0', c: '#c18af0', y: '#ffd84a', r: '#ff4040', k: '#1a0a2a', w: '#ffffff', l: '#c0812c' },
      frames: [
        ['...y..........y...', '...yy........yy...', '....yaaaaaaaay....', '....abbbbbbbba....', '...abccbbbbbbba...', '...abcbbbbbbbba...', '...abrrkbbkrrba...', '...abbbbbbbbbba...', '...abkwkwkwkwba...', '..aabbkkkkkkbbaa..', '.abbbbbbbbbbbbbba.', 'abcbabbbbbbbbabbba', 'abba.abbbbbba.abba', '.aa..alllllla.aa..', '.....alllllla.....', '.....abba.abba....', '.....abba.abba....', '.....aaa...aaa....'],
        ['...y..........y...', '...yy........yy...', '....yaaaaaaaay....', '....abbbbbbbba....', '...abccbbbbbbba...', '...abcbbbbbbbba...', '...abrrkbbkrrba...', '...abbbbbbbbbba...', '...abkwkwkwkwba...', '..aabbkkkkkkbbaa..', '.abbbbbbbbbbbbbba.', 'abcbabbbbbbbbabbba', 'abba.abbbbbba.abba', '.aa..alllllla.aa..', '.....alllllla.....', '....abba..abba....', '....abba...aaa....', '....aaa...........'],
      ],
    },
    miniboss: {
      pal: { a: '#24103a', b: '#4f2a80', c: '#7d52b8', w: '#f2ecd8', v: '#bdb39a', k: '#0e0614', e: '#5ff4ff', g: '#f5b840', G: '#a8741c', o: '#ff5a3c', O: '#ffd0a0', s: '#8a6a3a' },
      frames: [
        ['..g.....gg.....g......', '..gg...gGGg...gg......', '...gGgGg..gGgGg.......', '....wwwwwwwwww....OO..', '...wwwwwwwwwwwv..oOOo.', '...wkkkwwwkkkwv..oooo.', '...wkeekwkeekwv...oo..', '...wkkkwwwkkkwv...s...', '....wwwwkwwwwv....s...', '....vwkwkwkwvv....s...', '.....vwwwwwvv.....s...', '...aabbbbbbbbaa...s...', '..abbcbbbbbbcbba.ws...', '.abbcbbgggbbbcbbawsw..', '.abcbbbgGgbbbbcbbas...', 'abbcbbbbgbbbbbbcbas...', 'abbbbbbbbbbbbbbbbas...', 'abbbbabbbbbbabbbbas...', '.abbbaabbbbaabbba.s...', '.abbbaabbbbaabbba.s...', '..abaa.abba..aaba.s...', '..aa....aa.....aa.s...'],
        ['..g.....gg.....g......', '..gg...gGGg...gg......', '...gGgGg..gGgGg.......', '....wwwwwwwwww....oo..', '...wwwwwwwwwwwv..oOOo.', '...wkkkwwwkkkwv..oOOo.', '...wkeekwkeekwv...oo..', '...wkkkwwwkkkwv...s...', '....wwwwkwwwwv....s...', '....vwkwkwkwvv....s...', '.....vwwwwwvv.....s...', '...aabbbbbbbbaa...s...', '..abbcbbbbbbcbba.ws...', '.abbcbbgggbbbcbbawsw..', '.abcbbbgGgbbbbcbbas...', 'abbcbbbbgbbbbbbcbas...', 'abbbbbbbbbbbbbbbbas...', 'abbbbabbbbbbabbbbas...', '.abbbaabbbbaabbba.s...', '..abbaabbbbaabba..s...', '..aba..abba...aba.s...', '...a....aa.....a..s...'],
      ],
    },
    finalboss: {
      pal: { a: '#3a0612', b: '#8e1530', c: '#d83a52', d: '#1a0a14', h: '#2a2030', H: '#6a5a7a', y: '#ffe14a', g: '#f5b840', G: '#a8741c', w: '#ffffff', m: '#4a0f3a', M: '#8a2a6a' },
      frames: [
        ['hH........g..g..g........Hh', 'hHH.......gGggGgg.......HHh', '.hHH......ggggggg......HHh.', '..hHH...aaaaaaaaaaa...HHh..', '...hHHaabbbbbbbbbbbaaHHh...', 'mm..hHabcccbbbbbcccbaHh..mm', 'mMm..abcbbbbbbbbbbbcba..mMm', 'mMMm.abbyyybbbbbyyybba.mMMm', 'mMMMmabbdyybbbbbyydbbamMMMm', 'mMMMMabbbbbbbbbbbbbbbaMMMMm', 'mMMMMmabbbdddddddbbbamMMMMm', 'mMMMm.abbdwdwdwdwdbba.mMMMm', 'mMMm..abbbdddddddbbba..mMMm', 'mMm..aabbbbbbbbbbbbbaa..mMm', 'mm..abbcbbbbbgbbbbbcbba..mm', 'm..abbcbbbbbgGgbbbbbcbba..m', '..abbcbbbbbbbgbbbbbbbcbba..', '..abbbbbbbbbbbbbbbbbbbbba..', '..abbba.abbbbbbbbba.abbba..', '...aaa..abbbbbbbbba..aaa...', '........abbba.abbba........', '........abbba.abbba........', '.......aaaaa...aaaaa.......'],
        ['hH........g..g..g........Hh', 'hHH.......gGggGgg.......HHh', '.hHH......ggggggg......HHh.', '..hHH...aaaaaaaaaaa...HHh..', 'm..hHHaabbbbbbbbbbbaaHHh..m', 'mm..hHabcccbbbbbcccbaHh..mm', 'mMm..abcbbbbbbbbbbbcba..mMm', 'mMMm.abbyyybbbbbyyybba.mMMm', 'mMMMmabbdyybbbbbyydbbamMMMm', 'mMMMMabbbbbbbbbbbbbbbaMMMMm', '.mMMMmabbbdddddddbbbamMMMm.', '..mMm.abbdwdwdwdwdbba.mMm..', '...m..abbbdddddddbbba..m...', '.....aabbbbbbbbbbbbbaa.....', '....abbcbbbbbgbbbbbcbba....', '...abbcbbbbbgGgbbbbbcbba...', '..abbcbbbbbbbgbbbbbbbcbba..', '..abbbbbbbbbbbbbbbbbbbbba..', '..abbba.abbbbbbbbba.abbba..', '...aaa..abbbbbbbbba..aaa...', '........abbba.abbba........', '.........aaa...aaa.........', '...........................'],
      ],
    },
    gem0: { pal: { b: '#1d6fd6', c: '#5fc4ff', w: '#ffffff' }, frames: [['..b..', '.bwc.', 'bwccb', '.ccb.', '..b..']] },
    gem1: { pal: { b: '#15924a', c: '#5ff09a', w: '#ffffff' }, frames: [['...b...', '..bwc..', '.bwccb.', 'bccccbb', '.bccbb.', '..bbb..', '...b...']] },
    gem2: { pal: { b: '#c0264a', c: '#ff7aa0', w: '#ffffff' }, frames: [['...b...', '..bwc..', '.bwccb.', 'bwccccb', 'bccccbb', '.bccbb.', '..bbb..', '...b...']] },
    heart: { pal: { r: '#e8304a', R: '#a01830', w: '#ffd0d8' }, frames: [['.rr...rr.', 'rwrr.rrrr', 'rwrrrrrrr', 'rrrrrrrrR', '.rrrrrrR.', '..rrrRR..', '...rRR...', '....R....']] },
    potion: { pal: { a: '#5a3a2a', g: '#cfe8f0', r: '#2fbf5a', R: '#178a3a', w: '#e8ffe8' }, frames: [['...aa...', '...gg...', '..g..g..', '.grrrrg.', 'grwrrrRg', 'grwrrrRg', 'grrrrRRg', '.gRRRRg.', '..gggg..']] },
    magnetItem: { pal: { r: '#e8304a', R: '#a01830', w: '#f2f2f2', g: '#9aa3b5' }, frames: [['ww....ww', 'gg....gg', 'rr....rr', 'rr....rr', 'rrr..rrR', '.rrrrRR.', '..RRRR..']] },
    chest: {
      pal: { a: '#4a2a12', b: '#8a5226', c: '#c27a3a', g: '#f5c542', G: '#b0801c', y: '#fff3a0', k: '#2a1408' },
      frames: [
        ['..aaaaaaaaaa..', '.abccccccccba.', 'abccbbbbbbccba', 'aggggggyyggggg', 'abbbbbGyyGbbba', 'abcbbbbGGbbbca', 'abcbbbbbbbbbca', 'aggggggggggggg', 'abbbbbbbbbbbba', '.aaaaaaaaaaaa.'],
        ['.aaaaaaaaaaaa.', 'abccccccccccba', 'aggggggggggggg', '.kkkkkkkkkkkk.', 'akyyyyyyyyyyka', 'aggggggyyggggg', 'abbbbbGyyGbbba', 'abcbbbbGGbbbca', 'aggggggggggggg', '.aaaaaaaaaaaa.'],
      ],
    },
    shuriken: {
      pal: { a: '#2a6fb0', b: '#8fd8ff', w: '#ffffff' },
      frames: [
        ['....a....', '...aba...', '...aba...', '.aaabaaa.', 'abbbwbbba', '.aaabaaa.', '...aba...', '...aba...', '....a....'],
        ['a.......a', '.ab...ba.', '..abwba..', '...bwb...', '...www...', '...bwb...', '..abwba..', '.ab...ba.', 'a.......a'],
      ],
    },
    shurikenGold: {
      pal: { a: '#b06a10', b: '#ffd84a', w: '#ffffff' },
      frames: [
        ['....a....', '...aba...', '...aba...', '.aaabaaa.', 'abbbwbbba', '.aaabaaa.', '...aba...', '...aba...', '....a....'],
        ['a.......a', '.ab...ba.', '..abwba..', '...bwb...', '...www...', '...bwb...', '..abwba..', '.ab...ba.', 'a.......a'],
      ],
    },
    // 地形装饰
    bush: { pal: { a: '#1f5a24', b: '#3f9a3a', c: '#6fcf5a', r: '#e8304a' }, frames: [['....aaaa........', '..aabbbbaa.aaa..', '.abbccbbbbabbba.', 'abbcccbbrbbcbbba', 'abbbcbbbbbbbbbba', 'abbbbbbbbbbrbbba', '.abbbbbbbbbbbba.', '..aaaaaaaaaaaa..']] },
    flowers: { pal: { y: '#ffe14a', p: '#ff8fc8', w: '#ffffff', g: '#2f7a30' }, frames: [['.y.....w..', 'yoy...wyw.', '.y..p..w..', '.g.pyp.g..', '.g..p..g..', '....g.....']] },
    mushroom: { pal: { r: '#d83a3a', w: '#fff0e0', s: '#e8d8b8', S: '#b8a888' }, frames: [['..rrrr..', '.rwrrwr.', 'rrrrrrrr', 'rwrrrrwr', '..ssss..', '..sSSs..', '..sSSs..']] },
    rock: { pal: { a: '#4a4e5a', b: '#7a7f8c', c: '#a8adb8', d: '#3a3d47' }, frames: [['...aaaa...', '..abccba..', '.abccbbba.', 'abbbbbbbba', 'abbbbbbbda', '.aaaaaaaa.']] },
    pillar: { pal: { a: '#5a5e6a', b: '#9aa0ac', c: '#c8ccd4', d: '#3a3d47', m: '#4f8a3a' }, frames: [['.a..aa..a.', '.abbaabba.', 'aaaaaaaaaa', '.bcbbbbbd.', '.bcbbbbbd.', '.bcbmbbbd.', '.bcbbbbbd.', '.bcbbbbbd.', '.bcbbbbmd.', '.bcbbbbbd.', '.bcmbbbbd.', '.bcbbbbbd.', 'aaaaaaaaaa', 'abbbbbbbba']] },
    skull: { pal: { w: '#e8e2d0', v: '#a8a290', k: '#1a1418' }, frames: [['.wwwwww.', 'wwwwwwwv', 'wkkwwkkv', 'wkkwwkkv', 'wwwkwwwv', '.vwvwvv.', '..vvvv..']] },
    bones: { pal: { w: '#e8e2d0', v: '#a8a290' }, frames: [['w.......w.', 'wwvvvvvwwv', 'w.......w.', '...w...w..', '...wvvvw..']] },
    crate: { pal: { a: '#4a2a12', b: '#8a5a2a', c: '#b8803a', d: '#6a4018' }, frames: [['aaaaaaaaaaaa', 'acccccccccca', 'acbddddddbca', 'acdbddddbdca', 'acddbddbddca', 'acdddbbdddca', 'acdddbbdddca', 'acddbddbddca', 'acdbddddbdca', 'acbddddddbca', 'acccccccccca', 'aaaaaaaaaaaa']] },
    brazier: { pal: { a: '#2a2a34', b: '#5a5a6a', c: '#8a8a9a', o: '#ff8a2a' }, frames: [['aoooooooa', 'abbbbbbba', '.abcbbba.', '..abbba..', '...aba...', '...aba...', '..abbba..', '.aaaaaaa.']] },
    flame: { pal: { r: '#e8401a', o: '#ff9a2a', y: '#ffe86a', w: '#ffffff' }, frames: [['...r..', '..ro..', '.rooy.', '.royyr', 'royywr', '.ryyr.'], ['..r...', '..or..', '.yoor.', 'ryyor.', 'rwyyor', '.ryyr.']] },
  };

  const ICON_DATA = {
    bolt: { pal: { b: '#2b6fd6', c: '#5fb8ff', w: '#ffffff' }, rows: ['.......cw.', '......cww.', '.....cwc..', '....cwc...', '...bcb....', '..bcb.....', '.bcb......', 'bbb.......', 'bb........'] },
    orb: { pal: { a: '#2a6fb0', b: '#8fd8ff', w: '#ffffff' }, rows: ['....a....', '...aba...', '...aba...', '.aaabaaa.', 'abbbwbbba', '.aaabaaa.', '...aba...', '...aba...', '....a....'] },
    lightning: { pal: { y: '#ffe14a', w: '#fffbd0', o: '#d89a10' }, rows: ['.....yyy.', '....ywy..', '...ywy...', '..yyyyyy.', '....owy..', '...owy...', '..oy.....', '.oy......', '.o.......'] },
    nova: { pal: { w: '#9fe8ff', c: '#ffffff' }, rows: ['....w....', '.w..w..w.', '..w.w.w..', '...www...', 'wwwwcwwww', '...www...', '..w.w.w..', '.w..w..w.', '....w....'] },
    haste: { pal: { a: '#d97706', b: '#fde047' }, rows: ['a...a....', 'aa..aa...', 'aba.aba..', 'abba.abba', 'aba.aba..', 'aa..aa...', 'a...a....'] },
    swift: { pal: { b: '#2f7d8a', c: '#6fd6e0', w: '#ffffff' }, rows: ['......ww.', '.....www.', '..bbbww..', '..bcb....', '..bcb....', '..bcbb...', '..bccbbb.', '..bbbbbbb'] },
    crit: { pal: { r: '#ef4444', y: '#fde047', w: '#ffffff' }, rows: ['....r....', '.r..r..r.', '..r.y.r..', '...yyy...', 'rryywyyrr', '...yyy...', '..r.y.r..', '.r..r..r.', '....r....'] },
    magnet: { pal: { r: '#e8304a', R: '#a01830', w: '#f2f2f2' }, rows: ['ww....ww', 'rr....rr', 'rr....rr', 'rr....rr', 'rrr..rrR', '.rrrrRR.', '..RRRR..'] },
    armor: { pal: { a: '#3a4a6a', b: '#7a8aaa', c: '#dfe6f2' }, rows: ['.aaaaaaa.', 'abbbcbbba', 'abbbcbbba', 'abccccbba', 'abbbcbbba', '.abbcbba.', '..abbba..', '...aba...'] },
    heal: { pal: { a: '#5a3a2a', g: '#cfe8f0', r: '#ef4466', w: '#ffe0e8' }, rows: ['...aa...', '...gg...', '..g..g..', '.grrrrg.', 'grwrrrrg', 'grwrrrrg', 'grrrrrrg', '.gggggg.'] },
  };

  let ASSETS = null;

  function hexRgb(h) {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function makeSprite(rows, pal, outline) {
    const h = rows.length;
    let w = 0;
    for (const r of rows) w = Math.max(w, r.length);
    const W = w + 2;
    const H = h + 2;
    const solid = new Uint8Array(W * H);
    const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
    const cN = mk(); const cF = mk(); const cI = mk();
    const xN = cN.getContext('2d'); const xF = cF.getContext('2d'); const xI = cI.getContext('2d');
    const dN = xN.createImageData(W, H); const dF = xF.createImageData(W, H); const dI = xI.createImageData(W, H);
    const put = (d, i, r, g, b) => { d.data[i * 4] = r; d.data[i * 4 + 1] = g; d.data[i * 4 + 2] = b; d.data[i * 4 + 3] = 255; };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < rows[y].length; x++) {
        const col = pal[rows[y][x]];
        if (!col) continue;
        const rgb = hexRgb(col);
        const i = (y + 1) * W + x + 1;
        solid[i] = 1;
        put(dN, i, rgb[0], rgb[1], rgb[2]);
        put(dF, i, 255, 255, 255);
        const lum = (rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11) / 255;
        put(dI, i, Math.round(120 + lum * 110), Math.round(200 + lum * 55), 255);
      }
    }
    if (outline !== null) {
      const o = hexRgb(outline || OUTLINE);
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          if (solid[i]) continue;
          if ((x > 0 && solid[i - 1]) || (x < W - 1 && solid[i + 1]) || (y > 0 && solid[i - W]) || (y < H - 1 && solid[i + W])) {
            put(dN, i, o[0], o[1], o[2]);
            put(dF, i, 255, 236, 240);
            put(dI, i, 30, 90, 160);
          }
        }
      }
    }
    xN.putImageData(dN, 0, 0); xF.putImageData(dF, 0, 0); xI.putImageData(dI, 0, 0);
    return { c: cN, f: cF, i: cI, w: W, h: H };
  }

  function makeGlow(color, size) {
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    rg.addColorStop(0, color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, size, size);
    return c;
  }

  // 敌弹：外发光 + 深色描边 + 彩色弹体 + 白色内核，任何地面上都清晰可辨
  function makeEnemyBullet(color, glow) {
    const R = 64;
    const c = document.createElement('canvas');
    c.width = R; c.height = R;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(32, 32, 6, 32, 32, 32);
    rg.addColorStop(0, glow);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(0, 0, R, R);
    g.fillStyle = '#12061a'; g.beginPath(); g.arc(32, 32, 17, 0, Math.PI * 2); g.fill();
    g.fillStyle = color; g.beginPath(); g.arc(32, 32, 14, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.arc(32, 32, 7.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(27, 27, 3, 0, Math.PI * 2); g.fill();
    return c;
  }

  function seededRnd(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  }

  function makeGroundSet(kind, kIdx) {
    const out = [];
    for (let v = 0; v < 4; v++) {
      const cv = document.createElement('canvas');
      cv.width = TILE; cv.height = TILE;
      const g = cv.getContext('2d');
      const rnd = seededRnd((v + 1) * 7919 + kIdx * 104729);
      const px = (x, y, c, w, h) => { g.fillStyle = c; g.fillRect(x, y, w || 1, h || 1); };
      const ri = (n) => Math.floor(rnd() * n);
      if (kind === 'grass') {
        px(0, 0, '#3b8a3a', TILE, TILE);
        for (let i = 0; i < 70; i++) px(ri(32), ri(32), rnd() < 0.5 ? '#33793a' : '#46993f');
        for (let i = 0; i < 18; i++) { const x = ri(31); const y = ri(30); px(x, y, '#64b850'); px(x, y + 1, '#2c6a2e'); }
        if (v === 1) {
          for (let i = 0; i < 4; i++) { const x = 2 + ri(27); const y = 2 + ri(27); const col = ['#fff7c2', '#ffd84a', '#ff9ac8', '#c6b8ff'][ri(4)]; px(x, y - 1, col); px(x - 1, y, col); px(x + 1, y, col); px(x, y + 1, col); px(x, y, '#f59e0b'); }
        } else if (v === 2) {
          for (let i = 0; i < 3; i++) { const x = ri(26); const y = ri(26); px(x, y, '#2f7533', 6, 4); px(x + 1, y - 1, '#2f7533', 4, 1); px(x + 1, y, '#3f8f3c', 2, 1); }
        } else if (v === 3) {
          const x = 4 + ri(10); const y = 6 + ri(10);
          px(x, y + 1, '#7a5a34', 14, 6); px(x + 1, y, '#8a6a3e', 12, 8); px(x + 3, y + 2, '#a5824e', 4, 2); px(x + 8, y + 5, '#6a4c2a', 3, 1);
          for (let i = 0; i < 4; i++) px(x + 1 + ri(12), y + 1 + ri(6), '#9c7a48');
        }
      } else if (kind === 'stone') {
        px(0, 0, '#4a4e58', TILE, TILE);
        const cells = [[0, 0, 15, 10], [16, 0, 16, 10], [0, 11, 10, 10], [11, 11, 12, 10], [24, 11, 8, 10], [0, 22, 17, 10], [18, 22, 14, 10]];
        for (const [x, y, w, h] of cells) {
          const base = ['#6f7480', '#686d79', '#767b87', '#636874'][ri(4)];
          px(x + 1, y + 1, base, w - 1, h - 1);
          px(x + 1, y + 1, '#8c919c', w - 1, 1);
          px(x + 1, y + 1, '#80858f', 1, h - 1);
          px(x + 1, y + h - 1, '#555a64', w - 1, 1);
          for (let i = 0; i < 3; i++) px(x + 2 + ri(Math.max(1, w - 3)), y + 2 + ri(Math.max(1, h - 3)), rnd() < 0.5 ? '#5d626d' : '#7f8490');
        }
        if (v === 1) { const x = 3 + ri(20); const y = 3 + ri(20); px(x, y, '#3a3d46', 1, 3); px(x + 1, y + 2, '#3a3d46', 3, 1); px(x + 3, y + 3, '#3a3d46', 1, 3); }
        if (v === 2) { for (let i = 0; i < 9; i++) px(ri(31), ri(31), rnd() < 0.5 ? '#4f8a3a' : '#6aa84a', 2, 1); }
        if (v === 3) { px(10, 12, '#3f7a35', 6, 2); px(11, 11, '#5a9a44', 3, 1); px(22, 25, '#3f7a35', 4, 2); }
      } else {
        px(0, 0, '#17151f', TILE, TILE);
        for (let by = 0; by < 2; by++) {
          for (let bx = 0; bx < 2; bx++) {
            const x = bx * 16; const y = by * 16;
            const base = ['#2c2838', '#28253a', '#302b3e', '#262233'][ri(4)];
            px(x + 1, y + 1, base, 14, 14);
            px(x + 1, y + 1, '#3d3850', 14, 1);
            px(x + 1, y + 1, '#363147', 1, 14);
            px(x + 1, y + 14, '#1e1b28', 14, 1);
            for (let i = 0; i < 4; i++) px(x + 2 + ri(12), y + 2 + ri(12), rnd() < 0.5 ? '#232030' : '#34304a');
          }
        }
        if (v === 1) { px(6, 5, '#121018', 1, 4); px(7, 8, '#121018', 4, 1); px(10, 9, '#121018', 1, 3); px(20, 22, '#121018', 5, 1); px(24, 23, '#121018', 1, 3); }
        if (v === 2) { px(18, 18, '#3a2a5a', 10, 10); px(19, 19, '#2a1f44', 8, 8); px(22, 20, '#8a5ad0', 2, 6); px(20, 22, '#8a5ad0', 6, 2); }
        if (v === 3) { px(4, 20, '#1a2a3a', 9, 4); px(5, 19, '#1a2a3a', 7, 6); px(6, 20, '#3a5a7a', 2, 1); }
      }
      out.push(cv);
    }
    return out;
  }

  function ensureAssets() {
    if (ASSETS) return ASSETS;
    const spr = {};
    for (const k of Object.keys(SPR_DATA)) {
      const d = SPR_DATA[k];
      spr[k] = d.frames.map((f) => makeSprite(f, d.pal));
    }
    spr.eliteFrames = {};
    for (const k of ['slime', 'bat', 'mage', 'charger', 'oni']) {
      const d = SPR_DATA[k];
      spr.eliteFrames[k] = d.frames.map((f) => makeSprite(f, d.pal, '#ffd23a'));
    }
    const icons = {};
    for (const k of Object.keys(ICON_DATA)) icons[k] = makeSprite(ICON_DATA[k].rows, ICON_DATA[k].pal);
    const iconGold = {};
    for (const k of ['bolt', 'orb', 'lightning', 'nova']) iconGold[k] = makeSprite(ICON_DATA[k].rows, ICON_DATA[k].pal, '#ffd23a');
    const ground = {
      grass: makeGroundSet('grass', 0),
      stone: makeGroundSet('stone', 1),
      dungeon: makeGroundSet('dungeon', 2),
    };
    const eb = {
      fire: makeEnemyBullet('#ff7a1a', 'rgba(255,140,40,0.55)'),
      poison: makeEnemyBullet('#7ee83a', 'rgba(140,255,60,0.5)'),
      void: makeEnemyBullet('#e050ff', 'rgba(220,80,255,0.55)'),
      blood: makeEnemyBullet('#ff3050', 'rgba(255,40,70,0.6)'),
      gold: makeEnemyBullet('#ffd23a', 'rgba(255,220,60,0.55)'),
    };
    const glow = {
      cyan: makeGlow('rgba(120,220,255,0.85)', 64),
      gold: makeGlow('rgba(255,220,80,0.85)', 64),
      warm: makeGlow('rgba(255,160,60,0.55)', 128),
      white: makeGlow('rgba(255,255,255,0.9)', 64),
      ice: makeGlow('rgba(150,230,255,0.7)', 64),
      red: makeGlow('rgba(255,60,80,0.7)', 64),
    };
    ASSETS = { spr, icons, iconGold, ground, eb, glow, urlCache: {} };
    return ASSETS;
  }

  function spriteUrl(sprObj, scale) {
    const key = `${sprObj.w}x${sprObj.h}_${scale}_${sprObj.c.__id || (sprObj.c.__id = Math.random().toString(36).slice(2))}`;
    if (ASSETS.urlCache[key]) return ASSETS.urlCache[key];
    const c = document.createElement('canvas');
    c.width = sprObj.w * scale; c.height = sprObj.h * scale;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(sprObj.c, 0, 0, c.width, c.height);
    const url = c.toDataURL();
    ASSETS.urlCache[key] = url;
    return url;
  }

  function hash2(x, y) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  }

  const PROPS = {
    grass: ['bush', 'flowers', 'mushroom', 'rock', 'flowers'],
    stone: ['rock', 'pillar', 'skull', 'rock', 'bush'],
    dungeon: ['bones', 'brazier', 'crate', 'skull', 'bones'],
  };

  function injectStyle() {
    if (document.getElementById('bs-style-v2')) return;
    const st = document.createElement('style');
    st.id = 'bs-style-v2';
    st.textContent = `
.bs-root{display:flex;flex-direction:column;gap:7px;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;}
.bs-bar{display:flex;justify-content:space-between;align-items:center;gap:6px;}
.bs-seg{display:flex;gap:3px;background:#141829;padding:3px;border-radius:10px;border:1px solid #2a3152;box-shadow:inset 0 1px 0 rgba(255,255,255,.04);}
.bs-chip{padding:5px 9px;border-radius:7px;border:none;font-size:11px;font-weight:800;cursor:pointer;background:transparent;color:#8b93b5;transition:background .15s,color .15s;}
.bs-chip.on{background:linear-gradient(180deg,#7c7ff5,#5a5de0);color:#fff;box-shadow:0 2px 0 #34368f,inset 0 1px 0 rgba(255,255,255,.3);}
.bs-chip.daily.on{background:linear-gradient(180deg,#fbbf24,#f59e0b);color:#1f1300;box-shadow:0 2px 0 #9a5b05,inset 0 1px 0 rgba(255,255,255,.4);}
.bs-chip:active{transform:translateY(1px);}
.bs-stage{position:relative;width:100%;border-radius:14px;overflow:hidden;background:#0b0d18;border:2px solid #2b3150;box-shadow:0 0 0 2px #080a12,0 10px 26px rgba(0,0,0,.45);}
.bs-stage canvas{display:block;width:100%;height:auto;touch-action:none;}
.bs-ov{position:absolute;inset:0;display:none;align-items:center;justify-content:center;z-index:20;background:radial-gradient(ellipse at center,rgba(12,14,30,.72),rgba(4,5,12,.9));padding:10px;box-sizing:border-box;}
.bs-ov.lock{pointer-events:none;}
.bs-panel{width:100%;max-width:300px;background:linear-gradient(180deg,#1b1f38,#12152a);border:2px solid #3b4270;border-radius:14px;box-shadow:0 0 0 2px #070810,0 14px 34px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.08);color:#eef1ff;padding:14px 14px 12px;box-sizing:border-box;animation:bsPop .28s cubic-bezier(.2,1.4,.4,1) both;}
@keyframes bsPop{from{transform:scale(.85);opacity:0}to{transform:none;opacity:1}}
@keyframes bsCardIn{from{transform:translateY(18px) scale(.94);opacity:0}to{transform:none;opacity:1}}
@keyframes bsGlow{0%,100%{box-shadow:0 0 0 2px #070810,0 0 10px rgba(255,210,60,.35)}50%{box-shadow:0 0 0 2px #070810,0 0 22px rgba(255,210,60,.8)}}
@keyframes bsShake{0%,100%{transform:rotate(0)}20%{transform:rotate(-8deg)}40%{transform:rotate(8deg)}60%{transform:rotate(-6deg)}80%{transform:rotate(6deg)}}
@keyframes bsRays{from{transform:rotate(0)}to{transform:rotate(360deg)}}
.bs-title{font-size:22px;font-weight:900;text-align:center;letter-spacing:2px;background:linear-gradient(180deg,#fff7c2,#fbbf24 55%,#f97316);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 0 #4a1d05);}
.bs-sub{font:700 10px ${FONT_NUM};text-align:center;color:#8b93b5;letter-spacing:2px;margin:2px 0 10px;}
.bs-mons{display:flex;justify-content:center;align-items:flex-end;gap:8px;margin:0 0 10px;padding:8px 0;background:rgba(0,0,0,.25);border-radius:10px;}
.bs-mons img{image-rendering:pixelated;display:block;}
.bs-how{display:grid;gap:5px;font-size:11.5px;color:#cfd5f5;margin-bottom:10px;}
.bs-how div{display:flex;gap:7px;align-items:center;background:rgba(255,255,255,.04);border-radius:8px;padding:5px 8px;}
.bs-how b{color:#fde68a;}
.bs-best{display:flex;justify-content:space-around;font-size:10px;color:#8b93b5;background:#0c0f1f;border:1px solid #262c4a;border-radius:9px;padding:6px 4px;margin-bottom:10px;text-align:center;}
.bs-best b{display:block;font:900 13px ${FONT_NUM};color:#fde047;}
.bs-go{width:100%;padding:11px 0;border:none;border-radius:11px;cursor:pointer;font-size:14px;font-weight:900;color:#fff;letter-spacing:1px;background:linear-gradient(180deg,#fb923c,#e11d48);box-shadow:0 4px 0 #7f1235,inset 0 1px 0 rgba(255,255,255,.35);transition:transform .06s,box-shadow .06s;}
.bs-go:active{transform:translateY(3px);box-shadow:0 1px 0 #7f1235,inset 0 1px 0 rgba(255,255,255,.35);}
.bs-go.alt{background:linear-gradient(180deg,#3b4270,#262b4d);box-shadow:0 4px 0 #12152a,inset 0 1px 0 rgba(255,255,255,.15);font-size:12px;}
.bs-lvhead{display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:2px;}
.bs-lvbadge{font:900 11px ${FONT_NUM};letter-spacing:2px;color:#1f1300;background:linear-gradient(180deg,#fde047,#f59e0b);padding:3px 8px;border-radius:6px;box-shadow:0 2px 0 #92400e;}
.bs-lvnum{font:900 18px ${FONT_NUM};color:#fff;}
.bs-lvsub{text-align:center;font-size:10.5px;color:#8b93b5;margin-bottom:9px;}
.bs-cards{display:flex;flex-direction:column;gap:7px;}
.bs-card{display:flex;align-items:center;gap:10px;width:100%;padding:9px 10px;border-radius:11px;border:2px solid #333a64;background:linear-gradient(180deg,#232848,#1a1e38);color:#eef1ff;text-align:left;cursor:pointer;box-shadow:0 3px 0 #0b0d1c;animation:bsCardIn .32s cubic-bezier(.2,1.3,.4,1) both;transition:transform .06s,box-shadow .06s;}
.bs-card:active{transform:translateY(2px);box-shadow:0 1px 0 #0b0d1c;}
.bs-card.evo{border-color:#f5c542;background:linear-gradient(180deg,#4a3410,#2a1e0c);animation:bsCardIn .32s cubic-bezier(.2,1.3,.4,1) both,bsGlow 1.2s ease-in-out infinite;}
.bs-ic{width:38px;height:38px;flex-shrink:0;border-radius:9px;background:radial-gradient(circle at 35% 30%,#3b4278,#151935);display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 0 2px rgba(255,255,255,.08);}
.bs-card.evo .bs-ic{background:radial-gradient(circle at 35% 30%,#a8741c,#3a2608);}
.bs-ic img{width:30px;height:30px;image-rendering:pixelated;}
.bs-ct{flex:1;min-width:0;}
.bs-ct b{display:block;font-size:13px;font-weight:900;}
.bs-ct small{display:block;font-size:10.5px;color:#a3abcf;line-height:1.35;margin-top:1px;}
.bs-tag{display:inline-block;font-size:9px;font-weight:900;padding:1px 5px;border-radius:4px;margin-right:5px;vertical-align:1px;}
.bs-tag.new{background:#0e7490;color:#cffafe;}.bs-tag.up{background:#4338ca;color:#e0e7ff;}.bs-tag.pas{background:#15803d;color:#dcfce7;}.bs-tag.evo{background:#f5c542;color:#3a2608;}.bs-tag.heal{background:#be185d;color:#fce7f3;}
.bs-lvl{font:900 10px ${FONT_NUM};color:#fde68a;white-space:nowrap;}
.bs-hint{font-size:9.5px;color:#fbbf24;margin-top:2px;}
.bs-foot{display:flex;justify-content:space-between;align-items:center;margin-top:9px;gap:6px;}
.bs-own{display:flex;gap:3px;flex-wrap:wrap;}
.bs-own span{position:relative;width:20px;height:20px;border-radius:5px;background:#0c0f1f;display:flex;align-items:center;justify-content:center;border:1px solid #2a3152;}
.bs-own span.g{border-color:#f5c542;}
.bs-own img{width:14px;height:14px;image-rendering:pixelated;}
.bs-own i{position:absolute;right:-2px;bottom:-3px;font:900 8px ${FONT_NUM};font-style:normal;color:#fde047;text-shadow:0 1px 0 #000;}
.bs-reroll{padding:6px 10px;border:none;border-radius:8px;background:linear-gradient(180deg,#3b4270,#262b4d);color:#e0e7ff;font-size:11px;font-weight:800;cursor:pointer;box-shadow:0 2px 0 #0b0d1c;}
.bs-reroll:disabled{opacity:.4;}
.bs-chestbox{position:relative;width:96px;height:96px;margin:4px auto 8px;display:flex;align-items:center;justify-content:center;}
.bs-chestbox .rays{position:absolute;inset:-14px;background:repeating-conic-gradient(rgba(255,215,80,.32) 0 12deg,transparent 12deg 30deg);border-radius:50%;animation:bsRays 6s linear infinite;-webkit-mask:radial-gradient(circle,#000 30%,transparent 70%);mask:radial-gradient(circle,#000 30%,transparent 70%);}
.bs-chestbox img{position:relative;width:84px;image-rendering:pixelated;animation:bsShake .5s ease-in-out 2;}
.bs-res{font-size:22px;font-weight:900;text-align:center;letter-spacing:1px;}
.bs-res.win{color:#fde047;text-shadow:0 2px 0 #7a4a05,0 0 18px rgba(253,224,71,.4);}
.bs-res.lose{color:#fb7185;text-shadow:0 2px 0 #5a0f1e;}
.bs-reason{text-align:center;font-size:11px;color:#a3abcf;margin:3px 0 10px;}
.bs-stats{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px;}
.bs-stats div{background:#0c0f1f;border:1px solid #262c4a;border-radius:9px;padding:6px 8px;font-size:10px;color:#8b93b5;}
.bs-stats b{display:block;font:900 15px ${FONT_NUM};color:#fff;}
.bs-newrec{text-align:center;font:900 11px ${FONT_NUM};color:#1f1300;background:linear-gradient(90deg,#fde047,#fb923c);border-radius:6px;padding:3px;margin-bottom:8px;letter-spacing:1px;}
.bs-warn{font-size:10.5px;color:#fca5a5;text-align:center;margin-bottom:6px;}
.bs-okmsg{font-size:10.5px;color:#86efac;text-align:center;margin-bottom:6px;}
.bs-dash{position:absolute;right:10px;bottom:16px;width:62px;height:62px;border-radius:50%;border:none;padding:0;cursor:pointer;z-index:12;color:#fff;font-size:10px;font-weight:900;background:radial-gradient(circle at 35% 30%,#5fd0ff,#1b6fd6 60%,#123c8a);box-shadow:0 4px 0 #0a2250,0 0 0 3px rgba(8,10,20,.55),inset 0 2px 0 rgba(255,255,255,.35);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;touch-action:none;transition:transform .05s,box-shadow .05s;}
.bs-dash:active,.bs-dash.press{transform:translateY(3px);box-shadow:0 1px 0 #0a2250,0 0 0 3px rgba(8,10,20,.55),inset 0 2px 0 rgba(255,255,255,.35);}
.bs-dash .cd{position:absolute;inset:0;border-radius:50%;pointer-events:none;}
.bs-dash span{position:relative;font-size:18px;line-height:1;}
.bs-dash em{position:relative;font-style:normal;}
.bs-dash.cool{filter:saturate(.35) brightness(.8);}
.bs-tip{text-align:center;font-size:10.5px;color:#7a83a8;}
`;
    document.head.appendChild(st);
  }

  function fmtTime(s) {
    s = Math.max(0, Math.floor(s));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  function createBulletSurvivorGame({ container, onSaveRecord, getRecord }) {
    const AC = root.SeleneAntiCheat;
    const A = ensureAssets();
    injectStyle();

    let diff = 'adv';
    let dailyMode = false;
    let avatarStyle = null;
    let avatarImg = null;
    let avatarIsPixel = true;
    let petImg = null;
    let rng = Math.random;
    let runToken = null;
    let rafId = null;
    let lastTs = 0;
    let paused = false;
    let modal = null;
    let started = false;
    let ended = false;
    let outro = null;
    let pauseShield = null;
    let S = 3;

    let elapsed = 0;
    let animT = 0;
    let spawnAcc = 0;
    let kills = 0;
    let miniBossSpawned = false;
    let finalBossSpawned = false;
    let bossDefeated = false;
    let shake = 0;
    let hurtFlash = 0;
    let biomeIdx = 0;
    let biomePrev = 0;
    let biomeFade = 1;
    let bossIntro = null;
    let banner = null;
    let batSummonCd = 5;
    let chestsOpened = 0;

    let player = {};
    let own = { w: {}, p: {} };
    let evolved = {};
    let rerolls = 1;
    let enemies = [];
    let bullets = [];
    let enemyBullets = [];
    let gems = [];
    let pickups = [];
    let lightnings = [];
    let particles = [];
    let floatTexts = [];
    let dashGhosts = [];
    let novas = [];
    let booms = [];
    let camX = 0;
    let camY = 0;
    let pet = { x: 0, y: 0 };
    let joy = { active: false, id: null, sx: 0, sy: 0, dx: 0, dy: 0 };
    let keys = {};
    let hudAcc = 0;

    function wl(id) { return own.w[id] || 0; }
    function pl(id) { return own.p[id] || 0; }

    function loadAvatar() {
      const info = AC.getPlayerAvatarInfo(avatarStyle);
      avatarIsPixel = info.isPixel;
      AC.loadAvatarImage(info.uri, (img) => { avatarImg = img; });
    }

    function loadPet() {
      try {
        const D = root.SeleneDrops;
        const p = D && typeof D.getEquippedPet === 'function' ? D.getEquippedPet() : null;
        if (!p) return;
        const img = new Image();
        img.onload = () => { petImg = img; };
        img.src = D.petDataUri(p);
      } catch (_) {}
    }

    function addFloat(text, x, y, color, size, kind) {
      if (floatTexts.length > 70) floatTexts.shift();
      floatTexts.push({ text, x, y, color: color || '#fff', life: 0.75, maxLife: 0.75, size: size || 7, vy: -34, kind: kind || '' });
    }

    function addBurst(x, y, colors, count, spd, grav) {
      const n = count || 8;
      for (let i = 0; i < n; i++) {
        if (particles.length > 320) particles.shift();
        const a = (Math.PI * 2 * i) / n + Math.random() * 0.6;
        const v = (spd || 70) * (0.4 + Math.random() * 0.8);
        particles.push({
          x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (grav ? 30 : 0),
          color: Array.isArray(colors) ? colors[i % colors.length] : colors,
          life: 0.3 + Math.random() * 0.3, max: 0.6, size: Math.random() < 0.35 ? 2 : 1, grav: grav || 0, smoke: false,
        });
      }
    }

    function addSmoke(x, y, n) {
      for (let i = 0; i < (n || 4); i++) {
        if (particles.length > 320) particles.shift();
        particles.push({ x: x + (Math.random() - 0.5) * 8, y: y + (Math.random() - 0.5) * 6, vx: (Math.random() - 0.5) * 18, vy: -10 - Math.random() * 14, color: 'rgba(230,230,240,0.55)', life: 0.45 + Math.random() * 0.2, max: 0.65, size: 3, grav: 0, smoke: true });
      }
    }

    function spawnEnemyBullet(x, y, vx, vy, type, dmg, r) {
      if (enemyBullets.length > 260) return;
      enemyBullets.push({ x, y, vx, vy, r: r || 3.2, type: type || 'blood', dmg: dmg || 12, life: 5 });
    }

    function recalc() {
      const cdMul = Math.pow(0.86, pl('haste'));
      player.speed = 92 * (1 + 0.12 * pl('swift'));
      player.dashMaxCd = 2.8 - 0.4 * pl('swift');
      player.crit = 0.12 + 0.15 * pl('crit');
      player.pierce = pl('crit');
      player.magnet = 46 * (1 + 0.35 * pl('magnet'));
      player.xpMul = 1 + 0.1 * pl('magnet');
      player.armor = 2 * pl('armor');
      const bl = Math.max(1, wl('bolt'));
      player.boltShots = evolved.bolt ? 5 : bl;
      player.boltDmg = Math.round(18 * (1 + 0.15 * (bl - 1)) * (evolved.bolt ? 1.25 : 1));
      player.fireInterval = 0.36 * cdMul * (evolved.bolt ? 0.72 : 1);
      player.orbs = evolved.orb ? 6 : wl('orb');
      player.orbR = evolved.orb ? 40 : 30;
      player.orbDps = 54 * (1 + 0.15 * Math.max(0, wl('orb') - 1)) * (evolved.orb ? 1.6 : 1);
      player.lightLv = wl('lightning');
      player.lightInterval = Math.max(0.7, 1.8 - player.lightLv * 0.18) * cdMul;
      player.novaLv = wl('nova');
      player.novaInterval = Math.max(1.6, 3.4 - 0.3 * player.novaLv) * cdMul;
    }

    function resetWorld() {
      const cfg = DIFF_CFG[diff];
      elapsed = 0; spawnAcc = 0; kills = 0;
      miniBossSpawned = false; finalBossSpawned = false; bossDefeated = false;
      ended = false; outro = null; paused = false; modal = null;
      shake = 0; hurtFlash = 0; biomeIdx = 0; biomePrev = 0; biomeFade = 1;
      bossIntro = null; banner = null; batSummonCd = 5; chestsOpened = 0;
      own = { w: { bolt: 1, orb: 1 }, p: {} };
      evolved = {};
      rerolls = 1;
      player = {
        x: 0, y: 0, r: 5, bodyR: 7,
        hp: cfg.hp, maxHp: cfg.hp, invuln: 0,
        dashCd: 0, dashTime: 0, dashVx: 0, dashVy: 0,
        lv: 1, xp: 0, nextXp: 24,
        fireCd: 0.2, orbAngle: 0, lightCd: 1.2, novaCd: 2,
        facing: 1, moving: false, walkT: 0,
      };
      recalc();
      enemies = []; bullets = []; enemyBullets = []; gems = []; pickups = [];
      lightnings = []; particles = []; floatTexts = []; dashGhosts = []; novas = []; booms = [];
      camX = player.x - VW / 2; camY = player.y - VH / 2;
      pet = { x: player.x - 14, y: player.y + 4 };
      joy = { active: false, id: null, sx: 0, sy: 0, dx: 0, dy: 0 };
    }

    function initGame() {
      const seedStr = dailyMode ? `${AC.getTodaySeedStr()}-survivor-${diff}` : `${Date.now()}-${Math.random()}`;
      rng = AC.createSeededRng(seedStr);
      resetWorld();
      if (pauseShield) pauseShield.setPaused(false);
      // 开局立即刷出一批先遣小怪 + 1 名远程法师，绝不空屏
      for (let i = 0; i < 4; i++) spawnEnemy(i === 0 ? 'mage' : (i % 2 === 0 ? 'bat' : 'slime'));
      started = true;
      runToken = AC.startRun('bullet-survivor', { diff, daily: dailyMode });
      lastTs = performance.now();
      banner = { text: BIOMES[0].name, sub: '撑过 120 秒 · 击败深渊领主', ttl: 2.2, color: BIOMES[0].color };
      hideOverlay();
      updateHud(true);
    }

    function triggerDash() {
      if (!started || ended || outro || paused || modal || player.dashCd > 0) return;
      AC.recordAction(runToken);
      let dx = joy.active ? joy.dx : ((keys.d || keys.D || keys.ArrowRight ? 1 : 0) - (keys.a || keys.A || keys.ArrowLeft ? 1 : 0));
      let dy = joy.active ? joy.dy : ((keys.s || keys.S || keys.ArrowDown ? 1 : 0) - (keys.w || keys.W || keys.ArrowUp ? 1 : 0));
      const mag = Math.hypot(dx, dy);
      if (mag > 0.1) { dx /= mag; dy /= mag; } else { dx = player.facing; dy = 0; }
      player.dashVx = dx * 260;
      player.dashVy = dy * 260;
      player.dashTime = 0.22;
      player.invuln = Math.max(player.invuln, 0.38);
      player.dashCd = player.dashMaxCd;
      addBurst(player.x, player.y + 4, ['#7dd3fc', '#e0f2fe', '#38bdf8'], 10, 60);
      addSmoke(player.x, player.y + 8, 3);
      updateHud(true);
    }

    function spawnPos() {
      const side = Math.floor(rng() * 4);
      const m = 18;
      if (side === 0) return { x: camX + rng() * VW, y: camY - m };
      if (side === 1) return { x: camX + VW + m, y: camY + rng() * VH };
      if (side === 2) return { x: camX + rng() * VW, y: camY + VH + m };
      return { x: camX - m, y: camY + rng() * VH };
    }

    function spawnEnemy(forceType) {
      const cfg = DIFF_CFG[diff];
      const tScale = 1 + elapsed * 0.014;
      let kind = forceType;
      if (!kind) {
        const roll = rng();
        if (elapsed > 65 && roll < 0.16) kind = 'oni';
        else if (elapsed > 28 && roll < 0.34) kind = 'charger';
        else if (elapsed > 6 && roll < 0.58) kind = 'mage';
        else if (roll < 0.79) kind = 'bat';
        else kind = 'slime';
      }
      const isBoss = kind === 'miniboss' || kind === 'finalboss';
      const pos = isBoss ? { x: player.x, y: camY - 30 } : spawnPos();
      const d = EDEF[kind];
      const elite = !isBoss && !forceType && elapsed > 30 && rng() < 0.05;
      const hp = Math.round(d.hp * cfg.enemyHpMul * tScale * (elite ? 3.2 : 1));
      enemies.push({
        kind, x: pos.x, y: pos.y, r: d.r * (elite ? 1.15 : 1),
        hp, maxHp: hp,
        spd: d.spd * cfg.enemySpdMul * (elite ? 0.9 : 1),
        dmg: d.dmg, xp: d.xp * (elite ? 3 : 1),
        shootCd: (d.shootCd + (kind === 'mage' ? rng() * 0.9 : kind === 'charger' ? rng() * 0.8 : 0)) / cfg.shootRateMul,
        chargeState: 0, dashState: 0, dashVx: 0, dashVy: 0, lockAngle: 0,
        spiralAngle: 0, hitFlash: 0, kbx: 0, kby: 0, slow: 0, freeze: 0,
        elite, boss: isBoss, phase: rng() * 10, facing: 1, introLock: isBoss ? 2.4 : 0, enraged: false,
      });
      if (isBoss) {
        const final = kind === 'finalboss';
        bossIntro = { t: 0, dur: 2.4, name: d.name, sub: final ? 'FINAL BOSS · 狂暴螺旋弹幕' : 'MINI BOSS · 骸骨螺旋法阵', color: final ? '#ff3050' : '#c084fc' };
        shake = Math.max(shake, 6);
      }
    }

    // ---------- 升级 / 进化 ----------
    function evoReady(id) {
      return !evolved[id] && wl(id) >= WEAPONS[id].max && pl(EVOS[id].pass) >= 1;
    }

    function buildOffers(n) {
      const offers = [];
      for (const id of Object.keys(EVOS)) if (evoReady(id)) offers.push({ type: 'evo', id });
      const pool = [];
      for (const id of Object.keys(WEAPONS)) {
        const lv = wl(id);
        if (evolved[id] || lv >= WEAPONS[id].max) continue;
        pool.push({ type: lv ? 'wup' : 'wnew', id });
      }
      for (const id of Object.keys(PASSIVES)) if (pl(id) < PASSIVES[id].max) pool.push({ type: 'pup', id });
      while (offers.length < n && pool.length) offers.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
      if (offers.length < n) offers.push({ type: 'heal', id: 'heal' });
      return offers.slice(0, n);
    }

    function offerInfo(o) {
      if (o.type === 'evo') return { name: EVOS[o.id].name, desc: EVOS[o.id].desc, tag: '进化', cls: 'evo', icon: spriteUrl(A.iconGold[o.id], 3), lv: '★MAX' };
      if (o.type === 'heal') return { name: '应急药剂', desc: '立即回复 38 HP，生命上限 +12', tag: '回复', cls: 'heal', icon: spriteUrl(A.icons.heal, 3), lv: '' };
      if (o.type === 'wnew' || o.type === 'wup') {
        const W = WEAPONS[o.id];
        const lv = wl(o.id);
        const pair = PASSIVES[EVOS[o.id].pass].name;
        return { name: W.name, desc: o.type === 'wnew' ? `${W.intro}` : W.up, tag: o.type === 'wnew' ? '新武器' : '升级', cls: o.type === 'wnew' ? 'new' : 'up', icon: spriteUrl(A.icons[o.id], 3), lv: lv ? `Lv${lv}→${lv + 1}` : 'NEW', hint: `满级 + ${pair} → 进化「${EVOS[o.id].name}」` };
      }
      const P = PASSIVES[o.id];
      const lv = pl(o.id);
      const evoW = Object.keys(EVOS).find((k) => EVOS[k].pass === o.id);
      return { name: P.name, desc: P.desc, tag: '被动', cls: 'pas', icon: spriteUrl(A.icons[o.id], 3), lv: lv ? `Lv${lv}→${lv + 1}` : 'NEW', hint: evoW ? `可进化 ${WEAPONS[evoW].name}` : '' };
    }

    function applyOffer(o) {
      AC.recordAction(runToken);
      if (o.type === 'evo') {
        evolved[o.id] = true;
        banner = { text: `✦ 进化：${EVOS[o.id].name}`, sub: EVOS[o.id].desc, ttl: 2.4, color: '#fde047' };
        addBurst(player.x, player.y, ['#fde047', '#fff7c2', '#f59e0b'], 26, 110);
        shake = Math.max(shake, 4);
      } else if (o.type === 'wnew' || o.type === 'wup') {
        own.w[o.id] = wl(o.id) + 1;
      } else if (o.type === 'pup') {
        own.p[o.id] = pl(o.id) + 1;
        if (o.id === 'armor') { player.maxHp += 10; player.hp += 10; }
      } else {
        player.maxHp += 12;
        player.hp = Math.min(player.maxHp, player.hp + 38);
        addFloat('+38 HP', player.x, player.y - 18, '#4ade80', 9);
      }
      recalc();
      updateHud(true);
    }

    function ownedIconsHtml() {
      const parts = [];
      for (const id of Object.keys(WEAPONS)) {
        if (!wl(id)) continue;
        parts.push(`<span class="${evolved[id] ? 'g' : ''}"><img src="${spriteUrl(evolved[id] ? A.iconGold[id] : A.icons[id], 3)}" alt=""><i>${evolved[id] ? '★' : wl(id)}</i></span>`);
      }
      for (const id of Object.keys(PASSIVES)) {
        if (!pl(id)) continue;
        parts.push(`<span><img src="${spriteUrl(A.icons[id], 3)}" alt=""><i>${pl(id)}</i></span>`);
      }
      return parts.join('');
    }

    function lockOverlayBriefly(ov) {
      // 升级弹窗弹出时手指往往还按在画布上，短暂屏蔽点击避免误选
      ov.classList.add('lock');
      setTimeout(() => { if (ov) ov.classList.remove('lock'); }, 380);
    }

    function openLevelUp() {
      modal = 'level';
      joy.active = false; joy.dx = 0; joy.dy = 0;
      let offers = buildOffers(3);
      const ov = container.querySelector('#bsOverlay');
      const draw = () => {
        ov.innerHTML = `
          <div class="bs-panel">
            <div class="bs-lvhead"><span class="bs-lvbadge">LEVEL UP</span><span class="bs-lvnum">Lv.${player.lv}</span></div>
            <div class="bs-lvsub">选择一项强化 · 满级武器搭配对应被动即可进化</div>
            <div class="bs-cards">
              ${offers.map((o, i) => {
                const info = offerInfo(o);
                return `<button class="bs-card ${info.cls === 'evo' ? 'evo' : ''}" data-i="${i}" style="animation-delay:${i * 70}ms">
                  <span class="bs-ic"><img src="${info.icon}" alt=""></span>
                  <span class="bs-ct"><b><span class="bs-tag ${info.cls}">${info.tag}</span>${info.name}</b><small>${info.desc}</small>${info.hint ? `<div class="bs-hint">${info.hint}</div>` : ''}</span>
                  <span class="bs-lvl">${info.lv}</span>
                </button>`;
              }).join('')}
            </div>
            <div class="bs-foot"><div class="bs-own">${ownedIconsHtml()}</div><button class="bs-reroll" ${rerolls > 0 ? '' : 'disabled'}>🎲 重随 ×${rerolls}</button></div>
          </div>`;
        ov.querySelectorAll('.bs-card').forEach((btn) => {
          btn.onclick = () => {
            applyOffer(offers[Number(btn.dataset.i)]);
            modal = null;
            hideOverlay();
            lastTs = performance.now();
          };
        });
        const rr = ov.querySelector('.bs-reroll');
        rr.onclick = () => {
          if (rerolls <= 0) return;
          rerolls -= 1;
          offers = buildOffers(3);
          draw();
        };
      };
      ov.style.display = 'flex';
      draw();
      lockOverlayBriefly(ov);
    }

    function openChest() {
      modal = 'chest';
      chestsOpened += 1;
      joy.active = false; joy.dx = 0; joy.dy = 0;
      const evoId = Object.keys(EVOS).find((k) => evoReady(k));
      const offer = evoId ? { type: 'evo', id: evoId } : buildOffers(1)[0];
      const info = offerInfo(offer);
      const bonusXp = 20 + Math.floor(elapsed / 3);
      const ov = container.querySelector('#bsOverlay');
      ov.style.display = 'flex';
      ov.innerHTML = `
        <div class="bs-panel" style="text-align:center">
          <div class="bs-lvhead"><span class="bs-lvbadge">TREASURE</span></div>
          <div class="bs-chestbox"><div class="rays"></div><img src="${spriteUrl(A.spr.chest[1], 6)}" alt=""></div>
          <div class="bs-lvsub">宝箱开启！${evoId ? '进化条件达成！' : '随机获得一项强化'}</div>
          <div class="bs-cards"><div class="bs-card ${info.cls === 'evo' ? 'evo' : ''}" style="cursor:default">
            <span class="bs-ic"><img src="${info.icon}" alt=""></span>
            <span class="bs-ct"><b><span class="bs-tag ${info.cls}">${info.tag}</span>${info.name}</b><small>${info.desc} · 额外经验 +${bonusXp}</small></span>
            <span class="bs-lvl">${info.lv}</span>
          </div></div>
          <div style="margin-top:10px"><button class="bs-go" id="bsChestOk">收下 ▶</button></div>
        </div>`;
      lockOverlayBriefly(ov);
      ov.querySelector('#bsChestOk').onclick = () => {
        applyOffer(offer);
        modal = null;
        hideOverlay();
        lastTs = performance.now();
        gainXp(bonusXp);
      };
    }

    function gainXp(v) {
      player.xp += v * player.xpMul;
      if (player.xp >= player.nextXp && !modal) {
        player.xp -= player.nextXp;
        player.lv += 1;
        player.nextXp = Math.round(player.nextXp * 1.38 + 12);
        addBurst(player.x, player.y, ['#fde047', '#7dd3fc', '#ffffff'], 18, 90);
        openLevelUp();
      }
    }

    function hurtPlayer(dmg) {
      if (player.invuln > 0 || ended || outro || !started) return;
      const real = Math.max(1, Math.round(dmg - player.armor));
      player.hp -= real;
      player.invuln = 0.6;
      shake = Math.max(shake, 5);
      hurtFlash = 0.3;
      addBurst(player.x, player.y, ['#f43f5e', '#fecdd3', '#9f1239'], 12, 80);
      addFloat(`-${real}`, player.x, player.y - 16, '#ff4d6d', 10, 'hurt');
      updateHud(true);
      if (player.hp <= 0) {
        player.hp = 0;
        outro = { t: 1.1, won: false, reason: '被密集弹幕击溃' };
        addBurst(player.x, player.y, ['#ffffff', '#fb7185', '#fde047'], 36, 140, 0);
        addSmoke(player.x, player.y, 8);
        shake = 9;
      }
    }

    function enemyColors(kind) {
      const pal = SPR_DATA[kind].pal;
      return [pal.b || pal.a, pal.c || pal.b, pal.a];
    }

    function killEnemy(idx) {
      const e = enemies[idx];
      if (!e) return;
      kills += 1;
      const big = e.boss || e.elite;
      addBurst(e.x, e.y, enemyColors(e.kind), big ? 30 : 12, big ? 130 : 80, 120);
      addSmoke(e.x, e.y, big ? 8 : 3);
      if (big) shake = Math.max(shake, e.boss ? 10 : 4);
      const tier = e.xp >= 40 ? 2 : e.xp >= 14 ? 1 : 0;
      if (e.boss) {
        for (let k = 0; k < 10; k++) {
          const a = (Math.PI * 2 * k) / 10;
          gems.push({ x: e.x, y: e.y, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70, val: Math.round(e.xp / 10), tier: 2, mag: false });
        }
      } else {
        gems.push({ x: e.x, y: e.y, vx: (Math.random() - 0.5) * 30, vy: -30, val: e.xp, tier, mag: false });
      }
      const lowHpBoost = player.hp < player.maxHp * 0.55 ? 0.05 : 0;
      if (e.kind === 'miniboss') {
        pickups.push({ kind: 'chest', x: e.x, y: e.y, life: 60 });
        pickups.push({ kind: 'potion', x: e.x + 16, y: e.y, heal: 35, life: 22 });
      } else if (e.elite) {
        if (rng() < 0.45) pickups.push({ kind: 'chest', x: e.x, y: e.y, life: 40 });
        else pickups.push({ kind: 'potion', x: e.x, y: e.y, heal: 30, life: 22 });
      } else if (e.kind === 'oni' && rng() < 0.12) {
        pickups.push({ kind: 'chest', x: e.x, y: e.y, life: 40 });
      } else if (e.kind === 'oni' && rng() < 0.35 + lowHpBoost) {
        pickups.push({ kind: 'potion', x: e.x + 6, y: e.y, heal: 30, life: 20 });
      } else if (e.kind !== 'finalboss' && rng() < 0.09 + lowHpBoost) {
        pickups.push({ kind: 'heart', x: e.x + (rng() - 0.5) * 10, y: e.y, heal: 18, life: 18 });
      } else if (!e.boss && rng() < 0.012) {
        pickups.push({ kind: 'magnet', x: e.x, y: e.y, life: 20 });
      }

      // 毒液史莱姆亡语分裂弹幕（15s 后或极难/极限立即生效）
      if (e.kind === 'slime' && (elapsed > 15 || diff !== 'adv')) {
        const spd = DIFF_CFG[diff].eBulletSpd * 0.78;
        for (let k = 0; k < 4; k++) {
          const a = Math.PI / 4 + (Math.PI / 2) * k;
          spawnEnemyBullet(e.x, e.y, Math.cos(a) * spd, Math.sin(a) * spd, 'poison', 10);
        }
      }
      enemies.splice(idx, 1);
      if (e.kind === 'finalboss') {
        bossDefeated = true;
        for (const o of enemies) { addBurst(o.x, o.y, enemyColors(o.kind), 8, 70, 80); kills += 1; }
        enemies.length = 0;
        enemyBullets.length = 0;
        player.invuln = 9;
        outro = { t: 1.6, won: true, reason: '击破深渊弹幕领主！' };
        booms.push({ x: e.x, y: e.y, r: 0, max: 120, life: 0.6, maxLife: 0.6, color: 'rgba(255,240,200,' });
      }
    }

    function damageEnemy(e, idx, dmg, crit, kx, ky, silent) {
      e.hp -= dmg;
      e.hitFlash = 0.12;
      if (!e.boss && (kx || ky)) { e.kbx += kx; e.kby += ky; }
      if (!silent) addFloat(String(Math.round(dmg)), e.x + (Math.random() - 0.5) * 8, e.y - e.r - 4, crit ? '#fde047' : '#ffffff', crit ? 10 : 7, crit ? 'crit' : '');
      if (e.hp <= 0) killEnemy(idx);
    }

    function finishGame(won, reason) {
      if (ended) return;
      ended = true;
      outro = null;
      const diffMult = AC.DIFFS.find((d) => d.id === diff)?.mult || 1;
      const score = Math.round((Math.min(SURVIVE_GOAL, elapsed) * 14 + kills * 18 + (won ? 800 : 0)) * diffMult);
      const check = AC.finishRun(runToken, { won, score, minSeconds: won ? 45 : 3, minActions: won ? 8 : 1, maxScorePerSec: 180 });

      const rec = getRecord() || {};
      const bestSec = Math.max(rec.bestSec || 0, Math.floor(elapsed));
      const bestScore = Math.max(rec.bestScore || 0, check.valid ? score : 0);
      const newRecord = check.valid && score > (rec.bestScore || 0);
      const diffRank = { adv: 1, hard: 2, extreme: 3 };
      const clearedHard = won && (diff === 'hard' || diff === 'extreme');
      const evoNames = Object.keys(evolved).map((k) => EVOS[k].name);
      if (check.valid) {
        onSaveRecord({
          bestSec,
          bestScore,
          clears: (rec.clears || 0) + (won ? 1 : 0),
          highestDiff: won && (diffRank[diff] > (diffRank[rec.highestDiff] || 0)) ? diff : (rec.highestDiff || ''),
          clearedNew: clearedHard,
          lastDiff: diff,
          score,
          bestKills: Math.max(rec.bestKills || 0, kills),
          bestLevel: Math.max(rec.bestLevel || 0, player.lv),
          evolutions: Math.max(rec.evolutions || 0, evoNames.length),
        });
      }

      const ov = container.querySelector('#bsOverlay');
      ov.style.display = 'flex';
      ov.innerHTML = `
        <div class="bs-panel">
          <div class="bs-res ${won ? 'win' : 'lose'}">${won ? '🏆 弹幕生还！' : '💀 阵亡倒下'}</div>
          <div class="bs-reason">${reason}</div>
          ${newRecord ? '<div class="bs-newrec">★ NEW RECORD ★</div>' : ''}
          <div class="bs-stats">
            <div>存活时间<b>${fmtTime(elapsed)}</b></div>
            <div>最终等级<b style="color:#7dd3fc">Lv.${player.lv}</b></div>
            <div>击杀总数<b style="color:#fca5a5">${kills}</b></div>
            <div>本局得分<b style="color:#fde047">${score}</b></div>
          </div>
          <div class="bs-foot" style="margin:0 0 8px;justify-content:center"><div class="bs-own">${ownedIconsHtml()}</div></div>
          ${evoNames.length ? `<div class="bs-okmsg">✦ 已进化：${evoNames.join('、')}</div>` : ''}
          ${!check.valid ? `<div class="bs-warn">⚠️ ${check.reason}</div>` : ''}
          ${clearedHard && check.valid ? '<div class="bs-okmsg">🎁 高难通关已触发盲盒掉落判定！</div>' : ''}
          <div style="font-size:10px;color:#7a83a8;text-align:center;margin-bottom:8px">历史最佳 ${bestSec}s · ${bestScore} 分 · 通关 ${(rec.clears || 0) + (won && check.valid ? 1 : 0)} 次</div>
          <button class="bs-go" id="bsRestartBtn">↻ 再来一局</button>
        </div>`;
      lockOverlayBriefly(ov);
      ov.querySelector('#bsRestartBtn').onclick = initGame;
      updateHud(true);
    }

    function showStart() {
      started = false;
      ended = false;
      outro = null;
      modal = null;
      resetWorld();
      const rec = getRecord() || {};
      const ov = container.querySelector('#bsOverlay');
      ov.style.display = 'flex';
      const mons = ['slime', 'bat', 'mage', 'charger', 'oni', 'finalboss'].map((k) => `<img src="${spriteUrl(A.spr[k][0], k === 'finalboss' ? 2 : 2)}" style="height:${k === 'finalboss' ? 46 : k === 'oni' ? 38 : 28}px" alt="">`).join('');
      const dLabel = (AC.DIFFS.find((d) => d.id === diff) || {}).label || '';
      ov.innerHTML = `
        <div class="bs-panel">
          <div class="bs-title">弹幕幸存者</div>
          <div class="bs-sub">BULLET SURVIVOR · ${dLabel}${dailyMode ? ' · 每日挑战' : ''}</div>
          <div class="bs-mons">${mons}</div>
          <div class="bs-how">
            <div>🕹 <span>按住画布任意处拖动 = <b>虚拟摇杆</b></span></div>
            <div>✨ <span>武器<b>自动射击</b>，拾取经验宝石升级构筑</span></div>
            <div>💨 <span>右下<b>闪避</b>键 / 空格：冲刺并短暂无敌</span></div>
            <div>📦 <span>精英怪/Boss 掉<b>宝箱</b>：满级武器+配对被动=进化</span></div>
          </div>
          <div class="bs-best">
            <div>最长存活<b>${rec.bestSec || 0}s</b></div>
            <div>最高得分<b>${rec.bestScore || 0}</b></div>
            <div>通关次数<b>${rec.clears || 0}</b></div>
          </div>
          <button class="bs-go" id="bsStartBtn">▶ 开始挑战</button>
        </div>`;
      ov.querySelector('#bsStartBtn').onclick = initGame;
      updateHud(true);
    }

    function hideOverlay() {
      const ov = container.querySelector('#bsOverlay');
      if (ov) { ov.style.display = 'none'; ov.innerHTML = ''; }
    }

    const dashBtnEl = () => container.querySelector('#bsDashBtn');
    function updateHud() {
      const b = dashBtnEl();
      if (!b) return;
      const cd = player.dashCd || 0;
      const frac = player.dashMaxCd ? cd / player.dashMaxCd : 0;
      const cdEl = b.querySelector('.cd');
      const em = b.querySelector('em');
      if (cd > 0) {
        b.classList.add('cool');
        cdEl.style.background = `conic-gradient(rgba(5,8,20,.65) ${frac * 360}deg, transparent 0)`;
        em.textContent = `${cd.toFixed(1)}s`;
      } else {
        b.classList.remove('cool');
        cdEl.style.background = 'none';
        em.textContent = '闪避';
      }
    }

    // ---------- 主循环逻辑 ----------
    function nearestEnemy(x, y, maxD) {
      let best = null; let bd = maxD * maxD;
      for (const e of enemies) {
        const d = (e.x - x) ** 2 + (e.y - y) ** 2;
        if (d < bd) { bd = d; best = e; }
      }
      return best;
    }

    function updateFx(dt) {
      for (let i = lightnings.length - 1; i >= 0; i--) { lightnings[i].ttl -= dt; if (lightnings[i].ttl <= 0) lightnings.splice(i, 1); }
      for (let i = dashGhosts.length - 1; i >= 0; i--) { dashGhosts[i].life -= dt; if (dashGhosts[i].life <= 0) dashGhosts.splice(i, 1); }
      for (let i = booms.length - 1; i >= 0; i--) {
        const b = booms[i];
        b.life -= dt;
        b.r = b.max * (1 - b.life / b.maxLife);
        if (b.life <= 0) booms.splice(i, 1);
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.vy += p.grav * dt;
        p.vx *= 0.96; if (!p.grav) p.vy *= 0.96;
        p.life -= dt;
        if (p.smoke) p.size += dt * 8;
        if (p.life <= 0) particles.splice(i, 1);
      }
      for (let i = floatTexts.length - 1; i >= 0; i--) {
        const f = floatTexts[i];
        f.y += f.vy * dt; f.vy *= 0.92; f.life -= dt;
        if (f.life <= 0) floatTexts.splice(i, 1);
      }
      if (banner) { banner.ttl -= dt; if (banner.ttl <= 0) banner = null; }
      if (shake > 0) shake = Math.max(0, shake - dt * 30);
      if (hurtFlash > 0) hurtFlash = Math.max(0, hurtFlash - dt);
      if (biomeFade < 1) biomeFade = Math.min(1, biomeFade + dt / 1.6);
    }

    function step(dt) {
      if (!started || ended || paused || modal) return;
      if (outro) {
        updateFx(dt);
        outro.t -= dt;
        if (outro.t <= 0) finishGame(outro.won, outro.reason);
        return;
      }
      elapsed += dt;
      const cfg = DIFF_CFG[diff];
      if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
      if (player.dashCd > 0) player.dashCd = Math.max(0, player.dashCd - dt);
      if (bossIntro) { bossIntro.t += dt; if (bossIntro.t >= bossIntro.dur) bossIntro = null; }

      const bi = elapsed >= 80 ? 2 : elapsed >= 40 ? 1 : 0;
      if (bi !== biomeIdx) {
        biomePrev = biomeIdx; biomeIdx = bi; biomeFade = 0;
        banner = { text: `进入 ${BIOMES[bi].name}`, sub: bi === 2 ? '深渊之主即将苏醒…' : '敌人愈发凶猛', ttl: 2.4, color: BIOMES[bi].color };
      }

      // 玩家移动 / 冲刺
      player.moving = false;
      if (player.dashTime > 0) {
        player.dashTime -= dt;
        player.x += player.dashVx * dt;
        player.y += player.dashVy * dt;
        if (dashGhosts.length < 12) dashGhosts.push({ x: player.x, y: player.y, life: 0.22, facing: player.facing });
      } else {
        let mx = 0; let my = 0;
        if (keys.ArrowUp || keys.w || keys.W) my -= 1;
        if (keys.ArrowDown || keys.s || keys.S) my += 1;
        if (keys.ArrowLeft || keys.a || keys.A) mx -= 1;
        if (keys.ArrowRight || keys.d || keys.D) mx += 1;
        if (joy.active) { mx = joy.dx; my = joy.dy; }
        const mag = Math.hypot(mx, my);
        if (mag > 0.05) {
          mx /= Math.max(1, mag); my /= Math.max(1, mag);
          if (Math.abs(mx) > 0.1) player.facing = mx > 0 ? 1 : -1;
          player.x += mx * player.speed * dt;
          player.y += my * player.speed * dt;
          player.moving = true;
          player.walkT += dt * (4 + mag * 6);
        }
      }
      camX += (player.x - VW / 2 - camX) * Math.min(1, dt * 9);
      camY += (player.y - VH / 2 - camY) * Math.min(1, dt * 9);
      const pb = player.x - 14 * player.facing;
      pet.x += (pb - pet.x) * Math.min(1, dt * 5);
      pet.y += (player.y + 4 - pet.y) * Math.min(1, dt * 5);

      // 刷怪节奏（全程保持战斗密度，Boss 登场演出期间暂缓）
      const spawnInterval = Math.max(0.28, (0.92 - elapsed * 0.0052) / cfg.spawnMul);
      if (!bossIntro) spawnAcc += dt;
      while (spawnAcc >= spawnInterval) {
        spawnAcc -= spawnInterval;
        if (enemies.length < 48) spawnEnemy();
      }
      if (!miniBossSpawned && elapsed >= 45) { miniBossSpawned = true; spawnEnemy('miniboss'); }
      if (!finalBossSpawned && elapsed >= 100) { finalBossSpawned = true; spawnEnemy('finalboss'); }
      if (elapsed >= SURVIVE_GOAL && !enemies.some((e) => e.kind === 'finalboss') && !bossDefeated) {
        player.invuln = 9;
        outro = { t: 1.2, won: true, reason: '成功撑过 120 秒弹幕潮！' };
        enemyBullets.length = 0;
        return;
      }

      // 魔导飞弹：自动锁定最近目标
      player.fireCd -= dt;
      if (player.fireCd <= 0 && enemies.length) {
        const target = nearestEnemy(player.x, player.y, 260);
        if (target) {
          player.fireCd = player.fireInterval;
          const baseA = Math.atan2(target.y - player.y, target.x - player.x);
          const n = player.boltShots;
          for (let i = 0; i < n; i++) {
            const a = baseA + (n === 1 ? 0 : (i - (n - 1) / 2) * 0.16);
            const isCrit = rng() < player.crit;
            if (bullets.length > 140) bullets.shift();
            bullets.push({ x: player.x, y: player.y - 4, vx: Math.cos(a) * 220, vy: Math.sin(a) * 220, dmg: Math.round(player.boltDmg * (isCrit ? 1.85 : 1)), crit: isCrit, pierce: player.pierce, hit: [], life: 1.3 });
          }
        }
      }

      // 链式落雷 / 雷霆审判
      if (player.lightLv > 0) {
        player.lightCd -= dt;
        if (player.lightCd <= 0 && enemies.length) {
          player.lightCd = player.lightInterval;
          const onScreen = enemies.filter((e) => e.x > camX - 10 && e.x < camX + VW + 10 && e.y > camY - 10 && e.y < camY + VH + 10);
          const pool = onScreen.length ? onScreen : enemies;
          const lDmg = 34 + player.lightLv * 18;
          for (let k = 0; k < Math.min(player.lightLv, pool.length); k++) {
            let target = pool[Math.floor(rng() * pool.length)];
            if (!target || target.hp <= 0) continue;
            let fromX = target.x + (rng() - 0.5) * 30;
            let fromY = target.y - 150;
            const chained = [];
            for (let j = 0; j < (evolved.lightning ? 4 : 1) && target; j++) {
              lightnings.push(makeBolt(fromX, fromY, target.x, target.y));
              booms.push({ x: target.x, y: target.y, r: 0, max: 14, life: 0.2, maxLife: 0.2, color: 'rgba(255,240,120,' });
              const dmg = j === 0 ? lDmg : lDmg * 0.65;
              const idx = enemies.indexOf(target);
              chained.push(target);
              fromX = target.x; fromY = target.y;
              if (idx >= 0) damageEnemy(target, idx, dmg, false, 0, 0);
              let next = null; let bd = 70 * 70;
              for (const e of enemies) {
                if (chained.indexOf(e) >= 0) continue;
                const d = (e.x - fromX) ** 2 + (e.y - fromY) ** 2;
                if (d < bd) { bd = d; next = e; }
              }
              target = next;
            }
          }
        }
      }

      if (outro) { updateFx(dt); return; }

      // 冰霜新星 / 绝对零度
      if (player.novaLv > 0) {
        player.novaCd -= dt;
        if (player.novaCd <= 0) {
          player.novaCd = player.novaInterval;
          novas.push({ x: player.x, y: player.y, r: 4, max: 50 + 8 * player.novaLv + (evolved.nova ? 16 : 0), life: 0.45, maxLife: 0.45, dmg: 20 + 10 * player.novaLv, hit: [] });
        }
      }
      for (let i = novas.length - 1; i >= 0; i--) {
        const nv = novas[i];
        nv.life -= dt;
        nv.r = 4 + (nv.max - 4) * (1 - nv.life / nv.maxLife);
        for (let ei = enemies.length - 1; ei >= 0; ei--) {
          const e = enemies[ei];
          if (!e || nv.hit.indexOf(e) >= 0) continue;
          if (Math.hypot(e.x - nv.x, e.y - nv.y) < nv.r + e.r) {
            nv.hit.push(e);
            if (evolved.nova && !e.boss) e.freeze = 1.2; else e.slow = 1.5;
            damageEnemy(e, ei, nv.dmg, false, 0, 0);
          }
        }
        if (evolved.nova) {
          for (let bi2 = enemyBullets.length - 1; bi2 >= 0; bi2--) {
            const eb = enemyBullets[bi2];
            if (Math.hypot(eb.x - nv.x, eb.y - nv.y) < nv.r) {
              addBurst(eb.x, eb.y, ['#bfefff', '#ffffff'], 3, 40);
              enemyBullets.splice(bi2, 1);
            }
          }
        }
        if (nv.life <= 0) novas.splice(i, 1);
      }

      if (outro) { updateFx(dt); return; }

      // 环绕光刃
      player.orbAngle += dt * (3.2 + player.orbs * 0.35);
      for (let oi = 0; oi < player.orbs; oi++) {
        const a = player.orbAngle + (Math.PI * 2 * oi) / player.orbs;
        const ox = player.x + Math.cos(a) * player.orbR;
        const oy = player.y + Math.sin(a) * player.orbR;
        for (let ei = enemies.length - 1; ei >= 0; ei--) {
          const e = enemies[ei];
          if (!e) continue;
          if (Math.abs(e.x - ox) > e.r + 7 || Math.abs(e.y - oy) > e.r + 7) continue;
          if (Math.hypot(e.x - ox, e.y - oy) < e.r + 6) {
            e.hp -= player.orbDps * dt;
            e.hitFlash = Math.max(e.hitFlash, 0.06);
            if (!e.boss) { e.kbx += Math.cos(a) * 60 * dt * 10; e.kby += Math.sin(a) * 60 * dt * 10; }
            if (Math.random() < dt * 6) addBurst(ox, oy, evolved.orb ? '#fde047' : '#8fd8ff', 2, 50);
            if (e.hp <= 0) killEnemy(ei);
          }
        }
      }

      if (outro) { updateFx(dt); return; }

      // 玩家飞弹
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
        if (b.life <= 0) { bullets.splice(i, 1); continue; }
        let removed = false;
        for (let ei = enemies.length - 1; ei >= 0; ei--) {
          const e = enemies[ei];
          if (!e || b.hit.indexOf(e) >= 0) continue;
          if (Math.abs(e.x - b.x) > e.r + 4 || Math.abs(e.y - b.y) > e.r + 4) continue;
          if (Math.hypot(e.x - b.x, e.y - b.y) < e.r + 3) {
            b.hit.push(e);
            const kb = 0.35;
            addBurst(b.x, b.y, b.crit ? ['#fde047', '#ffffff'] : ['#7dd3fc', '#ffffff'], 4, 60);
            damageEnemy(e, ei, b.dmg, b.crit, b.vx * kb, b.vy * kb);
            if (evolved.bolt) {
              booms.push({ x: b.x, y: b.y, r: 0, max: 20, life: 0.22, maxLife: 0.22, color: 'rgba(255,170,60,' });
              for (let ej = enemies.length - 1; ej >= 0; ej--) {
                const o = enemies[ej];
                if (!o || o === e) continue;
                if (Math.hypot(o.x - b.x, o.y - b.y) < 20 + o.r) damageEnemy(o, ej, b.dmg * 0.6, false, 0, 0, true);
              }
            }
            if (b.pierce > 0) b.pierce -= 1;
            else { bullets.splice(i, 1); removed = true; break; }
          }
        }
        if (removed) continue;
      }

      if (outro) { updateFx(dt); return; }

      // 敌方弹幕
      for (let i = enemyBullets.length - 1; i >= 0; i--) {
        const eb = enemyBullets[i];
        eb.x += eb.vx * dt; eb.y += eb.vy * dt; eb.life -= dt;
        const dx = eb.x - player.x; const dy = eb.y - player.y;
        if (eb.life <= 0 || Math.abs(dx) > 300 || Math.abs(dy) > 340) { enemyBullets.splice(i, 1); continue; }
        if (dx * dx + dy * dy < (eb.r + player.r) ** 2) {
          enemyBullets.splice(i, 1);
          hurtPlayer(eb.dmg);
          if (outro) return;
        }
      }

      // 敌人 AI：移动 + 主动弹幕攻击 + 冲锋预警
      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
        if (e.slow > 0) e.slow -= dt;
        e.x += e.kbx * dt; e.y += e.kby * dt;
        e.kbx *= Math.pow(0.0005, dt); e.kby *= Math.pow(0.0005, dt);
        if (e.freeze > 0) { e.freeze -= dt; continue; }
        if (e.introLock > 0) e.introLock -= dt;
        const dx = player.x - e.x;
        const dy = player.y - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        const ang = Math.atan2(dy, dx);
        const spd = e.spd * (e.slow > 0 ? 0.55 : 1);
        if (Math.abs(dx) > 1) e.facing = dx > 0 ? 1 : -1;

        if (!e.boss && dist > 380) {
          const p = spawnPos();
          e.x = p.x; e.y = p.y;
          continue;
        }

        if (e.kind === 'charger') {
          if (e.dashState > 0) {
            e.dashState -= dt;
            e.x += e.dashVx * dt; e.y += e.dashVy * dt;
            if (Math.random() < dt * 20) addSmoke(e.x, e.y + 6, 1);
          } else if (e.chargeState > 0) {
            e.chargeState -= dt;
            if (e.chargeState <= 0) {
              e.dashState = 0.42;
              e.dashVx = Math.cos(e.lockAngle) * 185;
              e.dashVy = Math.sin(e.lockAngle) * 185;
            }
          } else {
            e.x += (dx / dist) * spd * dt; e.y += (dy / dist) * spd * dt;
            e.shootCd -= dt;
            if (e.shootCd <= 0 && dist < 165) {
              e.chargeState = 0.65;
              e.lockAngle = ang;
              e.shootCd = 2.6 / cfg.shootRateMul;
            }
          }
        } else if (e.kind === 'mage') {
          if (dist > 90) { e.x += (dx / dist) * spd * dt; e.y += (dy / dist) * spd * dt; }
          else if (dist < 58) { e.x -= (dx / dist) * spd * 0.6 * dt; e.y -= (dy / dist) * spd * 0.6 * dt; }
          if (e.chargeState > 0) {
            e.chargeState -= dt;
            if (e.chargeState <= 0) {
              const shots = cfg.fanShots + (e.elite ? 2 : 0);
              for (let s = 0; s < shots; s++) {
                const a = ang + (shots === 1 ? 0 : (s - (shots - 1) / 2) * 0.24);
                spawnEnemyBullet(e.x, e.y - 4, Math.cos(a) * cfg.eBulletSpd, Math.sin(a) * cfg.eBulletSpd, 'fire', 12, 3.4);
              }
            }
          } else {
            e.shootCd -= dt;
            if (e.shootCd <= 0 && dist < 220) {
              e.chargeState = 0.52;
              e.shootCd = (2.2 + rng() * 0.6) / cfg.shootRateMul;
            }
          }
        } else if (e.kind === 'oni') {
          e.x += (dx / dist) * spd * dt; e.y += (dy / dist) * spd * dt;
          if (e.chargeState > 0) {
            e.chargeState -= dt;
            if (e.chargeState <= 0) {
              const n = diff === 'adv' ? 6 : 8;
              for (let k = 0; k < n; k++) {
                const a = (Math.PI * 2 * k) / n + elapsed;
                spawnEnemyBullet(e.x, e.y, Math.cos(a) * cfg.eBulletSpd * 0.85, Math.sin(a) * cfg.eBulletSpd * 0.85, 'void', 14, 3.6);
              }
            }
          } else {
            e.shootCd -= dt;
            if (e.shootCd <= 0 && dist < 230) { e.shootCd = 2.5 / cfg.shootRateMul; e.chargeState = 0.4; }
          }
        } else if (e.boss) {
          const keep = dist > 70 ? 1 : 0.25;
          e.x += (dx / dist) * spd * keep * dt; e.y += (dy / dist) * spd * keep * dt;
          if (e.introLock > 0) continue;
          if (e.kind === 'finalboss' && !e.enraged && e.hp < e.maxHp * 0.5) {
            e.enraged = true;
            banner = { text: '⚠ 深渊领主进入狂暴！', sub: '双向螺旋弹幕', ttl: 2, color: '#ff3050' };
            shake = Math.max(shake, 8);
          }
          if (e.kind === 'finalboss' && e.enraged) {
            batSummonCd -= dt;
            if (batSummonCd <= 0) { batSummonCd = 5; spawnEnemy('bat'); spawnEnemy('bat'); }
          }
          e.shootCd -= dt;
          if (e.shootCd <= 0) {
            e.spiralAngle += 0.55;
            e.volley = (e.volley || 0) + 1;
            if (e.kind === 'miniboss') {
              e.shootCd = 1.25 / cfg.shootRateMul;
              const n = diff === 'adv' ? 8 : 10;
              for (let k = 0; k < n; k++) {
                const a = e.spiralAngle + (Math.PI * 2 * k) / n;
                spawnEnemyBullet(e.x, e.y, Math.cos(a) * cfg.eBulletSpd * 0.92, Math.sin(a) * cfg.eBulletSpd * 0.92, 'void', 14, 3.8);
              }
              if (e.volley % 3 === 0) {
                for (let s = -2; s <= 2; s++) {
                  const a = ang + s * 0.18;
                  spawnEnemyBullet(e.x, e.y, Math.cos(a) * cfg.eBulletSpd * 1.1, Math.sin(a) * cfg.eBulletSpd * 1.1, 'fire', 12, 3.2);
                }
              }
            } else {
              e.shootCd = (e.enraged ? 0.8 : 0.95) / cfg.shootRateMul;
              const n = diff === 'adv' ? 10 : 14;
              for (let k = 0; k < n; k++) {
                const a = e.spiralAngle + (Math.PI * 2 * k) / n;
                spawnEnemyBullet(e.x, e.y, Math.cos(a) * cfg.eBulletSpd, Math.sin(a) * cfg.eBulletSpd, 'blood', 16, 3.8);
                if (e.enraged && k % 2 === 0) {
                  const b2 = -e.spiralAngle * 1.3 + (Math.PI * 2 * k) / n;
                  spawnEnemyBullet(e.x, e.y, Math.cos(b2) * cfg.eBulletSpd * 0.75, Math.sin(b2) * cfg.eBulletSpd * 0.75, 'void', 14, 3.4);
                }
              }
              for (let s = -1; s <= 1; s++) {
                const a = ang + s * 0.2;
                spawnEnemyBullet(e.x, e.y, Math.cos(a) * cfg.eBulletSpd * 1.18, Math.sin(a) * cfg.eBulletSpd * 1.18, 'gold', 14, 3.2);
              }
            }
          }
        } else {
          const weave = e.kind === 'bat' ? Math.sin(elapsed * 8 + e.phase) * 22 : 0;
          e.x += ((dx / dist) * spd + (-dy / dist) * weave) * dt;
          e.y += ((dy / dist) * spd + (dx / dist) * weave) * dt;
        }

        if (dist < e.r + player.bodyR - 1) {
          hurtPlayer(e.dmg);
          if (outro) return;
        }
      }

      // 轻量分离，避免怪物完全重叠成一坨
      for (let i = 0; i < enemies.length; i++) {
        const a = enemies[i];
        for (let j = i + 1; j < enemies.length; j++) {
          const b = enemies[j];
          const dx = b.x - a.x; const dy = b.y - a.y;
          const min = a.r + b.r;
          if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
          const d = Math.hypot(dx, dy) || 0.01;
          if (d < min) {
            const push = (min - d) * 0.25;
            const ux = dx / d; const uy = dy / d;
            if (!a.boss) { a.x -= ux * push; a.y -= uy * push; }
            if (!b.boss) { b.x += ux * push; b.y += uy * push; }
          }
        }
      }

      // 经验宝石
      for (let i = gems.length - 1; i >= 0; i--) {
        const g = gems[i];
        if (g.vx || g.vy) { g.x += g.vx * dt; g.y += g.vy * dt; g.vx *= Math.pow(0.02, dt); g.vy *= Math.pow(0.02, dt); if (Math.abs(g.vx) + Math.abs(g.vy) < 2) { g.vx = 0; g.vy = 0; } }
        const dx = player.x - g.x; const dy = player.y - g.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < player.magnet || g.mag) {
          g.mag = true;
          const sp = 150 + (g.sp = (g.sp || 0) + dt * 500);
          g.x += (dx / d) * sp * dt; g.y += (dy / d) * sp * dt;
        }
        if (d < player.bodyR + 5) {
          gems.splice(i, 1);
          gainXp(g.val);
          if (modal) break;
        } else if (d > 520) gems.splice(i, 1);
      }
      if (gems.length > 150) {
        const g0 = gems.shift();
        const g1 = gems[0];
        g1.val += g0.val; g1.tier = 2;
      }

      // 道具：红心 / 药水 / 磁铁 / 宝箱
      for (let i = pickups.length - 1; i >= 0; i--) {
        const pk = pickups[i];
        pk.life -= dt;
        if (pk.life <= 0) { pickups.splice(i, 1); continue; }
        const dx = player.x - pk.x; const dy = player.y - pk.y;
        const d = Math.hypot(dx, dy) || 1;
        if (pk.kind !== 'chest' && d < player.magnet * 0.9) {
          pk.x += (dx / d) * 150 * dt; pk.y += (dy / d) * 150 * dt;
        }
        if (d < player.bodyR + 8) {
          pickups.splice(i, 1);
          if (pk.kind === 'magnet') {
            for (const g of gems) g.mag = true;
            addFloat('全屏吸附!', player.x, player.y - 18, '#7dd3fc', 9);
            addBurst(pk.x, pk.y, ['#e8304a', '#ffffff'], 12, 90);
          } else if (pk.kind === 'chest') {
            addBurst(pk.x, pk.y, ['#fde047', '#f59e0b', '#ffffff'], 22, 110, 80);
            openChest();
            break;
          } else {
            const before = player.hp;
            player.hp = Math.min(player.maxHp, player.hp + pk.heal);
            const gained = Math.round(player.hp - before);
            addBurst(pk.x, pk.y, ['#4ade80', '#bbf7d0', '#ffffff'], 10, 60);
            addFloat(gained > 0 ? `+${gained}` : '满血', player.x, player.y - 18, '#4ade80', 9);
          }
          updateHud(true);
        }
      }

      updateFx(dt);
      hudAcc += dt;
      if (hudAcc > 0.1) { hudAcc = 0; updateHud(); }
    }

    function makeBolt(x1, y1, x2, y2) {
      const pts = [x1, y1];
      const seg = 6;
      for (let i = 1; i < seg; i++) {
        const t = i / seg;
        pts.push(x1 + (x2 - x1) * t + (Math.random() - 0.5) * 14, y1 + (y2 - y1) * t + (Math.random() - 0.5) * 6);
      }
      pts.push(x2, y2);
      return { pts, ttl: 0.24, max: 0.24 };
    }

    // ---------- 渲染 ----------
    const canvasEl = () => container.querySelector('#bsCanvas');
    let ctx = null;

    function blit(spr, x, y, flip, variant) {
      const img = variant === 'f' ? spr.f : variant === 'i' ? spr.i : spr.c;
      x = Math.round(x); y = Math.round(y);
      if (flip) {
        ctx.save(); ctx.translate(x + spr.w, y); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0); ctx.restore();
      } else ctx.drawImage(img, x, y);
    }

    function glowAt(img, x, y, size, alpha) {
      ctx.globalAlpha = alpha == null ? 1 : alpha;
      ctx.drawImage(img, x - size / 2, y - size / 2, size, size);
      ctx.globalAlpha = 1;
    }

    function txt(s, x, y, size, color, align, font, stroke) {
      ctx.font = `900 ${size}px ${font || FONT_NUM}`;
      ctx.textAlign = align || 'left';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = stroke || Math.max(1.6, size / 3.6);
      ctx.strokeStyle = '#0a0612';
      ctx.strokeText(s, x, y);
      ctx.fillStyle = color;
      ctx.fillText(s, x, y);
    }

    function shadow(x, y, w) {
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath();
      ctx.ellipse(Math.round(x), Math.round(y), w, Math.max(1.5, w * 0.35), 0, 0, Math.PI * 2);
      ctx.fill();
    }

    function drawGround(bIdx, alpha) {
      const set = A.ground[BIOMES[bIdx].id];
      const props = PROPS[BIOMES[bIdx].id];
      const cx = Math.round(camX); const cy = Math.round(camY);
      const tx0 = Math.floor(cx / TILE); const ty0 = Math.floor(cy / TILE);
      const tx1 = Math.floor((cx + VW) / TILE); const ty1 = Math.floor((cy + VH) / TILE);
      ctx.globalAlpha = alpha;
      for (let ty = ty0; ty <= ty1; ty++) {
        for (let tx = tx0; tx <= tx1; tx++) {
          const h = hash2(tx, ty);
          const v = (h & 15) < 9 ? 0 : (h & 15) < 12 ? 1 : (h & 15) < 14 ? 2 : 3;
          ctx.drawImage(set[v], tx * TILE - cx, ty * TILE - cy);
        }
      }
      for (let ty = ty0 - 1; ty <= ty1; ty++) {
        for (let tx = tx0 - 1; tx <= tx1; tx++) {
          const h = hash2(tx * 7 + 3, ty * 13 + 5);
          if ((h % 100) >= 13) continue;
          const name = props[(h >>> 8) % props.length];
          const spr = A.spr[name][0];
          const px = tx * TILE + ((h >>> 12) % 18) - cx;
          const py = ty * TILE + ((h >>> 17) % 16) - cy;
          if (name !== 'flowers') shadow(px + spr.w / 2, py + spr.h - 1, spr.w * 0.42);
          blit(spr, px, py, (h >>> 21) & 1);
          if (name === 'brazier') {
            const fl = A.spr.flame[Math.floor(animT * 8 + tx) % 2];
            blit(fl, px + 1, py - 6);
          }
        }
      }
      ctx.globalAlpha = 1;
    }

    function drawLights(bIdx) {
      if (BIOMES[bIdx].id !== 'dungeon') return;
      const cx = Math.round(camX); const cy = Math.round(camY);
      const tx0 = Math.floor(cx / TILE) - 1; const ty0 = Math.floor(cy / TILE) - 1;
      const tx1 = Math.floor((cx + VW) / TILE); const ty1 = Math.floor((cy + VH) / TILE);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.imageSmoothingEnabled = true;
      for (let ty = ty0; ty <= ty1; ty++) {
        for (let tx = tx0; tx <= tx1; tx++) {
          const h = hash2(tx * 7 + 3, ty * 13 + 5);
          if ((h % 100) >= 13) continue;
          if (PROPS.dungeon[(h >>> 8) % PROPS.dungeon.length] !== 'brazier') continue;
          const px = tx * TILE + ((h >>> 12) % 18) - cx + 5;
          const py = ty * TILE + ((h >>> 17) % 16) - cy - 1;
          const fl = 0.75 + Math.sin(animT * 9 + tx) * 0.12;
          ctx.globalAlpha = fl;
          ctx.drawImage(A.glow.warm, px - 40, py - 40, 80, 80);
        }
      }
      ctx.restore();
      ctx.imageSmoothingEnabled = false;
    }

    function drawVignette(bIdx) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const W = VW * S; const H = VH * S;
      if (!drawVignette.cache || drawVignette.cacheS !== S) {
        drawVignette.cache = {};
        drawVignette.cacheS = S;
        for (const [k, a] of [['grass', 0.38], ['stone', 0.48], ['dungeon', 0.78]]) {
          const c = document.createElement('canvas');
          c.width = W; c.height = H;
          const g = c.getContext('2d');
          const rg = g.createRadialGradient(W / 2, H / 2, W * 0.32, W / 2, H / 2, H * 0.68);
          rg.addColorStop(0, 'rgba(0,0,0,0)');
          rg.addColorStop(1, `rgba(4,2,12,${a})`);
          g.fillStyle = rg; g.fillRect(0, 0, W, H);
          drawVignette.cache[k] = c;
        }
      }
      ctx.drawImage(drawVignette.cache[BIOMES[bIdx].id], 0, 0);
      ctx.restore();
    }

    function drawMonster(e, sx, sy) {
      const d = SPR_DATA[e.kind];
      const frames = e.elite ? A.spr.eliteFrames[e.kind] : A.spr[e.kind];
      const fi = d.frames.length > 1 ? (Math.floor(animT * (e.kind === 'bat' ? 10 : 5) + e.phase) % 2) : 0;
      const spr = frames[fi];
      let bob = 0;
      if (e.kind === 'bat') bob = Math.round(Math.sin(animT * 6 + e.phase) * 2);
      else if (e.boss) bob = Math.round(Math.sin(animT * 3) * 2);
      const variant = e.hitFlash > 0 ? 'f' : (e.freeze > 0 ? 'i' : '');
      const x = sx - spr.w / 2;
      const y = sy - spr.h / 2 - 2 + bob;
      shadow(sx, sy + spr.h / 2 - 2, spr.w * 0.38);
      if (e.boss) {
        ctx.imageSmoothingEnabled = true;
        glowAt(e.kind === 'finalboss' ? A.glow.red : A.glow.cyan, sx, sy, spr.w * 2.4, 0.35 + Math.sin(animT * 4) * 0.12);
        ctx.imageSmoothingEnabled = false;
      } else if (e.elite) {
        ctx.imageSmoothingEnabled = true;
        glowAt(A.glow.gold, sx, sy, spr.w * 2.2, 0.45);
        ctx.imageSmoothingEnabled = false;
      }
      if (e.slow > 0 && !(e.freeze > 0)) ctx.globalAlpha = 0.85;
      blit(spr, x, y, (e.kind === 'mage' || e.kind === 'miniboss') && e.facing < 0, variant);
      ctx.globalAlpha = 1;
      if (e.slow > 0 && !(e.freeze > 0)) {
        ctx.fillStyle = 'rgba(160,230,255,0.9)';
        ctx.fillRect(Math.round(sx - 1), Math.round(y - 3), 2, 2);
      }
      if (e.kind === 'mage' && e.chargeState > 0) {
        const k = 1 - e.chargeState / 0.52;
        ctx.imageSmoothingEnabled = true;
        glowAt(A.glow.warm, sx + (e.facing > 0 ? -5 : 5), y + 2, 10 + k * 18, 0.9);
        ctx.imageSmoothingEnabled = false;
      }
      if (!e.boss && e.hp < e.maxHp) {
        const bw = e.elite ? 18 : 12;
        const bx = Math.round(sx - bw / 2); const by = Math.round(y - 4);
        ctx.fillStyle = '#0a0612'; ctx.fillRect(bx - 1, by - 1, bw + 2, 4);
        ctx.fillStyle = '#3a0d18'; ctx.fillRect(bx, by, bw, 2);
        ctx.fillStyle = e.elite ? '#fbbf24' : '#f43f5e'; ctx.fillRect(bx, by, Math.max(0, Math.round((e.hp / e.maxHp) * bw)), 2);
      }
    }

    function drawTelegraphs(e, sx, sy) {
      if (e.kind === 'charger' && e.chargeState > 0) {
        const len = 150;
        const pulse = 0.5 + Math.sin(animT * 30) * 0.3;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(e.lockAngle);
        ctx.fillStyle = `rgba(244,63,94,${0.18 + pulse * 0.12})`;
        ctx.fillRect(0, -e.r, len, e.r * 2);
        ctx.fillStyle = `rgba(255,120,140,${0.6 + pulse * 0.3})`;
        for (let i = 8; i < len; i += 10) ctx.fillRect(i, -1, 5, 2);
        ctx.restore();
        txt('!', sx, sy - 16, 10, '#ff4d6d', 'center');
      }
      if (e.kind === 'mage' && e.chargeState > 0) {
        ctx.strokeStyle = 'rgba(251,146,60,0.9)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(sx, sy, e.r + 3 + e.chargeState * 14, 0, Math.PI * 2); ctx.stroke();
      }
      if (e.kind === 'oni' && e.chargeState > 0) {
        ctx.strokeStyle = `rgba(232,121,249,${0.5 + Math.sin(animT * 40) * 0.4})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(sx, sy, e.r + 4 + (0.4 - e.chargeState) * 30, 0, Math.PI * 2); ctx.stroke();
      }
    }

    function drawPlayer(px, py) {
      const blink = player.invuln > 0 && !outro && player.invuln < 5 && Math.floor(animT * 18) % 2 === 0;
      if (outro && !outro.won) return;
      for (const g of dashGhosts) {
        ctx.globalAlpha = g.life * 2.2;
        if (avatarImg) {
          ctx.imageSmoothingEnabled = !avatarIsPixel;
          ctx.drawImage(avatarImg, g.x - camX - 12, g.y - camY - 18, 24, 24);
          ctx.imageSmoothingEnabled = false;
        }
      }
      ctx.globalAlpha = 1;
      shadow(px, py + 6, 8);
      if (petImg) {
        const bx = pet.x - camX; const by = pet.y - camY;
        shadow(bx, by + 6, 5);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(petImg, Math.round(bx - 7), Math.round(by - 8 + Math.sin(animT * 8) * 1), 14, 14);
        ctx.imageSmoothingEnabled = false;
      }
      if (blink) return;
      const step = player.moving ? Math.abs(Math.sin(player.walkT)) : 0;
      const bob = Math.round(-step * 2);
      const sq = player.moving ? 1 + Math.sin(player.walkT * 2) * 0.04 : 1 + Math.sin(animT * 3) * 0.025;
      const w = 24; const h = 24 * sq;
      if (avatarImg) {
        ctx.imageSmoothingEnabled = !avatarIsPixel;
        ctx.save();
        ctx.translate(Math.round(px), Math.round(py + 6 + bob));
        if (player.facing < 0) ctx.scale(-1, 1);
        ctx.drawImage(avatarImg, -w / 2, -h, w, h);
        ctx.restore();
        ctx.imageSmoothingEnabled = false;
      } else {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(px - 7, py - 12 + bob, 14, 18);
      }
      if (hurtFlash > 0.15) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.imageSmoothingEnabled = true;
        glowAt(A.glow.red, px, py - 4, 34, 0.7);
        ctx.restore();
        ctx.imageSmoothingEnabled = false;
      }
      // 判定核心点：弹幕游戏惯例，方便钻缝
      ctx.fillStyle = '#0a0612'; ctx.fillRect(Math.round(px) - 2, Math.round(py) - 2, 4, 4);
      ctx.fillStyle = player.dashTime > 0 ? '#7dd3fc' : '#ffffff'; ctx.fillRect(Math.round(px) - 1, Math.round(py) - 1, 2, 2);
    }

    function drawHud() {
      // 顶部经验条
      ctx.fillStyle = 'rgba(6,8,18,0.82)';
      ctx.fillRect(0, 0, VW, 24);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(0, 23, VW, 1);
      const xpw = VW - 34;
      ctx.fillStyle = '#0b1230'; ctx.fillRect(32, 3, xpw, 5);
      const xf = Math.min(1, player.xp / (player.nextXp || 1));
      ctx.fillStyle = '#1d6fd6'; ctx.fillRect(32, 3, Math.round(xpw * xf), 5);
      ctx.fillStyle = '#7dd3fc'; ctx.fillRect(32, 3, Math.round(xpw * xf), 2);
      txt(`Lv${player.lv}`, 3, 6, 7, '#7dd3fc');
      // 生命
      blit(A.spr.heart[0], 3, 11);
      const hpw = 58;
      ctx.fillStyle = '#0a0612'; ctx.fillRect(15, 12, hpw + 2, 8);
      ctx.fillStyle = '#3a0d18'; ctx.fillRect(16, 13, hpw, 6);
      const hf = Math.max(0, player.hp / player.maxHp);
      ctx.fillStyle = hf < 0.3 ? (Math.floor(animT * 6) % 2 ? '#ff4d6d' : '#f43f5e') : '#e8304a';
      ctx.fillRect(16, 13, Math.round(hpw * hf), 6);
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(16, 13, Math.round(hpw * hf), 2);
      txt(`${Math.ceil(player.hp)}`, 78, 16, 7, '#ffd0d8');
      // 时间
      const remain = elapsed < SURVIVE_GOAL;
      txt(fmtTime(elapsed), VW / 2 + 10, 16, 9, remain ? '#ffffff' : '#fde047', 'center');
      txt('/2:00', VW / 2 + 33, 17, 6, '#8b93b5', 'left');
      // 击杀
      blit(A.spr.skull[0], VW - 46, 12);
      txt(String(kills), VW - 34, 16, 8, '#fde68a');
      // 武器栏
      let ix = 3;
      for (const id of Object.keys(WEAPONS)) {
        if (!wl(id)) continue;
        const icon = evolved[id] ? A.iconGold[id] : A.icons[id];
        ctx.fillStyle = 'rgba(6,8,18,0.6)'; ctx.fillRect(ix - 1, 26, 14, 14);
        blit(icon, ix + 6 - icon.w / 2, 33 - icon.h / 2);
        txt(evolved[id] ? '★' : String(wl(id)), ix + 12, 38, 5, '#fde047', 'right', FONT_NUM, 1.4);
        ix += 16;
      }
      // Boss 血条
      const boss = enemies.find((e) => e.boss);
      if (boss) {
        const bw = VW - 60;
        const bx = 30; const by = 46;
        ctx.fillStyle = 'rgba(6,8,18,0.78)'; ctx.fillRect(bx - 4, by - 9, bw + 8, 19);
        txt(EDEF[boss.kind].name + (boss.enraged ? ' · 狂暴' : ''), VW / 2, by - 3, 7, boss.kind === 'finalboss' ? '#ff6680' : '#d8b4fe', 'center', FONT_CN);
        ctx.fillStyle = '#0a0612'; ctx.fillRect(bx - 1, by + 2, bw + 2, 6);
        ctx.fillStyle = '#2a0a14'; ctx.fillRect(bx, by + 3, bw, 4);
        ctx.fillStyle = boss.kind === 'finalboss' ? '#ff3050' : '#a855f7';
        ctx.fillRect(bx, by + 3, Math.round(bw * Math.max(0, boss.hp / boss.maxHp)), 4);
        ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(bx, by + 3, Math.round(bw * Math.max(0, boss.hp / boss.maxHp)), 1);
        // 屏外方向指示
        const sx = boss.x - camX; const sy = boss.y - camY;
        if (sx < 0 || sx > VW || sy < 24 || sy > VH) {
          const ax = Math.max(10, Math.min(VW - 10, sx));
          const ay = Math.max(66, Math.min(VH - 10, sy));
          const a = Math.atan2(sy - ay, sx - ax);
          ctx.save(); ctx.translate(ax, ay); ctx.rotate(a);
          ctx.fillStyle = boss.kind === 'finalboss' ? '#ff3050' : '#c084fc';
          ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-4, -5); ctx.lineTo(-4, 5); ctx.closePath(); ctx.fill();
          ctx.restore();
        }
      }
    }

    function drawBossIntro() {
      if (!bossIntro) return;
      const t = bossIntro.t; const dur = bossIntro.dur;
      const k = Math.min(1, t / 0.25) * Math.min(1, (dur - t) / 0.3);
      ctx.fillStyle = `rgba(30,0,8,${0.38 * k})`;
      ctx.fillRect(0, 0, VW, VH);
      const cy = VH * 0.42;
      for (const off of [-30, 30]) {
        const y = cy + off;
        ctx.save();
        ctx.globalAlpha = k;
        ctx.beginPath(); ctx.rect(0, y - 6, VW, 12); ctx.clip();
        ctx.fillStyle = '#ffd23a'; ctx.fillRect(0, y - 6, VW, 12);
        ctx.fillStyle = '#1a0a0a';
        const shift = (animT * 60 * (off > 0 ? 1 : -1)) % 16;
        for (let x = -24; x < VW + 24; x += 16) {
          ctx.beginPath(); ctx.moveTo(x + shift, y + 6); ctx.lineTo(x + shift + 8, y - 6); ctx.lineTo(x + shift + 14, y - 6); ctx.lineTo(x + shift + 6, y + 6); ctx.fill();
        }
        ctx.restore();
      }
      ctx.globalAlpha = k;
      const slide = (1 - Math.min(1, t / 0.35)) * 80;
      if (Math.floor(animT * 6) % 2 === 0 || t > 1) txt('WARNING', VW / 2 - slide, cy - 12, 14, '#ff3050', 'center');
      txt(bossIntro.name, VW / 2 + slide, cy + 6, 13, '#ffffff', 'center', FONT_CN, 3);
      txt(bossIntro.sub, VW / 2, cy + 46, 7, bossIntro.color, 'center', FONT_CN);
      ctx.globalAlpha = 1;
    }

    function render() {
      const canvas = canvasEl();
      if (!canvas) return;
      if (!ctx) ctx = canvas.getContext('2d');
      ctx.setTransform(S, 0, 0, S, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.save();
      if (shake > 0.3) ctx.translate(Math.round((Math.random() - 0.5) * shake), Math.round((Math.random() - 0.5) * shake));

      drawGround(biomeFade < 1 ? biomePrev : biomeIdx, 1);
      if (biomeFade < 1) drawGround(biomeIdx, biomeFade);

      const ox = -camX; const oy = -camY;
      // 宝石
      for (const g of gems) {
        const spr = A.spr['gem' + g.tier][0];
        const sx = g.x + ox; const sy = g.y + oy;
        if (sx < -8 || sx > VW + 8 || sy < -8 || sy > VH + 8) continue;
        const bob = Math.round(Math.sin(animT * 5 + g.x * 0.1) * 1);
        blit(spr, sx - spr.w / 2, sy - spr.h / 2 + bob);
        if (((animT * 2 + g.x * 0.05) % 3) < 0.12) { ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(sx) + 1, Math.round(sy - spr.h / 2 + bob), 1, 1); }
      }
      // 道具
      for (const pk of pickups) {
        if (pk.life < 3 && Math.floor(animT * 12) % 2 === 0) continue;
        const sx = pk.x + ox; const sy = pk.y + oy;
        const bob = Math.round(Math.sin(animT * 5 + pk.x) * 1.5);
        const spr = pk.kind === 'chest' ? A.spr.chest[0] : pk.kind === 'magnet' ? A.spr.magnetItem[0] : pk.kind === 'potion' ? A.spr.potion[0] : A.spr.heart[0];
        shadow(sx, sy + spr.h / 2, spr.w * 0.4);
        ctx.imageSmoothingEnabled = true;
        glowAt(pk.kind === 'chest' ? A.glow.gold : pk.kind === 'magnet' ? A.glow.cyan : A.glow.white, sx, sy, spr.w * 2.4, 0.35 + Math.sin(animT * 4) * 0.1);
        ctx.imageSmoothingEnabled = false;
        blit(spr, sx - spr.w / 2, sy - spr.h / 2 + bob - (pk.kind === 'chest' ? 0 : 1));
      }
      // 新星冲击波
      for (const nv of novas) {
        const a = nv.life / nv.maxLife;
        ctx.strokeStyle = evolved.nova ? `rgba(220,250,255,${0.9 * a})` : `rgba(150,230,255,${0.8 * a})`;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(nv.x + ox, nv.y + oy, nv.r, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = `rgba(150,230,255,${0.12 * a})`; ctx.fill();
      }

      // 敌人（按 y 排序产生前后遮挡）
      enemies.sort((a, b) => a.y - b.y);
      for (const e of enemies) {
        const sx = e.x + ox; const sy = e.y + oy;
        if (sx < -40 || sx > VW + 40 || sy < -40 || sy > VH + 40) continue;
        drawTelegraphs(e, sx, sy);
      }
      let playerDrawn = false;
      const ppx = player.x + ox; const ppy = player.y + oy;
      for (const e of enemies) {
        if (!playerDrawn && e.y > player.y) { drawPlayer(ppx, ppy); playerDrawn = true; }
        const sx = e.x + ox; const sy = e.y + oy;
        if (sx < -40 || sx > VW + 40 || sy < -40 || sy > VH + 40) continue;
        drawMonster(e, sx, sy);
      }
      if (!playerDrawn) drawPlayer(ppx, ppy);

      // 环绕光刃
      if (!(outro && !outro.won)) {
        const orbSpr = evolved.orb ? A.spr.shurikenGold : A.spr.shuriken;
        ctx.imageSmoothingEnabled = true;
        for (let oi = 0; oi < player.orbs; oi++) {
          const a = player.orbAngle + (Math.PI * 2 * oi) / player.orbs;
          glowAt(evolved.orb ? A.glow.gold : A.glow.cyan, ppx + Math.cos(a) * player.orbR, ppy + Math.sin(a) * player.orbR, 22, 0.6);
        }
        ctx.imageSmoothingEnabled = false;
        for (let oi = 0; oi < player.orbs; oi++) {
          const a = player.orbAngle + (Math.PI * 2 * oi) / player.orbs;
          const spr = orbSpr[Math.floor(animT * 14 + oi) % 2];
          blit(spr, ppx + Math.cos(a) * player.orbR - spr.w / 2, ppy + Math.sin(a) * player.orbR - spr.h / 2);
        }
      }

      // 玩家飞弹：拖尾 + 亮芯
      ctx.lineCap = 'round';
      ctx.lineWidth = 4;
      ctx.strokeStyle = evolved.bolt ? 'rgba(255,170,60,0.45)' : 'rgba(80,190,255,0.45)';
      ctx.beginPath();
      for (const b of bullets) { const sx = b.x + ox; const sy = b.y + oy; ctx.moveTo(sx, sy); ctx.lineTo(sx - b.vx * 0.04, sy - b.vy * 0.04); }
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = evolved.bolt ? '#ffd28a' : '#bfeaff';
      ctx.beginPath();
      for (const b of bullets) { const sx = b.x + ox; const sy = b.y + oy; ctx.moveTo(sx, sy); ctx.lineTo(sx - b.vx * 0.025, sy - b.vy * 0.025); }
      ctx.stroke();
      for (const b of bullets) {
        ctx.fillStyle = b.crit ? '#fde047' : '#ffffff';
        ctx.fillRect(Math.round(b.x + ox) - 1, Math.round(b.y + oy) - 1, 3, 3);
      }

      // 爆炸
      for (const bm of booms) {
        const a = bm.life / bm.maxLife;
        ctx.fillStyle = bm.color + (0.55 * a) + ')';
        ctx.beginPath(); ctx.arc(bm.x + ox, bm.y + oy, bm.r, 0, Math.PI * 2); ctx.fill();
      }

      // 敌方弹幕（置顶绘制，任何时候清晰可见）
      ctx.imageSmoothingEnabled = true;
      for (const eb of enemyBullets) {
        const sx = eb.x + ox; const sy = eb.y + oy;
        if (sx < -10 || sx > VW + 10 || sy < -10 || sy > VH + 10) continue;
        const sz = eb.r * 4.6;
        ctx.drawImage(A.eb[eb.type], sx - sz / 2, sy - sz / 2, sz, sz);
      }
      ctx.imageSmoothingEnabled = false;

      // 落雷
      ctx.lineJoin = 'round';
      for (const l of lightnings) {
        const a = l.ttl / l.max;
        for (const [lw, col] of [[4, `rgba(255,230,80,${0.45 * a})`], [1.5, `rgba(255,255,230,${a})`]]) {
          ctx.lineWidth = lw; ctx.strokeStyle = col;
          ctx.beginPath();
          ctx.moveTo(l.pts[0] + ox, l.pts[1] + oy);
          for (let i = 2; i < l.pts.length; i += 2) ctx.lineTo(l.pts[i] + ox, l.pts[i + 1] + oy);
          ctx.stroke();
        }
      }

      // 粒子
      for (const p of particles) {
        const a = Math.max(0, p.life / p.max);
        if (p.smoke) {
          ctx.globalAlpha = a * 0.8;
          ctx.fillStyle = p.color;
          const s = Math.round(p.size);
          ctx.fillRect(Math.round(p.x + ox - s / 2), Math.round(p.y + oy - s / 2), s, s);
        } else {
          ctx.globalAlpha = Math.min(1, a * 2);
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(p.x + ox), Math.round(p.y + oy), p.size, p.size);
        }
      }
      ctx.globalAlpha = 1;

      drawLights(biomeIdx);
      ctx.restore();
      drawVignette(biomeIdx);
      ctx.setTransform(S, 0, 0, S, 0, 0);

      // 伤害飘字
      for (const f of floatTexts) {
        const a = Math.max(0, f.life / f.maxLife);
        const pop = f.life > f.maxLife - 0.1 ? 1.35 : 1;
        ctx.globalAlpha = Math.min(1, a * 1.8);
        txt(f.text, f.x - camX, f.y - camY, f.size * pop, f.color, 'center', /[\u4e00-\u9fa5]/.test(f.text) ? FONT_CN : FONT_NUM);
      }
      ctx.globalAlpha = 1;

      if (hurtFlash > 0) {
        ctx.fillStyle = `rgba(255,30,60,${hurtFlash * 0.5})`;
        ctx.fillRect(0, 0, VW, 3); ctx.fillRect(0, VH - 3, VW, 3); ctx.fillRect(0, 0, 3, VH); ctx.fillRect(VW - 3, 0, 3, VH);
      }
      if (started && player.hp / player.maxHp < 0.3 && !ended) {
        ctx.fillStyle = `rgba(255,20,50,${0.08 + Math.sin(animT * 6) * 0.05})`;
        ctx.fillRect(0, 0, VW, VH);
      }

      // 摇杆
      if (joy.active) {
        ctx.fillStyle = 'rgba(8,10,24,0.35)';
        ctx.beginPath(); ctx.arc(joy.sx, joy.sy, 24, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(200,215,255,0.5)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(joy.sx, joy.sy, 24, 0, Math.PI * 2); ctx.stroke();
        const mag = Math.hypot(joy.dx, joy.dy);
        if (mag > 0.1) {
          const a = Math.atan2(joy.dy, joy.dx);
          ctx.fillStyle = 'rgba(125,211,252,0.7)';
          ctx.save(); ctx.translate(joy.sx + Math.cos(a) * 28, joy.sy + Math.sin(a) * 28); ctx.rotate(a);
          ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(-2, -4); ctx.lineTo(-2, 4); ctx.closePath(); ctx.fill();
          ctx.restore();
        }
        const kx = joy.sx + joy.dx * 16; const ky = joy.sy + joy.dy * 16;
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.arc(kx, ky + 1.5, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(125,211,252,0.85)'; ctx.beginPath(); ctx.arc(kx, ky, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.arc(kx - 3, ky - 3, 3.5, 0, Math.PI * 2); ctx.fill();
      }

      if (started) drawHud();
      drawBossIntro();

      if (banner && !bossIntro) {
        const a = Math.min(1, banner.ttl * 2, (2.6 - banner.ttl) * 4);
        ctx.globalAlpha = Math.max(0, a);
        const y = 74;
        ctx.fillStyle = 'rgba(6,8,18,0.82)';
        ctx.fillRect(14, y - 13, VW - 28, banner.sub ? 30 : 20);
        ctx.fillStyle = banner.color;
        ctx.fillRect(14, y - 13, VW - 28, 2);
        ctx.fillRect(14, y + (banner.sub ? 15 : 5), VW - 28, 1);
        txt(banner.text, VW / 2, y - 3, 10, banner.color, 'center', FONT_CN, 3);
        if (banner.sub) txt(banner.sub, VW / 2, y + 9, 7, '#e2e8f0', 'center', FONT_CN, 2);
        ctx.globalAlpha = 1;
      }

      if (outro) {
        const k = 1 - Math.max(0, outro.t) / (outro.won ? 1.6 : 1.1);
        ctx.fillStyle = outro.won ? `rgba(255,240,200,${k * 0.35})` : `rgba(40,0,10,${k * 0.5})`;
        ctx.fillRect(0, 0, VW, VH);
        txt(outro.won ? 'VICTORY!' : 'K.O.', VW / 2, VH / 2 - 20, 20, outro.won ? '#fde047' : '#ff4d6d', 'center', FONT_NUM, 4);
      }
    }

    function loop(ts) {
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      if (!paused) animT += dt;
      if (!started) {
        camX += Math.sin(animT * 0.3) * 0.15;
        camY -= 0.25;
      }
      step(dt);
      render();
      rafId = requestAnimationFrame(loop);
    }

    // ---------- DOM ----------
    const penalty = AC.checkAbandonedRun('bullet-survivor');

    container.innerHTML = `
      <div class="bs-root">
        ${penalty ? `<div class="mg-run-notice">${penalty.message}</div>` : ''}
        <div class="bs-bar">
          <div class="bs-seg" id="bsDiffs">
            ${AC.DIFFS.map((d) => `<button class="bs-chip ${d.id === diff ? 'on' : ''}" data-diff="${d.id}">${d.label}</button>`).join('')}
          </div>
          <div class="bs-seg">
            <button class="bs-chip daily" id="bsDailyBtn">每日</button>
            <button class="bs-chip" id="bsStyleBtn">像素</button>
            <button class="bs-chip" id="bsPauseBtn" aria-label="暂停或继续">${window.SeleneUI.icon('pause', {size:14})}</button>
          </div>
        </div>
        <div class="bs-stage" id="bsStageWrap">
          <canvas id="bsCanvas" width="${VW * S}" height="${VH * S}"></canvas>
          <button class="bs-dash" id="bsDashBtn" aria-label="闪避"><div class="cd"></div><span>💨</span><em>闪避</em></button>
          <div class="bs-ov" id="bsOverlay"></div>
        </div>
        <div class="bs-tip">按住画布拖动走位 · 躲避发光弹幕 · 白点为判定核心 · 空格闪避</div>
      </div>
    `;

    const stageWrap = container.querySelector('#bsStageWrap');
    const canvas = canvasEl();
    (function fitBacking() {
      const cssW = stageWrap.clientWidth || 360;
      const dpr = root.devicePixelRatio || 1;
      S = Math.max(2, Math.min(5, Math.round((cssW * dpr) / VW)));
      canvas.width = VW * S;
      canvas.height = VH * S;
      ctx = null;
    })();

    pauseShield = AC.attachPauseShield(stageWrap, (p) => {
      paused = p;
      if (pauseShield) pauseShield.setPaused(p);
      if (!p) lastTs = performance.now();
    });

    container.querySelector('#bsPauseBtn').onclick = () => {
      if (!started || ended || modal || outro) return;
      onBlur();
      paused = !paused;
      pauseShield.setPaused(paused);
      if (!paused) lastTs = performance.now();
    };

    const dashBtn = container.querySelector('#bsDashBtn');
    dashBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      triggerDash();
    });

    function abandonForMenu() {
      // 主动切换难度/模式：静默作废当前对局（不写纪录），回到开始界面
      if (started && !ended && runToken) AC.finishRun(runToken, { won: false, score: 0 });
      showStart();
    }

    container.querySelectorAll('#bsDiffs button').forEach((btn) => {
      btn.onclick = () => {
        diff = btn.dataset.diff;
        container.querySelectorAll('#bsDiffs button').forEach((b) => b.classList.toggle('on', b.dataset.diff === diff));
        abandonForMenu();
      };
    });

    const dailyBtn = container.querySelector('#bsDailyBtn');
    dailyBtn.onclick = () => {
      dailyMode = !dailyMode;
      dailyBtn.classList.toggle('on', dailyMode);
      abandonForMenu();
    };

    const styleBtn = container.querySelector('#bsStyleBtn');
    styleBtn.onclick = () => {
      avatarStyle = avatarStyle === 'pixel' ? 'vector' : 'pixel';
      styleBtn.textContent = avatarStyle === 'pixel' ? '像素' : 'Q版';
      loadAvatar();
    };

    function canvasPt(e) {
      const rect = canvas.getBoundingClientRect();
      return { x: ((e.clientX - rect.left) / rect.width) * VW, y: ((e.clientY - rect.top) / rect.height) * VH };
    }

    canvas.addEventListener('pointerdown', (e) => {
      if (!started || ended || paused || modal || outro) return;
      if (joy.active && joy.id !== e.pointerId) return;
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      AC.recordAction(runToken);
      const pt = canvasPt(e);
      joy.active = true; joy.id = e.pointerId;
      joy.sx = pt.x; joy.sy = pt.y; joy.dx = 0; joy.dy = 0;
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!joy.active || e.pointerId !== joy.id) return;
      const pt = canvasPt(e);
      let dx = pt.x - joy.sx; let dy = pt.y - joy.sy;
      let d = Math.hypot(dx, dy);
      // 浮动摇杆：手指拖远时底座跟随
      if (d > 34) {
        joy.sx = pt.x - (dx / d) * 34; joy.sy = pt.y - (dy / d) * 34;
        dx = pt.x - joy.sx; dy = pt.y - joy.sy; d = 34;
      }
      if (d > 3) {
        const cap = Math.min(1, d / 20);
        joy.dx = (dx / d) * cap; joy.dy = (dy / d) * cap;
      } else { joy.dx = 0; joy.dy = 0; }
    });
    const endJoy = (e) => { if (e && joy.id !== null && e.pointerId !== joy.id) return; joy.active = false; joy.id = null; joy.dx = 0; joy.dy = 0; };
    canvas.addEventListener('pointerup', endJoy);
    canvas.addEventListener('pointercancel', endJoy);
    canvas.addEventListener('lostpointercapture', endJoy);

    function onKeyDown(e) {
      const k = e.key;
      const isMove = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D'].includes(k);
      if (!isMove && k !== ' ') return;
      if (started && !ended) e.preventDefault();
      if (isMove && !keys[k] && started && !ended) AC.recordAction(runToken);
      keys[k] = true;
      if (k === ' ') triggerDash();
    }
    function onKeyUp(e) { keys[e.key] = false; }
    function onBlur() { keys = {}; endJoy(); }
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    function onVis() {
      if (document.hidden && started && !ended && !paused && !modal) {
        paused = true;
        pauseShield.setPaused(true);
      }
    }
    document.addEventListener('visibilitychange', onVis);

    loadAvatar();
    loadPet();
    showStart();
    lastTs = performance.now();
    rafId = requestAnimationFrame(loop);

    return {
      destroy() {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = null;
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', onBlur);
        document.removeEventListener('visibilitychange', onVis);
        if (!ended) AC.abortRunQuiet(runToken);
      },
    };
  }

  root.MG_GAMES = root.MG_GAMES || {};
  root.MG_GAMES['bullet-survivor'] = {
    id: 'bullet-survivor',
    name: '弹幕幸存者',
    badge: '像素肉鸽',
    desc: '无限卷轴战场 · 武器进化与宝箱构筑 · 精英怪与双 Boss 螺旋弹幕',
    gradient: 'linear-gradient(145deg, #f97316, #dc2626)',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.6 5.4L20 8.5l-4 4 1 5.5-5-2.7L7 18l1-5.5-4-4 5.4-1.1L12 2z"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/></svg>',
    formatStat: (rec) => (rec?.bestSec ? `最长${rec.bestSec}s · ${rec.bestScore || 0}分` : '120s 弹幕生存'),
    create: createBulletSurvivorGame,
  };
})(typeof window !== 'undefined' ? window : globalThis);


}
