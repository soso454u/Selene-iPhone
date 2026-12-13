// Pointer gestures and reusable visual feedback. Music belongs to Selene.
(function (root) {
  'use strict';

  // Positions use lane units, with the centre of D at 0 and K at 3.
  function createGesture(complete, highlight) {
    const fingers = new Map();
    function drop(g,completed=false) {
      fingers.delete(g.id);
      g.note.held = false;
      highlight(g.pad,null,g.note,completed);
    }
    function finish(g) {
      drop(g,true);
      complete(g.note,g.delta);
    }
    function start(id,note,time,x,y,rate) {
      if (note.held || fingers.has(id)) return;
      const delta = (time-note.time)/rate;
      if (note.kind === 'free' || note.kind === 'tap') return complete(note,delta);
      const g = {id,note,x,y,delta,rate,pad:note.lane,leg:0};
      fingers.set(id,g);
      note.held = true;
      highlight(g.pad,note.kind,note);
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
      // Hold the current lane up to the corner. Both a quick flick at
      // the beat and a gradual transition must pass the same two gates.
      const target = g.leg ? note.end : note.turn;
      if (dx < g.leg-.78 || dx > g.leg+1.45 || Math.abs(y-g.y)>1.25) return drop(g);
      if (dx < g.leg+.65 || Math.abs(time-target) > .19*rate) return;
      if (g.leg) return finish(g);
      highlight(g.pad,null,g.note);
      g.pad = note.path[++g.leg];
      highlight(g.pad,note.kind,note);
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
      // Start at this frame instead of waiting for the next ready time.
      const stamp = animation.timeline?.currentTime;
      if (stamp!=null) animation.startTime = stamp;
      else {
        animation.currentTime = 0;
        animation.play();
      }
    }
    function touch(lane) {
      play(lanes[lane][0]);
      if (!reduced?.matches) play(lanes[lane][2]);
    }
    // One contact per starting lane. It crosses the centre of each
    // confirmed pad without sampling layout or writing on pointermove.
    const contacts = [...board.querySelectorAll('.mk-contact')];
    function contact(note,lane,completed) {
      const light = contacts[note.lane];
      if (completed && note.path) lane = note.path[2];
      let offset = lane-note.lane;
      if (completed && !note.path && note.kind!=='hold') offset = note.kind==='right' ? .32 : -.32;
      light.classList.toggle('slide',note.kind!=='hold');
      light.classList.toggle('moving',offset!==0);
      light.style.transform = 'translateX('+offset*100+'%)';
      light.classList.toggle('on',note.held);
    }
    function strike(lane,perfect,sustained) {
      if (sustained) {
        // The contact already supplies the release bloom.
        play(lanes[lane][0]);
        return;
      }
      touch(lane);
      if (!reduced?.matches) {
        lanes[lane][1]?.effect?.target?.style.setProperty('color',perfect ? '#fffadc' : 'currentColor');
        play(lanes[lane][1]);
      }
    }
    function clear() {
      for (const light of contacts) {
        light.className = 'mk-contact';
        light.style.transform = '';
        light.getAnimations?.().forEach(animation=>animation.cancel());
      }
      for (const lane of lanes) for (const animation of lane) animation?.cancel();
    }
    return {touch,strike,contact,clear};
  }

  root.SeleneMoonTouch = {createGesture, createEffects};
})(window);
