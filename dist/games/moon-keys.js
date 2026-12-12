const asset=file=>new URL('./assets/'+file,import.meta.url).href;
export default function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){
addStyle("/* Moonlight and aurora share the same four touch lanes and 75% guide. */\n.mk {\n  --gold:#ffdf9f;--ink:#392844;--mist:#d9cff0;--line:#ffffff29;--shine:#ffd688;\n  display:flex;flex-direction:column;height:100%;min-height:0;padding:9px;gap:8px;\n  border-radius:22px;color:#fffaf2;font-variant-numeric:tabular-nums;\n  background:radial-gradient(ellipse at 10% 0,#685480,transparent 55%),linear-gradient(150deg,#30284c,#191832);\n}\n.mk.mk-night {--gold:#90f6fa;--ink:#152746;--mist:#c9cfef;--shine:#7dfaff;background:radial-gradient(ellipse at 85% 0,#42387a,transparent 50%),linear-gradient(155deg,#202653,#0b102a)}\n.mk [hidden]{display:none!important}\n.mk button {appearance:none;cursor:pointer;touch-action:manipulation;border:0;border-radius:12px;min-height:40px;padding:0 12px;font:inherit;font-weight:650;color:inherit;background:#ffffff16;-webkit-tap-highlight-color:transparent}\n.mk button:active {background:#ffffff38}\n.mk button:disabled {opacity:.45;cursor:default}\n.mk header,.mk-track,.mk #mkTempo {display:flex;align-items:center;justify-content:space-between;gap:6px}\n.mk header {padding:0 2px 0 7px}\n.mk header div {display:grid;gap:2px}\n.mk header small,.mk-track {color:var(--mist);font-size:11px}\n.mk header strong {font-size:19px;line-height:1.12}\n.mk #mkCombo,.mk-track b {color:var(--gold)}\n#mkLives {color:#ffa9be;font-size:13px;letter-spacing:1px}\n#mkPause,#mkSound {border:1px solid var(--line);min-height:34px;min-width:34px;padding:0;border-radius:50%}\n#mkSound {position:relative;color:var(--gold);font-size:18px}\n#mkSound[aria-pressed=false]::after {content:'';position:absolute;inset:48% 19% auto;height:2px;transform:rotate(-45deg);background:currentColor}\n.mk-track {padding:0 4px 0 1px;font-size:12px}\n.mk-track div {flex:1;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}\n.mk-track b {font-size:11px}\n\n.mk-board {\n  position:relative;flex:1;min-height:0;overflow:hidden;outline:none;border-radius:17px;\n  isolation:isolate;contain:layout paint;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;\n  background:repeating-linear-gradient(90deg,#fff9ef47 0,transparent calc(25% - 2px),#65568330 calc(25% - 1px),#65568330 25%),\n    radial-gradient(ellipse at 40% 74%,#ffdfa6,transparent 45%),linear-gradient(#ccc8ed,#fae8e4 65%,#f7cdbc);\n}\n.mk-sky {position:absolute;inset:0;pointer-events:none;color:#fff9d9;opacity:.84;\n  background:radial-gradient(circle at 40% 20%,#fff 0 1px,transparent 1.5px) 0 0/87px 79px,\n    radial-gradient(circle at 20% 40%,#fff9 0 1px,transparent 1.4px) 0 0/49px 61px}\n.mk-sky svg {width:100%;display:block}\n.mk-guide {position:absolute;top:75%;width:100%;height:2px;background:#fffad8;box-shadow:0 0 0 1px #df944f88,0 0 12px 4px #ffbc54}\n.mk-roll {position:absolute;inset:0}\n.mk-note {\n  position:absolute;box-sizing:border-box;width:25%;height:20%;display:grid;place-items:center;\n  border:3px solid transparent;border-radius:14px;color:#e3d7ff;font-size:23px;\n  background:linear-gradient(155deg,#544a76,#25213e 67%,#383055) padding-box;\n  box-shadow:inset 0 0 0 1px #ffffff45,inset 0 -5px 0 #120d30a6;\n}\n.mk-board:not(.rhythm) .mk-note::after {content:'';position:absolute;bottom:12%;width:30%;height:2px;border-radius:4px;background:currentColor;opacity:.54}\n.mk-note[data-lit] {color:#ffde94;font-size:28px;box-shadow:inset 0 0 0 2px #ffdb8c,inset 0 -6px 0 #31233d}\n.mk footer {pointer-events:none;position:absolute;inset:auto 0 0;display:flex;height:14%;gap:4px;padding:4px;align-items:stretch;font-weight:750;font-size:12px}\n.mk footer span {pointer-events:auto;display:grid;place-items:center;flex:1;border-radius:11px;background:#fff9ed9e;color:#765673;box-shadow:inset 0 0 0 1px #ffffff87,inset 0 -4px #6e45651c}\n.mk footer .active {background:linear-gradient(#fff3cb,#ffcf70);color:#543055;box-shadow:inset 0 0 0 2px #fffae6,inset 0 -4px #cd813c55,0 0 12px #ffc172}\n\n.mk .rhythm {\n  background:repeating-linear-gradient(90deg,#ffffff03 0,transparent calc(25% - 1px),#9dacf244 calc(25% - 1px),#9dacf244 25%),\n    radial-gradient(ellipse at 50% 100%,#9953de77,transparent 60%),linear-gradient(#0d1031,#222558 74%,#131329);\n}\n.rhythm .mk-sky {opacity:.24;color:#a4befc}\n.rhythm .mk-guide {height:3px;background:#e3ffff;box-shadow:0 0 0 1px #7af9ff,0 0 15px 4px #30d8ff}\n.rhythm .mk-note {\n  --a:#cabfff;--b:#7250dc;height:10%;transform:translateY(50%);border-radius:12px;\n  color:white;font-size:16px;background:linear-gradient(var(--a),var(--b) 85%) padding-box;\n  box-shadow:inset 0 1px 0 1px #ffffffaa,inset 0 -4px #180c493d;\n}\n.rhythm .mk-note[data-lit] {box-shadow:inset 0 0 0 2px #fff,0 0 10px var(--a)}\n.rhythm .mk-note[data-kind=hold] {--a:#6affeb;--b:#087eab;font-size:13px;font-weight:750}\n.rhythm .mk-note[data-kind=hold]::before {content:'';position:absolute;bottom:100%;left:27%;width:46%;height:102%;border-radius:9px 9px 0 0;background:linear-gradient(#56f6ed33,#54e4e9);box-shadow:inset 0 0 0 1px #92fff6a6}\n.rhythm .mk-note:is([data-kind=left],[data-kind=right]) {--a:#ffb3d9;--b:#c13b9b;font-size:25px;font-weight:bold}\n.mk .rhythm footer span {color:#dee7ff;background:#202453db;box-shadow:inset 0 0 0 1px #abb1ff73,inset 0 -4px #11092c66}\n.mk .rhythm footer .active {color:#dfffff;background:#1b617d;box-shadow:inset 0 0 0 2px #9dffff,0 0 12px #51e4ff99}\n.mk .rhythm footer .pressed {background:linear-gradient(90deg,#79eae3,#bcfffa) no-repeat #2f99ac;color:#152c56}\n.mk .rhythm footer [data-slide] {background:#f4aef2;color:#4c2851;font-size:0}\n.mk footer [data-slide]::before {content:'→';font-size:23px}\n.mk footer [data-slide=left]::before {content:'←'}\n\n/* A fixed set of four beams and four starbursts. */\n.mk-fx {pointer-events:none;position:absolute;inset:0;display:flex}\n.mk-fx i {flex:1;position:relative;color:var(--shine)}\n.mk-fx b,.mk-fx svg {position:absolute;width:100%;opacity:0}\n.mk-fx b {bottom:0;height:70%;background:linear-gradient(transparent,currentColor 64%,#fff 65%,transparent)}\n.mk-fx svg {bottom:20%;left:0;filter:drop-shadow(0 0 3px #fff)}\n.mk-feedback {pointer-events:none;position:absolute;top:3%;left:50%;transform:translateX(-50%);padding:4px 11px;border-radius:14px;color:var(--gold);background:#251c41d9;font-weight:700;font-size:12px;white-space:nowrap}\n.mk-feedback:empty {display:none}\n.mk-count {position:absolute;inset:0;display:grid;align-content:center;justify-items:center;gap:12px;background:linear-gradient(#221938aa,#171536ec);color:var(--gold)}\n.mk-count strong {font-size:68px;line-height:1}\n.mk-count span {font-size:14px;font-weight:650;color:white}\n\n.mk-cover {position:absolute;inset:0;display:flex;align-items:center;flex-direction:column;padding:6px;overflow-y:auto;touch-action:pan-y;background:#1c173d9c}\n.mk-cover section {margin:auto 0;flex:none;display:grid;grid-template-columns:minmax(0,1fr);text-align:center;gap:7px;width:min(100%,322px);padding:14px;border:1px solid var(--line);border-radius:21px;background:linear-gradient(155deg,#524468,#241f3e 75%);box-shadow:0 12px 30px #12132a50}\n.rhythm .mk-cover section {background:linear-gradient(155deg,#343566,#191b42 75%)}\n.mk-cover svg {height:36px;width:46px;justify-self:center}\n.mk-cover h2 {font-size:21px;line-height:1.25;margin:0;letter-spacing:2px;overflow-wrap:anywhere}\n.mk-cover p {font-size:12px;color:var(--mist);line-height:1.5;white-space:pre-line;margin:0}\n.mk-cover section:has(#mkLibrary:not([hidden])) {padding:10px;gap:5px}\n.mk-cover section:has(#mkLibrary:not([hidden])) svg {display:none}\n.mk #mkStart,.mk #mkRetry,.mk #mkNext,.mk #mkPlay,.mk #mkResume,#mkModes [aria-pressed=true] {background:var(--gold);color:var(--ink)}\n.mk #mkTempo button {width:42px;font-size:18px}\n.mk #mkTempo b {font-size:14px}\n.mk #mkTap {border:1px dashed #b3b3e8;font-size:13px;color:#f8e8c4;background:none}\n#mkActions,#mkDifficulty,#mkModes {display:flex;gap:5px}\n#mkModes {padding:3px;background:#12112d88;border-radius:14px}\n#mkModes button,#mkActions button,#mkDifficulty button {flex:1;min-width:0;padding:0 2px;font-size:13px}\n#mkModes button {min-height:34px;background:transparent;color:var(--mist)}\n#mkModes button[aria-pressed=true] {background:var(--gold);color:var(--ink)}\n#mkDifficulty button {min-height:30px;font-size:12px}\n#mkDifficulty [aria-pressed=true] {background:#ffffff21;box-shadow:inset 0 0 0 1px var(--gold);color:var(--gold)}\n#mkLibrary {background:#12132e80;border-radius:15px;padding:4px}\n#mkLibrary nav {display:flex;align-items:center;gap:4px}\n#mkLibrary nav button {font-size:21px;min-height:34px;width:36px;padding:0}\n#mkLibrary select {flex:1;min-width:0;appearance:none;border:0;text-align:center;text-align-last:center;color:var(--gold);font:inherit;font-weight:700;background:transparent;min-height:36px}\n#mkLibrary option {color:#272644}\n#mkLevels {max-height:clamp(100px,19vh,152px);overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y}\n#mkLevels button {display:flex;gap:9px;align-items:center;text-align:left;width:100%;background:transparent;padding:6px 9px;min-height:46px;border-radius:9px}\n#mkLevels button:nth-child(odd) {background:#ffffff0d}\n#mkLevels button:active {background:#ffffff26}\n#mkLevels i,#mkLevels em {font-style:normal;font-size:12px;color:var(--gold)}\n#mkLevels span {min-width:0;flex:1;display:grid;gap:1px}\n#mkLevels strong,#mkLevels small {overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n#mkLevels strong {font-size:14px}\n#mkLevels small {font-size:11px;font-weight:450;color:var(--mist)}\n@media(max-height:610px){.mk-cover svg{display:none}.mk-cover button{min-height:36px}}\n".replace(/\.\.?\/assets\/([\w.-]+)/g,(_,file)=>asset(file)));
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
  const speeds = [
    {name:'标准',step:20,bpm:84,extra:0,minimum:0,split:Infinity},
    {name:'轻快',step:24,bpm:112,extra:24,minimum:.32,split:.66},
    {name:'极速',step:28,bpm:144,extra:48,minimum:.24,split:.48},
  ];
  function arrange(points, level, rate, difficulty, speed=speeds[1]) {
    if (!points) return points;
    const output = [];
    const gap = level?.gap ?? .5;
    const spacing = rate * (difficulty ? {easy:.68,normal:.35,hard:.24}[difficulty.id]
      : level ? (speed.minimum || gap) : 0);
    const split = difficulty ? (difficulty.id === 'hard' ? .48 : Infinity) : speed.split;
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
        if (stride === 1 && (!difficulty || i%2 === 0)) {
          const dt = points[i+1]-t;
          const neighbor = i+2 < points.length ? points[i+2]-points[i+1] : t-points[i-1];
          if (dt >= split*rate && dt <= Math.min(1.1*rate,1.2) && Math.abs(dt-neighbor) < .14*dt) {
            output.push(t+dt/2);
          }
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

  root.SeleneMoonChart = {arrange, join, difficulties, speeds};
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
    // Keep one overlapping tap from a different finger. The chart always
    // follows a gesture with a tap. Only commit it if this gesture succeeds.
    function follow(event, delta) {
      if (!active || active.follow || active.id === (event.pointerId ?? event.code)) return false;
      active.follow = {delta, at:performance.now()};
      return true;
    }
    function cancel() {
      if (!active) return;
      const {id, pad, progress} = active;
      active = null;
      progress?.cancel();
      pad.classList.remove('pressed');
      delete pad.dataset.slide;
      if (typeof id === 'number' && board.hasPointerCapture?.(id)) board.releasePointerCapture(id);
    }
    function finish() {
      const {delta,follow} = active;
      cancel();
      complete(delta,follow && performance.now()-follow.at <= 180 ? follow.delta : null);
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
      } else {
        active.distance = Math.max(9,Math.min(16,board.getBoundingClientRect().width*.04));
        active.y = event.clientY;
        pad.dataset.slide = kind;
      }
    }
    function move(event) {
      if (!active || active.id !== event.pointerId || active.kind === 'hold') return;
      const dx = (event.clientX-active.x)*(active.kind === 'right' ? 1 : -1);
      const dy = Math.abs(event.clientY-active.y);
      const flick = performance.now()-active.start < 140;
      if (dx >= active.distance*(flick ? .7 : 1) && dx >= dy*.55) finish();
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
      if (event.type === 'pointerup' || event.type === 'keyup') {
        const now = performance.now();
        if (active?.kind === 'hold' && now-active.start >= active.duration*.8) return finish();
        tick(now);
      }
      cancel();
    }
    function arrow(code) {
      if (!active || typeof active.id !== 'string') return false;
      if (code !== 'ArrowLeft' && code !== 'ArrowRight') return false;
      if (active.kind === (code === 'ArrowLeft' ? 'left' : 'right')) finish();
      return true;
    }
    return {start, move, tick, cancel, release, arrow, follow, busy:() => !!active};
  }

  // Reuse a beam and a small star per lane. No layout reads or frame loop.
  function createEffects(board, reduced) {
    const lanes = [...board.querySelectorAll('.mk-fx i')];
    const running = new Map();
    function play(node, frames, duration) {
      running.get(node)?.cancel();
      const effect = node.animate?.(frames,{duration,easing:'ease-out'});
      if (effect) running.set(node,effect);
    }
    function touch(lane, strength=.25) {
      play(lanes[lane].firstElementChild,[{opacity:strength},{opacity:0}],reduced?.matches ? 85 : 190);
    }
    function strike(lane,perfect) {
      touch(lane,perfect ? .85 : .6);
      if (reduced?.matches) return;
      play(lanes[lane].lastElementChild,[
        {opacity:1,transform:'scale(.55)'},
        {opacity:.95,transform:'translateY(-4px) scale(1)',offset:.35},
        {opacity:0,transform:'translateY(-16px) scale(1.14)'},
      ],perfect ? 265 : 195);
    }
    function clear() {
      for (const effect of running.values()) effect.cancel();
      running.clear();
    }
    return {touch,strike,clear};
  }

  root.SeleneMoonTouch = {createTones, createGesture, createEffects};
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
    const {arrange,join,difficulties,speeds} = root.SeleneMoonChart;
    let difficulty = difficulties[1], flow = speeds[1];
    container.innerHTML = `<section class="mk">
      <header><div><small>得分</small><strong id="mkScore">0</strong></div>
        <div><small>连击</small><strong id="mkCombo">0</strong></div>
        <div><small>最高分</small><strong id="mkBest"></strong></div>
        <span id="mkLives" aria-label="剩余机会"></span>
        <button id="mkPause" aria-label="暂停" disabled>Ⅱ</button></header>
      <div class="mk-board" tabindex="-1" aria-label="点击最下方深色键所在列，或按 D、F、J、K">
        <div class="mk-sky" aria-hidden="true">
          <svg viewBox="0 0 300 160" preserveAspectRatio="xMidYMin slice">
            <path fill="currentColor" d="M183 22a41 41 0 1 0 35 49 36 36 0 0 1-35-49"/>
            <path stroke="currentColor" fill="none" d="M-20 127Q45 38 152 98T320 53M-20 134Q45 45 152 105T320 60"/>
            <path fill="currentColor" d="m144 22 2 8 7 2-7 2-2 8-2-8-7-2 7-2zM224 80l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM50 35l2 9 9 2-9 2-2 9-2-9-9-2 9-2z"/>
          </svg>
        </div>
        <div class="mk-guide"></div><div class="mk-roll"></div>
        <div class="mk-fx" aria-hidden="true">${Array.from({length:4},()=>`<i><b></b><svg viewBox="0 0 80 48">
          <path d="M8 30h64M24 18l-6-7m44 0-6 7M40 12V3" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2"/>
          <path fill="currentColor" d="M40 13l4 13 13 4-13 4-4 12-4-12-13-4 13-4zM13 11l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM67 7l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>
        </svg></i>`).join('')}</div>
        <footer><span>D</span><span>F</span><span>J</span><span>K</span></footer>
        <span class="mk-feedback"></span>
        <div class="mk-count" hidden><strong></strong><span>准备好，先点最下方深色键</span></div>
        <div class="mk-cover"><section>
          <svg viewBox="0 0 80 64" aria-hidden="true"><path fill="#ffe2a4" d="M41 4a27 27 0 1 0 25 36A25 25 0 0 1 41 4"/><path fill="#fff" d="M54 6l3 10 9 3-9 3-3 10-3-10-9-3 9-3zM17 7l1 5 5 1-5 1-1 5-1-5-5-1 5-1zM68 27l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z"/></svg>
          <h2>月光琴阶</h2><p></p>
          <div id="mkModes" role="group" aria-label="玩法">
            <button aria-pressed="true">自由点按</button><button aria-pressed="false">节奏演奏</button>
          </div>
          <div id="mkDifficulty" role="group" aria-label="点按速度" hidden>${speeds.map(d =>
            `<button aria-pressed="${d===flow}">${d.name}</button>`).join('')}</div>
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
    const panel = $('.mk');
    const board = $('.mk-board'), roll = $('.mk-roll'), cover = $('.mk-cover');
    const scoreEl = $('#mkScore'), comboEl = $('#mkCombo'), bestEl = $('#mkBest');
    const tempo = $('#mkTempo'), play = $('#mkPlay'), practice = $('#mkPractice');
    const resume = $('#mkResume'), reset = $('#mkReset'), pause = $('#mkPause');
    const song = $('.mk-track div'), speed = $('.mk-track b');
    const list = $('#mkLevels'), launch = $('#mkStart'), retry = $('#mkRetry'), count = $('.mk-count');
    const feedback = $('.mk-feedback'), nextLevel = $('#mkNext');
    const modes = $('#mkModes'), sound = $('#mkSound');
    const difficultyBar = $('#mkDifficulty');
    const effects = root.SeleneMoonTouch.createEffects(board,root.matchMedia?.('(prefers-reduced-motion: reduce)'));
    const tones = root.SeleneMoonTouch.createTones();
    const gesture = root.SeleneMoonTouch.createGesture(board, scoreNote);
    let rhythm = false, noteNumber = 0;
    const instructions = () => rhythm ? (difficulty.id === 'easy'
      ? '慢速 · 只需点按，靠近金线时点'
      : (difficulty.id === 'hard' ? '快速 · 含半拍' : '常速') + ' · 长条按住，箭头滑动')
      : '从最下方深色键开始，依次点按';
    function renderSpeeds() {
      difficultyBar.setAttribute('aria-label',rhythm ? '演奏难度' : '点按速度');
      [...difficultyBar.children].forEach((button,i) => {
        const option = (rhythm ? difficulties : speeds)[i];
        button.textContent = option.name;
        button.setAttribute('aria-pressed',String(option === (rhythm ? difficulty : flow)));
      });
    }
    modes.onclick = event => {
      if (event.target.tagName !== 'BUTTON') return;
      const next = event.target === modes.lastElementChild;
      if (next !== rhythm && !manual) {
        bpm = next ? 84 : flow.bpm;
        tempoLabel();
      }
      rhythm = next;
      board.classList.toggle('rhythm',rhythm);
      panel.classList.toggle('mk-night',rhythm);
      modes.firstElementChild.setAttribute('aria-pressed',String(!rhythm));
      modes.lastElementChild.setAttribute('aria-pressed',String(rhythm));
      renderSpeeds();
      $('.mk-cover p').textContent = instructions();
      renderChapter();
    };
    difficultyBar.onclick = event => {
      if (event.target.tagName !== 'BUTTON') return;
      const index = [...difficultyBar.children].indexOf(event.target);
      if (rhythm) difficulty = difficulties[index];
      else {
        flow = speeds[index];
        if (!manual) bpm = flow.bpm;
        tempoLabel();
      }
      renderSpeeds();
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
    let phase = 'ready', bpm = flow.bpm, score = 0, combo = 0, best = getRecord().bestScore || 0;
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
      const arranged = arrange(points,level,rate,rhythm && difficulty,flow);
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
    const early = (beat=targetBeat) => Math.min((difficulty.window+.085)*rate,
      (rowTime(beat)-rowTime(beat-1))*.98);
    // Derive visibility from the 75% guide and the key's half height.
    const stepSize = () => rhythm ? difficulty.step : flow.step;
    const rowTop = index => `${65-(1.25+index)*stepSize()}%`;
    const visible = time => (targetBeat-beatAt(time))*stepSize() < 85;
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
      if (push) keys.push({transform:translate(start+.06*tempoBpm/60),offset:.06/span});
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
        push = Math.max(0,targetBeat-beatAt(time)-1.15);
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
        next === 'recover' ? '可以从当前进度接上，或重新选曲。' : paused || picking ? reason : `${score} 分 · 最长 ${longest} 连击`;
      modes.hidden = library.hidden = !ready;
      difficultyBar.hidden = !ready;
      if (ready) renderChapter();
      launch.hidden = !picking || !selection;
      retry.hidden = (next !== 'over' && next !== 'recover') || !replay;
      resume.textContent = next === 'recover' ? '从当前位置开始' : '继续';
      nextLevel.hidden = !clear || !level || level.id+1 >= levels.length;
      resume.hidden = !paused && next !== 'recover';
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
      effects.clear();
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
      if (next !== 'paused' && next !== 'recover') track = null;
      if (next === 'ready') {
        level = selection = replay = null;
        score = combo = longest = 0;
        livesEl.textContent = '';
      }
      if (next !== 'closed') menu(next, reason, clear);
    }
    function finish() { stop('over',level ? '关卡完成' : '演奏完成',true); }
    const clock = () => track ? music.time() : performance.now()/1000;
    const late = () => Math.min((difficulty.window+.06)*rate,(rowTime(targetBeat+1)-rowTime(targetBeat))*.98);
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
      if (!gesture.busy() && (rhythm ? time-rowTime(targetBeat) > late() : (beatAt(time)-targetBeat)*stepSize() > 35)) {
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
        chart = arrange(beats,level,rate,rhythm && difficulty,flow);
        origin = level ? 0 : anchor ?? 0;
        const fallback = level ? level.bpm + (rhythm ? 0 : flow.extra) : bpm;
        tempoBpm = fallback * (rhythm && !manual ? difficulty.density : 1);
        const lead = continuing ? .8 : rhythm ? 1.4 : 1;
        targetBeat = Math.max(0,Math.ceil(beatAt(lastTime + lead*rate)));
        if (rowTime(targetBeat) >= duration || (chart && targetBeat >= chart.length)) {
          return stop('over','已到曲尾');
        }
      } else {
        chart = null;
        tempoBpm = bpm * (rhythm ? difficulty.density : 1);
        if (!continuing) targetBeat = 0;
        origin = lastTime + (rhythm ? 1.8 : Math.min(1.15,69/bpm)) - targetBeat*60/tempoBpm;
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
        menu('pick',`第 ${item.id+1} 关 · ${item.artist}\n${rhythm ? difficulty.name+'演奏' : flow.name+'点按'} · 三颗心`);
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
        const restarting = !continuing && (rewind || !!level);
        if (level && !continuing && selection.matches(state)) track = state.id;
        if (level && !continuing && !selection.matches(state)) {
          startedHere = true;
          await selection.play();
        } else {
          if (state?.id !== track) throw Error();
          if (restarting) {
            startedHere = true;
            // Some players restore a saved position during play(), overriding
            // this first seek. Verify against live playback below.
            await music.rewind(track).catch(() => {});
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
        let analyzeUntil, firstPlaying, confirmedAt, retried = false, reloaded = false;
        const later = () => { waitTimer = setTimeout(ready,100); };
        async function ready() {
          if (token !== operation) return;
          try {
            const now = performance.now();
            if (now >= deadline) return stop('over','歌曲未就绪，请重试');
            const current = restarting && !analyzeUntil ? music.refresh() : music.current();
            if (operation !== token) return;
            if (level && !continuing && selection.matches(current)) replay.id = track = current.id;
            if (current?.id !== track) {
              if (firstPlaying != null && current) return stop('ready','已切换歌曲');
              return later();
            }
            if (current.loading || !current.playing) return later();
            selectSong(current);
            if (restarting && analyzeUntil == null) {
              firstPlaying ??= now;
              const elapsed = now-firstPlaying;
              const atStart = music.time() <= .65 + Math.min(elapsed,650)/1000*(current.playbackRate || 1);
              if (!atStart) {
                confirmedAt = null;
                $('.mk-count span').textContent = '正在返回曲头…';
                if (!retried && elapsed >= 300) {
                  retried = true;
                  await music.rewind(track).catch(() => {});
                } else if (elapsed >= 1400) {
                  if (!level || reloaded) return stop('recover','当前音源暂不支持回到曲头');
                  reloaded = true;
                  firstPlaying = null;
                  await selection.play();
                }
                if (operation === token) later();
                return;
              }
              // One stale zero while the source is switching is not a confirmation.
              confirmedAt ??= now;
              if (now-confirmedAt < 90) return later();
            }
            analyzeUntil ??= now+2000;
            if (level && analyzing && now < analyzeUntil) return later();
            begin(current,continuing);
          } catch {
            if (operation === token) stop('over','播放失败，请重新选曲');
          }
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
      effects.clear();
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
      if (phase !== 'playing') return;
      const now = performance.now(), time = playTime(now);
      // Use the finger-down instant when Safari delivers input after a busy frame.
      const delay = now-event.timeStamp;
      const pressed = delay >= 0 && delay < 180 ? playTime(event.timeStamp) : time;
      if (gesture.busy()) {
        const delta = pressed-rowTime(targetBeat+1);
        if (lane === laneOf(notes[1]) && notes[1].dataset.kind === 'tap' &&
            delta >= -early(targetBeat+1) && delta <= .18*rate && gesture.follow(event,delta)) {
          tones.play(lane,!!track);
          pulse(pads[lane]);
        }
        return;
      }
      if (lane !== laneOf(notes[0])) return;
      const delta = pressed-rowTime(targetBeat);
      const kind = notes[0].dataset.kind;
      const lead = kind === 'left' || kind === 'right' ? .12*rate : 0;
      if (rhythm && delta < -early()-lead && !lit) return effects.touch(lane);
      if (!rhythm && !visible(time) && !lit) return;
      if (rhythm && delta > late()+.05*rate) return;
      tones.play(lane,!!track);
      if (kind === 'hold' || kind === 'left' || kind === 'right') {
        const duration = kind === 'hold' ? Math.min(340, (rowTime(targetBeat+1)-rowTime(targetBeat))*540/rate) : 420;
        effects.touch(lane);
        gesture.start(event,pads[lane],kind,delta,duration);
        return;
      }
      scoreNote(delta);
    }
    function pulse(pad) {
      pad.animate?.([
        {transform:'scale(.94)',opacity:.72},
        {transform:'scale(1)',opacity:1}
      ],{duration:110,easing:'ease-out'});
    }
    function scoreNote(delta, following = null, pulsed = false) {
      const time = playTime(performance.now()), lane = laneOf(notes[0]);
      if (!pulsed) pulse(pads[lane]);
      combo++;
      longest = Math.max(longest,combo);
      const perfect = Math.abs(delta) <= (rhythm ? difficulty.perfect : .15)*rate;
      effects.strike(lane,perfect);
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
      if (following != null) scoreNote(following,null,true);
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
    board.onpointerup = board.onpointercancel = gesture.release;
    board.onlostpointercapture = event => { if (event.target === board) gesture.release(event); };
    board.onpointerdown = event => {
      if (event.button !== 0 || phase !== 'playing' || cover.contains(event.target)) return;
      event.preventDefault();
      const index = gesture.busy() ? 1 : 0;
      const lane = laneOf(notes[index]);
      if (event.target === notes[index] || event.target === pads[lane]) return hit(lane,event);
      const rect = board.getBoundingClientRect();
      const x = (event.clientX-rect.left)*4/rect.width;
      if (Math.abs(x-lane-.5) <= .65) hit(lane,event);
      else if (x >= 0 && x < 4) effects.touch(Math.floor(x));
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
