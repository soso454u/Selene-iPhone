const asset=file=>new URL('./assets/'+file,import.meta.url).href;
export default function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){

// 拼图图册 · 以固定种子绘制方形旅行明信片。各象限都留有可用于辨认拼块的纹理。
(function(root){
  'use strict';
  const skies=[
    ['拂晓','#7267ae','#ffc697','#906189','#523e69','#ffdc84'],
    ['海蓝','#4184c6','#b4efe4','#47849b','#26425c','#ffd689'],
    ['暮樱','#bd88bc','#ffc3bb','#b46882','#653d63','#fff1cd'],
    ['金秋','#d88351','#fff0a6','#af5844','#593f49','#ffe35e'],
    ['月夜','#14234d','#6267af','#444889','#222444','#e3f4ff'],
    ['薄荷','#44909e','#faeaca','#4a9182','#264253','#ffe6a7'],
    ['晚霞','#984767','#ffaf66','#984454','#412845','#ffe0a1'],
    ['雪霁','#6886b8','#f8edf1','#8691bd','#414971','#fcf8ec']
  ];
  const names=['灯塔','白帆','风车','林间小屋','热气球','松林','飞鸟','山城','花谷','双峰','湖畔'];
  function paint(ctx,size,idx) {
    const rng=root.SeleneAntiCheat.createSeededRng('postcard-'+idx);
    const scene=idx%11, [,top,light,mid,ink,sun]=skies[Math.floor(idx/11)];
    ctx.save();ctx.scale(size/400,size/400);
    function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
    function oval(x,y,w,h,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,7);ctx.fill();}
    function poly(c,...pts){ctx.fillStyle=c;ctx.beginPath();for(let i=0;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1]);ctx.closePath();ctx.fill();}
    function gradient(a,b,y,h){const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);rect(0,y,400,h,g);}
    gradient(top,light,0,245);
    const x=65+rng()*270, y=60+rng()*84;
    oval(x,y,40,40,sun);
    for(let i=0;i<68;i++) oval(rng()*400,rng()*195,1+rng(),1,'#fff9d998');
    for(let i=0;i<9;i++) {
      const u=rng()*400,v=20+rng()*130;
      oval(u,v,34,4,'#fff6df78');oval(u+17,v-6,19,4,'#fff6df78');
    }
    for(let layer=0;layer<3;layer++) {
      const pts=[-10,245];
      for(let i=-1;i<=10;i++) {
        const px=i*45,py=155+layer*35-rng()*65;
        pts.push(px,py);
      }
      pts.push(450,245);ctx.globalAlpha=.52+layer*.22;poly(layer===2?ink:mid,...pts);
    }
    ctx.globalAlpha=1;gradient(light,mid,241,159);
    for(let i=0;i<290;i++) {
      const u=rng()*400,v=241+rng()*160;
      rect(u,v,3+rng()*36,rng()*3+1,Math.abs(u-x)<35?sun:rng()<.5?'#fffddd64':'#301e5630');
    }
    const side=x>200?94:306;
    if(scene!==1) oval(side,254,95,17,ink);
    if(scene===0 || scene===2) {
      const k=side;
      poly('#fff0d1',k-23,251,k-12,130,k+12,130,k+23,251);
      for(let i=0;i<3;i++)rect(k-14-i*3,140+i*35,28+6*i,17,'#cf5344');
      rect(k-19,114,38,18,ink);rect(k-13,118,26,10,sun);poly(ink,k-24,114,k,95,k+24,114);
      if(scene===2){ctx.save();ctx.translate(k,134);ctx.rotate(.41);for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);rect(0,0,5,71,ink);rect(4,19,14,51,'#fff1cb');}ctx.restore();}
    } else if(scene===1){
      poly(ink,side-62,272,side+65,272,side+44,294,side-47,294);
      rect(side-2,129,4,148,ink);poly('#fff7d7',side-6,137,side-6,264,side-61,264);poly('#e7644c',side+4,154,side+52,262,side+4,262);
    } else if(scene===4){
      oval(side,110,44,53,'#d85542');oval(side,110,29,53,sun);oval(side,110,12,53,'#ed7359');rect(side-10,166,20,15,ink);
    } else if(scene===7 || scene===3){
      for(let i=0;i<(scene===7?6:1);i++) {
        const u=side+(scene===7?i*27-68:0), v=170+rng()*45,w=scene===7?14:39;
        rect(u-w,v,2*w,250-v,light);poly('#b74641',u-w-6,v,u,v-w,u+w+6,v);rect(u-6,v+10,12,14,ink);rect(u-4,v+12,8,10,sun);
      }
    } else {
      for(let i=0;i<9;i++) {
        const u=side-75+i*18,h=30+rng()*88;
        poly(i%2?mid:ink,u-24,248,u,248-h,u+24,248);
      }
    }
    for(let i=0;i<(scene===6?18:5);i++) {
      const u=rng()*400,v=rng()*125+40;
      poly(ink,u-10,v-5,u,v,u+8,v-6,u,v+4);
    }
    for(let j=0;j<2;j++) {
      const u=j*400;oval(u,412,160,70,ink);
      for(let i=0;i<(scene===8?100:40);i++) {
        const a=u+(1-2*j)*rng()*132,b=320+rng()*74+Math.abs(a-u)*.28;
        rect(a,b,2,65,ink);oval(a,b,3+rng()*6,3+rng()*6,[sun,mid,'#ff9275',light][i%4]);
      }
    }
    ctx.restore();
  }
  root.SeleneScenery={themes:Array.from({length:88},(_,i)=>({id:'postcard-'+i,
    name:skies[Math.floor(i/11)][0]+names[i%11],paint:(ctx,size)=>paint(ctx,size,i)}))};
})(window);

;
// 华容道插画拼图 · 100张主题画 × 3档难度（3×3 / 4×4 / 5×5 = 300关）· 留空1格丝滑滑块 + 100%可解打乱
(function (root) {
  'use strict';

  const THEMES = [
    { id: 'chii-winter', name: '冬日手账', src: asset('chii_winter_scene.png'), bg: '#fef6ec' },
    { id: 'selene-moon', name: 'Selene 月神', src: asset('selene.png'), bg: '#0b1024' },
    { id: 'piano', name: '午后钢琴', src: asset('piano_cover.png'), bg: '#f4ede4' },
    { id: 'trio', name: '三小只起舞', src: asset('trio_dance.png'), bg: '#fff5f7' },
    { id: 'usagi-angel', name: '天使乌萨奇', src: asset('usagi.png'), bg: '#fff8e6' },
    { id: 'usagi-coffee', name: '热拿铁乌萨奇', src: asset('usagi_coffee.png'), bg: '#fdf2e9' },
    { id: 'hachi', name: '元气小八', src: asset('hachi_stand.png'), bg: '#eef7ff' },
    { id: 'momonga', name: '软萌飞鼠', src: asset('momonga.png'), bg: '#f3eeff' },
    { id: 'selene-chibi', name: '紫发 Selene', src: asset('selene-chibi.svg'), bg: '#f6efff' },
    { id: 'dog', name: '眨眼这狗', src: asset('dog.gif'), bg: '#ecfdf5' },
    {
      id: 'starry-night',
      name: '星夜猫屋',
      bg: '#1c1836',
      paint(ctx, s) {
        const g = ctx.createLinearGradient(0, 0, 0, s);
        g.addColorStop(0, '#1e1b4b'); g.addColorStop(0.65, '#4c1d95'); g.addColorStop(1, '#f472b6');
        ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = '#fef08a';
        ctx.beginPath(); ctx.arc(s * 0.24, s * 0.24, s * 0.13, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#251d5a';
        ctx.beginPath(); ctx.arc(s * 0.29, s * 0.21, s * 0.11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff';
        [[0.55, 0.15, 3], [0.76, 0.22, 4], [0.84, 0.38, 2.5], [0.46, 0.3, 2.5], [0.68, 0.12, 2], [0.16, 0.45, 2.5]].forEach(([x, y, r]) => {
          ctx.beginPath(); ctx.arc(s * x, s * y, r, 0, Math.PI * 2); ctx.fill();
        });
        ctx.fillStyle = '#312e81';
        ctx.beginPath(); ctx.moveTo(0, s * 0.78); ctx.quadraticCurveTo(s * 0.28, s * 0.56, s * 0.58, s * 0.74); ctx.quadraticCurveTo(s * 0.82, s * 0.62, s, s * 0.78); ctx.lineTo(s, s); ctx.lineTo(0, s); ctx.fill();
        ctx.fillStyle = '#1e1b4b'; ctx.fillRect(s * 0.36, s * 0.56, s * 0.28, s * 0.26);
        ctx.fillStyle = '#db2777';
        ctx.beginPath(); ctx.moveTo(s * 0.31, s * 0.58); ctx.lineTo(s * 0.5, s * 0.42); ctx.lineTo(s * 0.69, s * 0.58); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fde047'; ctx.fillRect(s * 0.45, s * 0.64, s * 0.1, s * 0.1);
      },
    },
    {
      id: 'sakura-tea',
      name: '樱花茶会',
      bg: '#fff0f5',
      paint(ctx, s) {
        const g = ctx.createLinearGradient(0, 0, s, s);
        g.addColorStop(0, '#ffe4ef'); g.addColorStop(0.5, '#fecdd3'); g.addColorStop(1, '#fde68a');
        ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = '#fff7ed'; ctx.fillRect(0, s * 0.68, s, s * 0.32);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.ellipse(s * 0.5, s * 0.76, s * 0.26, s * 0.06, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f472b6';
        ctx.beginPath(); ctx.roundRect(s * 0.32, s * 0.46, s * 0.36, s * 0.28, [8, 8, 36, 36]); ctx.fill();
        ctx.strokeStyle = '#f472b6'; ctx.lineWidth = s * 0.035;
        ctx.beginPath(); ctx.arc(s * 0.69, s * 0.58, s * 0.07, -Math.PI / 2, Math.PI / 2); ctx.stroke();
        const petals = [[0.18, 0.2], [0.8, 0.18], [0.28, 0.36], [0.76, 0.36], [0.5, 0.22], [0.16, 0.56]];
        ctx.fillStyle = '#fb7185';
        petals.forEach(([x, y], i) => {
          ctx.save(); ctx.translate(s * x, s * y); ctx.rotate(i * 0.7);
          ctx.beginPath(); ctx.ellipse(0, 0, s * 0.045, s * 0.025, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        });
      },
    },
  ];

  THEMES.push(...root.SeleneScenery.themes);
  const DIFFS = [
    { n: 3, label: '3×3 轻松', steps: 65 },
    { n: 4, label: '4×4 进阶', steps: 140 },
    { n: 5, label: '5×5 挑战', steps: 220 },
  ];

  function createJigsawGame({ container, onSaveRecord, getRecord }) {
    const LOGICAL = 352;
    const DPR = Math.min(3, Math.max(2, window.devicePixelRatio || 2));

    const state = {
      themeIdx: 0,
      diffIdx: 0,
      pickerDiffIdx: 0,
      board: [], // 长度 n*n，值 0..n*n-2 表示图块，-1 表示空位
      visuals: new Map(), // tileId -> { x, y } 60fps 丝滑滑动插值
      moves: 0,
      showNums: false,
      peeking: false,
      peekLeft: 3,
      numLeft: 1,
      usedHint: false,
      peekTimer: null,
      numTimer: null,
      pickerOpen: false,
      startTs: Date.now(),
      won: false,
      particles: [],
      sourceCanvas: document.createElement('canvas'),
      sourceReady: false,
      raf: null,
    };

    const gridN = () => DIFFS[state.diffIdx].n;
    const levelKey = () => `${THEMES[state.themeIdx].id}_${gridN()}`;

    function prepareSource() {
      const theme = THEMES[state.themeIdx];
      const sc = state.sourceCanvas;
      const S = 720;
      sc.width = S;
      sc.height = S;
      const sctx = sc.getContext('2d');
      state.sourceReady = false;

      if (theme.paint) {
        theme.paint(sctx, S);
        state.sourceReady = true;
        return;
      }

      const img = new Image();
      img.onload = () => {
        if (THEMES[state.themeIdx]!==theme) return;
        sctx.fillStyle = theme.bg || '#fff';
        sctx.fillRect(0, 0, S, S);
        const isFull = theme.id === 'selene-moon' || theme.id === 'chii-winter' || theme.id === 'piano';
        const nw = img.naturalWidth || S;
        const nh = img.naturalHeight || S;
        if (isFull) {
          const scale = Math.max(S / nw, S / nh);
          const dw = nw * scale;
          const dh = nh * scale;
          sctx.drawImage(img, (S - dw) / 2, (S - dh) / 2, dw, dh);
        } else {
          const g = sctx.createRadialGradient(S / 2, S / 2, S * 0.1, S / 2, S / 2, S * 0.65);
          g.addColorStop(0, '#ffffff');
          g.addColorStop(1, theme.bg || '#f6efff');
          sctx.fillStyle = g;
          sctx.fillRect(0, 0, S, S);
          const pad = S * 0.08;
          const scale = Math.min((S - pad * 2) / nw, (S - pad * 2) / nh);
          const dw = nw * scale;
          const dh = nh * scale;
          sctx.drawImage(img, (S - dw) / 2, (S - dh) / 2, dw, dh);
        }
        state.sourceReady = true;
      };
      img.src = theme.src;
    }

    function syncVisualsImmediate() {
      const n = gridN();
      state.visuals.clear();
      for (let pos = 0; pos < n * n; pos++) {
        const id = state.board[pos];
        if (id >= 0) state.visuals.set(id, { x: pos % n, y: Math.floor(pos / n) });
      }
    }

    // 通过合法空位滑动打乱，数学保证 100% 有解
    function shuffleSolvable() {
      const n = gridN();
      const total = n * n;
      const arr = Array.from({ length: total }, (_, i) => (i === total - 1 ? -1 : i));
      let empty = total - 1;
      let prev = -1;
      const steps = DIFFS[state.diffIdx].steps;

      for (let s = 0; s < steps; s++) {
        const er = Math.floor(empty / n);
        const ec = empty % n;
        const neighbors = [];
        if (er > 0) neighbors.push((er - 1) * n + ec);
        if (er < n - 1) neighbors.push((er + 1) * n + ec);
        if (ec > 0) neighbors.push(er * n + (ec - 1));
        if (ec < n - 1) neighbors.push(er * n + (ec + 1));
        const pool = neighbors.filter((p) => p !== prev);
        const pick = pool[Math.floor(Math.random() * pool.length)];
        arr[empty] = arr[pick];
        arr[pick] = -1;
        prev = empty;
        empty = pick;
      }

      if (isSolved(arr)) {
        // 极低概率正好还原，再挪两步
        arr[total - 1] = arr[total - 2];
        arr[total - 2] = -1;
      }
      state.board = arr;
      syncVisualsImmediate();
    }

    function isSolved(arr = state.board) {
      for (let i = 0; i < arr.length - 1; i++) {
        if (arr[i] !== i) return false;
      }
      return arr[arr.length - 1] === -1;
    }

    function startLevel(tIdx, dIdx = state.diffIdx) {
      state.themeIdx = ((tIdx % THEMES.length) + THEMES.length) % THEMES.length;
      state.diffIdx = ((dIdx % DIFFS.length) + DIFFS.length) % DIFFS.length;
      state.moves = 0;
      state.won = false;
      state.peeking = false;
      state.showNums = false;
      state.peekLeft = 3;
      state.numLeft = 1;
      state.usedHint = false;
      if (state.peekTimer) { clearTimeout(state.peekTimer); state.peekTimer = null; }
      if (state.numTimer) { clearTimeout(state.numTimer); state.numTimer = null; }
      state.pickerOpen = false;
      state.startTs = Date.now();
      state.particles = [];
      shuffleSolvable();
      prepareSource();
      updateHud();
      renderModal();
    }

    function spawnWinParticles() {
      for (let i = 0; i < 36; i++) {
        const a = (Math.PI * 2 * i) / 36;
        const sp = 2 + Math.random() * 4;
        state.particles.push({
          x: LOGICAL / 2, y: LOGICAL / 2,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          color: ['#fde047', '#f472b6', '#38bdf8', '#a78bfa'][i % 4],
          ttl: 34,
        });
      }
    }

    // 支持点击/滑动与空位同行或同列的任意块（整排顺滑推动！）
    function slideAt(pos) {
      if (state.won || state.peeking) return false;
      const n = gridN();
      const empty = state.board.indexOf(-1);
      if (pos === empty || pos < 0 || pos >= n * n) return false;

      const r = Math.floor(pos / n), c = pos % n;
      const er = Math.floor(empty / n), ec = empty % n;
      if (r !== er && c !== ec) return false;

      if (r === er) {
        const step = c < ec ? -1 : 1;
        for (let x = ec; x !== c; x += step) {
          state.board[r * n + x] = state.board[r * n + x + step];
        }
        state.board[pos] = -1;
      } else {
        const step = r < er ? -1 : 1;
        for (let y = er; y !== r; y += step) {
          state.board[y * n + c] = state.board[(y + step) * n + c];
        }
        state.board[pos] = -1;
      }

      state.moves += 1;
      if (isSolved()) {
        state.won = true;
        spawnWinParticles();
        const rec = getRecord() || {};
        const doneSet = new Set(Array.isArray(rec.clearedKeys) ? rec.clearedKeys : []);
        doneSet.add(levelKey());
        const elapsed = Math.max(1, Math.round((Date.now() - state.startTs) / 1000));
        const prevFast = Number(rec.fastestSec) || 0;
        onSaveRecord({ cleared: doneSet.size, clearedKeys: [...doneSet], fastestSec: prevFast ? Math.min(prevFast, elapsed) : elapsed, lastSec: elapsed, noHintClear: Boolean(rec.noHintClear || !state.usedHint) });
        renderModal();
      }
      updateHud();
      return true;
    }

    function draw() {
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.clearRect(0, 0, LOGICAL, LOGICAL);

      if (!state.sourceReady) {
        ctx.fillStyle = '#f3effa';
        ctx.fillRect(0, 0, LOGICAL, LOGICAL);
        ctx.fillStyle = '#7c6f93';
        ctx.font = '700 14px -apple-system,sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('正在加载高清拼图…', LOGICAL / 2, LOGICAL / 2);
        state.raf = requestAnimationFrame(draw);
        return;
      }

      if (state.peeking || state.won) {
        ctx.drawImage(state.sourceCanvas, 0, 0, LOGICAL, LOGICAL);
      } else {
        const n = gridN();
        const pad = 4;
        const cell = (LOGICAL - pad * 2) / n;
        const srcCell = state.sourceCanvas.width / n;

        // 凹槽底板
        ctx.fillStyle = '#2d2542';
        ctx.fillRect(0, 0, LOGICAL, LOGICAL);

        for (let pos = 0; pos < n * n; pos++) {
          const id = state.board[pos];
          if (typeof id !== 'number' || id < 0) continue;
          const tr = Math.floor(pos / n);
          const tc = pos % n;
          let vis = state.visuals.get(id);
          if (!vis) { vis = { x: tc, y: tr }; state.visuals.set(id, vis); }
          vis.x += (tc - vis.x) * 0.36;
          vis.y += (tr - vis.y) * 0.36;

          const sr = Math.floor(id / n);
          const sc = id % n;
          const dx = pad + vis.x * cell;
          const dy = pad + vis.y * cell;

          ctx.save();
          ctx.beginPath();
          ctx.roundRect(dx + 1.5, dy + 1.5, cell - 3, cell - 3, 7);
          ctx.clip();
          ctx.drawImage(
            state.sourceCanvas,
            sc * srcCell, sr * srcCell, srcCell, srcCell,
            dx + 1.5, dy + 1.5, cell - 3, cell - 3
          );
          ctx.restore();

          // 精致立体描边（归位块泛淡金光）
          ctx.strokeStyle = id === pos ? 'rgba(253, 224, 71, 0.72)' : 'rgba(255, 255, 255, 0.85)';
          ctx.lineWidth = id === pos ? 1.8 : 1.5;
          ctx.beginPath();
          ctx.roundRect(dx + 1.5, dy + 1.5, cell - 3, cell - 3, 7);
          ctx.stroke();

          // 可选角标数字提示
          if (state.showNums) {
            ctx.fillStyle = 'rgba(24, 20, 40, 0.68)';
            ctx.beginPath();
            ctx.roundRect(dx + 5, dy + 5, 20, 18, 5);
            ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.font = '800 11px -apple-system,sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(id + 1), dx + 15, dy + 14.5);
          }
        }
      }

      for (let i = state.particles.length - 1; i >= 0; i--) {
        const pt = state.particles[i];
        pt.x += pt.vx; pt.y += pt.vy; pt.ttl--;
        ctx.save();
        ctx.globalAlpha = pt.ttl / 34;
        ctx.fillStyle = pt.color;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        if (pt.ttl <= 0) state.particles.splice(i, 1);
      }

      state.raf = requestAnimationFrame(draw);
    }

    container.innerHTML = `
      <div class="mg-hud">
        <div class="mg-stat-group">
          <button class="pc-level-pill" id="jgThemePill" style="flex:0 0 auto;padding:5px 11px">1/100 · 冬日手账</button>
          <div class="mg-chip"><span class="label">步</span><span id="jgMoves">0</span></div>
        </div>
        <div style="display:flex;gap:5px">
          <button class="mg-btn soft" id="jgDiffBtn">3×3</button>
          <button class="mg-btn soft" id="jgReset">重洗</button>
        </div>
      </div>
      <div class="jg-wrap">
        <canvas class="jg-canvas" id="jgCanvas"></canvas>
      </div>
      <div class="pc-orb-bar" style="padding:4px 8px 0">
        <button class="pc-orb-btn blue" id="jgPeekBtn">
          <span class="pc-orb-icon">👁</span>
          <span class="pc-orb-cnt" id="jgPeekCnt">3</span>
          <span class="pc-orb-label">看原图2秒</span>
        </button>
        <button class="pc-orb-btn orange" id="jgNumBtn">
          <span class="pc-orb-icon">123</span>
          <span class="pc-orb-cnt" id="jgNumCnt">1</span>
          <span class="pc-orb-label">序号5秒</span>
        </button>
        <button class="pc-orb-btn green" id="jgNextBtn">
          <span class="pc-orb-icon">➔</span>
          <span class="pc-orb-label">下一已解锁</span>
        </button>
        <button class="pc-orb-btn pink" id="jgPickBtn">
          <span class="pc-orb-icon">⊞</span>
          <span class="pc-orb-label">300关图册</span>
        </button>
      </div>
      <div id="jgModalHost"></div>
    `;

    const canvas = container.querySelector('#jgCanvas');
    canvas.width = Math.round(LOGICAL * DPR);
    canvas.height = Math.round(LOGICAL * DPR);
    canvas.style.width = `${LOGICAL}px`;
    canvas.style.height = `${LOGICAL}px`;
    const ctx = canvas.getContext('2d');
    const modalHost = container.querySelector('#jgModalHost');

    function posFromEvent(e) {
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * LOGICAL;
      const y = ((e.clientY - rect.top) / rect.height) * LOGICAL;
      const n = gridN();
      const c = Math.min(n - 1, Math.max(0, Math.floor((x / LOGICAL) * n)));
      const r = Math.min(n - 1, Math.max(0, Math.floor((y / LOGICAL) * n)));
      return r * n + c;
    }

    let swipe = null;
    canvas.addEventListener('pointerdown', (e) => {
      if (state.won || state.peeking) return;
      if (!e.isPrimary || e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      swipe = { id: e.pointerId, pos: posFromEvent(e), x: e.clientX, y: e.clientY, moved: false };
    });
    canvas.addEventListener('pointermove', (e) => {
      if (swipe?.id !== e.pointerId || swipe.moved) return;
      if (Math.hypot(e.clientX - swipe.x, e.clientY - swipe.y) >= 14) {
        swipe.moved = true;
        slideAt(swipe.pos);
      }
    });
    canvas.addEventListener('pointerup', (e) => {
      if (swipe?.id !== e.pointerId) return;
      if (!swipe.moved) slideAt(swipe.pos);
      swipe = null;
    });

    canvas.addEventListener('lostpointercapture', (e) => { if (swipe?.id === e.pointerId) swipe = null; });
    function onKeyDown(e) {
      if (modalHost.childElementCount || e.altKey || e.metaKey || e.ctrlKey) return;
      const n = gridN();
      const offset = { ArrowLeft: 1, ArrowRight: -1, ArrowUp: n, ArrowDown: -n }[e.key];
      if (!offset) return;
      e.preventDefault();
      slideAt(state.board.indexOf(-1) + offset);
    }
    window.addEventListener('keydown', onKeyDown);

    function maxUnlockedThemeForDiff(dIdx) {
      const doneSet = new Set(Array.isArray(getRecord()?.clearedKeys) ? getRecord().clearedKeys : []);
      const n = DIFFS[dIdx].n;
      let cnt = 0;
      THEMES.forEach((th) => { if (doneSet.has(`${th.id}_${n}`)) cnt++; });
      return Math.min(THEMES.length - 1, cnt);
    }

    const peekBtn = container.querySelector('#jgPeekBtn');
    peekBtn.onclick = () => {
      if (state.won || state.peeking || state.peekLeft <= 0) return;
      state.peekLeft -= 1;
      state.usedHint = true;
      state.peeking = true;
      updateHud();
      state.peekTimer = setTimeout(() => { state.peeking = false; state.peekTimer = null; }, 2200);
    };

    const numBtn = container.querySelector('#jgNumBtn');
    numBtn.onclick = () => {
      if (state.won || state.showNums || state.numLeft <= 0) return;
      state.numLeft -= 1;
      state.usedHint = true;
      state.showNums = true;
      numBtn.classList.add('active-orb');
      updateHud();
      state.numTimer = setTimeout(() => {
        state.showNums = false;
        numBtn.classList.remove('active-orb');
        state.numTimer = null;
      }, 5000);
    };
    container.querySelector('#jgNextBtn').onclick = () => {
      const maxU = maxUnlockedThemeForDiff(state.diffIdx);
      const next = state.themeIdx + 1 <= maxU ? state.themeIdx + 1 : 0;
      startLevel(next, state.diffIdx);
    };
    container.querySelector('#jgReset').onclick = () => startLevel(state.themeIdx, state.diffIdx);
    container.querySelector('#jgDiffBtn').onclick = () => {
      const next=(state.diffIdx+1)%DIFFS.length;
      startLevel(Math.min(state.themeIdx,maxUnlockedThemeForDiff(next)),next);
    };
    const openPicker = () => { state.pickerDiffIdx = state.diffIdx; state.pickerOpen = true; renderModal(); };
    container.querySelector('#jgPickBtn').onclick = openPicker;
    container.querySelector('#jgThemePill').onclick = openPicker;

    function updateHud() {
      container.querySelector('#jgThemePill').textContent = `${state.themeIdx + 1}/${THEMES.length} · ${THEMES[state.themeIdx].name}`;
      container.querySelector('#jgMoves').textContent = String(state.moves);
      container.querySelector('#jgDiffBtn').textContent = `${gridN()}×${gridN()}`;
      const pc = container.querySelector('#jgPeekCnt');
      const nc = container.querySelector('#jgNumCnt');
      if (pc) pc.textContent = String(state.peekLeft);
      if (nc) nc.textContent = String(state.numLeft);
      peekBtn.disabled = state.peekLeft <= 0;
      numBtn.disabled = state.numLeft <= 0;
    }

    function renderModal() {
      if (state.pickerOpen) {
        const doneSet = new Set(Array.isArray(getRecord()?.clearedKeys) ? getRecord().clearedKeys : []);
        modalHost.innerHTML = `
          <div class="mg-overlay">
            <div class="mg-modal pc-picker-modal">
              <div class="mg-modal-title">华容道拼图图册（100图 × 3难度）</div>
              <div style="display:flex;gap:6px;justify-content:center;margin-bottom:8px" id="jgDiffTabs"></div>
              <div class="pc-level-grid" id="jgGrid"></div>
              <div class="mg-modal-actions" style="margin-top:12px">
                <button class="mg-btn soft" id="jgClosePicker">返回游戏</button>
              </div>
            </div>
          </div>
        `;
        const tabs = modalHost.querySelector('#jgDiffTabs');
        const pDiff = state.pickerDiffIdx;
        const pN = DIFFS[pDiff].n;
        DIFFS.forEach((d, idx) => {
          const tb = document.createElement('button');
          tb.type = 'button';
          tb.className = `mg-btn${idx === pDiff ? '' : ' soft'}`;
          tb.textContent = d.label;
          tb.onclick = () => { state.pickerDiffIdx = idx; renderModal(); };
          tabs.appendChild(tb);
        });
        const gridEl = modalHost.querySelector('#jgGrid');
        const maxU = maxUnlockedThemeForDiff(pDiff);
        THEMES.forEach((th, idx) => {
          const b = document.createElement('button');
          b.type = 'button';
          const done = doneSet.has(`${th.id}_${pN}`);
          const locked = idx > maxU && !done;
          b.className = `pc-lvl-item${idx === state.themeIdx && pDiff === state.diffIdx ? ' current' : ''}${done ? ' done' : ''}${locked ? ' locked' : ''}`;
          b.disabled = locked;
          b.innerHTML = `<strong>${locked ? '🔒' : idx + 1}</strong><span>${th.name}</span>${done ? '<em>✓</em>' : ''}`;
          if (!locked) b.onclick = () => startLevel(idx, pDiff);
          gridEl.appendChild(b);
        });
        modalHost.querySelector('.pc-level-grid .current')?.scrollIntoView({block:'nearest'});
        modalHost.querySelector('#jgClosePicker').onclick = () => { state.pickerOpen = false; renderModal(); };
        return;
      }

      if (!state.won) { modalHost.innerHTML = ''; return; }
      modalHost.innerHTML = `
        <div class="mg-overlay">
          <div class="mg-modal">
            <div class="mg-modal-title">🧩 拼图还原成功！</div>
            <div class="mg-modal-desc">「${THEMES[state.themeIdx].name}」(${DIFFS[state.diffIdx].label}) 用了 <b>${state.moves}</b> 步！</div>
            <div class="mg-modal-actions">
              <button class="mg-btn soft" id="jgAgain">再拼一次</button>
              <button class="mg-btn" id="jgNextWon">下一张图</button>
            </div>
          </div>
        </div>
      `;
      modalHost.querySelector('#jgAgain').onclick = () => startLevel(state.themeIdx, state.diffIdx);
      modalHost.querySelector('#jgNextWon').onclick = () => startLevel(state.themeIdx + 1, state.diffIdx);
    }

    startLevel(maxUnlockedThemeForDiff(0), 0);
    state.raf = requestAnimationFrame(draw);

    return {
      destroy() {
        window.removeEventListener('keydown', onKeyDown);
        if (state.raf) cancelAnimationFrame(state.raf);
      },
    };
  }

  root.MG_GAMES = root.MG_GAMES || {};
  root.MG_GAMES['jigsaw'] = {
    id: 'jigsaw',
    name: '华容道拼图',
    badge: '300关',
    desc: '经典留空滑块挪图 · 100张主题图 × 3×3/4×4/5×5',
    gradient: 'linear-gradient(145deg, #c084fc, #9333ea)',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="8" height="8" rx="2" fill="currentColor" opacity=".3"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="14" y="14" width="6" height="6" rx="1.5" stroke-dasharray="2 2"/></svg>',
    formatStat: (rec) => (rec?.cleared ? `已完成 ${rec.cleared}/300 关` : '100 张主题画 · 三档滑块拼图'),
    create: createJigsawGame,
  };
})(typeof window !== 'undefined' ? window : globalThis);


}
