const asset=file=>new URL('./assets/'+file,import.meta.url).href;
export default function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){
addStyle(".mk {display:flex;flex-direction:column;min-height:0;height:100%;padding:10px;border-radius:22px;background:linear-gradient(155deg,#353360,#171b3d 74%);color:#fff;gap:9px;font-variant-numeric:tabular-nums}\n.mk [hidden]{display:none!important}\n.mk button{appearance:none;border:none;cursor:pointer;font:inherit;font-weight:650;touch-action:manipulation;border-radius:14px;color:inherit;background:#fff2;min-height:40px;padding:0 12px}\n.mk button:active{background:#ffffff42}.mk button:disabled{opacity:.48;cursor:default}\n.mk header,.mk-track,.mk #mkTempo{display:flex;align-items:center;justify-content:space-between;gap:8px}\n.mk header{padding:0 3px 0 8px}.mk header div{display:grid;gap:2px}.mk header small,.mk-track{color:#cfcff6;font-size:12px}.mk header strong{font-size:19px;line-height:1.1}.mk header div:nth-child(2) strong,.mk-track span{color:#ffdc96}\n.mk-board{outline:none;position:relative;flex:1;min-height:0;background:repeating-linear-gradient(90deg,#fff9f4 0%,#e6e6f8 calc(25% - 1px),#c2c0df calc(25% - 1px),#c2c0df 25%);border-radius:15px;overflow:hidden;isolation:isolate;touch-action:none;-webkit-touch-callout:none}\n.mk-guide{position:absolute;top:75%;width:100%;height:2px;background:#e49f48;box-shadow:0 0 14px 4px #ffd791}\n.mk-roll{position:absolute;inset:0}.mk-note{position:absolute;width:25%;height:20%;border:3px solid transparent;background:linear-gradient(155deg,#595481,#171b38) padding-box;border-radius:14px;display:grid;place-items:center;color:#cbcced;font-size:21px;box-shadow:inset 0 -5px 0 #171b3866}\n.mk-note[data-lit]{color:#ffe5a8;font-size:30px;box-shadow:inset 0 0 0 3px #ffce78,inset 0 -6px 0 #15182d}\n.mk footer{pointer-events:none;position:absolute;inset:auto 0 5px;display:flex;justify-content:space-around;font-size:11px;color:#7c789e;font-weight:700}\n.mk-cover{position:absolute;inset:0;background:linear-gradient(#2b2859b3,#262448cc);display:grid;place-items:center;padding:10px;overflow-y:auto;touch-action:pan-y}\n.mk-cover section{background:linear-gradient(150deg,#414174,#232543);border:1px solid #ffffff30;box-shadow:0 12px 34px #16173255;border-radius:23px;width:min(100%,286px);padding:14px 17px 17px;display:grid;text-align:center;gap:9px;justify-items:stretch}\n.mk-cover svg{width:58px;height:46px;justify-self:center}.mk-cover h2{font-size:21px;line-height:1.25;margin:0;letter-spacing:2px}.mk-cover p{font-size:12px;color:#dfdffa;line-height:1.6;white-space:pre-line;margin:0}\n.mk #mkTempo button{width:42px;font-size:18px}.mk #mkTempo b{font-size:14px}.mk #mkPlay,.mk #mkResume{background:#ffe0a3;color:#493654}.mk #mkTap{border:1px dashed #b3b3e8;font-size:13px;color:#f8e8c4;background:none}.mk #mkTap:active{background:#ffdb862b}\n.mk-track{padding:0 5px 2px}.mk-track div{flex:1;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}.mk-track b{font-size:11px}\n@media(max-height:610px){.mk-cover svg{display:none}.mk-cover section{gap:6px;padding:12px}.mk-cover button{min-height:36px}}\n\n/* Keep the hit area stationary even when a key is between rows. */\n.mk-board {contain:layout paint;user-select:none;-webkit-user-select:none}\n.mk footer {bottom:0;gap:3px;padding:4px;height:14%;align-items:stretch}\n.mk footer span {pointer-events:auto;display:grid;place-items:center;flex:1;border-radius:10px;background:#51447722;color:#514477}\n.mk footer .active {background:#ffda8e;color:#533652;box-shadow:inset 0 0 0 2px #fff0bd}\n#mkLives {color:#ffb4bd;font-size:13px;letter-spacing:1px}\n.mk-count {position:absolute;inset:0;display:grid;align-content:center;justify-items:center;gap:12px;color:#403660;background:linear-gradient(#f0ecff99,#fff4ddca)}\n.mk-count strong {font-size:68px;line-height:1}\n.mk-count span {font-size:14px;font-weight:650}\n.mk-cover {display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding:8px}\n.mk-cover section {margin:auto 0;flex:none;gap:7px;width:min(100%,322px);padding:14px;grid-template-columns:minmax(0,1fr)}\n.mk-cover svg {height:32px;width:42px}\n.mk-cover section:has(#mkLibrary:not([hidden])) svg {display:none}\n.mk #mkStart,.mk #mkRetry,.mk #mkNext {background:#ffe0a3;color:#493654}\n#mkLibrary {background:#15163377;border-radius:15px;padding:4px}\n#mkLibrary nav {display:flex;align-items:center;gap:4px}\n#mkLibrary nav button {font-size:21px;min-height:34px;width:36px;padding:0}\n#mkLibrary select {flex:1;min-width:0;appearance:none;border:0;text-align:center;text-align-last:center;color:#ffe0a3;font:inherit;font-weight:700;background:transparent;min-height:36px}\n#mkLibrary option {color:#272644}\n#mkLevels {max-height:clamp(112px,22vh,202px);overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y}\n#mkLevels button {display:flex;gap:9px;align-items:center;text-align:left;width:100%;background:transparent;padding:6px 9px;min-height:46px;border-radius:9px}\n#mkLevels button:nth-child(odd) {background:#ffffff0d}\n#mkLevels button:active {background:#ffffff26}\n#mkLevels i,#mkLevels em {font-style:normal;font-size:12px;color:#ffdb99}\n#mkLevels span {min-width:0;flex:1;display:grid;gap:1px}\n#mkLevels strong,#mkLevels small {overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n#mkLevels strong {font-size:14px}\n#mkLevels small {font-size:11px;font-weight:450;color:#c5c6ec}\n.mk-feedback {pointer-events:none;position:absolute;top:6%;left:50%;transform:translateX(-50%);padding:5px 12px;border-radius:14px;color:#ffe7b3;background:#32284ce6;font-weight:700;font-size:13px;white-space:nowrap}\n.mk-feedback:empty {display:none}\n\n#mkModes {display:flex;gap:4px;padding:3px;background:#16163488;border-radius:13px}\n#mkModes button {flex:1;min-height:34px;border-radius:10px;font-size:13px;padding:0;background:transparent;color:#d4cfee}\n#mkModes [aria-pressed=true] {background:#ffe0a3;color:#443752}\n#mkSound {position:relative;min-height:32px;min-width:34px;padding:0;color:#ffe0a3;font-size:18px}\n#mkSound[aria-pressed=false]::after {content:'';position:absolute;inset:48% 19% auto;height:2px;transform:rotate(-45deg);background:currentColor}\n.mk .rhythm .mk-guide {height:3px;background:#f4a240}\n.mk .rhythm .mk-note {height:10%;margin-top:0;transform:translateY(50%);border-radius:12px;font-size:18px}\n.mk .rhythm .mk-note[data-kind=hold] {background:linear-gradient(140deg,#427e95,#285375) padding-box;font-size:13px;font-weight:700;color:white}\n.mk .rhythm .mk-note[data-kind=hold]::before {content:'';position:absolute;bottom:100%;left:26%;width:48%;height:110%;border-radius:8px 8px 0 0;background:linear-gradient(#70e5ea55,#4fb8c6)}\n.mk .rhythm .mk-note:is([data-kind=left],[data-kind=right]) {background:linear-gradient(140deg,#b05895,#703974) padding-box;font-size:25px;color:white}\n.mk footer .pressed {background:linear-gradient(90deg,#74d6df,#98e7e9) no-repeat #ffe0a3;color:#203c57}\n.mk .mk-feedback {top:2%;font-size:12px;background:#32284cd9}\n#mkActions,#mkDifficulty {display:flex;gap:5px}\n#mkActions button,#mkDifficulty button {flex:1;min-width:0;padding:0 2px;font-size:13px}\n#mkDifficulty button {min-height:30px;font-size:12px}\n#mkDifficulty [aria-pressed=true] {background:#c9c3fa;color:#282348}\n.mk-cover section:has(#mkLibrary:not([hidden])) {padding:10px;gap:5px}\n.mk-cover section:has(#mkLibrary:not([hidden])) #mkLevels {max-height:clamp(100px,19vh,152px)}\n".replace(/\.\.?\/assets\/([\w.-]+)/g,(_,file)=>asset(file)));
// Only song metadata ships with the game. Resolve one selection through Selene.
window.SeleneMoonChapters = [
  {name:"月亮初升", songs:[
    ["稻香", "周杰伦"],
    ["月亮之下", "黄龄"],
    ["Head in the Clouds", "Arrows in Action"],
    ["小幸运", "田馥甄"],
    ["West Coast Love", "Emotional Oranges"],
    ["Baby Blue", "Surfaces"],
    ["起风了", "买辣椒也用券"],
    ["My Bad", "salem ilese"],
    ["慢慢靠近", "郑杰伦"],
    ["Count on Me", "Bruno Mars"],
  ]},
  {name:"云端漫步", songs:[
    ["pocket locket", "Alaina Castillo"],
    ["Tears On My Piano", "Charlie Puth"],
    ["告白气球", "周杰伦"],
    ["Confetti", "Charlotte Cardin"],
    ["Housewife", "Tate McRae"],
    ["Animals", "Maroon 5"],
    ["You're So Annoying", "Tep No"],
    ["Playground", "Kira"],
    ["晴天", "周杰伦"],
    ["Right Hand", "Kid Travis"],
  ]},
  {name:"微风海岸", songs:[
    ["Step Up", "Lina"],
    ["Shape of You", "Ed Sheeran"],
    ["猜", "昏迷中心ComaCenter"],
    ["Feel The Love", "Lina"],
    ["有点甜", "汪苏泷"],
    ["Come Closer", "Kira"],
    ["Would You Love Me Anyway", "Vicetone"],
    ["Levitating", "Dua Lipa"],
    ["Die Of A Broken Heart", "Olly Murs"],
    ["To My Soul", "Jerry Folk"],
  ]},
  {name:"心动电台", songs:[
    ["看我72变", "蔡依林"],
    ["GOLDEN GOOSE", "Connor Price"],
    ["Femme Like U", "Monaldin"],
    ["Treasure", "Bruno Mars"],
    ["Radio (Dum-Dum)", "宋雨琦"],
    ["Buttons", "The Pussycat Dolls"],
    ["恋爱ing", "五月天"],
    ["Bonnie & Clyde", "宋雨琦"],
    ["Like I Do", "J.Tajor"],
    ["Blinding Lights", "The Weeknd"],
  ]},
  {name:"霓虹街角", songs:[
    ["Toxic", "BoyWithUke"],
    ["I WANNA BE YOUR SLAVE", "Måneskin"],
    ["爱你", "王心凌"],
    ["Rodeo", "Trinix"],
    ["破晓", "南拳妈妈"],
    ["Dance Monkey", "Tones And I"],
    ["A Little Bit Harder Now", "She Wants Revenge"],
    ["Catch My Breath", "Keyveatz"],
    ["日不落", "蔡依林"],
    ["Sorry I Don't", "Kira"],
  ]},
  {name:"星光派对", songs:[
    ["White Jeep", "Omar+"],
    ["Can't Feel My Face", "The Weeknd"],
    ["Breathe, Be Happy (French Braids Remix)", "Tep No"],
    ["Marionette", "Cjbeards"],
    ["睫毛弯弯", "王心凌"],
    ["Mine Already", "Tea"],
    ["Low Down", "NVGUI"],
    ["Shake It Off", "Taylor Swift"],
    ["nothing2prove", "lilspirit"],
    ["Moonlight Tides", "MORY"],
  ]},
  {name:"午夜列车", songs:[
    ["不潮不用花钱", "林俊杰"],
    ["I Can't Stop", "Livin Out Loud"],
    ["Mhm Mhm (Sebastien Remix Edit)", "Manuel Riva"],
    ["Uptown Funk", "Mark Ronson"],
    ["Want It", "J. Lisk"],
    ["Never Loved U", "Mullage"],
    ["美人鱼", "林俊杰"],
    ["Ooh I Like It", "Chiko Gee"],
    ["Let You Know", "Ronan"],
    ["Bad Romance", "Lady Gaga"],
  ]},
  {name:"极光航线", songs:[
    ["Ms. Jackson", "Young Roddo"],
    ["Crush", "Marino"],
    ["霍元甲", "周杰伦"],
    ["假装水仙", "赛文斯"],
    ["Takeover", "NBSPLV"],
    ["Believer", "Imagine Dragons"],
    ["Lady Luck", "Chipper"],
    ["Turn Me On", "BikaBreezy"],
    ["舞娘", "蔡依林"],
    ["鸢尾花(Iris)", "段弋"],
  ]},
  {name:"流星追逐", songs:[
    ["Hvnly", "Jenevieve"],
    ["Don't Start Now", "Dua Lipa"],
    ["Hvn High", "Jenevieve"],
    ["Say You Want", "Kyden"],
    ["Super Star", "S.H.E"],
    ["Lemme Get Some", "Amanda Blank"],
    ["Everything Changes (But I Won't)", "Rose Gray"],
    ["Counting Stars", "OneRepublic"],
    ["波本酒", "Venoflame"],
    ["3 Minutes", "Magic FOX"],
  ]},
  {name:"破晓时分", songs:[
    ["将军", "周杰伦"],
    ["I Can't Fit In", "Marino"],
    ["The Blame", "PPF"],
    ["Poker Face", "Lady Gaga"],
    ["微醺夜", "Veena"],
    ["反正", "老番茄"],
    ["快乐崇拜", "潘玮柏"],
    ["乌云天", "老番茄"],
    ["She's my boo", "xxxmiracle"],
    ["Bang Bang", "Jessie J"],
  ]},
  {name:"银河风暴", songs:[
    ["Namerakana 2.0", "Omar+"],
    ["PLAY BOY", "拜德盖Viigho"],
    ["本草纲目", "周杰伦"],
    ["MIDNIGHT2077", "Lambert凌"],
    ["Fire", "Nomad"],
    ["Thunder", "Imagine Dragons"],
    ["Ocean Hill", "Trinix"],
    ["Nobody's Lover", "Clara"],
    ["精舞门", "罗志祥"],
    ["Cry Baby", "The Neighbourhood"],
  ]},
  {name:"月光终章", songs:[
    ["Try It", "Aamir"],
    ["The Spectre", "Alan Walker"],
    ["Tongue Tied", "Theo Tams"],
    ["Second Nature", "Stalking Gia"],
    ["双截棍", "周杰伦"],
    ["Sugar", "Sofia Carson"],
    ["Sweet Dreams & Dynamite", "SeeB"],
    ["Wake Me Up", "Avicii"],
    ["Addicted", "Alex Parker"],
    ["Burnin", "Petit Biscuit"],
  ]},
];

;
// Keep the player's original media timestamps. Choose a pulse per phrase so
// small timing variation around a difficulty threshold cannot skip random beats.
(function (root) {
  'use strict';

  const difficulties = [
    {id:'easy',name:'简单',step:16,window:.42,perfect:.19,density:.75},
    {id:'normal',name:'普通',step:20,window:.32,perfect:.15,density:1},
    {id:'hard',name:'困难',step:24,window:.22,perfect:.11,density:1.25},
  ];
  function arrange(points, level, rate, difficulty) {
    if (!points || (!level && !difficulty)) return points;
    const output = [];
    const gap = level?.gap ?? .5;
    const spacing = rate * (difficulty ? {easy:.68,normal:.35,hard:.24}[difficulty.id] : gap);
    let stride = 1;
    for (let start = 0; start < points.length; start += 8) {
      const end = Math.min(start+8,points.length), intervals = [];
      for (let i = start+1; i < end; i++) intervals.push(points[i]-points[i-1]);
      if (intervals.length) {
        intervals.sort((a,b)=>a-b);
        const period = intervals[intervals.length >> 1];
        while (stride < 8 && period*stride < spacing*.92) stride *= 2;
        while (stride > 1 && period*stride/2 > spacing*1.04) stride /= 2;
      }
      if (difficulty?.id === 'easy') stride = Math.max(2,stride);
      for (let i=start; i<end; i+=stride) {
        const t = points[i];
        if (output.length && t-output.at(-1) < .22*rate) continue;
        output.push(t);
        // Only subdivide regular pulses. Never fill a break with invented notes.
        if (difficulty?.id === 'hard' && stride === 1 && i%2 === 0) {
          const dt = points[i+1]-t, adjacent = points[i+2]-points[i+1];
          if (dt >= .48*rate && dt <= .9*rate && Math.abs(dt-adjacent) < .14*dt) output.push(t+dt/2);
        }
      }
    }
    return output.length >= 2 ? output : null;
  }

  // Preserve the current fractional row, the active note and anything already
  // close to the guide. Join the first real beat beyond this short prefix.
  function join(points, time, rate, target, beatAt, rowTime) {
    if (!points) return null;
    const first = Math.min(target,Math.floor(beatAt(time)));
    const last = Math.max(target,Math.ceil(beatAt(time+.32*rate)));
    const boundary = rowTime(last)+.24*rate;
    const from = points.findIndex(t=>t >= boundary);
    if (from < 0 || last-first > 32) return null;
    const prefix = Array.from({length:last-first+1},(_,i)=>rowTime(first+i));
    return {chart:prefix.concat(points.slice(from)),target:target-first};
  }

  root.SeleneMoonChart = {arrange, join, difficulties};
})(window);

;
// Local key effects only. The Selene player owns the soundtrack.
(function (root) {
  'use strict';

  function createTones() {
    let ctx, muted = false;
    const samples = new Map(), voices = new Set();
    function unlock() {
      if (muted) return;
      try {
        const Audio = root.AudioContext || root.webkitAudioContext;
        if (!ctx && Audio) ctx = new Audio({latencyHint:'interactive'});
        if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
      } catch { /* Audio restrictions must not disable touch input. */ }
    }
    function sample(lane) {
      if (samples.has(lane)) return samples.get(lane);
      const buffer = ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.36),ctx.sampleRate);
      const data = buffer.getChannelData(0);
      const omega = 2*Math.PI*[293.66,369.99,440,554.37][lane];
      for (let i=0; i<data.length; i++) {
        const t = i/ctx.sampleRate, phase = t*omega;
        const envelope = (1-Math.exp(-t*650))*Math.exp(-t*12)*Math.min(1,(.36-t)*50);
        data[i] = envelope*(Math.sin(phase)+.26*Math.sin(phase*2.002)*Math.exp(-t*12)
          +.11*Math.sin(phase*3.008)*Math.exp(-t*26));
      }
      samples.set(lane,buffer);
      return buffer;
    }
    function play(lane, withSong) {
      if (muted) return;
      unlock();
      if (!ctx) return;
      try {
        if (voices.size >= 4) voices.values().next().value.stop();
        const voice = ctx.createBufferSource(), gain = ctx.createGain();
        voice.buffer = sample(lane);
        gain.gain.value = withSong ? .032 : .055;
        voice.connect(gain);
        gain.connect(ctx.destination);
        voice.onended = () => { voices.delete(voice); voice.disconnect(); gain.disconnect(); };
        voice.start();
        voices.add(voice);
      } catch { /* Continue silently if the WebView interrupts audio. */ }
    }
    function silence() {
      for (const voice of voices) voice.stop();
      voices.clear();
      if (ctx?.state === 'running') ctx.suspend().catch(() => {});
    }
    return {
      unlock, play, silence,
      toggle() { muted = !muted; if (muted) silence(); else unlock(); return muted; },
      close() { silence(); samples.clear(); ctx?.close().catch(() => {}); ctx = null; },
    };
  }

  // One gesture owns one note. Holding completes automatically. A release
  // before completion leaves the note available for a second attempt.
  function createGesture(board, complete) {
    let active;
    function cancel() {
      if (!active) return;
      const {id, pad, progress} = active;
      active = null;
      progress?.cancel();
      pad.classList.remove('pressed');
      if (typeof id === 'number' && board.hasPointerCapture?.(id)) board.releasePointerCapture(id);
    }
    function finish() {
      const delta = active.delta;
      cancel();
      complete(delta);
    }
    function start(event, pad, kind, delta, duration) {
      const id = event.pointerId ?? event.code;
      active = {id, pad, kind, delta, x:event.clientX, start:performance.now(), duration};
      if (typeof id === 'number') {
        try { board.setPointerCapture(id); } catch { /* synthetic input */ }
      }
      pad.classList.add('pressed');
      if (kind === 'hold') {
        active.progress = pad.animate?.([{backgroundSize:'0% 100%'},{backgroundSize:'100% 100%'}],
          {duration,fill:'forwards'});
      } else active.distance = board.getBoundingClientRect().width*.075;
    }
    function move(event) {
      if (!active || active.id !== event.pointerId || active.kind === 'hold') return;
      if ((event.clientX-active.x)*(active.kind === 'right' ? 1 : -1) >= active.distance) finish();
    }
    function tick(now) {
      if (!active) return;
      if (now-active.start >= active.duration) {
        if (active.kind === 'hold') finish();
        else cancel();
      }
    }
    function release(event) {
      if (active?.id !== (event.pointerId ?? event.code)) return;
      if (event.type === 'pointerup') move(event);
      if (event.type === 'pointerup' || event.type === 'keyup') tick(performance.now());
      cancel();
    }
    function arrow(code) {
      if (!active || typeof active.id !== 'string') return false;
      if (code !== 'ArrowLeft' && code !== 'ArrowRight') return false;
      if (active.kind === (code === 'ArrowLeft' ? 'left' : 'right')) finish();
      return true;
    }
    return {start, move, tick, cancel, release, arrow, busy:() => !!active};
  }

  root.SeleneMoonTouch = {createTones, createGesture};
})(window);

;
// 月光琴阶 · 四轨星谱。歌曲只取自小手机提供的 Selene 播放桥。
(function (root) {
  'use strict';

  const chapters = root.SeleneMoonChapters;
  const levels = chapters.flatMap(({songs},chapter) => songs.map(([title,artist],i) => ({
    title, artist, chapter, id:chapter*10+i, bpm:76+chapter*4, gap:.76-chapter*.035,
  })));

  function createMoonKeys({ container, getRecord, onSaveRecord, music }) {
    const {arrange,join,difficulties} = root.SeleneMoonChart;
    let difficulty = difficulties[1];
    container.innerHTML = `<section class="mk">
      <header><div><small>得分</small><strong id="mkScore">0</strong></div>
        <div><small>连击</small><strong id="mkCombo">0</strong></div>
        <div><small>最高分</small><strong id="mkBest"></strong></div>
        <span id="mkLives" aria-label="剩余机会"></span>
        <button id="mkPause" aria-label="暂停" disabled>Ⅱ</button></header>
      <div class="mk-board" tabindex="-1" aria-label="点击最下方深色键所在列，或按 D、F、J、K">
        <div class="mk-guide"></div><div class="mk-roll"></div>
        <footer><span>D</span><span>F</span><span>J</span><span>K</span></footer>
        <span class="mk-feedback"></span>
        <div class="mk-count" hidden><strong></strong><span>准备好，先点最下方深色键</span></div>
        <div class="mk-cover"><section>
          <svg viewBox="0 0 80 64" aria-hidden="true"><path fill="#ffe2a4" d="M41 4a27 27 0 1 0 25 36A25 25 0 0 1 41 4"/><path fill="#fff" d="M54 6l3 10 9 3-9 3-3 10-3-10-9-3 9-3zM17 7l1 5 5 1-5 1-1 5-1-5-5-1 5-1zM68 27l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z"/></svg>
          <h2>月光琴阶</h2><p></p>
          <div id="mkModes" role="group" aria-label="玩法">
            <button aria-pressed="true">自由点按</button><button aria-pressed="false">节奏演奏</button>
          </div>
          <div id="mkDifficulty" role="group" aria-label="演奏难度" hidden>${difficulties.map(d =>
            `<button aria-pressed="${d===difficulty}">${d.name}</button>`).join('')}</div>
          <div id="mkLibrary">
            <nav><button aria-label="上一章">‹</button><select aria-label="选择章节">${chapters.map((c,i)=>`<option value="${i}">${i+1} · ${c.name}</option>`).join('')}</select><button aria-label="下一章">›</button></nav>
            <div id="mkLevels"></div>
          </div>
          <button id="mkStart" hidden>开始演奏</button>
          <button id="mkNext" hidden>下一关</button>
          <button id="mkRetry" hidden>从头重试</button>
          <div id="mkTempo"><button aria-label="减慢节奏">−</button><b></b><button aria-label="加快节奏">＋</button></div>
          <button id="mkTap">跟鼓点轻点 4–8 次</button>
          <div id="mkActions"><button id="mkPlay"></button><button id="mkPractice">无音乐练习</button></div>
          <button id="mkResume">继续</button><button id="mkReset">返回选曲</button>
        </section></div>
      </div>
      <div class="mk-track"><button id="mkSound" aria-label="按键音" aria-pressed="true">♫</button><div></div><b></b></div>
    </section>`;
    const $ = selector => container.querySelector(selector);
    const board = $('.mk-board'), roll = $('.mk-roll'), cover = $('.mk-cover');
    const scoreEl = $('#mkScore'), comboEl = $('#mkCombo'), bestEl = $('#mkBest');
    const tempo = $('#mkTempo'), play = $('#mkPlay'), practice = $('#mkPractice');
    const resume = $('#mkResume'), reset = $('#mkReset'), pause = $('#mkPause');
    const song = $('.mk-track div'), speed = $('.mk-track b');
    const list = $('#mkLevels'), launch = $('#mkStart'), retry = $('#mkRetry'), count = $('.mk-count');
    const feedback = $('.mk-feedback'), nextLevel = $('#mkNext');
    const modes = $('#mkModes'), sound = $('#mkSound');
    const difficultyBar = $('#mkDifficulty');
    const tones = root.SeleneMoonTouch.createTones();
    const gesture = root.SeleneMoonTouch.createGesture(board, scoreNote);
    let rhythm = false, noteNumber = 0;
    const instructions = () => rhythm ? (difficulty.id === 'easy'
      ? '慢速 · 只需点按，靠近金线时点'
      : (difficulty.id === 'hard' ? '快速 · 含半拍' : '常速') + ' · 长条按住，箭头滑动')
      : '从最下方深色键开始，依次点按\n踩准节拍有加分，漏键扣一颗心';
    modes.onclick = event => {
      if (event.target.tagName !== 'BUTTON') return;
      rhythm = event.target === modes.lastElementChild;
      board.classList.toggle('rhythm',rhythm);
      modes.firstElementChild.setAttribute('aria-pressed',String(!rhythm));
      modes.lastElementChild.setAttribute('aria-pressed',String(rhythm));
      difficultyBar.hidden = !rhythm;
      $('.mk-cover p').textContent = instructions();
      renderChapter();
    };
    difficultyBar.onclick = event => {
      if (event.target.tagName !== 'BUTTON') return;
      difficulty = difficulties[[...difficultyBar.children].indexOf(event.target)];
      for (const button of difficultyBar.children) button.setAttribute('aria-pressed',String(button===event.target));
      $('.mk-cover p').textContent = instructions();
      renderChapter();
    };
    sound.onclick = () => {
      const muted = tones.toggle();
      sound.setAttribute('aria-pressed',String(!muted));
      sound.setAttribute('aria-label',muted ? '打开按键音' : '关闭按键音');
      if (!muted) tones.play(0,!!track);
    };
    let flash;
    function hint(message) {
      feedback.textContent = message;
      clearTimeout(flash);
      flash = setTimeout(() => { feedback.textContent = ''; },460);
    }
    const pads = [...board.querySelectorAll('footer span')], livesEl = $('#mkLives');
    let chapter = 0, level = null, selection, replay, countdown, waitTimer, lives, longest, sequence, initialBpm;
    let phase = 'ready', bpm = 84, score = 0, combo = 0, best = getRecord().bestScore || 0;
    let lastTime = 0, frame, track = null, startedHere = false, operation = 0;
    bestEl.textContent = best;
    const tap = $('#mkTap');
    let duration, source, generation, analyzed, beats, pendingBeats, anchor, taps = [], manual = false, targetBeat = 0, requestId = 0;

    let analyzing = false, chart, origin = 0, tempoBpm;
    const rowTime = index => {
      if (!chart) return origin + index * 60/tempoBpm;
      const i = Math.max(0, Math.min(chart.length-2, index));
      return chart[i] + (index-i) * (chart[i+1]-chart[i]);
    };
    // Convert media seconds to fractional beat numbers, also across tempo changes.
    function beatAt(time) {
      if (!chart) return (time-origin) * tempoBpm / 60;
      let low = 0, high = chart.length - 1;
      while (high - low > 1) {
        const mid = (low + high) >> 1;
        if (chart[mid] > time) high = mid;
        else low = mid;
      }
      return low + (time - chart[low]) / (chart[high] - chart[low]);
    }
    function tempoLabel() {
      tempo.querySelector('b').textContent = speed.textContent = beats && (track || phase !== 'playing') ? '自动拍点' : `${bpm} BPM`;
    }
    function adoptBeats(points) {
      const time = playTime(performance.now());
      const arranged = arrange(points,level,rate,rhythm && difficulty);
      const joined = join(arranged,time,rate,targetBeat,beatAt,rowTime);
      if (!joined) return false;
      chart = joined.chart;
      targetBeat = joined.target;
      scroll(time);
      return true;
    }
    function selectSong(state) {
      if (document.hidden || phase === 'closed') return;
      if (state?.id !== source || state?.generation !== generation) {
        source = state?.id;
        generation = state?.generation;
        requestId++;
        pendingBeats = beats = anchor = null;
        taps = [];
        analyzing = analyzed = manual = false;
        tap.textContent = '跟鼓点轻点 4–8 次';
        tempoLabel();
      }
      if (!state?.trackId || state.loading || state.awaitingSource || manual || analyzed) return;
      analyzed = true;
      const request = ++requestId;
      const result = music.beatMap(state.trackId);
      if (!result) return;
      analyzing = true;
      tap.textContent = '拍点分析中 · 可手动跟拍';
      result.then(map => {
        if (request !== requestId || manual || phase === 'closed') return;
        const points = map?.beats;
        if (map?.ok && map.protocolVersion === 1 && map.trackId === state.trackId &&
            Number.isFinite(map.confidence) && map.confidence >= .6 && map.confidence <= 1 &&
            Array.isArray(points) && points.length >= 4 && points.length <= 100000 &&
            points.every((n,i) => Number.isFinite(n) && n >= 0 && n <= state.duration && (!i || n > points[i-1]))) {
          if (track && phase === 'playing' && !adoptBeats(points)) {
            pendingBeats = points;
            return;
          }
          beats = points;
          tempoLabel();
          tap.textContent = '已自动对拍 · 可手动跟拍';
        } else tap.textContent = '拍点不可靠 · 请手动跟拍';
      }).catch(() => {
        if (phase !== 'closed' && request === requestId && !manual) tap.textContent = '自动对拍不可用 · 请手动跟拍';
      }).finally(() => { if (request === requestId) analyzing = false; });
    }
    tap.onpointerdown = event => {
      if (event.button !== 0 || !music?.current()?.playing || phase === 'starting') return;
      const time = music.time(), gap = time - taps.at(-1);
      if (gap < .24 || gap > 1.25) taps = [];
      taps.push(time);
      if (taps.length > 8) taps.shift();
      manual = true; pendingBeats = null;
      tap.textContent = `已跟拍 ${taps.length} / 4`;
      if (taps.length < 4) return;
      // Least-squares line through the last 4–8 taps estimates period and phase.
      const middle = (taps.length - 1) / 2;
      const period = taps.reduce((sum,t,i) => sum + t*(i-middle),0) / taps.reduce((sum,t,i) => sum + (i-middle)**2,0);
      bpm = Math.round(60 / period);
      anchor = taps.reduce((sum,t) => sum+t,0)/taps.length - middle * 60/bpm;
      beats = null;
      tempoLabel();
      tap.textContent = `已对拍 · ${taps.length} 次 · 可继续`;
    };

    // Only the incoming row changes on a hit. Rebase once per six rows.
    const notes = Array.from({length:6}, () => {
      const note = document.createElement('div');
      note.className = 'mk-note';
      roll.appendChild(note);
      return note;
    });
    let offset = 0, motion, rate = 1, motionTime, motionRate, motionStart, rateAtStart;
    let lastFrame, lastSample, nextCorrection, lit = false;
    const laneOf = note => Number(note.dataset.lane);
    const early = () => Math.min(difficulty.window*rate,(rowTime(targetBeat)-rowTime(targetBeat-1))*.75);
    // Free play rows are 20% high. Rhythm modes vary travel distance per
    // beat while every note still crosses the guide at exactly 75%.
    const stepSize = () => rhythm ? difficulty.step : 20;
    const rowTop = index => `${65-(1.25+index)*stepSize()}%`;
    const visible = time => targetBeat-beatAt(time) < 4.25;
    function lightPad(time) {
      if (lit || (rhythm ? time < rowTime(targetBeat)-early() : !visible(time))) return;
      lit = true;
      notes[0].setAttribute('data-lit','');
      pads[laneOf(notes[0])].classList.add('active');
    }
    function place(note, index, previous) {
      // A level always deals the same sequence on retry.
      if (level) sequence = (Math.imul(sequence,1664525)+1013904223) >>> 0;
      const lane = level ? ((previous ?? level.id) + 1 + ((sequence >>> 16) % 3)) % 4
        : previous == null ? Math.floor(Math.random()*4) : (previous + 1 + Math.floor(Math.random()*3)) % 4;
      note.dataset.lane = lane;
      note.style.left = `${lane*25}%`;
      note.style.top = rowTop(index);
      note.removeAttribute('data-next');
      note.removeAttribute('data-lit');
      const interval = difficulty.id === 'hard' ? 3 : 4;
      const step = ++noteNumber % (interval*2);
      let kind = rhythm ? 'tap' : 'free';
      if (rhythm && difficulty.id !== 'easy') {
        if (step === interval) kind = 'hold';
        if (step === 0) kind = lane < 2 ? 'right' : 'left';
      }
      note.dataset.kind = kind;
      note.textContent = {free:'✧',tap:'●',hold:'按住',left:'←',right:'→'}[kind];
      return lane;
    }
    function highlight(time) {
      lit = false;
      notes[0].removeAttribute('data-lit');
      notes[0].setAttribute('data-next','');
      if (!rhythm) notes[0].textContent = '✦';
      pads.forEach(pad => pad.classList.remove('active'));
      if (time != null) lightPad(time);
    }
    function deal() {
      let lane;
      noteNumber = 0; offset = 0; sequence = (level?.id ?? 0)+1;
      notes.forEach((note,i) => { lane = place(note,i,lane); });
      highlight();
    }

    // Build a short piecewise-linear timeline. The compositor moves the entire
    // roll independently of JS, with a keyframe at each real change of beat.
    const translate = rows => `translate3d(0,${rows*stepSize()}%,0)`;
    function scroll(time, push = 0) {
      motion?.cancel();
      motion = null;
      const base = targetBeat - offset;
      const start = 1.25 + beatAt(time) - base;
      roll.style.transform = translate(start);
      if (!roll.animate) return;
      const endBeat = base + notes.length + 2;
      const span = rowTime(endBeat) - time;
      if (span <= 0) return;
      const keys = [{transform:translate(start-push),offset:0}];
      if (push) keys.push({transform:translate(start+.075*tempoBpm/60),offset:.075/span});
      if (chart) {
        for (let i = Math.max(base-5, Math.floor(beatAt(time))+1); i < endBeat; i++) {
          const fraction = (rowTime(i)-time)/span;
          if (fraction > 0 && fraction < 1) keys.push({transform:translate(1.25+i-base),offset:fraction});
        }
      }
      keys.push({transform:translate(1.25+endBeat-base),offset:1});
      motionTime = time;
      motionRate = rateAtStart = rate;
      motion = roll.animate(keys,{duration:span*1000/rate,fill:'both',easing:'linear'});
      motion.startTime = motionStart = performance.now();
      nextCorrection = motionStart + 180;
    }
    function advance(time) {
      const note = notes.shift();
      offset++;
      place(note, offset + notes.length, Number(notes.at(-1).dataset.lane));
      notes.push(note);
      targetBeat++;
      if (chart && targetBeat >= chart.length) return finish();
      highlight(time);
      // Rapid practice taps pull the next row into reach. Never move the
      // media clock or alter a song's chart to accommodate an early hit.
      let push = 0;
      if (!track && !rhythm) {
        push = Math.max(0,targetBeat-beatAt(time)-1.5);
        origin -= push*60/tempoBpm;
      }
      if (offset === notes.length) {
        offset = 0;
        notes.forEach((key,i) => { key.style.top = rowTop(i); });
        scroll(time,push);
      } else if (push) scroll(time,push);
    }
    function showTrack(state) {
      selectSong(state);
      tap.hidden = !state?.playing || state.loading || !!level || phase === 'over';
      resume.disabled = !!track && (!state || state.loading);
      const label = state ? [state.title || '未知曲目', state.artist].filter(Boolean).join(' · ') : '可连接 Selene 或无音乐练习';
      const text = level ? level.title + ' · ' + level.artist : !track && ['playing','paused'].includes(phase) ? '无音乐练习' : label;
      if (song.textContent !== text) song.textContent = text;
      play.disabled = !state || state.loading;
      const action = state?.playing ? '跟随当前播放' : '用 Selene 播放';
      if (play.textContent !== action) play.textContent = action;
    }
    const library = $('#mkLibrary'), chapterSelect = $('select');
    function renderChapter() {
      chapterSelect.value = chapter;
      const rec = getRecord();
      const records = (rhythm ? rec.rhythmLevels?.[difficulty.id] : rec.levels) || {};
      list.innerHTML = levels.filter(item=>item.chapter === chapter).map(({id,title,artist}) =>
        `<button data-level="${id}"><i>${String(id+1).padStart(2,'0')}</i><span><strong>${title}</strong><small>${artist}</small></span><em>${records[id]?.score ? (records[id].clear ? '✓ ' : '') + Number(records[id].score) : '›'}</em></button>`).join('');
      list.scrollTop = 0;
    }
    chapterSelect.onchange = () => { chapter = Number(chapterSelect.value); renderChapter(); };
    library.querySelector('nav').onclick = event => {
      if (event.target.tagName !== 'BUTTON') return;
      chapter = (chapter + (event.target === chapterSelect.previousElementSibling ? -1 : 1) + chapters.length) % chapters.length;
      renderChapter();
    };
    function menu(next, reason, clear = false) {
      phase = next;
      if (pendingBeats) {
        beats = pendingBeats; pendingBeats = null;
        tap.textContent = '已自动对拍 · 可手动跟拍';
      }
      const paused = next === 'paused', ready = next === 'ready', picking = next === 'pick';
      pause.disabled = true;
      count.hidden = true;
      cover.hidden = false;
      roll.hidden = !paused;
      cover.scrollTop = 0;
      $('.mk-cover h2').textContent = ready ? '月光琴阶' : picking ? level.title : paused ? '已暂停' : reason;
      $('.mk-cover p').textContent = ready ? (reason || instructions()) :
        paused || picking ? reason : `${score} 分 · 最长 ${longest} 连击`;
      modes.hidden = library.hidden = !ready;
      difficultyBar.hidden = !ready || !rhythm;
      if (ready) renderChapter();
      launch.hidden = !picking || !selection;
      retry.hidden = next !== 'over' || !replay;
      nextLevel.hidden = !clear || !level || level.id+1 >= levels.length;
      resume.hidden = !paused;
      reset.hidden = ready;
      $('#mkActions').hidden = !ready;
      tempo.hidden = picking || !!level || next === 'over';
      tempoLabel();
      showTrack(music?.current());
      if (picking || next === 'over') tap.hidden = true;
    }
    function save(clear = false) {
      if (!score) return;
      best = Math.max(best, score);
      bestEl.textContent = best;
      const rec = getRecord(), patch = {bestScore:best,bestCombo:Math.max(rec.bestCombo || 0,longest)};
      if (level) {
        const id = level.id, records = rhythm ? rec.rhythmLevels?.[difficulty.id] : rec.levels;
        const old = records?.[id];
        const updated = {...records,[id]:{score:Math.max(old?.score || 0,score),clear:!!old?.clear || clear}};
        if (rhythm) patch.rhythmLevels = {...rec.rhythmLevels,[difficulty.id]:updated};
        else patch.levels = updated;
      }
      onSaveRecord(patch);
    }
    function stop(next, reason, clear = false) {
      operation++;
      gesture.cancel();
      if (next !== 'over') tones.silence();
      clearTimeout(countdown);
      clearTimeout(flash);
      feedback.textContent = '';
      clearTimeout(waitTimer);
      music?.cancelSearch();
      cancelAnimationFrame(frame);
      if (motion) roll.style.transform = translate(offset+1.25+beatAt(lastTime)-targetBeat);
      motion?.cancel();
      motion = null;
      roll.style.willChange = '';
      const owns = startedHere && music?.current()?.id === track && music.current().generation === generation;
      startedHere = false;
      phase = next;
      if (owns && music.current().playing) music.pause();
      music?.cancelPlay();
      save(clear);
      if (next !== 'paused') track = null;
      if (next === 'ready') {
        level = selection = replay = null;
        score = combo = longest = 0;
        livesEl.textContent = '';
      }
      if (next !== 'closed') menu(next, reason, clear);
    }
    function finish() { stop('over',level ? '关卡完成' : '演奏完成',true); }
    const clock = () => track ? music.time() : performance.now()/1000;
    const late = () => Math.min(difficulty.window*rate,(rowTime(targetBeat+1)-rowTime(targetBeat))*.9);
    // Both rendering and input use this clock. Slew small media corrections
    // instead of jumping back to a stale playback sample on every update.
    const playTime = now => lastTime + (now-lastFrame)/1000*rate;
    function syncMotion(time, now) {
      if (!motion) {
        roll.style.transform = translate(offset+1.25+beatAt(time)-targetBeat);
        return;
      }
      if (!track || now < nextCorrection) return;
      nextCorrection = now + 180;
      const displayed = motionTime + (now-motionStart)/1000*motionRate;
      const error = time-displayed;
      if (Math.abs(error) > .3) return scroll(time);
      const speed = rate + Math.max(-.16*rate,Math.min(.16*rate,error*2));
      if (Math.abs(speed-motionRate) < .015) return;
      motionTime = displayed;
      motionStart = now;
      motionRate = speed;
      motion.playbackRate = speed/rateAtStart;
    }
    function tick() {
      if (phase !== 'playing') return;
      const now = performance.now(), elapsed = (now-lastFrame)/1000;
      const sample = clock(), expected = playTime(now);
      // Compare media advance to elapsed wall time, not to a fixed frame length.
      const jump = sample-lastSample-elapsed*rate;
      if (track && Math.abs(jump) > 2) return stop('paused','播放位置已跳转，点继续接上');
      if (track && sample >= duration) return finish();
      const correction = Math.max(-.2*rate*elapsed,Math.min(.2*rate*elapsed,sample-expected));
      let time = expected + correction;
      if (elapsed > .35 || Math.abs(sample-expected) > .55*rate) {
        gesture.cancel();
        // A long frame should never cost hearts. Keep the current lane and combo.
        time = sample;
        if (!track) origin += elapsed;
        else if (time > rowTime(targetBeat)-.15*rate || Math.abs(sample-expected) > .55*rate) {
          targetBeat = Math.max(0,Math.ceil(beatAt(time+.55*rate)));
          if (chart && targetBeat >= chart.length) return finish();
        }
        highlight(time);
        scroll(time);
      }
      lastSample = sample;
      lastFrame = now;
      lastTime = time;
      lightPad(time);
      gesture.tick(now);
      if (phase !== 'playing') return;
      if (!gesture.busy() && (rhythm ? time-rowTime(targetBeat) > late() : beatAt(time)-targetBeat > 1.65)) {
        comboEl.textContent = combo = 0;
        livesEl.textContent = '♥'.repeat(--lives);
        hint('漏键 −1 ♥');
        if (!lives) return stop('over','再试一次');
        advance(time);
        if (phase !== 'playing') return;
      }
      syncMotion(time,now);
      frame = requestAnimationFrame(tick);
    }
    function begin(state, continuing) {
      phase = 'playing';
      count.hidden = cover.hidden = true;
      roll.hidden = false;
      roll.style.willChange = 'transform';
      rate = state?.playbackRate || 1;
      duration = state?.duration;
      lastFrame = performance.now();
      lastSample = lastTime = clock();
      if (track) {
        chart = arrange(beats,level,rate,rhythm && difficulty);
        origin = level ? 0 : anchor ?? 0;
        tempoBpm = (level?.bpm ?? bpm) * (rhythm && !manual ? difficulty.density : 1);
        targetBeat = Math.max(0,Math.ceil(beatAt(lastTime + (continuing ? .8 : 1.4)*rate)));
        if (rowTime(targetBeat) >= duration || (chart && targetBeat >= chart.length)) {
          return stop('over','已到曲尾');
        }
      } else {
        chart = null;
        tempoBpm = bpm * (rhythm ? difficulty.density : 1);
        if (!continuing) targetBeat = 0;
        origin = lastTime + (rhythm ? 1.8 : Math.min(1.4,90/bpm)) - targetBeat*60/tempoBpm;
      }
      highlight(lastTime);
      scroll(lastTime);
      tempoLabel();
      if (!chart) speed.textContent = (level ? '备用 ' : '')+Math.round(tempoBpm)+' BPM';
      board.focus({preventScroll:true});
      pause.disabled = false;
      showTrack(music?.current());
      frame = requestAnimationFrame(tick);
    }
    async function pick(item) {
      const token = ++operation;
      level = item;
      selection = null;
      menu('pick','正在 Selene 中查找 · '+item.artist);
      try {
        const result = await music?.findSong(item.title,item.artist);
        if (token !== operation) return;
        if (!result) throw Error();
        selection = result;
        menu('pick',`第 ${item.id+1} 关 · ${item.artist}\n${rhythm ? difficulty.name+'演奏' : '自由点按'} · 三颗心`);
      } catch {
        if (token === operation) menu('pick',music ? '当前音源未找到可用版本，请切换音源或选择其他歌曲。' : '请连接 Selene 播放器，或返回无音乐练习。');
      }
    }
    list.onclick = event => {
      const button = event.target.closest('[data-level]');
      if (button) pick(levels[Number(button.dataset.level)]);
    };

    // A selection may load asynchronously. Do not start the board until the
    // requested song is actually playing, and never seek a replacement track.
    async function connect(token, continuing, rewind) {
      if (operation !== token) return;
      phase = 'starting';
      $('.mk-count strong').textContent = '♫';
      $('.mk-count span').textContent = '正在准备…';
      if (!track) return begin(null, continuing);
      try {
        let state = music.current();
        if (level && !continuing && selection.matches(state)) track = state.id;
        if (level && !continuing && !selection.matches(state)) {
          startedHere = true;
          await selection.play();
        } else {
          if (state?.id !== track) throw Error();
          if (rewind || (level && !continuing)) {
            startedHere = true;
            await music.rewind(track);
            if (operation !== token) return;
          }
          state = music.current();
          if (state?.id !== track) throw Error();
          if (!state.playing) {
            startedHere = true;
            await music.play(track);
          }
        }
        if (operation !== token) return;
        const deadline = performance.now()+10000;
        let analyzeUntil;
        function ready() {
          if (operation !== token) return;
          const current = music.current();
          if (level && !continuing && selection.matches(current)) replay.id = track = current.id;
          if (current?.id === track && !current.loading && current.playing) {
            selectSong(current);
            if (analyzeUntil == null && rewind && music.time() > 1.2) return stop('over','未能回到曲头，请重试');
            analyzeUntil ??= performance.now()+2000;
            if (level && analyzing && performance.now() < analyzeUntil) {
              waitTimer = setTimeout(ready,80);
              return;
            }
            return begin(current,continuing);
          }
          if (performance.now() >= deadline) return stop('over','歌曲未就绪，请重试');
          waitTimer = setTimeout(ready,80);
        }
        ready();
      } catch {
        if (operation === token) stop('over','播放失败，请重新选曲');
      }
    }
    function start(id, continuing = false, rewind = false) {
      if (document.hidden || ['starting','playing','counting','closed'].includes(phase)) return;
      const token = ++operation;
      tones.unlock();
      track = id || null;
      cover.hidden = true;
      roll.hidden = true;
      count.hidden = false;
      if (continuing) return connect(token,true,false);
      if (!rewind) initialBpm = bpm;
      else bpm = initialBpm;
      replay = {id:track};
      score = combo = longest = 0;
      scoreEl.textContent = comboEl.textContent = '0';
      lives = 3;
      livesEl.textContent = '♥♥♥';
      phase = 'counting';
      deal();
      $('.mk-count span').textContent = rhythm ? difficulty.name+' · 跟随金线演奏' : '准备好，先点最下方深色键';
      let remaining = 3;
      function step() {
        if (operation !== token) return;
        if (!remaining) return connect(token,false,rewind);
        $('.mk-count strong').textContent = remaining--;
        countdown = setTimeout(step,1000);
      }
      step();
    }
    function hit(lane, event) {
      if (gesture.busy()) return;
      const stamp = event.timeStamp;
      if (phase !== 'playing' || lane !== Number(notes[0].dataset.lane)) return;
      const now = performance.now(), time = playTime(now);
      // Use the finger-down instant when Safari delivers input after a busy frame.
      const delay = now-stamp;
      const pressed = delay >= 0 && delay < 180 ? playTime(stamp) : time;
      const delta = pressed-rowTime(targetBeat);
      if (rhythm && delta < -early()) return hint('靠近金线再按');
      if (!rhythm && !visible(time) && !lit) return;
      if (rhythm && delta > late()+.05*rate) return;
      tones.play(lane,!!track);
      const kind = notes[0].dataset.kind;
      if (kind === 'hold' || kind === 'left' || kind === 'right') {
        const duration = kind === 'hold' ? Math.min(420, (rowTime(targetBeat+1)-rowTime(targetBeat))*620/rate) : 360;
        gesture.start(event,pads[lane],kind,delta,duration);
        return;
      }
      scoreNote(delta);
    }
    function scoreNote(delta) {
      const time = playTime(performance.now()), lane = laneOf(notes[0]);
      const pad = pads[lane];
      pad.animate?.([
        {transform:'scale(.9)',backgroundColor:'#fff5ca',color:'#533652'},
        {transform:'scale(1)',backgroundColor:'#ffda8e',color:'#533652'}
      ],{duration:145,easing:'ease-out'});
      combo++;
      longest = Math.max(longest,combo);
      const perfect = Math.abs(delta) <= (rhythm ? difficulty.perfect : .15)*rate;
      score += perfect ? 150 : 100;
      hint(perfect ? '完美 +150' : '+100');
      comboEl.textContent = combo;
      scoreEl.textContent = score;
      advance(time);
      if (phase !== 'playing') return;
      if (combo%20 === 0) {
        save();
        if (!track && bpm < 200) {
          const beat = beatAt(time);
          bpm = Math.min(200,bpm+10);
          tempoBpm = bpm * (rhythm ? difficulty.density : 1);
          origin = time-beat*60/tempoBpm;
          speed.textContent = Math.round(tempoBpm)+' BPM';
          scroll(time);
        }
      }
    }
    function keydown(event) {
      if (phase !== 'playing' || event.altKey || event.ctrlKey || event.metaKey) return;
      if (!event.repeat && gesture.arrow(event.code)) { event.preventDefault(); event.stopPropagation(); return; }
      const lane = ['KeyD','KeyF','KeyJ','KeyK'].indexOf(event.code);
      if (lane < 0 && event.code !== 'Space') return;
      event.preventDefault(); event.stopPropagation();
      if (!event.repeat) lane < 0 ? pause.click() : hit(lane,event);
    }
    board.onkeyup = gesture.release;
    board.onpointermove = gesture.move;
    board.onpointerup = board.onpointercancel = board.onlostpointercapture = gesture.release;
    board.onpointerdown = event => {
      if (event.button !== 0 || phase !== 'playing' || cover.contains(event.target)) return;
      event.preventDefault();
      const lane = laneOf(notes[0]);
      if (event.target === notes[0] || event.target === pads[lane]) return hit(lane,event);
      const rect = board.getBoundingClientRect();
      const x = (event.clientX-rect.left)*4/rect.width;
      if (Math.abs(x-lane-.5) <= .62) hit(lane,event);
      else if (lit) hint(rhythm ? '看金线' : '点最下方深色键');
    };
    const unsubscribe = music?.subscribe(state => {
      if (phase === 'closed') return;
      if (phase === 'starting' && level && startedHere && selection.matches(state)) {
        track = replay.id = state.id;
      }
      if (track && ['playing','paused'].includes(phase)) {
        if (phase === 'playing' && lastTime >= duration-.35 && (state?.id !== track || !state?.playing)) return finish();
        if (state?.id !== track) return stop('ready',state ? '已切换歌曲' : '播放器已断开');
        rate = state.playbackRate || 1;
        if (state.generation !== generation) return stop('ready','播放源已更新，请重新开始');
        if (phase === 'playing' && (!state.playing || state.loading)) return stop('paused','播放器已暂停或缓冲中');
      }
      if (!document.hidden && phase !== 'playing' && phase !== 'counting') showTrack(state);
    });
    function back() {
      operation++;
      music?.cancelSearch();
      selection = replay = level = track = null;
      score = combo = longest = 0;
      scoreEl.textContent = comboEl.textContent = '0';
      livesEl.textContent = '';
      menu('ready');
    }
    function hide() {
      if (document.hidden) tones.silence();
      if (!document.hidden) showTrack(music?.current());
      else if (phase === 'playing') stop('paused','回到游戏后点继续');
      else if (phase === 'counting' || phase === 'starting') stop('over','准备已中断');
      else if (phase === 'pick' && !selection) back();
    }
    tempo.onclick = event => {
      if (event.target.tagName !== 'BUTTON') return;
      manual = true; pendingBeats = beats = null; taps = [];
      tap.textContent = '跟鼓点轻点 4–8 次';
      bpm = Math.max(60, Math.min(200, bpm + (event.target === tempo.firstElementChild ? -5 : 5)));
      tempoLabel();
    };
    play.onclick = () => { const state = music?.current(); if (state) start(state.id); };
    practice.onclick = () => start(null);
    launch.onclick = () => start('pending-level');
    nextLevel.onclick = () => {
      const next = levels[level.id+1];
      back();
      chapter = next.chapter;
      pick(next);
    };
    retry.onclick = () => start(replay.id,false,true);
    pause.onclick = () => stop('paused',`${score} 分 · ${combo} 连击`);
    resume.onclick = () => start(track,true);
    reset.onclick = back;
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('keydown', keydown);
    deal();
    menu('ready');
    return {
      destroy() {
        unsubscribe?.();
        document.removeEventListener('visibilitychange', hide);
        window.removeEventListener('keydown', keydown);
        stop('closed');
        tones.close();
      },
    };
  }

  root.MG_GAMES = root.MG_GAMES || {};
  root.MG_GAMES['moon-keys'] = {
    id: 'moon-keys',
    name: '月光琴阶',
    badge: '音乐',
    desc: '120 首歌 · 自由点按与节奏演奏',
    gradient: 'linear-gradient(145deg,#958ae9,#35345e)',
    icon: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 2a10 10 0 1 0 12 13A9 9 0 0 1 10 2"/><path d="m17 2 1.5 4L23 7.5 18.5 9 17 13l-1.5-4L11 7.5 15.5 6z"/></svg>',
    formatStat: rec => rec?.bestScore ? `最高 ${rec.bestScore} 分 · ${rec.bestCombo} 连击` : '四轨点奏 · Selene 音乐',
    create: createMoonKeys,
  };
})(typeof window !== 'undefined' ? window : globalThis);


}
