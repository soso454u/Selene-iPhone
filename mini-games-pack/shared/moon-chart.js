// Keep the player's original media timestamps. Choose a pulse per phrase so
// small timing variation around a difficulty threshold cannot skip random beats.
(function (root) {
  'use strict';

  // Travel in percent of the unprojected lane per real second.
  const difficulties = [
    {id:'easy',name:'简单',step:116,window:.27,perfect:.12,density:.75},
    {id:'normal',name:'普通',step:160,window:.21,perfect:.095,density:1},
    {id:'hard',name:'困难',step:192,window:.16,perfect:.075,density:1.25},
  ];
  const speeds = [
    {name:'标准',step:48,bpm:84,extra:0,minimum:0,split:Infinity},
    {name:'轻快',step:58,bpm:112,extra:24,minimum:.32,split:.66},
    {name:'极速',step:67,bpm:144,extra:48,minimum:.24,split:.48},
  ];
  function arrange(points, level, rate, difficulty, speed=speeds[1]) {
    if (!points) return points;
    const output = [];
    const gap = level?.gap ?? .5;
    const spacing = rate * (difficulty ? {easy:.68,normal:.35,hard:.24}[difficulty.id]
      : level ? (speed.minimum || gap) : 0);
    const split = difficulty ? (difficulty.id === 'hard' ? .48 : Infinity) : speed.split;
    let stride = 1;
    for (let start = 0; start < points.length; start += 8) {
      const end = Math.min(start+8,points.length), intervals = [];
      for (let i = start+1; i < end; i++) intervals.push(points[i]-points[i-1]);
      if (intervals.length) {
        intervals.sort((a,b)=>a-b);
        const period = intervals[intervals.length >> 1];
        while (stride < 8 && period*stride < spacing*.92) stride *= 2;
        while (stride > 1 && period*stride/2 > spacing*1.04) stride /= 2;
      }
      if (difficulty?.id === 'easy') stride = Math.max(2,stride);
      for (let i=start; i<end; i+=stride) {
        const t = points[i];
        if (output.length && t-output.at(-1) < .22*rate) continue;
        output.push(t);
        // Only subdivide regular pulses. Never fill a break with invented notes.
        if (stride === 1 && (!difficulty || i%2 === 0)) {
          const dt = points[i+1]-t;
          const neighbor = i+2 < points.length ? points[i+2]-points[i+1] : t-points[i-1];
          if (dt >= split*rate && dt <= Math.min(1.1*rate,1.2) && Math.abs(dt-neighbor) < .14*dt) {
            output.push(t+dt/2);
          }
        }
      }
    }
    return output.length >= 2 ? output : null;
  }

  // Emit only a short look-ahead. Times are absolute media seconds. Changing
  // the beat source or practice tempo never retimes an already emitted key.
  function sequence({points, start, origin, bpm, rate, difficulty, seed, duration=Infinity}) {
    let index = 0, row = 0, last = -Infinity, previous = -1, blocked = -1, until = -Infinity;
    const hard = difficulty?.id === 'hard';
    let phrase = 0;
    const gestures = difficulty && difficulty.id !== 'easy';
    function random(n) {
      seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
      return (seed >>> 8) % n;
    }
    function seek(time) {
      if (points) {
        while (index < points.length && points[index] < time) index++;
      } else index = Math.max(0,Math.ceil((time-origin)*bpm/60));
    }
    seek(start);
    const at = i => points ? points[i] ?? Infinity : origin+i*60/bpm;
    function next() {
      const time = at(index);
      if (time >= duration) return [];
      const gap = (at(index+1)-time)/rate, span = (at(index+2)-time)/rate;
      const rest = (time-last)/rate > 1.2;
      if (rest) row = 0;
      if (time > until) blocked = -1;
      // Alternate hands on subdivisions, with occasional repeated strikes on
      // slower beats. Reserve the held lane through its release.
      const repeat = hard && !rest && row%8 === 2 && time-last >= .28*rate;
      const fast = time-last < .32*rate;
      let lane = repeat ? previous : fast ? (previous<2 ? 2 : 0)+random(2) : random(4);
      if (!repeat && lane === previous) lane = (lane+1+random(3))%4;
      while (lane === blocked || (!repeat && lane === previous)) lane = (lane+1)%4;
      const notes = [];
      const note = {time,lane,kind:difficulty ? 'tap' : 'free',end:time};
      notes.push(note);
      const slot = row%8;
      if (gestures && blocked < 0 && !rest) {
        const accent = gap > (time-last)/rate*1.45;
        if ((slot === 3 || (hard && (slot === 5 || (accent && slot === 2)))) && gap >= .25 && gap <= .92 &&
            at(index+1) < duration) {
          const sustain = span <= 1.55 && span-gap <= .86 && at(index+2) < duration;
          note.kind = 'hold';
          note.end = at(index+(sustain ? 2 : 1));
          blocked = lane;
          until = note.end;
        } else if (slot === 7 && gap >= .24 && gap <= .93 && at(index+1) < duration) {
          const dir = lane < 2 ? 1 : -1;
          note.kind = dir > 0 ? 'right' : 'left';
          // Reserve real beats for each gate. Alternate straight runs with
          // three- and four-step returns, shortening them before a rest.
          if ((hard || row%16 === 15) && span <= 1.6 && span-gap >= .22 && span-gap <= .9 && at(index+2) < duration) {
            const steps = [2,3,4,2,4,3][phrase++%6];
            const straight = steps===2;
            note.path = [lane];
            note.gates = [];
            for (let i=1;i<=steps;i++) {
              const next = at(index+1);
              const dt = (next-at(index))/rate;
              if (i>2 && (next>=duration || dt<.24 || dt>.9 || (next-time)/rate>2.8)) break;
              note.path.push(lane+dir*(straight ? i : i%2));
              note.gates.push(next);
              note.end = next;
              index++;
            }
          }
        } else if (slot === 1 && (hard || row%16 === 9) && gap >= .32 && time-last >= .32*rate) {
          notes.push({...note,lane:row%32 >= 16 ? 3-lane : (lane+2)%4});
        }
      }
      previous = note.path?.at(-1) ?? lane;
      last = at(index++);
      row++;
      return notes;
    }
    return {
      peek:()=>Math.min(at(index),duration),
      skip:seek,
      next,
      adopt(map,newRate=rate) {
        const boundary = Math.max(last,until)+.22*newRate;
        const from = map?.findIndex(t=>t>=boundary && t>=start);
        if (from == null || from < 0) return false;
        points = map;
        rate = newRate;
        index = from;
        return true;
      },
      tempo(value) {
        origin = at(index);
        index = 0;
        bpm = value;
      },
    };
  }

  // Integrate wall time between samples. Correct ordinary player jitter by
  // slewing, never by stepping backwards or changing speed on a hit.
  function clock(now,time,rate) {
    let sample = time;
    const read = stamp => time+(stamp-now)*rate/1000;
    return {
      read,
      update(stamp,media) {
        const elapsed = (stamp-now)/1000;
        const expected = read(stamp);
        const error = media-expected;
        if (Math.abs(media-sample-elapsed*rate)>2) return 'seek';
        const stalled = elapsed>.35 || Math.abs(error)>.55*rate;
        const limit = elapsed*rate*.08;
        time = stalled ? media : expected+Math.max(-limit,Math.min(limit,error));
        sample = media;
        now = stamp;
        return stalled ? 'stall' : 'ok';
      },
      change(stamp,value) {
        time = read(stamp);
        now = stamp;
        sample = time;
        rate = value;
      },
    };
  }

  root.SeleneMoonChart = {arrange, sequence, clock, difficulties, speeds};
})(window);
