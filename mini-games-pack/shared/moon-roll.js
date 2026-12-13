// One compositor animation for the whole stave. Only new notes need layout.
// Keep the layer bounded by moving its origin occasionally, never on a hit.
(function (root) {
  'use strict';

  function createRoll(roll,pads) {
    // Derive the pad height, perspective origin, flash and note centres from
    // the same percentage, including in a scaled phone or rotated WebView.
    const strike = 93;
    roll.closest('.mk-board').style.setProperty('--strike',strike+'%');
    const pool = [];
    const symbols = {free:'✧',tap:'●',hold:'按住',left:'←',right:'→'};
    let base, velocity, motion, check, active = 0, first;
    function allocate() {
      const node = document.createElement('div');
      node.className = 'mk-note';
      const trail = document.createElement('div');
      trail.className = 'mk-trail';
      trail.innerHTML = '<span></span><b>◆</b>';
      roll.appendChild(trail);
      roll.appendChild(node);
      return {node,trail};
    }
    function position(note) {
      const center = strike-(note.time-base)*velocity;
      note.node.style.top = center+'%';
      if (note.end > note.time) note.trail.style.top = (center-(note.end-note.time)*velocity)+'%';
    }
    function add(note) {
      const {node,trail} = pool.pop() || allocate();
      note.node = node;
      note.trail = trail;
      node.hidden = false;
      node.dataset.lane = note.lane;
      node.dataset.kind = note.kind;
      node.style.left = note.lane*25+'%';
      node.textContent = symbols[note.kind];
      trail.hidden = note.end === note.time;
      if (!trail.hidden) {
        const path = note.path;
        trail.className = 'mk-trail '+note.kind;
        trail.style.left = (path ? Math.min(...path) : note.lane)*25+'%';
        trail.style.height = (note.end-note.time)*velocity+'%';
        if (path) {
          const turn = (note.end-note.turn)/(note.end-note.time)*100+'%';
          trail.style.setProperty('--turn',turn);
          trail.firstElementChild.textContent = symbols[note.kind];
          node.dataset.slide = 'linked';
        }
      }
      position(note);
    }
    function remove(note) {
      const {node,trail} = note;
      node.hidden = trail.hidden = true;
      node.removeAttribute('data-next');
      node.removeAttribute('data-lit');
      node.removeAttribute('data-slide');
      node.className = 'mk-note';
      pool.push({node,trail});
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
    function begin(time,speed,rate) {
      base = time;
      velocity = speed/rate;
      check = 0;
      roll.style.willChange = 'transform';
      roll.style.transform = transform(0);
      motion = roll.animate?.([{transform:transform(0)},{transform:transform(16)}],
        {duration:16000,easing:'linear',fill:'both'});
      if (motion) motion.playbackRate = rate;
    }
    function sync(notes,time,now,rate) {
      if ((time-base)*velocity >= 700 || time-base >= 12 || time < base) {
        const elapsed = time-base;
        const offset = motion ? motion.currentTime-elapsed*1000 : 0;
        base = time-1;
        for (const note of notes) position(note);
        if (motion) motion.currentTime = 1000+(Math.abs(offset)<250*rate ? offset : 0);
      }
      if (!motion) {
        roll.style.transform = transform(time-base);
        return;
      }
      if (now < check && Math.abs(motion.playbackRate-rate)<.1*rate) return;
      check = now+120;
      const error = time-base-motion.currentTime/1000;
      if (Math.abs(error)>.25*rate) {
        motion.currentTime = (time-base)*1000;
        motion.playbackRate = rate;
        return;
      }
      const speed = rate+Math.max(-.08*rate,Math.min(.08*rate,error*4));
      if (Math.abs(speed-motion.playbackRate)>.005) motion.playbackRate = speed;
    }
    function stop(time) {
      if (motion) roll.style.transform = transform(time-base);
      motion?.cancel();
      motion = null;
      roll.style.willChange = '';
    }
    return {begin,add,remove,lights,sync,stop};
  }
  root.SeleneMoonRoll = {createRoll};
})(window);
