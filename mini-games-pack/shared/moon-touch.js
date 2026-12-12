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
