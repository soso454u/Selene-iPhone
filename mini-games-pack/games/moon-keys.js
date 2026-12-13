// 月光琴阶 · 四轨星谱。歌曲只取自小手机提供的 Selene 播放桥。
(function (root) {
  'use strict';

  const missLimit = 10;
  const chapters = root.SeleneMoonChapters;
  const levels = chapters.flatMap(({songs},chapter) => songs.map(([title,artist,recordId],i) => ({
    title, artist, chapter, id:chapter*10+i, recordId:recordId ?? chapter*10+i, bpm:76+chapter*4, gap:.76-chapter*.035,
  })));

  // Stable song palettes and moon positions, independent of the music provider.
  function jacket(id) {
    return '--tone:'+(190+(id*37)%148)+';--moon:'+(48+id*13%32)+'%';
  }

  function createMoonKeys({ container, getRecord, onSaveRecord, music }) {
    const {arrange,difficulties,speeds} = root.SeleneMoonChart;
    let difficulty = difficulties[1], flow = speeds[1];
    container.innerHTML = `<section class="mk">
      <header><span class="mk-title"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 16A10 10 0 0 1 8 3a9.5 9.5 0 1 0 11 13Z"/><path d="M16 3v7m-3.5-3.5h7"/></svg>选曲</span><div><small>得分</small><strong id="mkScore">0</strong></div>
        <div><small>连击</small><strong id="mkCombo">0</strong></div>
        <div class="mk-stat"><small>最高分</small><strong id="mkBest"></strong><small>准确率</small><strong id="mkAccuracy">—</strong></div>
        <button id="mkRotate" aria-label="切换横屏" hidden><svg viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="11" rx="2"/><path d="M17 10v5M4 4h9l-2-2m2 2-2 2"/></svg></button>
        <button id="mkExpand" aria-label="全屏演奏" aria-pressed="false"><svg viewBox="0 0 24 24">
          <path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/>
          <path d="M4 10h6V4m4 0v6h6m0 4h-6v6m-4 0v-6H4"/></svg></button>
        <button id="mkPause" aria-label="暂停" disabled><svg viewBox="0 0 24 24"><path d="M8 4v16m8-16v16" stroke-width="3"/></svg></button></header>
      <div class="mk-board" tabindex="-1" aria-label="点击最下方浅色键所在列，或按 D、F、J、K">
        <div class="mk-sky" aria-hidden="true"></div>
        <footer><span><i>D</i></span><span><i>F</i></span><span><i>J</i></span><span><i>K</i></span></footer>
        <div class="mk-depth"><div class="mk-beams" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="mk-roll"></div></div>
        <div class="mk-fx" aria-hidden="true">${Array.from({length:4},()=>`<i><b></b><u></u><em class="mk-contact"></em><svg viewBox="0 0 80 48">
          <path d="M24 18l-6-7m44 0-6 7M40 12V3" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2"/>
          <path fill="currentColor" d="M40 13l4 13 13 4-13 4-4 12-4-12-13-4 13-4zM13 11l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM67 7l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>
        </svg></i>`).join('')}</div>
        <div class="mk-feedback" hidden><small></small><strong></strong><span></span></div>
        <div class="mk-count" hidden><strong></strong><span>准备好，先点最下方浅色键</span><button id="mkCancelLoad" hidden>返回选曲</button></div>
        <div class="mk-cover"><section>
          <svg viewBox="0 0 80 64" aria-hidden="true"><path fill="#c5caff" d="M41 4a27 27 0 1 0 25 36A25 25 0 0 1 41 4"/><path fill="#fff" d="M54 6l3 10 9 3-9 3-3 10-3-10-9-3 9-3zM17 7l1 5 5 1-5 1-1 5-1-5-5-1 5-1zM68 27l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z"/></svg>
          <i class="mk-jacket" hidden aria-hidden="true"></i>
          <h2>月光琴阶</h2><p></p>
          <div class="mk-result" hidden><strong></strong><small></small></div>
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
          <button id="mkRetry" hidden>再来一遍</button>
          <div id="mkTempo"><button aria-label="减慢节奏">−</button><b></b><button aria-label="加快节奏">＋</button></div>
          <button id="mkTap">跟鼓点轻点 4–8 次</button>
          <div id="mkActions"><button id="mkPlay"></button><button id="mkPractice">无音乐练习</button></div>
          <button id="mkResume">继续</button>
          <button id="mkRestart" hidden>重新开始</button>
          <button id="mkReset">返回选曲</button>
        </section></div>
      </div>
      <div class="mk-track"><div></div><span></span><b></b><small id="mkMiss">MISS 0/${missLimit}</small></div>
    </section>`;
    const $ = selector => container.querySelector(selector);
    const panel = $('.mk');
    const board = $('.mk-board'), roll = $('.mk-roll'), cover = $('.mk-cover');
    const scoreEl = $('#mkScore'), comboEl = $('#mkCombo'), bestEl = $('#mkBest');
    const tempo = $('#mkTempo'), play = $('#mkPlay'), practice = $('#mkPractice');
    const restart = $('#mkRestart'), resume = $('#mkResume'), reset = $('#mkReset'), pause = $('#mkPause');
    const song = $('.mk-track div'), speed = $('.mk-track b');
    const list = $('#mkLevels'), launch = $('#mkStart'), retry = $('#mkRetry'), count = $('.mk-count');
    const cancelLoad = $('#mkCancelLoad'), loadingLabel = $('.mk-count span');
    const feedback = $('.mk-feedback'), nextLevel = $('#mkNext');
    const modes = $('#mkModes');
    const difficultyBar = $('#mkDifficulty');
    const reduced = root.matchMedia?.('(prefers-reduced-motion: reduce)');
    const effects = root.SeleneMoonTouch.createEffects(board,reduced);
    let rhythm = false;
    const instructions = () => rhythm ? (difficulty.id === 'easy'
      ? '慢速 · 只需点按，落到键面时点'
      : (difficulty.id === 'hard' ? '快速 · 含半拍' : '常速') + ' · 长按光带，随箭头逐拍滑动')
      : '浅色键出现就能点，也可点下方对应列';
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
    const accuracy = $('#mkAccuracy'), summary = $('.mk-result');
    const word = feedback.querySelector('strong'), detail = feedback.querySelector('span');
    const chain = feedback.querySelector('small');
    const missEl = $('#mkMiss');
    let misses = 0, hideAt = 0, checkpoint;
    function showMisses() {
      missEl.textContent = 'MISS '+misses+'/'+missLimit;
      missEl.classList.toggle('warning',misses>=missLimit-2);
    }
    function updateAccuracy() {
      const value = (score/(150*(hits+misses))*100).toFixed(2)+'%';
      if (accuracy.textContent!==value) accuracy.textContent = value;
    }
    function judge(tier,delta) {
      updateAccuracy();
      // Chords and successive perfects share the same label and animation.
      if (feedback.dataset.tier!==tier) {
        feedback.dataset.tier = tier;
        word.textContent = tier;
      }
      const miss = tier==='MISS';
      const streak = combo>=3 ? combo+' COMBO' : '';
      const timing = miss ? '' : tier==='PERFECT' ? '+150' :
        rhythm ? (delta<0 ? 'EARLY' : 'LATE')+'  +100' : '+100';
      if (chain.textContent!==streak) chain.textContent = streak;
      if (detail.textContent!==timing) detail.textContent = timing;
      if (!hideAt) feedback.hidden = false;
      hideAt = performance.now()+440;
      effects.reward(miss);
    }
    function resetScore() {
      score = combo = longest = hits = perfects = misses = 0;
      scoreEl.textContent = comboEl.textContent = '0';
      accuracy.textContent = '—';
      showMisses();
    }
    const pads = [...board.querySelectorAll('footer span')];
    let chapter = 0, level = null, selection, replay, countdown, waitTimer, loadLimit, hits = 0, perfects = 0, longest, initialBpm;
    let phase = 'ready', bpm = flow.bpm, score = 0, combo = 0, best = getRecord().bestScore || 0;
    let lastTime = 0, frame, track = null, startedHere = false, operation = 0;
    bestEl.textContent = best;
    const tap = $('#mkTap');
    let duration, source, generation, analyzed, beats, pendingBeats, anchor, taps = [], manual = false, requestId = 0;

    let analyzing = false, chart, tempoBpm, timeline, rate = 1, travel;
    const notes = [], view = root.SeleneMoonRoll.createRoll(roll,pads);
    const stage = root.SeleneMoonStage.create(panel,board);
    const {column,height,measure} = stage;
    const gesture = root.SeleneMoonTouch.createGesture(scoreNote,(lane,kind,note,completed)=>{
      const pad = pads[lane];
      pad.classList.toggle('pressed',!!kind);
      // Keep the last tint on the fading overlay while the label returns.
      if (kind) pad.dataset.glow = kind;
      if (kind && lane!==note.lane) effects.strike(lane,false,true);
      if (!note.held || (kind && lane===note.lane)) effects.contact(note,completed);
      if (!kind && !note.held && !completed) {
        note.node.classList.remove('held');
        if (note.end>note.time) view.hold(note);
      }
    },effects.follow);
    function tempoLabel() {
      tempo.querySelector('b').textContent = speed.textContent = beats && (track || phase !== 'playing') ? '自动拍点' : `${bpm} BPM`;
    }
    function adoptBeats(points) {
      return chart.adopt(arrange(points,level,rate,rhythm && difficulty,flow),rate);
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

    function showTrack(state) {
      selectSong(state);
      tap.hidden = !state?.playing || state.loading || !!level || phase === 'over';
      resume.disabled = !!track && (!state || state.loading);
      const label = state ? [state.title || '未知曲目', state.artist].filter(Boolean).join(' · ') : '未连接播放器';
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
      list.innerHTML = levels.filter(item=>item.chapter === chapter).map(({id,title,artist,recordId}) =>
        `<button data-level="${id}"><i class="mk-jacket" data-art="${id%4}" style="${jacket(id)}" aria-hidden="true"></i><span><strong>${title}</strong><small>${artist}</small></span><em>${(records[recordId]?.score || records[recordId]?.clear) ? (records[recordId].clear ? '✓ ' : '') + Number(records[recordId].score) : '›'}</em></button>`).join('');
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
      const unavailable = next === 'unavailable';
      const paused = next === 'paused', ready = next === 'ready', picking = next === 'pick';
      pause.disabled = true;
      count.hidden = true;
      cover.hidden = false;
      roll.hidden = !paused;
      board.scrollTop = cover.scrollTop = 0;
      const art = $('.mk-cover section > .mk-jacket');
      art.hidden = !level;
      if (level) { art.dataset.art = level.id%4; art.style.cssText = jacket(level.id); }
      $('.mk-cover section > svg').toggleAttribute('hidden',!!level);
      cover.dataset.phase = next;
      panel.classList.toggle('selecting',ready || picking || unavailable);
      const failed = next==='over' && misses===missLimit;
      summary.hidden = !(clear || failed) || !(hits+misses);
      if (!summary.hidden) {
        summary.firstElementChild.textContent = accuracy.textContent;
        summary.lastElementChild.textContent = 'PERFECT  '+perfects+'    GOOD  '+(hits-perfects)+'    MISS  '+misses;
      }
      $('.mk-cover h2').textContent = ready ? '月光琴阶' : picking ? level.title : paused ? '已暂停' : reason;
      $('.mk-cover p').textContent = ready ? (reason || instructions()) :
        unavailable ? '点按重试播放，或返回选曲更换音源。' :
        next === 'recover' ? '可以从当前进度接上，或重新选曲。' : paused || picking ? reason :
        `${score} 分 · 最长 ${longest} 连击`+(failed ? `\n累计 ${missLimit} 次 MISS` : clear ? `\n命中 ${hits} · 完美 ${perfects}` : '');
      modes.hidden = library.hidden = !ready;
      difficultyBar.hidden = !ready;
      if (ready) renderChapter();
      launch.hidden = !picking || !selection;
      retry.hidden = !['over','recover','unavailable'].includes(next) || !replay;
      retry.textContent = unavailable ? '重新加载' : '再来一遍';
      resume.textContent = next === 'recover' ? '从当前位置开始' : '继续';
      nextLevel.hidden = !clear || !level || level.id+1 >= levels.length;
      restart.hidden = !paused || !replay;
      resume.hidden = !paused && next !== 'recover';
      reset.hidden = ready;
      $('#mkActions').hidden = !ready;
      tempo.hidden = picking || !!level || next === 'over' || unavailable;
      tempoLabel();
      showTrack(music?.current());
      if (picking || next === 'over' || unavailable) tap.hidden = true;
    }
    function save(clear = false) {
      if (!score && !(clear && level)) return;
      best = Math.max(best, score);
      bestEl.textContent = best;
      const rec = getRecord(), patch = {bestScore:best,bestCombo:Math.max(rec.bestCombo || 0,longest)};
      if (level) {
        const id = level.recordId, records = rhythm ? rec.rhythmLevels?.[difficulty.id] : rec.levels;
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
      clearTimeout(countdown);
      clearTimeout(checkpoint);
      hideAt = 0;
      feedback.hidden = true;
      clearTimeout(waitTimer);
      clearTimeout(loadLimit);
      music?.cancelSearch();
      cancelAnimationFrame(frame);
      board.classList.remove('performing');
      view.stop(lastTime);
      const state = music?.current();
      const owns = startedHere && state && state.id === track && state.generation === generation;
      const cancelSource = phase === 'starting' && state?.loading;
      startedHere = false;
      phase = next;
      if (owns && (state.playing || cancelSource)) music.pause();
      music?.cancelPlay();
      save(clear);
      if (next !== 'paused' && next !== 'recover') track = null;
      if (next === 'ready') {
        level = selection = replay = null;
        resetScore();
      }
      if (next !== 'closed') menu(next, reason, clear);
    }
    function finish() { stop('over',level ? '关卡完成' : '演奏完成',true); }
    const clock = () => track ? music.time() : performance.now()/1000;
    const early = () => rhythm ? difficulty.window*rate : travel;
    function refresh(time,now) {
      // New keys enter above the viewport. Remove resolved notes individually,
      // including chords hit in reverse order and taps inside a sustained note.
      for (let i=notes.length-1;i>=0;i--) {
        if (!notes[i].done || now < notes[i].retire) continue;
        view.remove(notes[i]);
        notes.splice(i,1);
      }
      while (chart.peek() < duration && chart.peek() <= time+travel*1.48) {
        for (const note of chart.next()) {
          notes.push(note);
          view.add(note,time,rate,now);
        }
      }
      view.lights(notes,time,early(),!rhythm);
    }
    function tick(frameStamp) {
      if (phase !== 'playing') return;
      const now = performance.now();
      if (hideAt && now>=hideAt) {
        hideAt = 0;
        feedback.hidden = true;
      }
      const status = timeline.update(now,clock());
      if (status === 'seek') return stop('paused','播放位置已跳转，点继续接上');
      const time = timeline.read(now);
      if (status === 'stall') {
        // A blocked main thread cannot deliver input. Skip only notes whose
        // window was lost, leaving the score and the player's clock alone.
        gesture.cancel();
        const recover = time+.12*rate;
        for (const n of notes) if (n.time < recover) n.done = true;
        if (chart.peek() < recover) chart.skip(recover);
      }
      lastTime = time;
      gesture.tick(time);
      const beforeMiss = misses;
      const late = rhythm ? (difficulty.window+.045)*rate : travel*.15;
      for (const note of notes) {
        if (note.done || note.held || time-note.time <= late) continue;
        note.done = true;
        if (++misses===missLimit) break;
      }
      if (misses!==beforeMiss) {
        if (combo) comboEl.textContent = combo = 0;
        showMisses();
        if (misses===missLimit) {
          updateAccuracy();
          return stop('over','演奏失败');
        }
        judge('MISS');
      }
      if (time >= duration) return finish();
      refresh(time,now);
      // A beat map can end well before the outro. Only the player ends the song.
      // WAAPI samples the document timeline at the frame boundary. The
      // callback can run later, especially while the tavern is rendering.
      view.sync(timeline.read(frameStamp),now,rate);
      frame = requestAnimationFrame(tick);
    }
    function begin(state, continuing) {
      clearTimeout(loadLimit);
      phase = 'playing';
      $('.mk-track span').textContent = rhythm ? difficulty.name : flow.name;
      board.classList.toggle('performing',rhythm);
      count.hidden = cover.hidden = true;
      roll.hidden = false;
      rate = state?.playbackRate || 1;
      duration = state?.duration || Infinity;
      measure();
      const now = performance.now();
      lastTime = clock();
      timeline = root.SeleneMoonChart.clock(now,lastTime,rate);
      const points = track && arrange(beats,level,rate,rhythm && difficulty,flow);
      const fallback = level ? level.bpm + (rhythm ? 0 : flow.extra) : bpm;
      tempoBpm = fallback * (rhythm && (!track || !manual) ? difficulty.density : 1);
      const lead = track ? (continuing ? .8 : rhythm ? 1.4 : 1) : rhythm ? 1.65 : Math.min(1.05,69/bpm);
      const start = lastTime+lead*rate;
      chart = root.SeleneMoonChart.sequence({
        points:points || null, start, origin:track ? (level ? 0 : anchor ?? 0) : start,
        bpm:tempoBpm, rate, difficulty:rhythm && difficulty, duration, seed:(level?.id ?? 0)+1,
      });
      if (!continuing && chart.peek() >= duration && start >= duration) return stop('over','已到曲尾');
      const velocity = rhythm ? difficulty.step : flow.step;
      // Projected top edge at 36 degrees is ~1.95 lane heights above
      // the keys. Leave a little headroom for the note cap.
      travel = (rhythm ? 205 : 107)*rate/velocity;
      for (const note of notes) view.remove(note);
      notes.length = 0;
      view.begin(lastTime,velocity,rate,now);
      refresh(lastTime,now);
      tempoLabel();
      if (!points) speed.textContent = (level ? '备用 ' : '')+Math.round(tempoBpm)+' BPM';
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
        menu('pick',`第 ${item.id+1} 关 · ${item.artist}\n${rhythm ? difficulty.name+'演奏' : flow.name+'点按'} · 累计 ${missLimit} 次 MISS 失败`);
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
    async function connect(token, continuing, rewind, direct = false) {
      if (operation !== token) return;
      phase = 'starting';
      $('.mk-count strong').textContent = '♫';
      loadingLabel.textContent = '正在准备…';
      if (!track) return begin(null, continuing);
      cancelLoad.hidden = false;
      // playTrack accepts a request before the player probes its sources.
      // Bound the whole operation, including promises that never settle.
      loadLimit = setTimeout(() => {
        if (operation === token && phase === 'starting') stop('unavailable','音源加载超时');
      },60000);
      try {
        let state = music.refresh();
        let playRequested = false;
        const restarting = !continuing && (rewind || !!level);
        if (level && !continuing && selection.matches(state)) track = state.id;
        if (level && !continuing && !selection.matches(state)) {
          track = 'pending-level';
          startedHere = true;
          await selection.play();
        } else {
          if (state?.id !== track) throw Error();
          // On an explicit retry, let play() use the click before any await.
          // The live position check below still verifies the song start.
          if (restarting && !state.loading && (!direct || state.playing)) {
            startedHere = true;
            // Some players restore a saved position during play(), overriding
            // this first seek. Verify against live playback below.
            await music.rewind(track).catch(() => {});
            if (operation !== token) return;
          }
          state = music.current();
          if (state?.id !== track) throw Error();
          if (!state.playing && !state.loading) {
            startedHere = playRequested = true;
            await music.play(track);
          }
        }
        if (operation !== token) return;
        let idleSince, lastRead = 0;
        let analyzeUntil, firstPlaying, confirmedAt, retried = false, reloaded = false;
        const later = () => { waitTimer = setTimeout(ready,100); };
        async function ready() {
          if (token !== operation) return;
          try {
            const now = performance.now();
            // Trust playback events while buffering. A low-frequency snapshot
            // also covers WebViews that skipped the final ready event.
            let current = music.current();
            if (now-lastRead >= 1000 || (restarting && !analyzeUntil && current?.playing && !current.loading)) {
              lastRead = now;
              current = music.refresh(true);
            }
            if (operation !== token) return;
            if (level && !continuing && selection.matches(current)) replay.id = track = current.id;
            if (current && current.id !== track && track !== 'pending-level') return stop('ready','已切换歌曲');
            if (current?.id === track && current.loading) {
              idleSince = confirmedAt = firstPlaying = analyzeUntil = null;
              const label = 'Selene 正在加载音源…';
              if (loadingLabel.textContent !== label) loadingLabel.textContent = label;
              return later();
            }
            if (current?.id !== track || !current.playing || !current.duration) {
              idleSince ??= now;
              // playTrack can be accepted and then go idle. Check a fresh
              // snapshot before one recovery attempt, never resume another song.
              if (!playRequested && startedHere && !firstPlaying && !analyzeUntil &&
                  now-idleSince>=600 && current?.id===track && !current.playing) {
                const live = music.refresh(true);
                if (operation!==token) return;
                if (live?.id===track && !live.loading && !live.playing && (!level || selection.matches(live))) {
                  playRequested = true;
                  loadingLabel.textContent = '正在启动播放…';
                  await music.play(track);
                  if (operation!==token) return;
                  idleSince = null;
                }
              } else if (now-idleSince >= (playRequested && current?.duration && !current.playing ? 1200 : 10000)) {
                return stop('unavailable','播放器未开始播放');
              }
              return later();
            }
            idleSince = null;
            selectSong(current);
            if (restarting && analyzeUntil == null) {
              firstPlaying ??= now;
              const elapsed = now-firstPlaying;
              const atStart = music.time() <= .65 + Math.min(elapsed,650)/1000*(current.playbackRate || 1);
              if (!atStart) {
                confirmedAt = null;
                loadingLabel.textContent = '正在返回曲头…';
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
            if (level && analyzing && now < analyzeUntil) {
              if (loadingLabel.textContent !== '正在识别拍点…') loadingLabel.textContent = '正在识别拍点…';
              return later();
            }
            begin(current,continuing);
          } catch {
            if (operation === token) stop('unavailable','播放失败，请重新选曲');
          }
        }
        ready();
      } catch {
        if (operation === token) stop('unavailable','播放失败，请重新选曲');
      }
    }
    function start(id, continuing = false, rewind = false) {
      if (document.hidden || ['starting','playing','counting','closed'].includes(phase)) return;
      const direct = phase === 'unavailable';
      const token = ++operation;
      effects.clear();
      panel.classList.remove('selecting');
      track = id || null;
      cover.hidden = true;
      roll.hidden = true;
      count.hidden = false;
      cancelLoad.hidden = true;
      if (continuing) return connect(token,true,false);
      if (!rewind) initialBpm = bpm;
      else bpm = initialBpm;
      replay = {id:track};
      resetScore();
      phase = 'counting';
      for (const note of notes) view.remove(note);
      notes.length = 0;
      view.lights(notes,0,0,true);
      if (direct) return connect(token,false,rewind,true);
      loadingLabel.textContent = rhythm ? difficulty.name+' · 落到键面时点按' : '准备好，先点最下方浅色键';
      let remaining = 3;
      function step() {
        if (operation !== token) return;
        if (!remaining) return connect(token,false,rewind);
        const number = $('.mk-count strong');
        number.textContent = remaining--;
        if (!reduced?.matches) number.animate?.([
          {opacity:.55,transform:'scale(1.22)'},{opacity:1,transform:'scale(1)'}
        ],{duration:210,easing:'ease-out'});
        countdown = setTimeout(step,1000);
      }
      step();
    }
    function eventTime(event) {
      const now = performance.now();
      const delay = now-event.timeStamp;
      return timeline.read(delay >= 0 && delay < 180 ? event.timeStamp : now);
    }
    function hit(lane,event,x=lane,y=0) {
      const id = event.pointerId ?? event.code;
      if (gesture.has(id)) return;
      const time = eventTime(event);
      let best, distance = Infinity;
      for (const note of notes) {
        if (note.done || note.held || note.lane !== lane) continue;
        const delta = time-note.time;
        if (delta < -early() && (rhythm || event.target !== note.node)) break;
        if (delta > (rhythm ? difficulty.window*rate : travel*.15)) continue;
        // A direct touch on a free key selects that exact key. Pads and
        // keyboard take the bottom key, rhythm takes the nearest on this lane.
        if (!rhythm && event.target === note.node) { best = note; break; }
        if (best && !rhythm) continue;
        if (Math.abs(delta) < distance) { best = note; distance = Math.abs(delta); }
      }
      // Restore the small edge cushion of the earlier controls. Only fall
      // back across a divider when the touched lane has no playable note.
      if (!best && event.pointerId != null && Math.abs(x-lane) >= .36 && Math.abs(x-lane) <= .52) {
        const neighbor = lane + Math.sign(x-lane);
        for (const note of notes) {
          if (note.done || note.held || note.lane !== neighbor) continue;
          const delta = time-note.time;
          if (delta < -early() || delta > (rhythm ? difficulty.window*rate : travel*.15)) continue;
          if (!best || (rhythm && Math.abs(delta)<Math.abs(time-best.time))) best = note;
        }
        if (best) lane = neighbor;
      }
      if (!best) return effects.touch(lane);
      gesture.start(id,best,time,x,y,rate);
      if (best.held) {
        // Sustained keys already light up on contact. Avoid simultaneous
        // full-lane flashes and key scaling while the finger is down.
        best.node.classList.add('held');
        if (best.end>best.time) {
          // Judge at the input timestamp, but start the moving strip at the
          // current song position, including time spent in the input queue.
          const now = performance.now();
          view.hold(best,timeline.read(now),rate,now);
        }
        if (typeof id === 'number') {
          try { board.setPointerCapture(id); } catch { /* pointer already lifted */ }
        }
      }
      view.lights(notes,time,early(),!rhythm);
    }
    function scoreNote(note,delta,earlyRelease) {
      if (note.done) return;
      note.done = true;
      view.consume(note,earlyRelease);
      combo++;
      longest = Math.max(longest,combo);
      const perfect = Math.abs(delta) <= (rhythm ? difficulty.perfect : .15);
      // Let the contact ring carry sustained hits, with one short lane pulse.
      effects.strike(note.path?.at(-1) ?? note.lane,perfect,note.kind!=='tap' && note.kind!=='free');
      hits++;
      if (perfect) perfects++;
      score += perfect ? 150 : 100;
      judge(perfect ? 'PERFECT' : 'GOOD',delta);
      comboEl.textContent = combo;
      scoreEl.textContent = score;
      // Keep the original reward checkpoints, outside the input handler.
      if (combo%20 === 0) checkpoint = setTimeout(save,80);
      if (!track && combo%20 === 0 && bpm < 200) {
        bpm = Math.min(200,bpm+10);
        tempoBpm = bpm * (rhythm ? difficulty.density : 1);
        chart.tempo(tempoBpm);
        speed.textContent = Math.round(tempoBpm)+' BPM';
      }
    }
    function keydown(event) {
      if (phase !== 'playing' || event.altKey || event.ctrlKey || event.metaKey) return;
      if (!event.repeat && gesture.arrow(event.code,eventTime(event))) { event.preventDefault(); event.stopPropagation(); return; }
      const lane = ['KeyD','KeyF','KeyJ','KeyK'].indexOf(event.code);
      if (lane < 0 && event.code !== 'Space') return;
      event.preventDefault(); event.stopPropagation();
      if (!event.repeat) lane < 0 ? pause.click() : hit(lane,event);
    }
    function move(event) {
      if (!gesture.has(event.pointerId)) return;
      const samples = event.getCoalescedEvents?.();
      if (samples?.length) {
        for (const sample of samples) {
          gesture.move(event.pointerId,eventTime(sample),column(sample),height(sample));
          if (!gesture.has(event.pointerId)) return;
        }
        const last = samples[samples.length-1];
        if (last.clientX===event.clientX && last.clientY===event.clientY && last.timeStamp===event.timeStamp) return;
      }
      gesture.move(event.pointerId,eventTime(event),column(event),height(event));
    }
    function release(event) {
      const id = event.pointerId ?? event.code;
      if (!gesture.has(id)) return;
      if (event.type === 'pointerup') move(event);
      gesture.release(id,eventTime(event),event.type !== 'keyup' && event.type !== 'pointerup');
    }
    board.onkeyup = board.onpointerup = board.onpointercancel = release;
    board.onpointermove = move;
    board.onlostpointercapture = event => { if (event.target === board) release(event); };
    board.onpointerdown = event => {
      if (event.button !== 0 || phase !== 'playing' || cover.contains(event.target)) return;
      event.preventDefault();
      const x = column(event);
      const pad = pads.indexOf(event.target);
      const lane = pad >= 0 ? pad : event.target.dataset.lane != null ? Number(event.target.dataset.lane) : Math.round(x);
      if (lane >= 0 && lane < 4) hit(lane,event,x,height(event));
    };
    const unsubscribe = music?.subscribe(state => {
      if (phase === 'closed') return;
      if (phase === 'starting' && level && startedHere && selection.matches(state)) {
        track = replay.id = state.id;
      }
      if (track && ['playing','paused'].includes(phase)) {
        if (phase === 'playing' && lastTime >= duration-.35 && (state?.id !== track || !state?.playing)) return finish();
        if (state?.id !== track) return stop('ready',state ? '已切换歌曲' : '播放器已断开');
        const newRate = state.playbackRate || 1;
        if (phase === 'playing' && rate !== newRate) {
          timeline.change(performance.now(),newRate);
          rate = newRate;
        }
        if (state.generation !== generation) return stop('ready','播放源已更新，请重新开始');
        if (phase === 'playing' && (!state.playing || state.loading)) return stop('paused','播放器已暂停或缓冲中');
      }
      if (!document.hidden && phase !== 'playing' && phase !== 'counting') showTrack(state);
    });
    function back() {
      operation++;
      music?.cancelSearch();
      selection = replay = level = track = null;
      resetScore();
      menu('ready');
    }
    function hide() {
      if (document.hidden) stage.collapse();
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
    restart.onclick = retry.onclick = () => start(replay.id,false,true);
    pause.onclick = () => stop('paused',`${score} 分 · ${combo} 连击`);
    resume.onclick = () => start(track,true);
    cancelLoad.onclick = () => { if (phase === 'starting') stop('ready'); };
    reset.onclick = back;
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('keydown', keydown);
    menu('ready');
    return {
      destroy() {
        stage.destroy();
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
    desc: '160 首歌 · 自由点按与节奏演奏',
    gradient: 'linear-gradient(145deg,#958ae9,#35345e)',
    icon: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 2a10 10 0 1 0 12 13A9 9 0 0 1 10 2"/><path d="m17 2 1.5 4L23 7.5 18.5 9 17 13l-1.5-4L11 7.5 15.5 6z"/></svg>',
    formatStat: rec => rec?.bestScore ? `最高 ${rec.bestScore} 分 · ${rec.bestCombo} 连击` : '四轨点奏 · Selene 音乐',
    create: createMoonKeys,
  };
})(typeof window !== 'undefined' ? window : globalThis);
