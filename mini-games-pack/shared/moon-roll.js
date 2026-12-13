(function (root) {
  'use strict';

  function createRoll(roll,pads) {
    // Alternate two short rolls. A roll is reset only after every note on
    // it has retired. Visible notes never have to be repositioned in bulk.
    const sheets = [0,1].map(()=>{
      const layer = document.createElement('div');
      layer.className = 'mk-sheet';
      roll.appendChild(layer);
      return {layer,pool:[],count:0};
    });
    const reduced = root.matchMedia?.('(prefers-reduced-motion: reduce)');
    const light = `<svg viewBox="0 0 60 400" preserveAspectRatio="none" aria-hidden="true">
      <path fill="#50dfed" opacity=".38" d="M30 4C-23 168 69 208 30 400C105 229 14 177 30 4"/>
      <path fill="#b3a1ff" opacity=".48" d="M30 4C91 100 -23 266 30 400C3 242 103 125 30 4"/>
      <path fill="#8ffff5" opacity=".82" d="M30 4C-20 176 69 211 30 400C84 212 -12 174 30 4"/>
      <path fill="none" stroke="#bffff9" stroke-width="1.6" d="M30 4C-18 154 92 264 30 400M30 4C88 138 -17 264 30 400"/>
      <path fill="#fff" d="M30 -6Q31 7 43 8Q31 9 30 23Q29 9 17 8Q29 7 30 -6M29 146l2 9 7 2-7 2-2 9-2-9-7-2 7-2zM48 285l1 6 5 1-5 1-1 6-1-6-5-1 5-1z"/>
    </svg>`;
    // The live ribbon shares the perspective of the notes but stays anchored
    // to the pad. Only its remaining length changes, including on rate changes.
    const holds = new Set();
    function shrink(element,axis) {
      const animation = element.animate?.([
        {transform:axis+'(1)'},{transform:axis+'(0)'},
      ],{duration:1000,fill:'both',easing:'linear'});
      animation?.cancel();
      return animation;
    }
    const ribbons = pads.map((pad,lane)=>{
      const ribbon = document.createElement('div');
      ribbon.className = 'mk-sustain';
      ribbon.innerHTML = light;
      ribbon.hidden = true;
      ribbon.style.left = lane*25+'%';
      roll.parentNode.insertBefore(ribbon,roll);
      const meter = document.createElement('em');
      pad.appendChild(meter);
      return {ribbon,meter};
    });
    function syncHold(state,time,rate,start=false) {
      const {ribbon,meter,end,span,animations} = state;
      const remaining = Math.min(1,Math.max(0,(end-time)/span));
      if (!animations) {
        ribbon.style.transform = 'scaleY('+remaining+')';
        meter.style.transform = 'scaleX('+remaining+')';
        return;
      }
      const target = (1-remaining)*1000;
      const speed = rate/span;
      if (!start && speed === animations[0].playbackRate &&
          Math.abs(animations[0].currentTime-target)<40*speed) return;
      for (const animation of animations) {
        animation.playbackRate = speed;
        animation.currentTime = target;
        if (start) animation.play();
      }
    }
    function hold(note,time,rate) {
      const state = ribbons[note.lane];
      const {ribbon,meter} = state;
      ribbon.hidden = !note.held;
      note.trail.hidden = note.held;
      if (!note.held) {
        holds.delete(state);
        state.animations?.forEach(animation=>animation.cancel());
        return;
      }
      // Reuse two compositor transforms per lane. No per-frame style writes
      // on WebKit with Web Animations, even when the main thread is busy.
      if (!state.animations && ribbon.animate) {
        state.animations = [shrink(ribbon,'scaleY'),shrink(meter,'scaleX')];
      }
      state.end = note.end;
      state.span = Math.max(.001,note.end-Math.min(time,note.time));
      ribbon.style.height = state.span*velocity+'%';
      holds.add(state);
      syncHold(state,time,rate,true);
    }
    // Two curves meet exactly on the middle beat even on uneven pulses.
    function slide(trail,turn) {
      let svg = trail.querySelector('.mk-arc');
      if (!svg) {
        trail.insertAdjacentHTML('beforeend',`<svg class="mk-arc" viewBox="0 0 300 400" preserveAspectRatio="none" aria-hidden="true">
          <path fill="#ee77ff" opacity=".36"/>
          <path fill="#ffcbec" opacity=".48"/>
          <path fill="none" stroke="#ffeaff" stroke-width="2.4"/>
          <path fill="none" stroke="#efacff" stroke-width="1.8"/>
        </svg>`);
        svg = trail.lastElementChild;
      }
      const mid = turn*400, rest = 400-mid;
      const arc = (a,b)=>`M250 0 C${250+a} ${mid*.42} ${172+b} ${mid*.68} 150 ${mid}
        S${50-a} ${400-rest*.42} 50 400`;
      const [body,glint,edge,core] = svg.children;
      const strip = width=>arc(width,0)+`C${72+width} ${400-rest*.42} 160 ${mid+rest*.32} 150 ${mid}
        C140 ${mid*.68} ${228-width} ${mid*.42} 250 0Z`;
      body.setAttribute('d',strip(32));
      glint.setAttribute('d',strip(4));
      edge.setAttribute('d',arc(21,-5));
      core.setAttribute('d',arc(-23,7));
    }

    let current, velocity, check, lastRate, active = 0, first;
    function allocate(layer) {
      const node = document.createElement('div');
      node.className = 'mk-note';
      const trail = document.createElement('div');
      trail.className = 'mk-trail';
      trail.innerHTML = '<span></span><b>◆</b>';
      layer.appendChild(trail);
      layer.appendChild(node);
      const fade = node.animate?.([
        {opacity:1,transform:'translateY(-50%) scale(1)'},
        {opacity:0,transform:'translateY(-50%) scale(.76,.55)'},
      ],{duration:92,easing:'ease-out',fill:'forwards'});
      fade?.cancel();
      return {node,trail,fade};
    }
    function add(note,time,rate) {
      if (time-current.base >= Math.min(7,400/velocity)) {
        const spare = sheets.find(sheet=>sheet!==current && !sheet.count);
        if (spare) startSheet(spare,time,rate);
      }
      const {node,trail} = Object.assign(note,current.pool.pop() || allocate(current.layer));
      note.sheet = current;
      current.count++;
      node.hidden = false;
      node.dataset.lane = note.lane;
      node.dataset.kind = note.kind;
      node.style.left = note.lane*25+'%';
      node.style.backgroundImage = note.kind==='free' ? '' : root.SeleneMoonArt[note.kind];
      node.textContent = note.kind==='hold' ? '按住' : '';
      trail.hidden = note.end === note.time;
      if (!trail.hidden) {
        const path = note.path;
        if (!path && !trail.querySelector('svg:not(.mk-arc)')) trail.insertAdjacentHTML('beforeend',light);
        trail.className = 'mk-trail '+note.kind;
        trail.style.left = (path ? Math.min(...path) : note.lane)*25+'%';
        trail.style.height = (note.end-note.time)*velocity+'%';
        if (path) {
          const turn = (note.end-note.turn)/(note.end-note.time);
          slide(trail,turn);
          trail.style.setProperty('--turn',turn*100+'%');
          trail.firstElementChild.textContent = note.kind==='left' ? '‹‹' : '››';
          node.dataset.slide = 'linked';
        }
      }
      node.style.top = 'calc(var(--strike) - '+(note.time-current.base)*velocity+'%)';
      if (!trail.hidden) trail.style.top = 'calc(var(--strike) - '+(note.end-current.base)*velocity+'%)';
    }
    function consume(note) {
      note.trail.hidden = true;
      if (note.fade && !reduced?.matches && (note.kind==='free' || note.kind==='tap')) {
        note.node.classList.add('resolved');
        note.node.removeAttribute('data-lit');
        note.fade.play();
        note.retire = performance.now()+95;
      } else note.node.hidden = true;
    }
    function remove(note) {
      if (note.retire) note.fade.cancel();
      const {node,trail} = note;
      node.hidden = trail.hidden = true;
      node.removeAttribute('data-next');
      node.removeAttribute('data-lit');
      node.removeAttribute('data-slide');
      node.className = 'mk-note';
      const sheet = note.sheet;
      sheet.pool.push({node,trail,fade:note.fade});
      if (!--sheet.count && sheet!==current) park(sheet);
    }
    function lights(notes,time,early,free) {
      let mask = 0, next;
      for (const note of notes) {
        if (note.done || note.held) continue;
        next ??= note;
        if (free && note !== next) continue;
        if (note.time-time > early) break;
        if (!note.lit) {
          note.node.setAttribute('data-lit','');
          note.lit = true;
        }
        mask |= 1<<note.lane;
      }
      if (next !== first) {
        first?.node.removeAttribute('data-next');
        first = next;
        first?.node.setAttribute('data-next','');
      }
      if (mask === active) return;
      for (let i=0;i<4;i++) if ((mask^active)&(1<<i)) pads[i].classList.toggle('active',!!(mask&(1<<i)));
      active = mask;
    }
    const transform = seconds => 'translate3d(0,'+seconds*velocity+'%,0)';
    function park(sheet) {
      sheet.motion?.cancel();
      sheet.layer.style.willChange = '';
    }
    function startSheet(sheet,time,rate) {
      current = sheet;
      sheet.base = time;
      sheet.layer.style.willChange = 'transform';
      sheet.layer.style.transform = transform(0);
      if (sheet.motion && sheet.velocity === velocity) {
        sheet.motion.currentTime = 0;
        sheet.motion.play();
      } else {
        sheet.velocity = velocity;
        const frames = [{transform:transform(0)},{transform:transform(24)}];
        sheet.motion = sheet.layer.animate?.(frames,{duration:24000,easing:'linear',fill:'both'});
      }
      if (sheet.motion) sheet.motion.playbackRate = rate;
    }
    function begin(time,speed,rate) {
      velocity = speed/rate;
      check = 0;
      startSheet(sheets[0],time,rate);
    }
    function sync(time,now,rate) {
      const correct = now >= check || rate !== lastRate;
      if (holds.size && (!current.motion || correct)) {
        for (const state of holds) syncHold(state,time,rate);
      }
      if (!correct && current.motion) return;
      lastRate = rate;
      check = now+200;
      for (const sheet of sheets) {
        if (sheet.count) correctSheet(sheet,time,rate);
      }
    }
    function correctSheet({motion,layer,base},time,rate) {
      if (!motion) {
        layer.style.transform = transform(time-base);
        return;
      }
      const error = time-base-motion.currentTime/1000;
      if (Math.abs(error)>.25*rate) {
        motion.currentTime = (time-base)*1000;
        motion.playbackRate = rate;
        return;
      }
      // Do not chase sub-frame sampling jitter with frequent rate changes.
      const speed = Math.abs(error)<.012*rate ? rate :
        rate+Math.max(-.06*rate,Math.min(.06*rate,error*3));
      if (Math.abs(speed-motion.playbackRate)>.01 || (speed===rate && motion.playbackRate!==rate)) {
        if (motion.updatePlaybackRate) motion.updatePlaybackRate(speed);
        else motion.playbackRate = speed;
      }
    }
    function stop(time) {
      for (const sheet of sheets) {
        if (sheet.count) sheet.layer.style.transform = transform(time-sheet.base);
        park(sheet);
      }
    }
    return {begin,add,consume,remove,lights,sync,stop,hold};
  }
  root.SeleneMoonRoll = {createRoll};
})(window);
