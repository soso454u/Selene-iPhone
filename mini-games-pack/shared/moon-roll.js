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
    // Move the original, full-size trail past the key. The stationary mask
    // consumes played portions without squeezing the cap or either corner.
    const holds = new Set();
    const ribbons = pads.map(()=>{
      const mask = document.createElement('div');
      const strip = document.createElement('div');
      mask.className = 'mk-sustain';
      mask.hidden = true;
      mask.appendChild(strip);
      roll.parentNode.insertBefore(mask,roll);
      return {mask,strip};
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
    function hold(note,time,rate,now) {
      const state = ribbons[note.lane];
      const {mask,strip} = state;
      const trail = note.trail;
      // A fast repeat can claim a lane before its previous fade ends.
      if (note.held && state.note?.done) hold(state.note);
      mask.hidden = !note.held;
      mask.classList.remove('releasing');
      if (!note.held) {
        if (note.done) trail.hidden = true;
        state.note = null;
        holds.delete(state);
        state.motion?.cancel();
        trail.style.top = state.top;
        trail.style.height = state.height;
        if (note.path) trail.style.setProperty('--turn',state.turn);
        note.sheet.layer.appendChild(trail);
        return;
      }
      state.note = note;
      if (note.path) state.turn = trail.style.getPropertyValue('--turn');
      state.top = trail.style.top;
      state.height = trail.style.height;
      state.end = note.end;
      state.span = note.end-Math.min(time,note.time);
      mask.style.height = state.span*velocity+'%';
      strip.appendChild(trail);
      trail.style.top = '0';
      trail.style.height = '100%';
      if (note.path) trail.style.setProperty('--turn',(note.end-note.turn)/state.span*100+'%');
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
      const trail = document.createElement('div');
      trail.className = 'mk-trail';
      trail.innerHTML = '<i><u></u><span></span></i><i><u></u><b></b></i>';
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
    function consume(note) {
      const state = ribbons[note.lane];
      if (state.note===note) {
        // Early releases still have visible geometry. Let the same strip
        // keep moving under the mask as it fades, then retire it normally.
        note.node.hidden = true;
        state.mask.classList.add('releasing');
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
      if (ribbons[note.lane].note===note) hold(note);
      if (note.retire) note.fade?.cancel();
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
      for (const state of holds) hold(state.note);
      for (const sheet of sheets) {
        if (sheet.count) sheet.layer.style.transform = transform(time-sheet.base);
        park(sheet);
      }
    }
    return {begin,add,consume,remove,lights,sync,stop,hold};
  }
  root.SeleneMoonRoll = {createRoll};
})(window);
