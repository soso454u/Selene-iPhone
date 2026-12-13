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
    function createTrail() {
      const trail = document.createElement('div');
      trail.className = 'mk-trail';
      trail.hidden = true;
      trail.innerHTML = '<i><u></u><span></span></i><i><u></u><b></b></i>';
      return trail;
    }
    // Keep the incoming trail on its moving sheet. Each starting lane owns
    // one clipped copy, so pressing or releasing never reparents nodes
    // under the scrolling layer.
    const holds = new Set();
    const ribbons = pads.map(()=>{
      const mask = document.createElement('div');
      const strip = document.createElement('div');
      const trail = createTrail();
      mask.className = 'mk-sustain';
      mask.hidden = true;
      strip.appendChild(trail);
      mask.appendChild(strip);
      roll.parentNode.insertBefore(mask,roll);
      return {mask,strip,trail};
    });
    function syncHold(state,time,rate,start) {
      const {strip,end,span,motion} = state;
      const progress = Math.min(1,Math.max(0,1-(end-time)/span));
      if (!motion) {
        strip.style.transform = 'translateY('+progress*100+'%)';
        return;
      }
      const speed = rate/span;
      const target = progress*1000;
      if (!start && motion.playbackRate===speed && Math.abs(motion.currentTime-target)<40*speed) return;
      motion.playbackRate = speed;
      motion.currentTime = target;
      if (start!=null) {
        if (motion.timeline?.currentTime!=null) motion.startTime = start-target/speed;
        else motion.play();
      }
    }
    function release(state) {
      if (!state.note.done) state.note.trail.hidden = false;
      state.note = null;
      holds.delete(state);
      state.motion?.cancel();
      state.mask.hidden = state.trail.hidden = true;
      state.mask.classList.remove('releasing','fading');
    }
    function hold(note,time,rate,now) {
      const state = ribbons[note.lane];
      if (!note.held) {
        if (state.note===note) release(state);
        return;
      }
      // A fast repeat can claim a lane before its previous fade ends.
      if (state.note) release(state);
      const {mask,strip,trail} = state;
      state.note = note;
      state.end = note.end;
      state.span = note.end-Math.min(time,note.time);
      // Limit the soft mask to the occupied lanes, especially at high DPR.
      mask.style.left = note.trail.style.left;
      mask.style.width = note.path ? '75%' : '25%';
      mask.style.height = state.span*velocity+'%';
      trail.className = note.trail.className;
      if (note.path) trail.style.setProperty('--turn',(note.end-note.turn)/state.span*100+'%');
      note.trail.hidden = true;
      mask.hidden = trail.hidden = false;
      if (!state.motion && strip.animate) {
        state.motion = strip.animate([{transform:'translateY(0)'},{transform:'translateY(100%)'}],
          {duration:1000,fill:'both',easing:'linear'});
      }
      holds.add(state);
      syncHold(state,time,rate,now);
    }

    let current, velocity, check, lastRate, active = 0, first;
    function allocate(layer) {
      const node = document.createElement('div');
      node.className = 'mk-note';
      const trail = createTrail();
      layer.appendChild(trail);
      layer.appendChild(node);
      const fade = node.animate?.([
        {opacity:1,transform:'translateY(-50%) scale(1)'},
        {opacity:0,transform:'translateY(-50%) scale(.76,.55)'},
      ],{duration:92,easing:'ease-out',fill:'forwards'});
      fade?.cancel();
      return {node,trail,fade};
    }
    function add(note,time,rate,now) {
      if (time-current.base >= Math.min(7,400/velocity)) {
        const spare = sheets.find(sheet=>sheet!==current && !sheet.count);
        if (spare) startSheet(spare,time,rate,now);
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
        trail.className = 'mk-trail '+note.kind;
        trail.style.left = (path ? Math.min(...path) : note.lane)*25+'%';
        trail.style.height = (note.end-note.time)*velocity+'%';
        if (path) {
          const turn = (note.end-note.turn)/(note.end-note.time);
          trail.style.setProperty('--turn',turn*100+'%');
          node.dataset.slide = 'linked';
        }
      }
      node.style.top = 'calc(var(--strike) - '+(note.time-current.base)*velocity+'%)';
      if (!trail.hidden) trail.style.top = 'calc(var(--strike) - '+(note.end-current.base)*velocity+'%)';
    }
    function consume(note,earlyRelease) {
      const state = ribbons[note.lane];
      if (state.note===note) {
        // Early releases still have visible geometry. Let the same strip
        // keep moving under the mask as it fades, then retire it normally.
        note.node.hidden = true;
        state.mask.classList.add('releasing');
        if (earlyRelease) state.mask.classList.add('fading');
        note.retire = performance.now()+(reduced?.matches ? 0 : 160);
        return;
      }
      note.trail.hidden = true;
      if (note.fade && !reduced?.matches && (note.kind==='free' || note.kind==='tap')) {
        note.node.classList.add('resolved');
        note.node.removeAttribute('data-lit');
        note.fade.play();
        note.retire = performance.now()+95;
      } else note.node.hidden = true;
    }
    function remove(note) {
      if (ribbons[note.lane].note===note) release(ribbons[note.lane]);
      if (note.retire && (note.kind==='tap' || note.kind==='free')) note.fade?.cancel();
      const {node,trail} = note;
      if (!node.hidden) node.hidden = true;
      if (!trail.hidden) trail.hidden = true;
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
    function startSheet(sheet,time,rate,now) {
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
      if (sheet.motion) {
        sheet.motion.playbackRate = rate;
        // Anchor each layer to the exact timestamp used for its media base.
        // A pending play() alone can choose a different frame on each handoff.
        if (sheet.motion.timeline?.currentTime!=null) sheet.motion.startTime = now;
      }
    }
    function begin(time,speed,rate,now) {
      velocity = speed/rate;
      check = 0;
      startSheet(sheets[0],time,rate,now);
    }
    function sync(time,now,rate) {
      const correct = now >= check || rate !== lastRate;
      if (holds.size && (!current.motion || correct)) {
        for (const state of holds) {
          // A fading WAAPI strip can finish on its own clock. Never seek it back.
          if (!state.note.done || !state.motion) syncHold(state,time,rate);
        }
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
      for (const state of holds) release(state);
      for (const sheet of sheets) {
        if (sheet.count) sheet.layer.style.transform = transform(time-sheet.base);
        park(sheet);
      }
    }
    return {begin,add,consume,remove,lights,sync,stop,hold};
  }
  root.SeleneMoonRoll = {createRoll};
})(window);
