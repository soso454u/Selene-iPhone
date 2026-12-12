const asset=file=>new URL('./assets/'+file,import.meta.url).href;
export default function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){
addStyle(".mk {display:flex;flex-direction:column;min-height:0;height:100%;padding:10px;border-radius:22px;background:linear-gradient(155deg,#353360,#171b3d 74%);color:#fff;gap:9px;font-variant-numeric:tabular-nums}\n.mk [hidden]{display:none!important}\n.mk button{appearance:none;border:none;cursor:pointer;font:inherit;font-weight:650;touch-action:manipulation;border-radius:14px;color:inherit;background:#fff2;min-height:40px;padding:0 12px}\n.mk button:active{background:#ffffff42}.mk button:disabled{opacity:.48;cursor:default}\n.mk header,.mk-track,.mk #mkTempo{display:flex;align-items:center;justify-content:space-between;gap:8px}\n.mk header{padding:0 3px 0 8px}.mk header div{display:grid;gap:2px}.mk header small,.mk-track{color:#cfcff6;font-size:12px}.mk header strong{font-size:19px;line-height:1.1}.mk header div:nth-child(2) strong,.mk-track span{color:#ffdc96}\n.mk-board{outline:none;position:relative;flex:1;min-height:0;background:repeating-linear-gradient(90deg,#fff9f4 0%,#e6e6f8 calc(25% - 1px),#c2c0df calc(25% - 1px),#c2c0df 25%);border-radius:15px;overflow:hidden;isolation:isolate;touch-action:none;-webkit-touch-callout:none}\n.mk-guide{position:absolute;top:75%;width:100%;height:2px;background:#e49f48;box-shadow:0 0 14px 4px #ffd791}\n.mk-roll{position:absolute;inset:0}.mk-note{position:absolute;width:25%;height:20%;border:3px solid transparent;background:linear-gradient(155deg,#595481,#171b38) padding-box;border-radius:14px;display:grid;place-items:center;color:#cbcced;font-size:21px;box-shadow:inset 0 -5px 0 #171b3866}\n.mk-note[data-next]{color:#ffe5a8;font-size:30px;box-shadow:inset 0 0 0 3px #ffce78,inset 0 -6px 0 #15182d}\n.mk footer{pointer-events:none;position:absolute;inset:auto 0 5px;display:flex;justify-content:space-around;font-size:11px;color:#7c789e;font-weight:700}\n.mk-cover{position:absolute;inset:0;background:linear-gradient(#2b2859b3,#262448cc);display:grid;place-items:center;padding:10px;overflow-y:auto;touch-action:pan-y}\n.mk-cover section{background:linear-gradient(150deg,#414174,#232543);border:1px solid #ffffff30;box-shadow:0 12px 34px #16173255;border-radius:23px;width:min(100%,286px);padding:14px 17px 17px;display:grid;text-align:center;gap:9px;justify-items:stretch}\n.mk-cover svg{width:58px;height:46px;justify-self:center}.mk-cover h2{font-size:21px;line-height:1.25;margin:0;letter-spacing:2px}.mk-cover p{font-size:12px;color:#dfdffa;line-height:1.6;white-space:pre-line;margin:0}\n.mk #mkTempo button{width:42px;font-size:18px}.mk #mkTempo b{font-size:14px}.mk #mkPlay,.mk #mkResume{background:#ffe0a3;color:#493654}.mk #mkTap{border:1px dashed #b3b3e8;font-size:13px;color:#f8e8c4;background:none}.mk #mkTap:active{background:#ffdb862b}\n.mk-track{padding:0 5px 2px}.mk-track div{flex:1;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}.mk-track b{font-size:11px}\n@media(max-height:610px){.mk-cover svg{display:none}.mk-cover section{gap:6px;padding:12px}.mk-cover button{min-height:36px}}\n".replace(/\.\.?\/assets\/([\w.-]+)/g,(_,file)=>asset(file)));
// 月光琴阶 · 四轨星谱。音乐只取自小手机提供的 Selene 播放桥。
(function (root) {
  'use strict';

  function createMoonKeys({ container, getRecord, onSaveRecord, music }) {
    container.innerHTML = `<section class="mk">
      <header><div><small>得分</small><strong id="mkScore">0</strong></div>
        <div><small>连击</small><strong id="mkCombo">0</strong></div>
        <div><small>最高分</small><strong id="mkBest"></strong></div>
        <button id="mkPause" aria-label="暂停" disabled>Ⅱ</button></header>
      <div class="mk-board" tabindex="-1" aria-label="依次点击金边琴键，或按 D、F、J、K">
        <div class="mk-guide"></div><div class="mk-roll"></div>
        <footer><span>D</span><span>F</span><span>J</span><span>K</span></footer>
        <div class="mk-cover"><section>
          <svg viewBox="0 0 80 64" aria-hidden="true"><path fill="#ffe2a4" d="M41 4a27 27 0 1 0 25 36A25 25 0 0 1 41 4"/><path fill="#fff" d="M54 6l3 10 9 3-9 3-3 10-3-10-9-3 9-3zM17 7l1 5 5 1-5 1-1 5-1-5-5-1 5-1zM68 27l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z"/></svg>
          <h2>月光琴阶</h2><p></p>
          <div id="mkTempo"><button aria-label="减慢节奏">−</button><b></b><button aria-label="加快节奏">＋</button></div>
          <button id="mkTap">跟鼓点轻点 4–8 次</button>
          <button id="mkPlay"></button><button id="mkPractice">无音乐练习</button>
          <button id="mkResume">继续</button><button id="mkReset">重新选节奏</button>
        </section></div>
      </div>
      <div class="mk-track"><span>♫</span><div></div><b></b></div>
    </section>`;
    const $ = selector => container.querySelector(selector);
    const board = $('.mk-board'), roll = $('.mk-roll'), cover = $('.mk-cover');
    const scoreEl = $('#mkScore'), comboEl = $('#mkCombo'), bestEl = $('#mkBest');
    const tempo = $('#mkTempo'), play = $('#mkPlay'), practice = $('#mkPractice');
    const resume = $('#mkResume'), reset = $('#mkReset'), pause = $('#mkPause');
    const song = $('.mk-track div'), speed = $('.mk-track b');
    let phase = 'ready', bpm = 100, score = 0, combo = 0, best = getRecord().bestScore || 0;
    let position = 0, lastTime = 0, frame, track = null, startedHere = false, operation = 0;
    bestEl.textContent = best;
    const tap = $('#mkTap');
    let duration, source, generation, analyzed, beats, pendingBeats, anchor, taps = [], manual = false, targetBeat = 0, requestId = 0;

    // Convert media seconds to fractional beat numbers, also across tempo changes.
    function beatAt(time) {
      if (!beats) return (time - (anchor ?? 0)) * bpm / 60;
      let low = 0, high = beats.length - 1;
      while (high - low > 1) {
        const mid = (low + high) >> 1;
        if (beats[mid] > time) high = mid;
        else low = mid;
      }
      return low + (time - beats[low]) / (beats[high] - beats[low]);
    }
    function tempoLabel() {
      tempo.querySelector('b').textContent = speed.textContent = beats && (track || phase !== 'playing') ? '自动拍点' : `${bpm} BPM`;
    }
    function selectSong(state) {
      if (document.hidden) return;
      if (state?.id !== source || state?.generation !== generation) {
        source = state?.id;
        generation = state?.generation;
        requestId++;
        pendingBeats = beats = anchor = null;
        taps = [];
        analyzed = manual = false;
        tap.textContent = '跟鼓点轻点 4–8 次';
        tempoLabel();
      }
      if (!state?.trackId || state.loading || state.awaitingSource || manual || analyzed) return;
      analyzed = true;
      const request = ++requestId;
      const result = music.beatMap(state.trackId);
      if (!result) return;
      tap.textContent = '拍点分析中 · 可手动跟拍';
      result.then(map => {
        if (request !== requestId || manual || phase === 'closed') return;
        const points = map?.beats;
        if (map?.ok && map.protocolVersion === 1 && map.trackId === state.trackId &&
            Number.isFinite(map.confidence) && map.confidence >= .6 && map.confidence <= 1 &&
            Array.isArray(points) && points.length >= 4 && points.length <= 100000 &&
            points.every((n,i) => Number.isFinite(n) && n >= 0 && n <= state.duration && (!i || n > points[i-1]))) {
          // Never replace the clock in the middle of a run.
          if (track && phase === 'playing') { pendingBeats = points; return; }
          beats = points;
          tempoLabel();
          tap.textContent = '已自动对拍 · 可手动跟拍';
        } else tap.textContent = '拍点不可靠 · 请手动跟拍';
      }).catch(() => {
        if (phase !== 'closed' && request === requestId && !manual) tap.textContent = '自动对拍不可用 · 请手动跟拍';
      });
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

    // Six reusable rows share one transform. The first note begins halfway down the board.
    const notes = Array.from({length:6}, () => {
      const note = document.createElement('div');
      note.className = 'mk-note';
      roll.appendChild(note);
      return note;
    });
    let offset = 0, motion = null, displayTime = 0, lastFrame = 0, rate = 1;
    function place(note, index, previous) {
      const lane = previous == null ? Math.floor(Math.random()*4) : (previous + 1 + Math.floor(Math.random()*3)) % 4;
      note.dataset.lane = lane;
      note.style.left = `${lane*25}%`;
      note.style.top = `${40-index*20}%`;
      note.toggleAttribute('data-next', !index);
      note.textContent = index ? '✧' : '✦';
      return lane;
    }
    function deal() {
      let lane;
      notes.forEach((note, i) => { lane = place(note, i, lane); });
      offset = position = 0;
      draw();
    }
    const translate = rows => `translate3d(0,${rows*20}%,0)`;
    function draw() { roll.style.transform = translate(offset + position); }

    // Practice has a constant tempo between speed changes. Let the compositor
    // scroll through one full deck plus the miss window, even on busy frames.
    function scrollPractice() {
      motion?.cancel();
      motion = null;
      draw();
      if (track || !roll.animate) return;
      const rows = notes.length + 3 - offset - position;
      motion = roll.animate([
        {transform:translate(offset + position)}, {transform:translate(notes.length + 3)}
      ], {duration:rows * 60000 / bpm, easing:'linear', fill:'both'});
      // Anchor the new animation to the sampled position, not the next paint.
      motion.startTime = lastTime * 1000;
    }
    function recycle() {
      const note = notes.shift();
      offset++;
      place(note, offset + notes.length, Number(notes.at(-1).dataset.lane));
      notes.push(note);
      notes[0].toggleAttribute('data-next', true);
      notes[0].textContent = '✦';
      // Existing notes stay in place on hits. Rebase once per deck to bound coordinates.
      if (offset === notes.length) {
        offset = 0;
        notes.forEach((key, i) => { key.style.top = `${40-i*20}%`; });
        if (track) draw();
        else scrollPractice();
      }
    }
    function showTrack(state) {
      selectSong(state);
      tap.hidden = !state?.playing || state.loading;
      resume.disabled = !!track && (!state || state.loading);
      const label = state ? [state.title || '未知曲目', state.artist].filter(Boolean).join(' · ') : '请先在音乐 App 选择歌曲';
      const text = !track && ['playing','paused'].includes(phase) ? '无音乐练习' : label;
      if (song.textContent !== text) song.textContent = text;
      play.disabled = !state || state.loading || phase === 'starting';
      const action = phase === 'starting' ? '正在连接…' : state?.playing ? '跟随当前播放' : '用 Selene 播放';
      if (play.textContent !== action) play.textContent = action;
    }
    function menu(next, reason) {
      phase = next;
      if (pendingBeats) {
        beats = pendingBeats; pendingBeats = null;
        tap.textContent = '已自动对拍 · 可手动跟拍';
      }
      const paused = phase === 'paused', ready = phase === 'ready';
      pause.disabled = true;
      cover.hidden = false;
      $('.mk-cover h2').textContent = ready ? '月光琴阶' : paused ? '已暂停' : reason;
      $('.mk-cover p').textContent = ready ? '金边琴键到达金线时，按顺序点击。\n踩到白色或漏键就结束。' : paused ? reason : `${score} 分 · 最长 ${combo} 连击`;
      resume.hidden = !paused;
      reset.hidden = !paused;
      play.hidden = practice.hidden = paused;
      tempoLabel();
      showTrack(music?.current());
    }
    function save() {
      if (!score) return;
      best = Math.max(best, score);
      bestEl.textContent = best;
      onSaveRecord({bestScore:best, bestCombo:Math.max(getRecord().bestCombo || 0, combo)});
    }
    function stop(next, reason) {
      operation++;
      cancelAnimationFrame(frame);
      motion?.cancel();
      motion = null;
      roll.style.willChange = '';
      draw();
      const owns = startedHere && music?.current()?.id === track && music.current().generation === generation;
      startedHere = false;
      // Change phase before calling the player: it may emit playback synchronously.
      phase = next;
      if (owns && music.current().playing) music.pause();
      music?.cancelPlay();
      save();
      if (next !== 'paused') track = null;
      if (next !== 'closed') menu(next, reason);
    }
    const clock = () => track ? music.time() : performance.now()/1000;
    function tick(now) {
      if (phase !== 'playing') return;
      const time = clock(), dt = time-lastTime;
      lastTime = time;
      if (dt < -.08 || dt > .45) return stop('paused', '进度变化，继续时从当前琴键接上');
      if (track) {
        if (time >= duration) return stop('over','演奏完成');
        // Absorb small player resyncs without reversing the roll. Scoring and
        // misses still use media time, including through rests and tempo changes.
        const elapsed = Math.max(0, now - lastFrame) / 1000 * rate;
        lastFrame = now;
        const predicted = displayTime + elapsed;
        const limit = elapsed * .25;
        displayTime = Math.abs(time - predicted) > .1 ? Math.max(displayTime, time)
          : predicted + Math.max(-limit, Math.min(limit, time - predicted));
        position = 1.25 + beatAt(time) - targetBeat;
        if (beats && targetBeat >= beats.length) return stop('over','演奏完成');
      } else position += Math.max(0, dt) * bpm / 60;
      if (track && beats ? time - beats[targetBeat] > .24 : position >= 3) return stop('over','漏掉了一颗星');
      if (track) roll.style.transform = translate(offset + 1.25 + beatAt(displayTime) - targetBeat);
      else if (!motion) draw();
      frame = requestAnimationFrame(tick);
    }
    async function start(withMusic, continuing = false) {
      if (document.hidden || phase === 'starting') return;
      const state = withMusic && music?.current();
      if (withMusic && (!state || state.loading)) return;
      if (!continuing) {
        score = combo = 0;
        scoreEl.textContent = comboEl.textContent = '0';
        deal();
      }
      track = state?.id || null;
      duration = state?.duration;
      const token = ++operation;
      if (track && !state.playing) {
        phase = 'starting';
        showTrack(state);
        try { await music.play(state.id); } catch {
          if (operation === token) stop('paused', '播放失败，可重新选节奏进入练习');
          return;
        }
        if (operation !== token) return;
        if (!music.current()?.playing || music.current().id !== track) return stop('paused','请先在音乐 App 播放歌曲');
        startedHere = true;
      }
      phase = 'playing';
      roll.style.willChange = 'transform';
      lastFrame = performance.now();
      displayTime = lastTime = clock();
      rate = music?.current()?.playbackRate ?? 1;
      if (track) {
        targetBeat = Math.ceil(beatAt(lastTime) + .65);
        if (beats) {
          targetBeat = Math.max(0, targetBeat);
          if (targetBeat >= beats.length) return stop('over', '已到曲尾，请回到前面再玩');
        }
        position = 1.25 + beatAt(lastTime) - targetBeat;
        draw();
      } else scrollPractice();
      tempoLabel();
      cover.hidden = true;
      board.focus({preventScroll:true});
      pause.disabled = false;
      showTrack(music?.current());
      frame = requestAnimationFrame(tick);
    }
    function hit(lane, target) {
      if (phase !== 'playing') return;
      if (lane !== Number(notes[0].dataset.lane) || (target && target !== notes[0])) return stop('over', target?.classList.contains('mk-note') ? '琴键顺序错了' : '踩到白色了');
      // Judge against media seconds. A long rest must not extend the hit window.
      let perfect = Math.abs(position-1.25) < .28;
      if (track && beats) {
        if (targetBeat >= beats.length) return;
        const delta = clock() - beats[targetBeat];
        if (Math.abs(delta) > .24) return;
        perfect = Math.abs(delta) <= .12;
      } else if (position < -1.95) return;
      combo++;
      score += perfect ? 150 : 100;
      comboEl.textContent = combo;
      scoreEl.textContent = score;
      position -= 1;
      targetBeat++;
      recycle();
      if (combo%20 === 0) {
        save();
        if (!track && bpm < 200) {
          bpm = Math.min(200, bpm+10);
          speed.textContent = `${bpm} BPM`;
          scrollPractice();
        }
      }
    }
    function keydown(event) {
      if (phase !== 'playing' || event.altKey || event.ctrlKey || event.metaKey) return;
      const lane = ['KeyD','KeyF','KeyJ','KeyK'].indexOf(event.code);
      if (lane < 0 && event.code !== 'Space') return;
      event.preventDefault(); event.stopPropagation();
      if (!event.repeat) lane < 0 ? pause.click() : hit(lane);
    }
    board.onpointerdown = event => {
      if (event.button !== 0 || phase !== 'playing' || cover.contains(event.target)) return;
      event.preventDefault();
      hit(Number(event.target.dataset.lane), event.target);
    };
    const unsubscribe = music?.subscribe(state => {
      if (phase === 'closed') return;
      if (track && ['playing','paused','starting'].includes(phase)) {
        if (state?.id !== track) return stop('over', state ? '已切换歌曲' : '播放器已断开');
        rate = state.playbackRate ?? 1;
        if (state.generation !== generation) return stop('over', '播放源已更新，请重新开始');
        if (phase === 'playing' && (!state.playing || state.loading)) return stop('paused', '播放器已暂停或缓冲中');
      }
      if (!document.hidden && phase !== 'playing') showTrack(state);
    });
    function hide() {
      if (!document.hidden) showTrack(music?.current());
      if (document.hidden && ['playing','starting'].includes(phase)) stop('paused','回到游戏后点继续');
    }
    tempo.onclick = event => {
      if (event.target.tagName !== 'BUTTON') return;
      manual = true; pendingBeats = beats = null; taps = [];
      tap.textContent = '跟鼓点轻点 4–8 次';
      bpm = Math.max(60, Math.min(200, bpm + (event.target === tempo.firstElementChild ? -5 : 5)));
      tempoLabel();
    };
    play.onclick = () => start(true);
    practice.onclick = () => start(false);
    pause.onclick = () => stop('paused', `${score} 分 · ${combo} 连击`);
    resume.onclick = () => start(!!track, true);
    reset.onclick = () => { track = null; menu('ready'); };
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
      },
    };
  }

  root.MG_GAMES = root.MG_GAMES || {};
  root.MG_GAMES['moon-keys'] = {
    id: 'moon-keys',
    name: '月光琴阶',
    badge: '音乐',
    desc: '跟随 Selene 当前曲目 · 四轨点奏 · 避开白色琴键',
    gradient: 'linear-gradient(145deg,#958ae9,#35345e)',
    icon: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 2a10 10 0 1 0 12 13A9 9 0 0 1 10 2"/><path d="m17 2 1.5 4L23 7.5 18.5 9 17 13l-1.5-4L11 7.5 15.5 6z"/></svg>',
    formatStat: rec => rec?.bestScore ? `最高 ${rec.bestScore} 分 · ${rec.bestCombo} 连击` : '四轨点奏 · Selene 音乐',
    create: createMoonKeys,
  };
})(typeof window !== 'undefined' ? window : globalThis);


}
