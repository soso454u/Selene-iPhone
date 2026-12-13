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
        if (ctx && !samples.size) for (let i=0;i<4;i++) sample(i);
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

  // Positions use lane units, with the centre of D at 0 and K at 3.
  function createGesture(complete, highlight) {
    const fingers = new Map();
    function drop(g) {
      fingers.delete(g.id);
      g.note.held = false;
      highlight(g.pad,null,g.note);
    }
    function finish(g) {
      drop(g);
      complete(g.note,g.delta);
    }
    function start(id,note,time,x,y,rate) {
      if (note.held || fingers.has(id)) return;
      const delta = (time-note.time)/rate;
      if (note.kind === 'free' || note.kind === 'tap') return complete(note,delta);
      const g = {id,note,x,y,delta,rate,pad:note.lane,leg:0};
      fingers.set(id,g);
      note.held = true;
      highlight(g.pad,note.kind);
    }
    function move(id,time,x,y) {
      const g = fingers.get(id);
      if (!g) return;
      const {note,rate} = g;
      if (note.kind === 'hold') {
        if (Math.abs(x-g.x) > .78) drop(g);
        return;
      }
      const dir = note.kind === 'right' ? 1 : -1;
      const dx = (x-g.x)*dir;
      if (!note.path) {
        if (dx >= .23 && dx > Math.abs(y-g.y)*.65 && time <= note.time+.32*rate) finish(g);
        return;
      }
      const progress = time < note.turn ? Math.max(0,(time-note.time)/(note.turn-note.time))
        : 1+(time-note.turn)/(note.end-note.turn);
      if (Math.abs(dx-progress) > .85 || Math.abs(y-g.y) > 1.25) return drop(g);
      const target = g.leg ? note.end : note.turn;
      if (dx < g.leg+.65 || Math.abs(time-target) > .19*rate) return;
      if (g.leg) return finish(g);
      highlight(g.pad,null,g.note);
      g.pad = note.path[++g.leg];
      highlight(g.pad,note.kind);
    }
    function arrow(code,time) {
      const direction = code === 'ArrowLeft' ? 'left' : code === 'ArrowRight' ? 'right' : null;
      if (!direction) return false;
      for (const g of fingers.values()) {
        if (typeof g.id !== 'string' || direction !== g.note.kind) continue;
        move(g.id,time,g.x+(g.leg+1)*(direction==='left' ? -1 : 1),g.y);
        return true;
      }
      return false;
    }
    function tick(time) {
      for (const g of fingers.values()) {
        const {note,rate} = g;
        if (note.kind === 'hold') {
          if (time >= note.end) finish(g);
        } else if (time > (note.path ? (g.leg ? note.end : note.turn)+.19*rate : note.time+.32*rate)) {
          drop(g);
        }
      }
    }
    function release(id,time,cancelled) {
      const g = fingers.get(id);
      if (!g) return;
      if (!cancelled && g.note.kind === 'hold' && time >= g.note.end-.075*g.rate) finish(g);
      else drop(g);
    }
    return {start,move,release,arrow,tick,has:id=>fingers.has(id),cancel(){ for (const g of fingers.values()) drop(g); }};
  }

  // Allocate animations once per board. Rewind the existing effect on a trill.
  function createEffects(board,reduced) {
    function effect(node,frames,duration) {
      const animation = node.animate?.(frames,{duration,easing:'ease-out'});
      animation?.cancel();
      return animation;
    }
    const lanes = [...board.querySelectorAll('.mk-fx i')].map((lane,i)=>[
      effect(lane.firstElementChild,[{opacity:.7},{opacity:0}],reduced?.matches ? 85 : 170),
      effect(lane.lastElementChild,[
        {opacity:1,transform:'scale(.55)'},
        {opacity:.95,transform:'translateY(-7px) scale(1.05)',offset:.35},
        {opacity:0,transform:'translateY(-26px) scale(1.2)'},
      ],235),
      effect(board.querySelectorAll('footer span')[i],[{transform:'scale(.95)'},{transform:'scale(1.015)',offset:.68},{transform:'scale(1)'}],145),
    ]);
    function play(animation) {
      if (!animation) return;
      animation.currentTime = 0;
      animation.play();
    }
    function touch(lane) {
      play(lanes[lane][0]);
      if (!reduced?.matches) play(lanes[lane][2]);
    }
    function strike(lane,perfect) {
      touch(lane);
      if (!reduced?.matches) {
        lanes[lane][1]?.effect?.target?.style.setProperty('color',perfect ? '#fffadc' : 'currentColor');
        play(lanes[lane][1]);
      }
    }
    function clear() {
      for (const lane of lanes) for (const animation of lane) animation?.cancel();
    }
    return {touch,strike,clear};
  }

  root.SeleneMoonTouch = {createTones, createGesture, createEffects};
})(window);
