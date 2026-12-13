// Pointer gestures and reusable visual feedback. Music belongs to Selene.
(function (root) {
  'use strict';

  // Positions use lane units, with the centre of D at 0 and K at 3.
  function createGesture(complete, highlight, follow) {
    const fingers = new Map();
    function drop(g,completed=false) {
      fingers.delete(g.id);
      g.note.held = false;
      highlight(g.pad,null,g.note,completed);
    }
    function finish(g,time) {
      drop(g,true);
      complete(g.note,g.delta,time<g.note.end);
    }
    function start(id,note,time,x,y,rate) {
      if (note.held || fingers.has(id)) return;
      const delta = (time-note.time)/rate;
      if (note.kind === 'free' || note.kind === 'tap') return complete(note,delta);
      const g = {id,note,x,y,delta,rate,pad:note.lane,leg:0};
      if (note.path) g.reach = Math.max(...note.path)-Math.min(...note.path);
      fingers.set(id,g);
      note.held = true;
      highlight(g.pad,note.kind,note);
    }
    function cross(g,time) {
      g.waiting = false;
      if (g.leg+1===g.note.gates.length) return finish(g,time);
      highlight(g.pad,null,g.note);
      g.pad = g.note.path[++g.leg];
      highlight(g.pad,g.note.kind,g.note);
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
      const dx = x-g.x;
      // Judge every sample, but paint only the latest position per frame.
      if (!note.path) {
        g.offset = dir*Math.max(0,Math.min(dx*dir,.32));
        if (dx*dir >= .23 && dx*dir > Math.abs(y-g.y)*.65 && time <= note.time+.32*rate) finish(g,time);
        return;
      }
      const target = note.gates[g.leg];
      const destination = note.path[g.leg+1];
      const progress = (dx-(g.pad-note.lane))*(destination-g.pad);
      if (progress < -.78 || progress > 1.45 || Math.abs(y-g.y)>1.25) return drop(g);
      g.offset = dir*Math.max(0,Math.min(dx*dir,g.reach));
      // An early touch must still be on the destination at the gate.
      g.waiting = false;
      if (progress < .65 || time > target+.19*rate) return;
      if (time < target-.19*rate) {
        g.waiting = typeof id === 'number';
        return;
      }
      cross(g,time);
    }
    function arrow(code,time) {
      const direction = code === 'ArrowLeft' ? -1 : code === 'ArrowRight' ? 1 : 0;
      if (!direction) return false;
      for (const g of fingers.values()) {
        const {note,pad,leg} = g;
        if (typeof g.id !== 'string' || note.kind==='hold') continue;
        const step = note.path ? note.path[leg+1]-pad : note.kind==='left' ? -1 : 1;
        if (step!==direction) continue;
        move(g.id,time,g.x+pad-note.lane+step,g.y);
        return true;
      }
      return false;
    }
    function tick(time) {
      for (const g of fingers.values()) {
        const {note,rate} = g;
        if (note.kind === 'hold') {
          if (time >= note.end) finish(g,time);
        } else if (time > (note.path ? note.gates[g.leg]+.19*rate : note.time+.32*rate)) {
          drop(g);
        } else if (g.waiting && time >= note.gates[g.leg]-.19*rate) {
          cross(g,time);
        }
        if (note.held && g.offset != null) {
          follow?.(note,g.offset);
          g.offset = null;
        }
      }
    }
    function release(id,time,cancelled) {
      const g = fingers.get(id);
      if (!g) return;
      if (!cancelled && g.note.kind === 'hold' && time >= g.note.end-.075*g.rate) finish(g,time);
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
    const beams = board.querySelectorAll('.mk-beams i');
    const lanes = [...board.querySelectorAll('.mk-fx i')].map((lane,i)=>[
      effect(lane.firstElementChild,[{opacity:.95},{opacity:0}],reduced?.matches ? 85 : 205),
      effect(lane.lastElementChild,[
        {opacity:1,transform:'scale(.55)'},
        {opacity:.95,transform:'translateY(-7px) scale(1.05)',offset:.35},
        {opacity:0,transform:'translateY(-26px) scale(1.2)'},
      ],235),
      effect(board.querySelectorAll('footer span')[i],[{transform:'scale(.95)'},{transform:'scale(1.015)',offset:.68},{transform:'scale(1)'}],145),
      effect(beams[i],[{opacity:.68},{opacity:0}],225),
      effect(lane.querySelector('u'),[
        {transform:'scale(.35)',opacity:1},
        {transform:'scale(.96)',opacity:.85,offset:.36},
        {transform:'scale(1.36)',opacity:0},
      ],255),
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
    const panel = board.parentNode;
    const pulse = effect(panel.querySelector('#mkCombo'),[
      {transform:'scale(1.14)'},{transform:'scale(1)'}],145);
    const points = effect(panel.querySelector('#mkScore'),[
      {transform:'translateY(-2px)'},{transform:'translateY(0)'}],135);
    const label = board.querySelector('.mk-feedback');
    const verdict = effect(label,[
      {opacity:1,transform:'scale(1.22)'},
      {transform:'scale(.97)',offset:.17},
      {transform:'scale(1)',offset:.31},
      {opacity:1,offset:.65},{opacity:0,transform:'translateY(-5px)'}],460);
    const missed = effect(label,[
      {opacity:.8,transform:'translateX(-12px)'},{opacity:1,transform:'none',offset:.22},
      {opacity:1,offset:.65},{opacity:0,transform:'none'}],460);
    function reward(miss) {
      if (reduced?.matches) return;
      if (miss) {
        verdict?.cancel();
        play(missed);
      } else {
        missed?.cancel();
        play(pulse);
        play(points);
        play(verdict);
      }
    }
    function touch(lane) {
      if (!reduced?.matches) play(lanes[lane][2]);
    }
    // Each contact stays on its original lane layer throughout the gesture.
    const contacts = [...board.querySelectorAll('.mk-contact')];
    const positions = [];
    function follow(note,offset) {
      const percent = Math.round(offset*1000)/10;
      if (positions[note.lane] === percent) return;
      positions[note.lane] = percent;
      contacts[note.lane].style.transform = 'translateX('+percent+'%)';
    }
    function contact(note,completed) {
      const light = contacts[note.lane];
      if (note.held) {
        light.classList.toggle('slide',note.kind!=='hold');
        light.classList.remove('settling');
        follow(note,0);
      } else if (completed && note.kind!=='hold') {
        // A flick may cross the last gate between two frames.
        light.classList.add('settling');
        follow(note,note.path ? note.path.at(-1)-note.lane : note.kind==='right' ? .32 : -.32);
      }
      light.classList.toggle('on',note.held);
    }
    function strike(lane,perfect,sustained) {
      const flashes = lanes[lane];
      play(flashes[0]);
      if (reduced?.matches) return;
      play(flashes[3]);
      if (!sustained) touch(lane);
      if (perfect) {
        play(flashes[1]);
        if (!sustained) play(flashes[4]);
      }
    }
    function clear() {
      pulse?.cancel();
      points?.cancel();
      verdict?.cancel();
      missed?.cancel();
      positions.length = 0;
      for (const light of contacts) {
        light.className = 'mk-contact';
        light.style.transform = '';
        light.getAnimations?.().forEach(animation=>animation.cancel());
      }
      for (const lane of lanes) for (const animation of lane) animation?.cancel();
    }
    return {touch,reward,strike,contact,follow,clear};
  }

  root.SeleneMoonTouch = {createGesture, createEffects};
})(window);
