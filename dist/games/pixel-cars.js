const asset=file=>new URL('./assets/'+file,import.meta.url).href;
export default function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){

// 像素毛线团 · 针织像素画拆线消除（300 关 + 立体毛线球线槽 + 拆线特效 + 星级评价 + 选关）
(function (root) {
  'use strict';

  const GRID_N = 28;

  const PALETTE = {
    B: { name: '天空蓝', fill: '#2da4ff', light: '#7ad0ff', dark: '#1474cc', car: '#2292f2', carDark: '#1264b5' },
    G: { name: '草地绿', fill: '#47c93e', light: '#88eb7a', dark: '#288f22', car: '#34b82e', carDark: '#1d7a1a' },
    P: { name: '樱花粉', fill: '#ff6ba9', light: '#ffaad0', dark: '#cc3b79', car: '#f24e92', carDark: '#b32864' },
    Y: { name: '暖阳黄', fill: '#ffd43b', light: '#ffec8b', dark: '#d49d0d', car: '#f4be16', carDark: '#b58405' },
    C: { name: '薄荷青', fill: '#3ae3d8', light: '#99f7f0', dark: '#16a69d', car: '#1ecbc0', carDark: '#0f877f' },
    V: { name: '葡萄紫', fill: '#9461ff', light: '#c7a8ff', dark: '#6333c9', car: '#834df2', carDark: '#5226ad' },
    O: { name: '橘子橙', fill: '#ff8a34', light: '#ffc085', dark: '#cc580a', car: '#f2741c', carDark: '#b04806' },
    R: { name: '莓果红', fill: '#ff4757', light: '#ff8f99', dark: '#c41d2e', car: '#eb3646', carDark: '#a61423' },
    W: { name: '奶油白', fill: '#f8fafc', light: '#ffffff', dark: '#cbd5e1', car: '#e2e8f0', carDark: '#94a3b8' },
    K: { name: '炭黑色', fill: '#232634', light: '#474d66', dark: '#11131b', car: '#353a4f', carDark: '#1a1d29' },
  };

  // ========================
  // 28×28 高精矢量像素栅格化绘图工具
  // ========================
  function createPainter(bgColor = 'B') {
    const g = Array.from({ length: GRID_N }, () => Array(GRID_N).fill(bgColor));
    const set = (x, y, c) => {
      const ix = Math.round(x);
      const iy = Math.round(y);
      if (ix >= 0 && ix < GRID_N && iy >= 0 && iy < GRID_N) g[iy][ix] = c;
    };
    const rect = (x0, y0, w, h, c) => {
      for (let y = y0; y < y0 + h; y++) {
        for (let x = x0; x < x0 + w; x++) set(x, y, c);
      }
    };
    const ellipse = (cx, cy, rx, ry, c) => {
      for (let y = 0; y < GRID_N; y++) {
        for (let x = 0; x < GRID_N; x++) {
          const dx = (x - cx) / rx;
          const dy = (y - cy) / ry;
          if (dx * dx + dy * dy <= 1) g[y][x] = c;
        }
      }
    };
    const circle = (cx, cy, r, c) => ellipse(cx, cy, r, r, c);
    const tri = (x1, y1, x2, y2, x3, y3, c) => {
      const sign = (px, py, ax, ay, bx, by) => (px - bx) * (ay - by) - (ax - bx) * (py - by);
      for (let y = 0; y < GRID_N; y++) {
        for (let x = 0; x < GRID_N; x++) {
          const d1 = sign(x, y, x1, y1, x2, y2);
          const d2 = sign(x, y, x2, y2, x3, y3);
          const d3 = sign(x, y, x3, y3, x1, y1);
          const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
          const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
          if (!(hasNeg && hasPos)) g[y][x] = c;
        }
      }
    };
    const star = (x, y, c) => {
      set(x, y, c); set(x - 1, y, c); set(x + 1, y, c); set(x, y - 1, c); set(x, y + 1, c);
    };
    const grass = (topY = 20) => {
      rect(0, topY, GRID_N, GRID_N - topY, 'G');
      star(3, topY + 3, 'Y');
      star(24, topY + 2, 'P');
      star(21, topY + 5, 'W');
    };
    const sunCorner = () => {
      circle(1, 1, 7.2, 'O');
      circle(1, 1, 5.6, 'Y');
    };
    const outline = (subjectSet, outlineColor = 'K') => {
      const copy = g.map((r) => [...r]);
      for (let y = 0; y < GRID_N; y++) {
        for (let x = 0; x < GRID_N; x++) {
          if (subjectSet.has(copy[y][x])) continue;
          const adj = [
            copy[y - 1]?.[x], copy[y + 1]?.[x], copy[y]?.[x - 1], copy[y]?.[x + 1],
          ];
          if (adj.some((n) => n && subjectSet.has(n))) g[y][x] = outlineColor;
        }
      }
    };
    return { g, set, rect, ellipse, circle, tri, star, grass, sunCorner, outline };
  }

  // ========================
  // 16 个精致主题关卡
  // ========================
  const LEVELS = [
    {
      name: '彩虹小蜗牛',
      build() {
        const p = createPainter('B');
        p.sunCorner();
        p.grass(20);
        p.star(10, 4, 'W');
        p.star(21, 4, 'Y');
        p.star(16, 6, 'P');
        // 蜗牛壳（先画主体再描黑边）
        p.circle(13.5, 14.5, 8.6, 'K');
        p.circle(13.5, 14.5, 7.4, 'P');
        p.rect(12, 7, 3, 6, 'W');
        p.rect(15, 7, 3, 6, 'O');
        p.circle(13.5, 14.5, 5.0, 'K');
        p.circle(13.5, 14.5, 4.0, 'W');
        p.circle(13.5, 14.5, 2.3, 'K');
        p.circle(13.5, 14.5, 1.3, 'P');
        // 蜗牛青色身体与底座
        p.ellipse(16, 19.5, 8.2, 3.6, 'K');
        p.ellipse(16, 19.5, 7.0, 2.6, 'C');
        p.ellipse(21.5, 14.5, 3.2, 4.5, 'K');
        p.ellipse(21.5, 14.5, 2.2, 3.5, 'C');
        p.set(22, 13, 'K'); p.set(23, 13, 'W');
        // 紫色阴影点缀
        p.rect(8, 19, 4, 2, 'V');
        return p.g;
      },
    },
    {
      name: '草莓奶油蛋糕',
      build() {
        const p = createPainter('B');
        p.rect(0, 22, GRID_N, 6, 'P');
        p.star(4, 4, 'Y'); p.star(23, 5, 'W'); p.star(6, 11, 'W'); p.star(22, 13, 'Y');
        // 盘子
        p.ellipse(13.5, 23, 10.5, 2.4, 'W');
        // 蛋糕底坯
        p.rect(6, 13, 16, 10, 'K');
        p.rect(7, 14, 14, 8, 'Y');
        p.rect(7, 17, 14, 2, 'P');
        // 顶部奶油波浪
        p.rect(6, 10, 16, 4, 'K');
        p.rect(7, 11, 14, 3, 'W');
        for (let x = 7; x <= 19; x += 3) p.circle(x + 0.5, 14, 1.5, 'W');
        // 顶部大草莓
        p.circle(13.5, 7.8, 3.4, 'K');
        p.circle(13.5, 7.8, 2.4, 'R');
        p.set(12, 7, 'W'); p.set(14, 8, 'Y');
        p.rect(12, 4, 4, 2, 'G');
        // 两颗小草莓
        p.circle(8.5, 9.5, 2.0, 'R'); p.circle(18.5, 9.5, 2.0, 'R');
        return p.g;
      },
    },
    {
      name: '软萌小橘猫',
      build() {
        const p = createPainter('C');
        p.rect(0, 22, GRID_N, 6, 'Y');
        p.star(4, 4, 'W'); p.star(23, 5, 'W');
        // 耳朵
        p.tri(5, 11, 7, 3, 12, 8, 'K');
        p.tri(6, 10, 7.5, 4.8, 11, 8.2, 'O');
        p.tri(7, 9, 8, 6, 10, 8.2, 'P');
        p.tri(22, 11, 20, 3, 15, 8, 'K');
        p.tri(21, 10, 19.5, 4.8, 16, 8.2, 'O');
        p.tri(20, 9, 19, 6, 17, 8.2, 'P');
        // 圆脸
        p.ellipse(13.5, 15, 9.5, 8.2, 'K');
        p.ellipse(13.5, 15, 8.4, 7.1, 'O');
        // 额头虎斑
        p.rect(13, 8, 2, 3, 'K'); p.rect(10, 9, 1, 2, 'K'); p.rect(16, 9, 1, 2, 'K');
        // 白色嘴套
        p.ellipse(13.5, 17.8, 5.2, 3.2, 'W');
        // 大眼睛 + 高光
        p.circle(9.5, 14, 1.7, 'K'); p.set(9, 13, 'W');
        p.circle(17.5, 14, 1.7, 'K'); p.set(17, 13, 'W');
        // 腮红与粉鼻子
        p.rect(6, 16, 2, 1, 'P'); p.rect(19, 16, 2, 1, 'P');
        p.rect(13, 16, 2, 1, 'P');
        // 红项圈 + 金铃铛
        p.rect(8, 22, 12, 2, 'R');
        p.circle(13.5, 24, 1.7, 'Y');
        return p.g;
      },
    },
    {
      name: '阳光向日葵',
      build() {
        const p = createPainter('B');
        p.grass(21);
        p.star(4, 4, 'W'); p.star(23, 4, 'W');
        // 花茎与叶子
        p.rect(12, 16, 4, 11, 'K');
        p.rect(13, 16, 2, 11, 'G');
        p.ellipse(8.5, 21, 3.8, 1.8, 'G');
        p.ellipse(18.5, 20, 3.8, 1.8, 'G');
        // 12 片金黄花瓣
        for (let a = 0; a < 12; a++) {
          const rad = (a * Math.PI) / 6;
          const px = 13.5 + Math.cos(rad) * 6.8;
          const py = 11.5 + Math.sin(rad) * 6.8;
          p.circle(px, py, 2.7, 'K');
        }
        for (let a = 0; a < 12; a++) {
          const rad = (a * Math.PI) / 6;
          const px = 13.5 + Math.cos(rad) * 6.8;
          const py = 11.5 + Math.sin(rad) * 6.8;
          p.circle(px, py, 2.0, a % 2 === 0 ? 'Y' : 'O');
        }
        // 花盘
        p.circle(13.5, 11.5, 4.6, 'K');
        p.circle(13.5, 11.5, 3.7, 'O');
        p.set(12, 10, 'K'); p.set(15, 10, 'K');
        p.rect(12, 13, 4, 1, 'K');
        return p.g;
      },
    },
    {
      name: '双球甜筒冰激凌',
      build() {
        const p = createPainter('V');
        p.star(4, 5, 'Y'); p.star(23, 6, 'W'); p.star(5, 20, 'P'); p.star(22, 21, 'C');
        // 华夫脆筒
        p.tri(8, 15, 20, 15, 14, 26, 'K');
        p.tri(9.4, 15.8, 18.6, 15.8, 14, 24.5, 'O');
        p.rect(11, 17, 6, 1, 'Y'); p.rect(12, 20, 4, 1, 'Y');
        // 下层薄荷球
        p.circle(14, 12.5, 6.2, 'K');
        p.circle(14, 12.5, 5.2, 'C');
        // 上层草莓球
        p.circle(14, 7.5, 5.0, 'K');
        p.circle(14, 7.5, 4.0, 'P');
        // 樱桃与糖针
        p.circle(14, 3.2, 1.8, 'R');
        p.set(12, 7, 'W'); p.set(16, 8, 'Y'); p.set(11, 12, 'W'); p.set(16, 13, 'P');
        return p.g;
      },
    },
    {
      name: '魔法粉红蝴蝶结',
      build() {
        const p = createPainter('W');
        p.rect(0, 0, GRID_N, 28, 'C');
        p.star(4, 4, 'W'); p.star(23, 5, 'Y'); p.star(5, 23, 'Y'); p.star(22, 22, 'W');
        // 飘带
        p.tri(12, 15, 6, 25, 11, 25, 'K'); p.tri(12, 16, 7.5, 24, 10.5, 24, 'P');
        p.tri(15, 15, 21, 25, 16, 25, 'K'); p.tri(15, 16, 19.5, 24, 16.5, 24, 'P');
        // 左右蝴蝶结大翅膀
        p.ellipse(8, 12, 6.2, 5.4, 'K'); p.ellipse(8, 12, 5.1, 4.3, 'P');
        p.ellipse(19.5, 12, 6.2, 5.4, 'K'); p.ellipse(19.5, 12, 5.1, 4.3, 'P');
        // 高光与折痕
        p.ellipse(7.5, 10.5, 2.2, 1.2, 'W');
        p.ellipse(20, 10.5, 2.2, 1.2, 'W');
        p.rect(9, 12, 3, 1, 'R'); p.rect(16, 12, 3, 1, 'R');
        // 中心宝石结
        p.circle(13.8, 12.2, 3.6, 'K');
        p.circle(13.8, 12.2, 2.6, 'R');
        p.circle(13.8, 12.2, 1.3, 'Y');
        return p.g;
      },
    },
    {
      name: '开心小蜜蜂',
      build() {
        const p = createPainter('B');
        p.grass(22);
        p.star(4, 4, 'Y'); p.star(23, 5, 'W');
        // 白色翅膀
        p.ellipse(11, 9, 4.2, 3.2, 'K'); p.ellipse(11, 9, 3.2, 2.3, 'W');
        p.ellipse(16.5, 9, 4.2, 3.2, 'K'); p.ellipse(16.5, 9, 3.2, 2.3, 'W');
        // 圆润蜜蜂身体
        p.ellipse(14, 15.5, 8.8, 6.0, 'K');
        p.ellipse(14, 15.5, 7.6, 4.9, 'Y');
        // 黑色条纹
        p.rect(12, 11, 2, 9, 'K');
        p.rect(16, 11, 2, 9, 'K');
        // 脸部眼睛与腮红
        p.circle(8.5, 14.5, 1.2, 'K'); p.set(8, 14, 'W');
        p.rect(8, 17, 2, 1, 'P');
        // 小尾针
        p.tri(21, 14, 25, 15.5, 21, 17, 'K');
        return p.g;
      },
    },
    {
      name: '条纹热气球',
      build() {
        const p = createPainter('B');
        // 白云
        p.ellipse(5, 8, 4, 2.2, 'W'); p.ellipse(23, 11, 4, 2.2, 'W');
        p.grass(24);
        // 气球主体
        p.ellipse(13.5, 10.5, 8.6, 8.2, 'K');
        p.ellipse(13.5, 10.5, 7.5, 7.2, 'P');
        p.ellipse(13.5, 10.5, 4.5, 7.2, 'Y');
        p.ellipse(13.5, 10.5, 1.8, 7.2, 'C');
        // 底部收口与吊绳
        p.rect(11, 18, 6, 2, 'K');
        p.set(11, 20, 'K'); p.set(16, 20, 'K');
        // 藤编吊篮
        p.rect(10, 21, 8, 5, 'K');
        p.rect(11, 22, 6, 3, 'O');
        return p.g;
      },
    },
    {
      name: '红围巾小企鹅',
      build() {
        const p = createPainter('C');
        p.rect(0, 22, GRID_N, 6, 'W');
        p.star(4, 4, 'W'); p.star(23, 4, 'W'); p.star(22, 10, 'W');
        // 身体
        p.ellipse(13.5, 15, 8.2, 9.2, 'K');
        p.ellipse(13.5, 16.2, 5.8, 6.8, 'W');
        // 眼睛
        p.circle(10.5, 11, 1.3, 'K'); p.set(10, 10, 'W');
        p.circle(16.5, 11, 1.3, 'K'); p.set(16, 10, 'W');
        // 橙色小嘴与脚丫
        p.tri(12, 12.5, 15, 12.5, 13.5, 15, 'O');
        p.ellipse(10, 23.5, 2.5, 1.3, 'O');
        p.ellipse(17, 23.5, 2.5, 1.3, 'O');
        // 红围巾
        p.rect(7, 15, 14, 2.5, 'R');
        p.rect(16, 16, 3, 5, 'R');
        return p.g;
      },
    },
    {
      name: '星空弯月亮',
      build() {
        const p = createPainter('K');
        p.rect(0, 22, GRID_N, 6, 'V');
        p.star(5, 5, 'W'); p.star(22, 6, 'Y'); p.star(21, 16, 'C'); p.star(6, 18, 'P');
        // 弯月（大黄圆扣掉偏心暗圆）
        p.circle(13.5, 12.5, 8.4, 'Y');
        p.circle(17.2, 10.5, 6.8, 'K');
        // 蓬松云朵
        p.circle(10, 21, 3.8, 'W');
        p.circle(14.5, 20.5, 4.2, 'W');
        p.circle(19, 21.2, 3.5, 'W');
        p.rect(9, 21, 11, 3, 'W');
        return p.g;
      },
    },
    {
      name: '红宝石大苹果',
      build() {
        const p = createPainter('Y');
        p.rect(0, 22, GRID_N, 6, 'G');
        p.star(4, 5, 'W'); p.star(23, 6, 'W');
        // 果蒂与绿叶
        p.rect(13, 4, 2, 4, 'K');
        p.ellipse(17.5, 6, 3.5, 1.8, 'K');
        p.ellipse(17.5, 6, 2.6, 1.1, 'G');
        // 苹果双瓣轮廓
        p.circle(10.5, 15, 6.8, 'K'); p.circle(16.5, 15, 6.8, 'K');
        p.circle(10.5, 15, 5.7, 'R'); p.circle(16.5, 15, 5.7, 'R');
        // 高光
        p.ellipse(8.5, 12, 1.5, 2.5, 'W');
        p.set(9, 16, 'P');
        return p.g;
      },
    },
    {
      name: '梦幻小幽灵',
      build() {
        const p = createPainter('V');
        p.star(4, 4, 'Y'); p.star(23, 5, 'C'); p.star(22, 22, 'Y'); p.star(5, 21, 'W');
        // 幽灵圆顶 + 下摆
        p.circle(13.5, 12, 8.2, 'K');
        p.rect(5.3, 12, 16.5, 10, 'K');
        p.circle(13.5, 12, 7.0, 'W');
        p.rect(6.5, 12, 14, 9, 'W');
        // 波浪裙角
        p.circle(8, 21, 2.2, 'W'); p.circle(13.5, 21, 2.2, 'W'); p.circle(19, 21, 2.2, 'W');
        // 萌眼 + 粉腮红
        p.circle(10.5, 12.5, 1.7, 'K'); p.set(10, 12, 'W');
        p.circle(16.5, 12.5, 1.7, 'K'); p.set(16, 12, 'W');
        p.rect(8, 15, 2, 1, 'P'); p.rect(17, 15, 2, 1, 'P');
        p.rect(12, 15, 3, 2, 'P');
        return p.g;
      },
    },
    {
      name: '钻石爱心宝石',
      build() {
        const p = createPainter('P');
        p.star(4, 4, 'W'); p.star(23, 5, 'Y'); p.star(5, 23, 'Y'); p.star(22, 22, 'W');
        // 外黑边爱心
        p.circle(9.5, 10.5, 5.8, 'K'); p.circle(18, 10.5, 5.8, 'K');
        p.tri(4, 12, 23.5, 12, 13.8, 24.5, 'K');
        // 内层宝石红
        p.circle(9.5, 10.5, 4.6, 'R'); p.circle(18, 10.5, 4.6, 'R');
        p.tri(5.4, 12, 22.1, 12, 13.8, 23, 'R');
        // 切面高光
        p.circle(9.2, 9.5, 2.2, 'W');
        p.tri(9.5, 12.5, 18, 12.5, 13.8, 19.5, 'V');
        return p.g;
      },
    },
    {
      name: '抹茶甜甜圈',
      build() {
        const p = createPainter('Y');
        p.star(4, 4, 'W'); p.star(23, 5, 'P'); p.star(23, 23, 'W'); p.star(4, 22, 'C');
        // 甜甜圈外环
        p.circle(13.5, 14, 9.6, 'K');
        p.circle(13.5, 14, 8.5, 'O');
        // 抹茶糖霜
        p.circle(13.5, 13.4, 7.6, 'G');
        // 中间镂空
        p.circle(13.5, 14, 3.6, 'K');
        p.circle(13.5, 14, 2.6, 'Y');
        // 彩色糖针
        p.rect(9, 9, 2, 1, 'P'); p.rect(16, 9, 2, 1, 'W');
        p.rect(8, 15, 2, 1, 'Y'); p.rect(17, 15, 2, 1, 'R');
        p.rect(12, 19, 3, 1, 'C'); p.rect(12, 8, 2, 1, 'W');
        return p.g;
      },
    },
    {
      name: '童话小红蘑菇',
      build() {
        const p = createPainter('B');
        p.grass(21);
        p.sunCorner();
        // 菌柄
        p.rect(10, 14, 8, 9, 'K');
        p.rect(11, 14, 6, 8, 'W');
        // 红色蘑菇伞盖
        p.ellipse(13.5, 12, 9.6, 6.8, 'K');
        p.ellipse(13.5, 12, 8.4, 5.7, 'R');
        p.rect(4, 15, 20, 4, 'B');
        p.rect(5, 15, 18, 1, 'K');
        // 补回菌柄与小门
        p.rect(10, 15, 8, 8, 'K');
        p.rect(11, 15, 6, 7, 'W');
        p.rect(12, 18, 4, 4, 'O');
        // 白圆点
        p.circle(9, 10, 1.8, 'W'); p.circle(14, 8.5, 2.0, 'W'); p.circle(18.5, 11, 1.7, 'W');
        return p.g;
      },
    },
    {
      name: '梦幻彩虹云',
      build() {
        const p = createPainter('B');
        p.star(4, 4, 'Y'); p.star(23, 4, 'W');
        // 彩虹拱桥
        p.circle(13.5, 20, 12.2, 'R');
        p.circle(13.5, 20, 10.6, 'O');
        p.circle(13.5, 20, 9.0, 'Y');
        p.circle(13.5, 20, 7.4, 'G');
        p.circle(13.5, 20, 5.8, 'C');
        p.circle(13.5, 20, 4.2, 'V');
        p.circle(13.5, 20, 2.6, 'B');
        p.rect(0, 20, GRID_N, 8, 'B');
        // 左右蓬松白云
        p.circle(6, 20, 4.2, 'W'); p.circle(9.5, 21, 3.4, 'W'); p.circle(3, 21.5, 3.0, 'W');
        p.circle(21, 20, 4.2, 'W'); p.circle(17.5, 21, 3.4, 'W'); p.circle(24, 21.5, 3.0, 'W');
        return p.g;
      },
    },
  ];

  // 17~300 关：按难度梯度自动生成对称/主题织物像素画（色彩与复杂度随关卡递进）
  (function appendHardLevels() {
    const baseCount = LEVELS.length;
    const TITLES = [
      '极光独角兽', '梦幻旋转木马', '焦糖布丁塔', '蓝铃花束', '海洋珍珠贝', '银河流星雨', '冬日堆雪人', '黄金小皇冠',
      '几何小拼布', '千鸟格丝巾', '彩虹小阶梯', '琉璃万花筒', '甜心马卡龙', '星河编织毯', '樱花玻璃风铃', '蓝莓千层酥',
      '橘猫绒抱枕', '薄荷糖果罐', '紫罗兰花环', '极光雪花晶', '草莓奶昔杯', '星际小火箭', '紫色魔法药水', '三色花见团子',
      '海底发光水母', '森林蘑菇小屋', '抹茶冰淇淋塔', '像素小恐龙', '云端糖果城堡', '月光小帆船', '蝴蝶结礼盒', '霓虹电吉他',
      '雪山暖木屋', '占卜水晶球', '焦糖华夫饼', '奶油泡芙山', '蜜桃苏打水', '小熊饼干罐', '星空留声机', '复古拍立得',
      '樱桃小蛋糕', '热带小菠萝', '彩虹小雨伞', '午夜黑猫灯', '向日葵花瓶', '柠檬冰沙杯', '蜂蜜松饼塔', '紫藤花瀑布',
      '迷你热气球', '雪地小狐狸', '海星沙滩帽', '粉红火烈鸟', '童话南瓜车', '银河纸飞机', '草莓大福团', '蓝鲸喷水花',
      '小兔胡萝卜', '暖橘小台灯', '极地小北极熊', '蝴蝶仙子翼', '夏日西瓜冰', '抹茶瑞士卷', '星月捕梦网', '魔法扫帚星',
      '糖霜姜饼人', '海底小珊瑚', '粉蓝棉花糖', '金色向阳花', '可爱小柴犬', '梦幻泡泡机', '霓虹街机台', '樱花便当盒',
      '微风小风车', '星尘沙漏瓶', '草莓圣代杯', '月兔捣药杵', '彩虹独木舟', '蓝莓小纸杯', '森林小鹿角', '极光冰晶塔',
      '复古小闹钟', '魔法书徽章', '星辰许愿瓶', '终极彩虹钻',
    ];
    // 必须使用 PALETTE 色键：线球按色键统计针数，十六进制颜色会导致关卡无球可拆
    const PAL_SETS = [
      ['P', 'Y', 'C', 'V', 'G', 'W'],
      ['R', 'O', 'Y', 'G', 'B', 'W'],
      ['P', 'V', 'C', 'G', 'Y', 'W'],
      ['R', 'O', 'G', 'B', 'V', 'W'],
      ['R', 'O', 'C', 'V', 'P', 'W'],
      ['V', 'B', 'G', 'Y', 'P', 'W'],
    ];

    for (let idx = baseCount; idx < 300; idx++) {
      const k = idx - baseCount;
      const motif = (idx-100)%5;
      const title = idx<100 ? TITLES[k%TITLES.length] : ['风车花窗','雪山日出','晚潮','星芒','绣球'][motif]+'·'+(1+Math.floor((idx-100)/5));
      const pal = PAL_SETS[k % PAL_SETS.length].slice();
      if (k % 4 === 3) pal[5] = 'K';
      const patternType = k % 10;
      const rot = (k * 3) % 4;
      const rows = 20;
      const cols = 20;
      const grid = Array.from({ length: rows }, () => Array(cols).fill(pal[5]));

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const dx = c - 9.5;
          const dy = r - 9.5;
          const dist = Math.hypot(dx, dy);
          const adx = Math.abs(dx);
          const ady = Math.abs(dy);
          let v = 5;
          if (patternType === 0) {
            const wing = Math.hypot(adx - 4.2, dy + 1.5) < 4.8 || Math.hypot(adx - 3.6, dy - 3.5) < 3.6;
            v = adx < 1.2 && ady < 6.5 ? 3 : wing ? ((r + c) % 2 === 0 ? 0 : 1) : (dist > 8.6 ? 2 : 5);
          } else if (patternType === 1) {
            const body = adx < 3.4 && r >= 4 && r <= 14;
            const nose = r < 5 && adx < r + 0.5;
            const fin = r >= 11 && r <= 15 && adx >= 3.2 && adx <= 6.2 && adx - 3 <= (r - 10);
            const flame = r > 14 && adx < 19 - r;
            v = nose ? 0 : body ? (Math.hypot(dx, r - 8.5) < 2.2 ? 2 : 4) : fin ? 0 : flame ? 1 : ((r * 7 + c * 11) % 19 === 0 ? 1 : 3);
          } else if (patternType === 2) {
            const wall = r >= 9 && r <= 17 && adx < 7;
            const tower = r >= 5 && r <= 17 && ((adx > 4.2 && adx < 7.5) || adx < 2.3);
            const roof = (r >= 2 && r < 5 && adx < 5 - r) || (r >= 3 && r < 6 && Math.abs(adx - 5.8) < 6 - r);
            const gate = r >= 13 && r <= 17 && adx < 2;
            v = gate ? 3 : roof ? 0 : (tower || wall) ? ((r + c) % 3 === 0 ? 1 : 5) : (r > 17 ? 4 : 2);
          } else if (patternType === 3) {
            const cap = r >= 3 && r <= 10 && Math.hypot(dx * 0.85, (r - 10) * 1.1) < 6.8;
            const spot = cap && (Math.hypot(dx + 3.2, r - 6.2) < 1.6 || Math.hypot(dx - 3.2, r - 6.8) < 1.6 || Math.hypot(dx, r - 4.5) < 1.4);
            const stem = r > 10 && r <= 17 && adx < 3.6;
            v = spot ? 5 : cap ? 0 : stem ? (r >= 13 && adx < 1.3 ? 3 : 1) : (r > 16 ? 4 : 2);
          } else if (patternType === 4) {
            const manh = adx + ady;
            v = manh < 3.2 ? 5 : manh < 6.2 ? 2 : manh < 8.8 ? 3 : manh < 10.6 ? 0 : ((r + c) % 4 === 0 ? 1 : 4);
          } else if (patternType === 5) {
            const band = r >= 12 && r <= 16 && adx < 7;
            const peaks = r >= 5 && r < 12 && (adx < 1.6 || Math.abs(adx - 5.2) < 1.7 || (r > 8 && adx < 6.8));
            const gem = r === 14 && (adx < 1.2 || Math.abs(adx - 4) < 1.1);
            v = gem ? 0 : (band || peaks) ? 1 : (dist > 8.8 ? 3 : 2);
          } else if (patternType === 6) {
            const arch = r <= 13 && dist < 8.8 && dist > 3.6;
            const cloud = r >= 12 && r <= 16 && (Math.hypot(adx - 5.5, r - 14) < 2.6 || Math.hypot(adx - 3, r - 14.5) < 2.1);
            v = cloud ? 5 : arch ? Math.max(0, Math.min(4, Math.floor((8.8 - dist) / 1.05))) : 2;
          } else if (patternType === 7) {
            const pad = Math.hypot(dx, r - 13) < 4.2;
            const toe = Math.hypot(adx - 4.5, r - 8.2) < 2.1 || Math.hypot(adx - 1.8, r - 5.6) < 2.0;
            v = (pad || toe) ? 0 : (Math.hypot(dx, dy) < 8.4 ? 1 : 3);
          } else if (patternType === 8) {
            const ring = Math.abs(dist - 6.2) < 2.2;
            const petal = ring && ((Math.floor(Math.atan2(dy, dx) * 4 + 12) % 2) === 0);
            v = petal ? 0 : ring ? 4 : (dist < 2.8 ? 1 : 5);
          } else {
            const wave = Math.sin((c + k) * 0.55) * 2.2 + Math.cos((r + rot) * 0.55) * 2.2;
            v = Math.abs(Math.floor(wave + (r + c) * 0.45)) % 5;
          }
          if(idx>=100) {
            const n=Math.floor((idx-100)/5), angle=Math.atan2(dy,dx), f=3+n%5;
            const ripple=Math.sin(angle*f+n*.28);
            if(motif===0) v=Math.floor((angle+Math.PI)*f/Math.PI+dist*.48+n)%5;
            if(motif===1) v=dist<3 ? 1 : dy>Math.abs((dx+n%7)%9)-4 ? (r>14?4:3) : 2;
            if(motif===2) v=Math.floor((r+Math.sin((c+n)*f*.09)*2.5+4)/2)%5;
            if(motif===3) v=dist<6+3*ripple ? (dist<3?1:0) : 3;
            if(motif===4) v=Math.floor(dist+2*ripple+3+n)%5;
            if(Math.max(adx,ady)===9.5) v=(r+c+n)% (3+Math.floor(n/5))===0 ? 5 : n%5;
          }
          grid[r][c] = pal[v % pal.length];
        }
      }
      const rowStrs = grid.map((row) => row.join(''));
      LEVELS.push({ name: title, build: () => rowStrs.map((s) => s.split('')) });
    }
  })();

  const TOTAL_LEVELS = LEVELS.length;
  const BOARD_PX = 600;
  const STYLE_ID = 'pc-v2-style';

  const PC_CSS = `
.pc-stage.pcv2{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;position:relative;border-radius:22px;overflow:hidden;
  background:radial-gradient(circle at 1px 1px,rgba(160,90,120,.13) 1px,transparent 1.6px) 0 0/11px 11px,linear-gradient(180deg,#fff5f0 0%,#f8e3e6 48%,#efd3dc 100%);
  box-shadow:inset 0 1px 0 #fff,0 10px 26px rgba(72,42,58,.16);user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
.pcv2 .pc-defs{position:absolute;width:0;height:0;overflow:hidden}
.pcv2 .pc-top2{flex:0 0 auto;display:flex;align-items:center;gap:6px;padding:8px 10px 2px}
.pcv2 .pc-round{appearance:none;border:0;padding:0;width:30px;height:30px;flex:0 0 30px;border-radius:50%;display:grid;place-items:center;cursor:pointer;
  background:linear-gradient(180deg,#ff94c2,#e0457f);color:#fff;font-size:15px;font-weight:900;box-shadow:0 3px 0 #a52b5c,0 5px 10px rgba(165,43,92,.25)}
.pcv2 .pc-round:active{transform:translateY(2px);box-shadow:0 1px 0 #a52b5c}
.pcv2 .pc-round.help{background:linear-gradient(180deg,#b3a6ff,#7a62e8);box-shadow:0 3px 0 #4f3bb5,0 5px 10px rgba(79,59,181,.25)}
.pcv2 .pc-round.help:active{box-shadow:0 1px 0 #4f3bb5}
.pcv2 .pc-lvl2{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;line-height:1.15;padding:3px 8px 4px;border-radius:12px;cursor:pointer;
  background:linear-gradient(180deg,#5a3550,#43263b);color:#fff;box-shadow:0 3px 0 #2c1626,inset 0 1px 0 rgba(255,255,255,.18)}
.pcv2 .pc-lvl2 b{font-size:10px;color:#ffc2dc;letter-spacing:1px}
.pcv2 .pc-lvl2 span{font-size:12.5px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.pcv2 .pc-prog2{flex:0 0 62px;display:flex;flex-direction:column;gap:3px}
.pcv2 .pc-prog2 em{font-style:normal;font-size:11px;font-weight:900;color:#5b3b4e;text-align:center}
.pcv2 .pc-bar{height:8px;border-radius:6px;background:#fff;box-shadow:inset 0 1px 2px rgba(0,0,0,.18);overflow:hidden}
.pcv2 .pc-bar i{display:block;height:100%;width:0;border-radius:6px;background:linear-gradient(90deg,#ff7eb3,#ffb347);transition:width .25s}
.pcv2 .pc-hoop{flex:0 0 auto;display:flex;justify-content:center;padding:8px 14px 8px}
.pcv2 .pc-hoop-ring{position:relative;width:100%;max-width:300px;padding:7px;border-radius:20px;
  background:linear-gradient(145deg,#e7b07c 0%,#c78550 55%,#a9683a 100%);
  box-shadow:0 5px 0 #84502d,0 12px 22px rgba(90,50,30,.3),inset 0 2px 0 rgba(255,255,255,.45),inset 0 -2px 0 rgba(0,0,0,.15)}
.pcv2 .pc-hoop-ring::before{content:'';position:absolute;top:-7px;left:50%;width:30px;height:13px;margin-left:-15px;border-radius:5px;
  background:linear-gradient(180deg,#ffe596,#d39a2f);box-shadow:0 2px 0 #8d5f16,inset 0 1px 0 #fff6cf}
.pcv2 .pc-canvas2{display:block;width:100%;height:auto;aspect-ratio:1/1;border-radius:13px;background:#fbf3e9;touch-action:manipulation;
  box-shadow:inset 0 0 0 2px rgba(120,70,40,.25)}
.pcv2 .pc-dock2{flex:0 0 auto;padding:2px 10px 6px}
.pcv2 .pc-dock-head{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px}
.pcv2 .pc-tag{font-size:11px;font-weight:900;color:#6b4258;white-space:nowrap}
.pcv2 .pc-tag small{font-size:10px;color:#a0708a;margin-left:2px}
.pcv2 .pc-speed2{appearance:none;border:0;border-radius:999px;padding:3px 11px;font-size:11px;font-weight:900;cursor:pointer;
  background:#fff;color:#5b3b4e;box-shadow:0 2px 0 #d8b5c5}
.pcv2 .pc-speed2.on{background:linear-gradient(180deg,#ffe066,#f59e0b);color:#4a2800;box-shadow:0 2px 0 #b46d06}
.pcv2 .pc-speed2:active{transform:translateY(2px);box-shadow:none}
.pcv2 .pc-slots2{display:grid;grid-template-columns:repeat(6,1fr);gap:5px}
.pcv2 .pc-slot2{position:relative;height:54px;border-radius:14px;display:grid;place-items:center;
  background:repeating-linear-gradient(45deg,rgba(150,92,62,.17) 0 3px,transparent 3px 6px),repeating-linear-gradient(-45deg,rgba(150,92,62,.17) 0 3px,transparent 3px 6px),#f4dcc3;
  box-shadow:inset 0 3px 6px rgba(110,60,40,.3),inset 0 0 0 2px rgba(255,255,255,.35),0 2px 0 #fff}
.pcv2 .pc-slot2.empty::after{content:'';width:18px;height:18px;border-radius:50%;border:2px dashed rgba(140,90,70,.45)}
.pcv2 .pc-slot2 .pc-ball{width:46px;height:46px}
.pcv2 .pc-slot2.dropin .pc-ball{animation:pcDrop .34s cubic-bezier(.3,1.6,.5,1)}
.pcv2 .pc-slot2.firing .pc-ball{animation:pcWobble .24s ease-in-out infinite alternate}
.pcv2 .pc-slot2.pop::before{content:'✔';position:absolute;inset:0;display:grid;place-items:center;font-size:22px;font-weight:900;color:#16a34a;
  text-shadow:0 2px 0 #fff,0 0 8px #fff;animation:pcPop .7s ease-out forwards;pointer-events:none}
.pcv2 .pc-slot2.locked{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;color:#fff;font-size:10px;font-weight:800;
  background:linear-gradient(180deg,#6f4b61,#4a2f41);box-shadow:inset 0 2px 5px rgba(0,0,0,.4)}
.pcv2 .pc-slot2.locked.can{cursor:pointer;background:linear-gradient(180deg,#ffbd59,#f0752b);animation:pcGlow 1s ease-in-out infinite alternate}
.pcv2 .pc-slot2.locked i{font-style:normal;font-size:14px;line-height:1}
.pcv2 .pc-ammo{position:absolute;right:1px;bottom:3px;min-width:20px;height:16px;padding:0 4px;border-radius:8px;line-height:16px;text-align:center;
  background:#fff;color:#3b2333;font-size:11px;font-weight:900;box-shadow:0 1px 0 rgba(0,0,0,.25);pointer-events:none}
.pcv2 .pc-meter{position:absolute;left:8px;right:8px;bottom:-4px;height:4px;border-radius:3px;background:rgba(80,40,50,.18);overflow:hidden}
.pcv2 .pc-meter i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#34d399,#22c55e);transition:width .12s linear}
.pcv2 .pc-garage2{flex:1 1 auto;min-height:0;margin:4px 8px 8px;padding:9px 8px 8px;border-radius:18px;display:flex;flex-direction:column;justify-content:space-between;gap:8px;
  background:radial-gradient(rgba(255,255,255,.06) 1px,transparent 1.5px) 0 0/8px 8px,linear-gradient(180deg,#664459,#4f3346);
  outline:2px dashed rgba(255,205,226,.35);outline-offset:-5px;box-shadow:0 4px 0 #3a2333,inset 0 2px 0 rgba(255,255,255,.08)}
.pcv2 .pc-lanes2{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.pcv2 .pc-lane2{display:flex;flex-direction:column;align-items:center;min-height:136px;padding:4px 0 3px;border-radius:14px;background:rgba(20,6,16,.22);box-shadow:inset 0 2px 4px rgba(0,0,0,.25)}
.pcv2 .pc-front{appearance:none;border:0;background:transparent;padding:0;position:relative;width:58px;height:58px;cursor:pointer;transition:transform .12s}
.pcv2 .pc-front:active{transform:scale(.88) translateY(-3px)}
.pcv2 .pc-front .pc-ball{width:58px;height:58px}
.pcv2 .pc-front.ready::before{content:'';position:absolute;left:5px;top:4px;width:47px;height:47px;border-radius:50%;
  box-shadow:0 0 0 3px rgba(134,239,172,.95),0 0 16px 5px rgba(74,222,128,.55);animation:pcPulse .9s ease-in-out infinite alternate;pointer-events:none}
.pcv2 .pc-front.ready .pc-ammo{background:#bbf7d0;color:#14532d}
.pcv2 .pc-front .pc-ammo{right:-1px;bottom:5px}
.pcv2 .pc-queue{display:flex;flex-direction:column;align-items:center;margin-top:-2px}
.pcv2 .pc-queue .pc-ball{width:30px;height:30px;opacity:.72;margin-top:-7px;filter:saturate(.85)}
.pcv2 .pc-more{font-size:10px;font-weight:900;color:#f7cfe0;margin-top:1px}
.pcv2 .pc-lane-empty{margin-top:30px;font-size:11px;color:rgba(255,230,240,.4);font-weight:800}
.pcv2 .pc-tools2{display:grid;grid-template-columns:repeat(4,1fr);gap:7px}
.pcv2 .pc-tool{appearance:none;border:0;position:relative;display:flex;flex-direction:column;align-items:center;gap:1px;padding:5px 2px 5px;border-radius:13px;cursor:pointer;
  background:var(--bg);color:#fff;font-size:10.5px;font-weight:900;text-shadow:0 1px 0 rgba(0,0,0,.25);box-shadow:0 4px 0 var(--sh),0 6px 10px rgba(0,0,0,.25),inset 0 1px 0 rgba(255,255,255,.4)}
.pcv2 .pc-tool:active{transform:translateY(3px);box-shadow:0 1px 0 var(--sh),inset 0 1px 0 rgba(255,255,255,.4)}
.pcv2 .pc-tool:disabled{filter:grayscale(.9);opacity:.5;cursor:default}
.pcv2 .pc-tool .ic{font-size:16px;line-height:1.15}
.pcv2 .pc-tool .cnt{position:absolute;top:-6px;right:-3px;min-width:17px;height:17px;padding:0 3px;border-radius:9px;line-height:17px;background:#fff;color:#c2185b;font-size:10px;text-shadow:none;box-shadow:0 1px 0 rgba(0,0,0,.3)}
.pcv2 .pc-tool.blue{--bg:linear-gradient(180deg,#62cbff,#2f7fe0);--sh:#1d5aa8}
.pcv2 .pc-tool.orange{--bg:linear-gradient(180deg,#ffc552,#f0782b);--sh:#b14f12}
.pcv2 .pc-tool.green{--bg:linear-gradient(180deg,#68e08f,#22a55a);--sh:#157a3f}
.pcv2 .pc-tool.pink{--bg:linear-gradient(180deg,#ff93c4,#e04b8c);--sh:#a62a62}
.pcv2 .mg-overlay{border-radius:22px}
.pcv2 .pc-card{max-width:296px;border:3px solid #f3c6d8;box-shadow:0 6px 0 #d89ab5,0 20px 40px rgba(60,20,40,.35)}
.pcv2 .pc-card .mg-modal-title{color:#4a2c40}
.pcv2 .pc-win-art{display:inline-block;padding:6px;margin:4px 0 6px;border-radius:16px;background:linear-gradient(145deg,#e7b07c,#a9683a);box-shadow:0 4px 0 #84502d}
.pcv2 .pc-win-art img{display:block;width:118px;height:118px;border-radius:10px;image-rendering:pixelated;background:#fbf3e9}
.pcv2 .pc-stars{font-size:28px;letter-spacing:6px;margin:2px 0 4px;line-height:1}
.pcv2 .pc-stars span{color:#e8d4dc;display:inline-block}
.pcv2 .pc-stars span.on{color:#fbbf24;text-shadow:0 2px 0 #c2790a;animation:pcStar .5s cubic-bezier(.3,1.7,.5,1) both}
.pcv2 .pc-stars span.on:nth-child(2){animation-delay:.15s}
.pcv2 .pc-stars span.on:nth-child(3){animation-delay:.3s}
.pcv2 .pc-stat-row{display:flex;justify-content:center;gap:6px;flex-wrap:wrap;margin:6px 0 12px}
.pcv2 .pc-stat-row span{padding:3px 8px;border-radius:999px;background:#fbeef3;color:#6b4258;font-size:11px;font-weight:800}
.pcv2 .pc-stat-row span.good{background:#dcfce7;color:#166534}
.pcv2 .pc-howto{text-align:left;margin:4px 0 12px;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px}
.pcv2 .pc-howto li{display:flex;gap:8px;align-items:flex-start;font-size:12px;line-height:1.45;color:#5b3b4e;background:#fdf2f6;border-radius:10px;padding:6px 8px}
.pcv2 .pc-howto li b{flex:0 0 20px;height:20px;border-radius:50%;background:#ec4899;color:#fff;font-size:11px;display:grid;place-items:center}
.pcv2 .pc-modal-col{display:flex;flex-direction:column;gap:7px}
.pcv2 .pc-modal-col .mg-btn{width:100%;padding:10px 12px;font-size:13px}
.pcv2 .mg-btn.pc-pink{background:linear-gradient(180deg,#ff8fbf,#e0457f);box-shadow:0 3px 0 #a52b5c}
.pcv2 .mg-btn.pc-orange{background:linear-gradient(180deg,#ffc552,#f0782b);box-shadow:0 3px 0 #b14f12}
.pcv2 .pc-picker-modal{max-width:318px;padding:14px 12px}
.pcv2 .pc-level-grid{grid-template-columns:repeat(4,minmax(0,1fr));max-height:330px}
.pcv2 .pc-lvl-item{padding:5px 4px 4px;gap:1px}
.pcv2 .pc-lvl-item img{width:100%;aspect-ratio:1/1;border-radius:6px;image-rendering:pixelated;background:#fbf3e9;box-shadow:0 0 0 1px rgba(0,0,0,.08)}
.pcv2 .pc-lvl-item .lock{width:100%;aspect-ratio:1/1;border-radius:6px;display:grid;place-items:center;background:#ebe7f0;font-size:16px}
.pcv2 .pc-lvl-item strong{font-size:11px}
.pcv2 .pc-lvl-item i{font-style:normal;font-size:9px;color:#f59e0b;letter-spacing:1px;line-height:1}
@keyframes pcDrop{from{transform:translateY(60px) scale(.55);opacity:.4}to{transform:none;opacity:1}}
@keyframes pcWobble{from{transform:translateY(0) rotate(-7deg)}to{transform:translateY(-3px) rotate(7deg)}}
@keyframes pcPop{0%{transform:scale(.4);opacity:0}35%{transform:scale(1.3);opacity:1}100%{transform:scale(1) translateY(-18px);opacity:0}}
@keyframes pcPulse{from{opacity:.5}to{opacity:1}}
@keyframes pcGlow{from{box-shadow:0 0 0 0 rgba(255,170,60,0)}to{box-shadow:0 0 12px 3px rgba(255,170,60,.85)}}
@keyframes pcStar{from{transform:scale(0) rotate(-40deg)}to{transform:scale(1) rotate(0)}}
`;

  function injectStyle() {
    if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
    const s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = PC_CSS;
    document.head.appendChild(s);
  }

  const thumbCache = new Map();
  function levelThumb(idx) {
    if (thumbCache.has(idx)) return thumbCache.get(idx);
    const g = LEVELS[idx].build();
    const rows = g.length;
    const cols = g[0].length;
    const s = Math.max(2, Math.floor(84 / cols));
    const cv = document.createElement('canvas');
    cv.width = cols * s;
    cv.height = rows * s;
    const c2 = cv.getContext('2d');
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const p = PALETTE[g[r][c]];
        if (!p) continue;
        c2.fillStyle = p.fill;
        c2.fillRect(c * s, r * s, s, s);
        if (s >= 3) {
          c2.fillStyle = 'rgba(0,0,0,.12)';
          c2.fillRect(c * s, r * s + s - 1, s, 1);
        }
      }
    }
    const url = cv.toDataURL();
    thumbCache.set(idx, url);
    return url;
  }

  function yarnDefs() {
    const grads = Object.keys(PALETTE).map((k) => {
      const p = PALETTE[k];
      return `<radialGradient id="pcg_${k}" cx="34%" cy="28%" r="76%"><stop offset="0%" stop-color="${p.light}"/><stop offset="55%" stop-color="${p.car}"/><stop offset="100%" stop-color="${p.carDark}"/></radialGradient>`;
    }).join('');
    return `<svg class="pc-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>${grads}<clipPath id="pcclip"><circle cx="31" cy="30" r="22.8"/></clipPath></defs></svg>`;
  }

  // 立体软萌毛线球（渐变定义统一放在 .pc-defs，避免每颗球重复 id）
  function yarnSvg(key, face) {
    const p = PALETTE[key] || PALETTE.P;
    const eye = key === 'K' ? '#ffffff' : '#2b1d2e';
    const shine = key === 'K' ? '#2b1d2e' : '#ffffff';
    return `<svg class="pc-ball-svg" viewBox="0 0 64 64" aria-hidden="true">
      <ellipse cx="32" cy="57.5" rx="19" ry="4.2" fill="rgba(46,22,44,.3)"/>
      <path d="M46 44 Q58 47 57 56 Q56 61 49 59" fill="none" stroke="${p.carDark}" stroke-width="5" stroke-linecap="round"/>
      <path d="M46 44 Q58 47 57 56 Q56 61 49 59" fill="none" stroke="${p.fill}" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="31" cy="30" r="24" fill="url(#pcg_${key})" stroke="${p.carDark}" stroke-width="2.4"/>
      <g clip-path="url(#pcclip)" fill="none" stroke-linecap="round">
        <g stroke="${p.carDark}" stroke-opacity=".5" stroke-width="2.1"><path d="M5 21 Q31 7 57 21"/><path d="M4 30 Q31 16 58 30"/><path d="M5 39 Q31 25 57 39"/></g>
        <g stroke="${p.light}" stroke-opacity=".8" stroke-width="1.8"><path d="M14 7 Q3 30 16 53"/><path d="M24 5 Q13 30 26 56"/><path d="M39 5 Q51 28 41 56"/></g>
        <path d="M7 48 Q31 35 55 50" stroke="${p.carDark}" stroke-opacity=".45" stroke-width="2.4"/>
      </g>
      <ellipse cx="21.5" cy="16.5" rx="7" ry="3.5" transform="rotate(-28 21.5 16.5)" fill="rgba(255,255,255,.55)"/>
      ${face ? `<circle cx="23.5" cy="32.5" r="2.9" fill="${eye}"/><circle cx="38.5" cy="32.5" r="2.9" fill="${eye}"/>
      <circle cx="24.5" cy="31.4" r="1.05" fill="${shine}"/><circle cx="39.5" cy="31.4" r="1.05" fill="${shine}"/>
      <ellipse cx="17.5" cy="38.5" rx="3.4" ry="2" fill="#ff6f9f" opacity=".55"/><ellipse cx="44.5" cy="38.5" rx="3.4" ry="2" fill="#ff6f9f" opacity=".55"/>
      <path d="M28 37.5 Q31 40.5 34 37.5" fill="none" stroke="${eye}" stroke-width="1.8" stroke-linecap="round"/>` : ''}
    </svg>`;
  }

  function createPixelCarsGame({ container, onSaveRecord, getRecord }) {
    injectStyle();
    const rec0 = getRecord() || {};
    const state = {
      levelIdx: Math.max(0, Math.min(Math.max((Number(rec0.level) || 1) - 1,rec0.cleared||0), TOTAL_LEVELS - 1)),
      grid: [],
      rows: GRID_N,
      cols: GRID_N,
      slots: Array(6).fill(null),
      unlockedSlot6: false,
      lanes: [[], [], [], []],
      speed: 1,
      over: false,
      won: false,
      winShown: false,
      modal: null,
      remaining: 0,
      total: 1,
      tools: { auto: 1, clear: 1, shuffle: 2 },
      usedBooster: false,
      rescueLeft: 2,
      playMs: 0,
      clearSec: 0,
      stars: 0,
      combo: 0,
      lastFinish: 0,
      ballSeq: 1,
    };

    let timer = null;
    let raf = null;
    let winTimer = null;
    let lastFrame = 0;
    let cell = 20;
    let offX = 0;
    let offY = 0;
    let fabric = null;
    let boardLayer = null;
    let boardDirty = true;
    let anchorsDirty = true;
    let slotAnchors = [];
    let shakeT = 0;
    const stitchCache = new Map();
    const fx = { pops: [], threads: [], fluffs: [], rows: [], texts: [], confetti: [] };
    const slotSig = Array(6).fill('');

    container.innerHTML = `
      <div class="pc-stage pcv2">
        ${yarnDefs()}
        <div class="pc-top2">
          <button class="pc-round" id="pcRestartBtn" type="button" title="重开本关">↻</button>
          <div class="pc-lvl2" id="pcLevelPill" title="选择关卡"><b id="pcLvlNo">第 1 关</b><span id="pcLvlName"></span></div>
          <div class="pc-prog2"><em id="pcPctText">0%</em><div class="pc-bar"><i id="pcBarFill"></i></div></div>
          <button class="pc-round help" id="pcHelpBtn" type="button" title="玩法说明">?</button>
        </div>
        <div class="pc-hoop"><div class="pc-hoop-ring"><canvas class="pc-canvas2" id="pcCanvas" width="${BOARD_PX}" height="${BOARD_PX}"></canvas></div></div>
        <div class="pc-dock2">
          <div class="pc-dock-head">
            <span class="pc-tag">🧺 线槽<small id="pcSlotCnt">0/5</small></span>
            <span class="pc-tag" id="pcLeftHint">剩余 0 针</span>
            <button class="pc-speed2" id="pcSpeedBtn" type="button">⏩ 拆线 x1</button>
          </div>
          <div class="pc-slots2" id="pcSlots"></div>
        </div>
        <div class="pc-garage2">
          <div class="pc-lanes2" id="pcLanes"></div>
          <div class="pc-tools2">
            <button class="pc-tool blue" id="pcAutoBtn" type="button"><span class="ic">⬆</span>智能上槽<span class="cnt" id="pcAutoCnt">1</span></button>
            <button class="pc-tool orange" id="pcClearBtn" type="button"><span class="ic">✂</span>强力拆线<span class="cnt" id="pcClearCnt">1</span></button>
            <button class="pc-tool green" id="pcShuffleBtn" type="button"><span class="ic">⟳</span>理线重排<span class="cnt" id="pcShuffleCnt">2</span></button>
            <button class="pc-tool pink" id="pcLevelsBtn" type="button"><span class="ic">▦</span>${TOTAL_LEVELS}关</button>
          </div>
        </div>
        <div id="pcModalHost"></div>
      </div>
    `;

    const $ = (sel) => container.querySelector(sel);
    const canvas = $('#pcCanvas');
    const ctx = canvas.getContext('2d');
    const slotsEl = $('#pcSlots');
    const lanesEl = $('#pcLanes');
    const modalHost = $('#pcModalHost');
    const speedBtn = $('#pcSpeedBtn');
    const hud = {
      no: $('#pcLvlNo'), name: $('#pcLvlName'), pct: $('#pcPctText'), bar: $('#pcBarFill'),
      left: $('#pcLeftHint'), slotCnt: $('#pcSlotCnt'),
      autoBtn: $('#pcAutoBtn'), clearBtn: $('#pcClearBtn'), shufBtn: $('#pcShuffleBtn'),
      autoCnt: $('#pcAutoCnt'), clearCnt: $('#pcClearCnt'), shufCnt: $('#pcShuffleCnt'),
    };

    const slotEls = [];
    for (let i = 0; i < 6; i++) {
      const d = document.createElement('div');
      d.className = 'pc-slot2 empty';
      slotsEl.appendChild(d);
      slotEls.push(d);
    }

    // ---------- 关卡与线球 ----------
    // 线球优先级按"拆到它前还需拆多少行"排序，保证先送到底层色，越后面的球穿插越多（难度随关卡递增）
    function buildCarsFromGrid(grid) {
      const rows = grid.length;
      const cols = grid[0].length;
      const diffFactor = Math.min(1, state.levelIdx / 90);
      const maxChunk = Math.round(34 - diffFactor * 12);
      const minChunk = Math.round(24 - diffFactor * 8);
      const byColor = new Map();
      for (let r = rows - 1; r >= 0; r--) {
        for (let c = 0; c < cols; c++) {
          const ch = grid[r][c];
          if (!PALETTE[ch]) continue;
          if (!byColor.has(ch)) byColor.set(ch, []);
          byColor.get(ch).push(rows - 1 - r);
        }
      }
      const cars = [];
      for (const [color, depths] of byColor.entries()) {
        depths.sort((a, b) => a - b);
        let i = 0;
        while (i < depths.length) {
          const left = depths.length - i;
          const chunk = left > maxChunk + 4
            ? Math.min(maxChunk, Math.max(minChunk, Math.ceil(left / Math.ceil(left / maxChunk))))
            : left;
          const noise = (Math.random() - 0.3) * (1 + diffFactor * 8);
          cars.push({ id: state.ballSeq++, color, ammo: chunk, max: chunk, priority: depths[i] + noise });
          i += chunk;
        }
      }
      cars.sort((a, b) => a.priority - b.priority);
      const lanes = [[], [], [], []];
      cars.forEach((car, idx) => lanes[idx % 4].push(car));
      return lanes;
    }

    function loadLevel(idx) {
      const safeIdx = ((idx % TOTAL_LEVELS) + TOTAL_LEVELS) % TOTAL_LEVELS;
      if (winTimer) { clearTimeout(winTimer); winTimer = null; }
      state.levelIdx = safeIdx;
      state.grid = LEVELS[safeIdx].build();
      state.rows = state.grid.length;
      state.cols = state.grid[0].length;
      state.slots = Array(6).fill(null);
      state.unlockedSlot6 = safeIdx < 40; // 前 40 关开局 6 槽，41 关起限 5 槽
      state.lanes = buildCarsFromGrid(state.grid);
      let cnt = 0;
      for (const row of state.grid) for (const ch of row) if (PALETTE[ch]) cnt++;
      state.total = Math.max(1, cnt);
      state.remaining = cnt;
      state.over = false;
      state.won = false;
      state.winShown = false;
      if (state.modal === 'picker') state.modal = null;
      state.tools = { auto: 1, clear: 1, shuffle: safeIdx >= 40 ? 1 : 2 };
      state.usedBooster = false;
      state.rescueLeft = safeIdx < 20 ? 2 : 1;
      state.playMs = 0;
      state.clearSec = 0;
      state.combo = 0;
      state.lastFinish = 0;
      for (const k in fx) fx[k].length = 0;
      slotSig.fill('');
      setupBoard();
      renderAll();
    }

    function parSeconds() {
      return Math.round(30 + (state.total / (GRID_N * GRID_N)) * 45);
    }

    function maxSlots() {
      return state.unlockedSlot6 ? 6 : 5;
    }

    function progressPct() {
      return Math.round(((state.total - state.remaining) / state.total) * 100);
    }

    // 同一套边缘判定供拆线、提示、道具与满槽检查使用。上方和斜角不算露边。
    function exposedEdges(r, c) {
      const g = state.grid;
      if (!g[r][c]) return 0;
      return (!g[r+1]?.[c] ? 1 : 0) | (!g[r][c-1] ? 2 : 0) | (!g[r][c+1] ? 4 : 0);
    }

    function findExposedPixel(color) {
      const g = state.grid;
      for (let r = state.rows - 1; r >= 0; r--) {
        const row = g[r];
        for (let c = 0; c < state.cols; c++) {
          if (row[c] !== color) continue;
          if (exposedEdges(r,c)) return { r, c };
        }
      }
      return null;
    }

    function exposedColorSet() {
      const set = new Set();
      const g = state.grid;
      const R = state.rows;
      for (let r = R - 1; r >= 0; r--) {
        for (let c = 0; c < state.cols; c++) {
          const ch = g[r][c];
          if (exposedEdges(r,c)) set.add(ch);
        }
      }
      return set;
    }

    // ---------- 画布 ----------
    function setupBoard() {
      const n = Math.max(state.rows, state.cols);
      const newCell = Math.floor((BOARD_PX - 20) / n);
      if (newCell !== cell) stitchCache.clear();
      cell = newCell;
      offX = Math.floor((BOARD_PX - cell * state.cols) / 2);
      offY = Math.floor((BOARD_PX - cell * state.rows) / 2);
      fabric = document.createElement('canvas');
      fabric.width = BOARD_PX;
      fabric.height = BOARD_PX;
      const g = fabric.getContext('2d');
      g.fillStyle = '#f9efe2';
      g.fillRect(0, 0, BOARD_PX, BOARD_PX);
      for (let r = 0; r < state.rows; r++) {
        for (let c = 0; c < state.cols; c++) {
          const x = offX + c * cell;
          const y = offY + r * cell;
          g.fillStyle = (r + c) % 2 ? '#f6e8d6' : '#f3e3cf';
          g.fillRect(x + 1, y + 1, cell - 2, cell - 2);
          g.fillStyle = 'rgba(255,255,255,.55)';
          g.fillRect(x + 2, y + 2, cell - 4, 2);
        }
      }
      g.fillStyle = '#dcc2a3';
      const hole = Math.max(2, Math.round(cell / 8));
      for (let r = 0; r <= state.rows; r++) {
        for (let c = 0; c <= state.cols; c++) {
          g.fillRect(offX + c * cell - (hole >> 1), offY + r * cell - (hole >> 1), hole, hole);
        }
      }
      const vg = g.createRadialGradient(BOARD_PX / 2, BOARD_PX / 2, BOARD_PX * 0.3, BOARD_PX / 2, BOARD_PX / 2, BOARD_PX * 0.75);
      vg.addColorStop(0, 'rgba(120,70,40,0)');
      vg.addColorStop(1, 'rgba(120,70,40,.16)');
      g.fillStyle = vg;
      g.fillRect(0, 0, BOARD_PX, BOARD_PX);
      if (!boardLayer) {
        boardLayer = document.createElement('canvas');
        boardLayer.width = BOARD_PX;
        boardLayer.height = BOARD_PX;
      }
      boardDirty = true;
      anchorsDirty = true;
    }

    // 针织 V 字针脚贴图（每色每尺寸缓存一次）
    function stitchSprite(key) {
      let cv = stitchCache.get(key);
      if (cv) return cv;
      const s = cell;
      const p = PALETTE[key] || PALETTE.B;
      cv = document.createElement('canvas');
      cv.width = s;
      cv.height = s;
      const g = cv.getContext('2d');
      g.fillStyle = p.dark;
      g.fillRect(0, 0, s, s);
      const lobe = (side) => {
        g.save();
        g.translate(s / 2 + side * s * 0.21, s * 0.47);
        g.rotate(side * 0.42);
        g.beginPath();
        g.ellipse(0, 0, s * 0.21, s * 0.45, 0, 0, Math.PI * 2);
        g.fillStyle = p.fill;
        g.fill();
        g.lineWidth = Math.max(1, s * 0.06);
        g.strokeStyle = p.dark;
        g.stroke();
        g.beginPath();
        g.ellipse(-s * 0.04, -s * 0.15, s * 0.075, s * 0.19, 0, 0, Math.PI * 2);
        g.fillStyle = p.light;
        g.globalAlpha = 0.9;
        g.fill();
        g.restore();
      };
      lobe(-1);
      lobe(1);
      g.globalAlpha = 1;
      g.fillStyle = 'rgba(255,255,255,.22)';
      g.fillRect(0, 0, s, 1);
      g.fillStyle = 'rgba(0,0,0,.22)';
      g.fillRect(0, s - 1, s, 1);
      stitchCache.set(key, cv);
      return cv;
    }

    function redrawBoardLayer() {
      const g = boardLayer.getContext('2d');
      g.clearRect(0, 0, BOARD_PX, BOARD_PX);
      g.drawImage(fabric, 0, 0);
      const grid = state.grid;
      for (let r = 0; r < state.rows; r++) {
        const row = grid[r];
        for (let c = 0; c < state.cols; c++) {
          const ch = row[c];
          if (!ch) continue;
          g.drawImage(stitchSprite(ch), offX + c * cell, offY + r * cell);
        }
      }
      g.fillStyle = 'rgba(255,255,255,.64)';
      for (let r = state.rows-1; r >= 0; r--) {
        for (let c = 0; c < state.cols; c++) {
          const edges = exposedEdges(r,c);
          const x = offX + c*cell, y = offY + r*cell;
          if (edges & 1) g.fillRect(x+2,y+cell-3,cell-4,2);
          if (edges & 2) g.fillRect(x+1,y+2,2,cell-4);
          if (edges & 4) g.fillRect(x+cell-3,y+2,2,cell-4);
        }
      }
      boardDirty = false;
    }

    function computeAnchors() {
      const cr = canvas.getBoundingClientRect();
      if (!cr.width) return;
      slotAnchors = slotEls.map((el) => {
        const r = el.getBoundingClientRect();
        return {
          x: ((r.left + r.width / 2 - cr.left) / cr.width) * BOARD_PX,
          y: ((r.top + r.height / 2 - cr.top) / cr.height) * BOARD_PX,
        };
      });
      anchorsDirty = false;
    }

    function anchorOf(i) {
      return slotAnchors[i] || { x: ((i + 0.5) / 6) * BOARD_PX, y: BOARD_PX + 60 };
    }

    function addText(text, x, y, color, size) {
      fx.texts.push({ text, x, y, color: color || '#ec4899', size: size || 34, t: 0, life: 1.1 });
      if (fx.texts.length > 8) fx.texts.shift();
    }

    function removeCell(r, c, slotIdx) {
      const key = state.grid[r][c];
      if (!key) return;
      state.grid[r][c] = null;
      state.remaining -= 1;
      boardDirty = true;
      const x = offX + c * cell;
      const y = offY + r * cell;
      fx.pops.push({ x, y, key, slot: slotIdx, t: 0 });
      if (slotIdx >= 0) {
        // 每个线槽只保留最新一根牵引线，避免多根线叠成一团
        for (let k = fx.threads.length - 1; k >= 0; k--) if (fx.threads[k].slot === slotIdx) fx.threads.splice(k, 1);
        fx.threads.push({ slot: slotIdx, x: x + cell / 2, y: y + cell / 2, key, t: 0 });
      }
      const p = PALETTE[key];
      for (let k = 0; k < 3; k++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 60 + Math.random() * 120;
        fx.fluffs.push({ x: x + cell / 2, y: y + cell / 2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, r: 2 + Math.random() * 3.5, color: k ? p.light : p.fill, t: 0, life: 0.45 + Math.random() * 0.35 });
      }
      if (fx.pops.length > 90) fx.pops.splice(0, fx.pops.length - 90);
      if (fx.threads.length > 40) fx.threads.splice(0, fx.threads.length - 40);
      if (fx.fluffs.length > 260) fx.fluffs.splice(0, fx.fluffs.length - 260);
      const row = state.grid[r];
      let empty = true;
      for (let cc = 0; cc < state.cols; cc++) if (row[cc]) { empty = false; break; }
      if (empty && state.remaining > 0) {
        fx.rows.push({ r, t: 0 });
        if (r % 3 === 0 || r === 0) addText('整行拆完 ✨', BOARD_PX / 2, offY + r * cell, '#f59e0b', 30);
      }
    }

    function onBallFinished(i) {
      const el = slotEls[i];
      el.classList.remove('pop');
      void el.offsetWidth;
      el.classList.add('pop');
      const now = performance.now();
      state.combo = now - state.lastFinish < 3200 ? state.combo + 1 : 1;
      state.lastFinish = now;
      const a = anchorOf(i);
      if (state.combo >= 3) {
        for (let k = fx.texts.length - 1; k >= 0; k--) if (fx.texts[k].combo) fx.texts.splice(k, 1);
        addText(`连拆 x${state.combo}!`, Math.min(BOARD_PX - 110, Math.max(110, a.x)), BOARD_PX - 80, state.combo >= 6 ? '#ef4444' : '#ec4899', 40 + Math.min(5, state.combo - 3) * 3);
        fx.texts[fx.texts.length - 1].combo = true;
        if (state.combo >= 5) shakeT = 0.16;
      }
    }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = lastFrame ? Math.min(0.05, (now - lastFrame) / 1000) : 0.016;
      lastFrame = now;
      if (!state.modal && !state.won && !state.over) state.playMs += dt * 1000;
      if (anchorsDirty) computeAnchors();
      if (boardDirty) redrawBoardLayer();

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, BOARD_PX, BOARD_PX);
      if (shakeT > 0) {
        shakeT -= dt;
        ctx.setTransform(1, 0, 0, 1, Math.round((Math.random() - 0.5) * 8), Math.round((Math.random() - 0.5) * 8));
      }
      ctx.drawImage(boardLayer, 0, 0);

      for (let i = fx.rows.length - 1; i >= 0; i--) {
        const f = fx.rows[i];
        f.t += dt;
        const p = f.t / 0.7;
        if (p >= 1) { fx.rows.splice(i, 1); continue; }
        const y = offY + f.r * cell;
        ctx.globalAlpha = (1 - p) * 0.75;
        ctx.fillStyle = '#fff7c2';
        ctx.fillRect(offX, y, cell * state.cols, cell);
        ctx.globalAlpha = 1 - p;
        ctx.fillStyle = '#ffffff';
        const sweep = offX + p * cell * state.cols;
        ctx.fillRect(sweep - 6, y - 4, 12, cell + 8);
        for (let k = 0; k < 5; k++) {
          const sx = offX + ((k * 0.21 + p * 0.6) % 1) * cell * state.cols;
          drawSparkle(sx, y + cell / 2 + Math.sin(k * 2 + f.t * 9) * cell * 0.4, 5 + (1 - p) * 4, '#ffd54a');
        }
      }
      ctx.globalAlpha = 1;

      for (let i = fx.threads.length - 1; i >= 0; i--) {
        const th = fx.threads[i];
        th.t += dt;
        const p = th.t / 0.24;
        if (p >= 1) { fx.threads.splice(i, 1); continue; }
        const a = anchorOf(th.slot);
        const pal = PALETTE[th.key];
        const mx = (a.x + th.x) / 2 + Math.sin(th.x + th.y) * 40;
        const my = (a.y + th.y) / 2;
        ctx.globalAlpha = 1 - p * 0.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(mx, my, th.x, th.y);
        ctx.strokeStyle = pal.dark;
        ctx.lineWidth = 7;
        ctx.stroke();
        ctx.strokeStyle = pal.fill;
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.setLineDash([5, 7]);
        ctx.strokeStyle = pal.light;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.globalAlpha = 1;

      for (let i = fx.pops.length - 1; i >= 0; i--) {
        const pp = fx.pops[i];
        pp.t += dt;
        const p = pp.t / 0.34;
        if (p >= 1) { fx.pops.splice(i, 1); continue; }
        const sc = p < 0.3 ? 1 + p * 1.2 : 1.36 * (1 - (p - 0.3) / 0.7);
        const a = pp.slot >= 0 ? anchorOf(pp.slot) : { x: pp.x, y: pp.y };
        const cx = pp.x + cell / 2 + (a.x - pp.x) * p * p * 0.35;
        const cy = pp.y + cell / 2 + (a.y - pp.y) * p * p * 0.35;
        const sz = cell * sc;
        ctx.save();
        ctx.globalAlpha = 1 - p * 0.5;
        ctx.translate(cx, cy);
        ctx.rotate(p * 2.2);
        ctx.drawImage(stitchSprite(pp.key), -sz / 2, -sz / 2, sz, sz);
        ctx.restore();
      }

      for (let i = fx.fluffs.length - 1; i >= 0; i--) {
        const f = fx.fluffs[i];
        f.t += dt;
        if (f.t >= f.life) { fx.fluffs.splice(i, 1); continue; }
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.vy += 320 * dt;
        f.vx *= 0.96;
        ctx.globalAlpha = 1 - f.t / f.life;
        ctx.fillStyle = f.color;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (let i = fx.confetti.length - 1; i >= 0; i--) {
        const f = fx.confetti[i];
        f.t += dt;
        if (f.t >= f.life) { fx.confetti.splice(i, 1); continue; }
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.vy += 260 * dt;
        f.vx *= 0.985;
        f.rot += f.vr * dt;
        ctx.save();
        ctx.globalAlpha = Math.min(1, (f.life - f.t) * 2);
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.fillStyle = f.color;
        ctx.fillRect(-f.w / 2, -f.h / 2, f.w, f.h * Math.abs(Math.cos(f.rot * 1.7)) + 2);
        ctx.restore();
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = fx.texts.length - 1; i >= 0; i--) {
        const tx = fx.texts[i];
        tx.t += dt;
        if (tx.t >= tx.life) { fx.texts.splice(i, 1); continue; }
        const p = tx.t / tx.life;
        const sc = p < 0.15 ? 0.6 + (p / 0.15) * 0.55 : (p < 0.3 ? 1.15 - (p - 0.15) : 1);
        ctx.save();
        ctx.globalAlpha = p > 0.7 ? (1 - p) / 0.3 : 1;
        ctx.translate(tx.x, tx.y - p * 50);
        ctx.scale(sc, sc);
        ctx.font = `900 ${tx.size}px -apple-system,BlinkMacSystemFont,'PingFang SC',sans-serif`;
        ctx.lineJoin = 'round';
        ctx.lineWidth = 9;
        ctx.strokeStyle = '#ffffff';
        ctx.strokeText(tx.text, 0, 0);
        ctx.fillStyle = tx.color;
        ctx.fillText(tx.text, 0, 0);
        ctx.restore();
      }
    }

    function drawSparkle(x, y, s, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, y - s);
      ctx.lineTo(x + s * 0.3, y - s * 0.3);
      ctx.lineTo(x + s, y);
      ctx.lineTo(x + s * 0.3, y + s * 0.3);
      ctx.lineTo(x, y + s);
      ctx.lineTo(x - s * 0.3, y + s * 0.3);
      ctx.lineTo(x - s, y);
      ctx.lineTo(x - s * 0.3, y - s * 0.3);
      ctx.closePath();
      ctx.fill();
    }

    function burstConfetti() {
      const keys = Object.keys(PALETTE);
      for (let i = 0; i < 90; i++) {
        const p = PALETTE[keys[i % keys.length]];
        fx.confetti.push({
          x: BOARD_PX / 2 + (Math.random() - 0.5) * 120,
          y: BOARD_PX * 0.55,
          vx: (Math.random() - 0.5) * 760,
          vy: -380 - Math.random() * 420,
          rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14,
          w: 8 + Math.random() * 8, h: 6 + Math.random() * 6,
          color: p.fill, t: 0, life: 1.6 + Math.random() * 0.8,
        });
      }
    }

    // ---------- 游戏逻辑 ----------
    function dispatchCar(laneIdx) {
      if (state.over || state.won || state.modal) return false;
      const lane = state.lanes[laneIdx];
      if (!lane || !lane.length) return false;
      const freeIdx = state.slots.findIndex((s, i) => i < maxSlots() && s === null);
      if (freeIdx === -1) {
        slotEls.forEach((el) => { if (el.animate) el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'translateX(0)' }], { duration: 220 }); });
        return false;
      }
      const car = lane.shift();
      state.slots[freeIdx] = { ...car, firing: false };
      renderSlots();
      renderLanes();
      updateHud();
      return true;
    }

    function tickFire() {
      if (state.over || state.won || state.modal) return;
      let anyFired = false;
      let slotsChanged = false;
      const ms = maxSlots();
      for (let i = 0; i < ms; i++) {
        const car = state.slots[i];
        if (!car) continue;
        let shots = 0;
        while (shots < 2 && car.ammo > 0) {
          const t = findExposedPixel(car.color);
          if (!t) break;
          removeCell(t.r, t.c, i);
          car.ammo -= 1;
          shots++;
        }
        const wasFiring = car.firing;
        car.firing = shots > 0;
        if (shots > 0) anyFired = true;
        if (car.ammo <= 0) {
          state.slots[i] = null;
          slotsChanged = true;
          onBallFinished(i);
        } else if (shots > 0 || wasFiring !== car.firing) {
          slotsChanged = true;
        }
      }

      if (state.remaining <= 0) {
        handleWin();
        return;
      }
      if (slotsChanged) renderSlots();
      if (anyFired) {
        updateHud();
        updateReady();
        return;
      }
      const slotsNow = state.slots.slice(0, ms);
      if (!slotsNow.every((s) => s !== null)) return;
      const exp = exposedColorSet();
      if (slotsNow.some((s) => exp.has(s.color))) return;
      state.over = true;
      renderSlots();
      renderModal();
    }

    function handleWin() {
      if (state.won) return;
      state.won = true;
      state.clearSec = Math.max(1, Math.round(state.playMs / 1000));
      const el = state.clearSec;
      state.stars = 1 + (state.usedBooster ? 0 : 1) + (el <= parSeconds() ? 1 : 0);
      const rec = getRecord() || {};
      const clearedSet = new Set(Array.isArray(rec.clearedIds) ? rec.clearedIds : []);
      clearedSet.add(state.levelIdx);
      const prevFast = Number(rec.fastestSec) || 0;
      const levelStars = { ...(rec.levelStars && typeof rec.levelStars === 'object' ? rec.levelStars : {}) };
      levelStars[state.levelIdx] = Math.max(Number(levelStars[state.levelIdx]) || 0, state.stars);
      const starsTotal = Object.values(levelStars).reduce((s, v) => s + (Number(v) || 0), 0);
      onSaveRecord({
        level: Math.max(Number(rec.level) || 1, Math.min(TOTAL_LEVELS, state.levelIdx + 2)),
        cleared: clearedSet.size,
        clearedIds: [...clearedSet],
        fastestSec: prevFast ? Math.min(prevFast, el) : el,
        lastSec: el,
        noBoosterClear: Boolean(rec.noBoosterClear || !state.usedBooster),
        levelStars,
        starsTotal,
      });
      burstConfetti();
      addText('织完啦！🧶', BOARD_PX / 2, BOARD_PX * 0.45, '#ec4899', 56);
      state.slots = Array(6).fill(null);
      renderSlots();
      renderLanes();
      updateHud();
      winTimer = setTimeout(() => {
        winTimer = null;
        state.winShown = true;
        renderModal();
      }, 1100);
    }

    function useAutoTool() {
      if (state.over || state.won || state.modal || state.tools.auto <= 0) return;
      const freeIdx = state.slots.findIndex((s, i) => i < maxSlots() && s === null);
      if (freeIdx === -1) return;
      const exp = exposedColorSet();
      for (let l = 0; l < 4; l++) {
        const front = state.lanes[l][0];
        if (front && exp.has(front.color)) {
          state.tools.auto -= 1;
          state.usedBooster = true;
          dispatchCar(l);
          renderTools();
          return;
        }
      }
      // 前排都拆不动时，从整条队列里挑一颗能拆的提到最前
      for (let depth = 1; depth < 40; depth++) {
        for (let l = 0; l < 4; l++) {
          const lane = state.lanes[l];
          if (lane[depth] && exp.has(lane[depth].color)) {
            const [ball] = lane.splice(depth, 1);
            lane.unshift(ball);
            state.tools.auto -= 1;
            state.usedBooster = true;
            dispatchCar(l);
            renderTools();
            return;
          }
        }
      }
    }

    function useClearTool() {
      if (state.over || state.won || state.modal || state.tools.clear <= 0) return;
      const ms = maxSlots();
      const exp = exposedColorSet();
      let slotIdx = -1;
      for (let i = 0; i < ms; i++) if (state.slots[i] && !exp.has(state.slots[i].color)) { slotIdx = i; break; }
      if (slotIdx === -1) slotIdx = state.slots.findIndex((s, i) => i < ms && s !== null);
      if (slotIdx === -1) return;
      state.tools.clear -= 1;
      state.usedBooster = true;
      const car = state.slots[slotIdx];
      let burst = 16;
      for (let r = state.rows - 1; r >= 0 && car.ammo > 0 && burst > 0; r--) {
        for (let c = 0; c < state.cols && car.ammo > 0 && burst > 0; c++) {
          if (state.grid[r][c] === car.color) {
            removeCell(r, c, slotIdx);
            car.ammo -= 1;
            burst -= 1;
          }
        }
      }
      shakeT = 0.2;
      addText('✂ 强力拆线!', BOARD_PX / 2, BOARD_PX * 0.5, '#f97316', 40);
      if (car.ammo <= 0) {
        state.slots[slotIdx] = null;
        onBallFinished(slotIdx);
      }
      if (state.remaining <= 0) { handleWin(); return; }
      renderAll();
    }

    function sortLanesByExposure() {
      const exp = exposedColorSet();
      const all = state.lanes.flat();
      all.sort((a, b) => Number(exp.has(b.color)) - Number(exp.has(a.color)));
      state.lanes = [[], [], [], []];
      all.forEach((car, i) => state.lanes[i % 4].push(car));
    }

    function useShuffleTool() {
      if (state.over || state.won || state.modal || state.tools.shuffle <= 0) return;
      state.tools.shuffle -= 1;
      state.usedBooster = true;
      sortLanesByExposure();
      addText('⟳ 理线完成', BOARD_PX / 2, BOARD_PX * 0.5, '#16a34a', 38);
      renderLanes();
      renderTools();
    }

    // 卡槽救援：把两颗拆不动的线球收回队尾，并把能拆的线球理到前排（每关 1 次）
    function useRescue() {
      if (!state.over || state.rescueLeft <= 0) return;
      state.rescueLeft -= 1;
      state.usedBooster = true;
      const ms = maxSlots();
      const picks = [];
      for (let i = 0; i < ms && picks.length < 2; i++) if (state.slots[i]) picks.push(i);
      picks.forEach((i) => {
        const ball = state.slots[i];
        state.slots[i] = null;
        let best = 0;
        for (let l = 1; l < 4; l++) if (state.lanes[l].length < state.lanes[best].length) best = l;
        state.lanes[best].push({ ...ball, firing: false });
      });
      sortLanesByExposure();
      state.over = false;
      addText('🧺 线球已收纳', BOARD_PX / 2, BOARD_PX * 0.5, '#8b5cf6', 38);
      renderAll();
    }

    // ---------- DOM 渲染 ----------
    function updateHud() {
      const lvl = LEVELS[state.levelIdx];
      const pct = progressPct();
      hud.no.textContent = `第 ${state.levelIdx + 1} / ${TOTAL_LEVELS} 关`;
      hud.name.textContent = lvl.name;
      hud.pct.textContent = `${pct}%`;
      hud.bar.style.width = `${pct}%`;
      hud.left.textContent = `剩余 ${state.remaining} 针`;
      const used = state.slots.slice(0, maxSlots()).filter(Boolean).length;
      hud.slotCnt.textContent = `${used}/${maxSlots()}`;
      if (!state.unlockedSlot6) renderLockedSlot();
    }

    function renderLockedSlot() {
      const el = slotEls[5];
      if (slotSig[5] === 'L-hard') return;
      slotSig[5] = 'L-hard';
      el.className = 'pc-slot2 locked';
      el.innerHTML = '<i>🔒</i><span>限5槽</span>';
    }

    function renderSlots() {
      for (let i = 0; i < 6; i++) {
        if (i === 5 && !state.unlockedSlot6) { renderLockedSlot(); continue; }
        const el = slotEls[i];
        const yarn = state.slots[i];
        const sig = yarn ? `Y${yarn.id}` : 'E';
        if (slotSig[i] !== sig) {
          const wasPop = el.classList.contains('pop');
          slotSig[i] = sig;
          if (yarn) {
            el.className = 'pc-slot2 dropin';
            el.innerHTML = `<div class="pc-ball">${yarnSvg(yarn.color, true)}</div><span class="pc-ammo"></span><div class="pc-meter"><i></i></div>`;
          } else {
            el.className = `pc-slot2 empty${wasPop ? ' pop' : ''}`;
            el.innerHTML = '';
          }
        }
        if (yarn) {
          el.classList.toggle('firing', Boolean(yarn.firing));
          el.querySelector('.pc-ammo').textContent = String(yarn.ammo);
          el.querySelector('.pc-meter i').style.width = `${Math.round((yarn.ammo / (yarn.max || yarn.ammo || 1)) * 100)}%`;
        }
      }
      const used = state.slots.slice(0, maxSlots()).filter(Boolean).length;
      hud.slotCnt.textContent = `${used}/${maxSlots()}`;
    }

    function renderLanes() {
      const html = [];
      for (let l = 0; l < 4; l++) {
        const lane = state.lanes[l];
        if (!lane.length) {
          html.push(`<div class="pc-lane2"><div class="pc-lane-empty">空</div></div>`);
          continue;
        }
        const front = lane[0];
        const queued = lane.slice(1, 4).map((b) => `<div class="pc-ball">${yarnSvg(b.color, false)}</div>`).join('');
        const more = lane.length > 4 ? `<span class="pc-more">+${lane.length - 4}</span>` : '';
        html.push(`<div class="pc-lane2"><button type="button" class="pc-front" data-lane="${l}" aria-label="送出${PALETTE[front.color].name}线球"><div class="pc-ball">${yarnSvg(front.color, true)}</div><span class="pc-ammo">${front.ammo}</span></button><div class="pc-queue">${queued}</div>${more}</div>`);
      }
      lanesEl.innerHTML = html.join('');
      updateReady();
    }

    function updateReady() {
      const exp = exposedColorSet();
      lanesEl.querySelectorAll('.pc-front').forEach((btn) => {
        const front = state.lanes[Number(btn.dataset.lane)][0];
        btn.classList.toggle('ready', Boolean(front && exp.has(front.color)));
      });
    }

    function renderTools() {
      hud.autoCnt.textContent = String(state.tools.auto);
      hud.clearCnt.textContent = String(state.tools.clear);
      hud.shufCnt.textContent = String(state.tools.shuffle);
      hud.autoBtn.disabled = state.tools.auto <= 0;
      hud.clearBtn.disabled = state.tools.clear <= 0;
      hud.shufBtn.disabled = state.tools.shuffle <= 0;
    }

    function starsHtml(n) {
      return `<div class="pc-stars">${[0, 1, 2].map((i) => `<span class="${i < n ? 'on' : ''}">★</span>`).join('')}</div>`;
    }

    function renderModal() {
      const rec = getRecord() || {};
      if (state.modal === 'picker') {
        const clearedSet = new Set(Array.isArray(rec.clearedIds) ? rec.clearedIds : []);
        const starsMap = rec.levelStars && typeof rec.levelStars === 'object' ? rec.levelStars : {};
        const maxUnlocked = Math.min(TOTAL_LEVELS - 1, Math.max((Number(rec.level) || 1) - 1, clearedSet.size));
        const items = LEVELS.map((lvl, idx) => {
          const isCur = idx === state.levelIdx;
          const isDone = clearedSet.has(idx);
          const locked = idx > maxUnlocked && !isDone;
          const st = Number(starsMap[idx]) || (isDone ? 1 : 0);
          const art = locked ? '<div class="lock">🔒</div>' : `<img alt="" src="${levelThumb(idx)}">`;
          return `<button type="button" data-lvl="${idx}" class="pc-lvl-item${isCur ? ' current' : ''}${isDone ? ' done' : ''}${locked ? ' locked' : ''}"${locked ? ' disabled' : ''}>${art}<strong>${idx + 1}</strong><span>${lvl.name}</span>${isDone ? `<i>${'★'.repeat(st)}${'☆'.repeat(3 - st)}</i>` : ''}</button>`;
        }).join('');
        modalHost.innerHTML = `
          <div class="mg-overlay">
            <div class="mg-modal pc-card pc-picker-modal">
              <div class="mg-modal-title">🧶 选择毛线画（共 ${TOTAL_LEVELS} 关）</div>
              <div class="mg-modal-desc" style="margin-bottom:8px">已通关 ${clearedSet.size} 关 · 累计 ⭐ ${Number(rec.starsTotal) || 0}</div>
              <div class="pc-level-grid" id="pcLevelGrid">${items}</div>
              <div class="mg-modal-actions" style="margin-top:12px"><button class="mg-btn soft" id="pcClosePicker" type="button">返回游戏</button></div>
            </div>
          </div>`;
        modalHost.querySelector('#pcLevelGrid').onclick = (e) => {
          const b = e.target.closest('[data-lvl]');
          if (!b || b.disabled) return;
          state.modal = null;
          loadLevel(Number(b.dataset.lvl));
        };
        const cur = modalHost.querySelector('.pc-lvl-item.current');
        if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'center' });
        modalHost.querySelector('#pcClosePicker').onclick = closeModal;
        return;
      }

      if (state.modal === 'help') {
        modalHost.innerHTML = `
          <div class="mg-overlay">
            <div class="mg-modal pc-card">
              <div class="mg-modal-title">🧶 像素毛线团 · 玩法</div>
              <ul class="pc-howto">
                <li><b>1</b><span>点击下方队列<strong>最前面</strong>的毛线球，把它送进线槽。</span></li>
                <li><b>2</b><span>线球会自动拆掉画上<strong>底边、左边或右边露出</strong>的同色针脚。白线标出可拆的边，凹槽两侧也能拆。</span></li>
                <li><b>3</b><span><strong style="color:#16a34a">亮绿光</strong>的线球＝现在就能拆。线槽塞满且都拆不动就会卡住。</span></li>
                <li><b>4</b><span>道具：智能上槽 / 强力拆线 / 理线重排；卡住时可用"收纳线球"救援。前 40 关 6 个线槽，41 关起限 5 槽。</span></li>
                <li><b>★</b><span>通关 · 不用道具 · ${parSeconds()} 秒内完成，各得 1 星。</span></li>
              </ul>
              <div class="mg-modal-actions"><button class="mg-btn pc-pink" id="pcHelpOk" type="button">开始拆线 ▶</button></div>
            </div>
          </div>`;
        modalHost.querySelector('#pcHelpOk').onclick = () => {
          if (!(getRecord() || {}).tutorialSeen) onSaveRecord({ tutorialSeen: true });
          closeModal();
        };
        return;
      }

      if (state.won && state.winShown) {
        const hasNext = state.levelIdx + 1 < TOTAL_LEVELS;
        const par = parSeconds();
        modalHost.innerHTML = `
          <div class="mg-overlay">
            <div class="mg-modal pc-card">
              <div class="mg-modal-title">🧶 毛线画织完啦！</div>
              <div class="pc-win-art"><img alt="" src="${levelThumb(state.levelIdx)}"></div>
              <div style="font-size:13px;font-weight:900;color:#6b4258">第 ${state.levelIdx + 1} 关「${LEVELS[state.levelIdx].name}」</div>
              ${starsHtml(state.stars)}
              <div class="pc-stat-row">
                <span class="${state.clearSec <= par ? 'good' : ''}">⏱ ${state.clearSec}s / ${par}s</span>
                <span class="${state.usedBooster ? '' : 'good'}">${state.usedBooster ? '使用了道具' : '🛡️ 零道具'}</span>
                <span>最快 ${Number(rec.fastestSec) || state.clearSec}s</span>
              </div>
              <div class="mg-modal-actions">
                <button class="mg-btn soft" id="pcModalRetry" type="button">再玩一次</button>
                <button class="mg-btn pc-pink" id="pcModalNext" type="button">${hasNext ? '下一关 ▶' : '回到第1关'}</button>
              </div>
            </div>
          </div>`;
        modalHost.querySelector('#pcModalRetry').onclick = () => loadLevel(state.levelIdx);
        modalHost.querySelector('#pcModalNext').onclick = () => loadLevel(state.levelIdx + 1);
        return;
      }

      if (state.over) {
        const canRescue = state.rescueLeft > 0;
        modalHost.innerHTML = `
          <div class="mg-overlay">
            <div class="mg-modal pc-card">
              <div class="mg-modal-title">🧶 线槽卡住啦</div>
              <div class="mg-modal-desc">${maxSlots()} 个线槽里的毛线都碰不到露出的针脚。已完成 <b>${progressPct()}%</b>${canRescue ? '，试试救援吧！' : '。'}</div>
              <div class="pc-modal-col">
                ${canRescue ? `<button class="mg-btn pc-orange" id="pcModalRescue" type="button">🧺 收纳 2 颗线球继续（剩 ${state.rescueLeft} 次）</button>` : ''}
                <button class="mg-btn soft" id="pcModalRetry" type="button">重开本关</button>
              </div>
            </div>
          </div>`;
        const rb = modalHost.querySelector('#pcModalRescue');
        if (rb) rb.onclick = useRescue;
        modalHost.querySelector('#pcModalRetry').onclick = () => loadLevel(state.levelIdx);
        return;
      }

      modalHost.innerHTML = '';
    }

    function openModal(kind) {
      if (state.won || state.over) return;
      state.modal = kind;
      renderModal();
    }

    function closeModal() {
      state.modal = null;
      renderModal();
    }

    function renderAll() {
      updateHud();
      renderSlots();
      renderLanes();
      renderTools();
      renderModal();
    }

    function restartTimer() {
      if (timer) clearInterval(timer);
      timer = setInterval(tickFire, state.speed === 2 ? 32 : 68);
    }

    // ---------- 事件 ----------
    $('#pcRestartBtn').onclick = () => loadLevel(state.levelIdx);
    $('#pcHelpBtn').onclick = () => openModal('help');
    $('#pcLevelPill').onclick = () => openModal('picker');
    $('#pcLevelsBtn').onclick = () => openModal('picker');
    hud.autoBtn.onclick = useAutoTool;
    hud.clearBtn.onclick = useClearTool;
    hud.shufBtn.onclick = useShuffleTool;
    speedBtn.onclick = () => {
      state.speed = state.speed === 1 ? 2 : 1;
      speedBtn.textContent = `⏩ 拆线 x${state.speed}`;
      speedBtn.classList.toggle('on', state.speed === 2);
      restartTimer();
    };
    lanesEl.addEventListener('click', (e) => {
      const btn = e.target.closest('.pc-front');
      if (btn) dispatchCar(Number(btn.dataset.lane));
    });

    function onKey(e) {
      if (!container.isConnected || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'Escape' && state.modal) { closeModal(); return; }
      if (state.modal) return;
      if (e.key >= '1' && e.key <= '4') { dispatchCar(Number(e.key) - 1); e.preventDefault(); }
      else if (e.key === 'r' || e.key === 'R') loadLevel(state.levelIdx);
      else if (e.key === 'f' || e.key === 'F') speedBtn.onclick();
    }
    function onResize() { anchorsDirty = true; }
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);

    loadLevel(state.levelIdx);
    restartTimer();
    raf = requestAnimationFrame(frame);
    if (!rec0.tutorialSeen) openModal('help');

    return {
      destroy() {
        if (timer) clearInterval(timer);
        if (raf) cancelAnimationFrame(raf);
        if (winTimer) clearTimeout(winTimer);
        timer = null;
        raf = null;
        winTimer = null;
        window.removeEventListener('keydown', onKey);
        window.removeEventListener('resize', onResize);
      },
    };
  }

  root.MG_GAMES = root.MG_GAMES || {};
  root.MG_GAMES['pixel-cars'] = {
    id: 'pixel-cars',
    name: '像素毛线团',
    badge: '300关',
    desc: '300关递增难度 · 从底边和左右露边拆毛线',
    gradient: 'linear-gradient(145deg, #f472b6, #ec4899)',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11.5" cy="12" r="8" fill="currentColor" opacity=".22"/><circle cx="11.5" cy="12" r="8"/><path d="M5 9.5Q11.5 6.5 18 9.5M4.5 13.5Q11.5 10.5 18.5 13.5M8.5 4.8Q6.5 12 9.5 19.2M14.5 5Q17 12 14 19"/><path d="M17.5 17.5Q21 18.5 20.5 21" stroke-linecap="round"/></svg>',
    formatStat: (rec) => (rec?.cleared ? `已通关 ${rec.cleared}/${TOTAL_LEVELS} 关${rec.starsTotal ? ` · ⭐${rec.starsTotal}` : ''}` : `共 ${TOTAL_LEVELS} 张毛线像素关卡`),
    create: createPixelCarsGame,
  };
})(typeof window !== 'undefined' ? window : globalThis);


}
