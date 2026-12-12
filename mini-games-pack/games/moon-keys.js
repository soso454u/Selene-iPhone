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
