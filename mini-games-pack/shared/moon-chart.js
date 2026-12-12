// Keep the player's original media timestamps. Choose a pulse per phrase so
// small timing variation around a difficulty threshold cannot skip random beats.
(function (root) {
  'use strict';

  const difficulties = [
    {id:'easy',name:'简单',step:16,window:.42,perfect:.19,density:.75},
    {id:'normal',name:'普通',step:20,window:.32,perfect:.15,density:1},
    {id:'hard',name:'困难',step:24,window:.22,perfect:.11,density:1.25},
  ];
  const speeds = [
    {name:'标准',step:20,bpm:84,extra:0,minimum:0,split:Infinity},
    {name:'轻快',step:24,bpm:112,extra:24,minimum:.32,split:.66},
    {name:'极速',step:28,bpm:144,extra:48,minimum:.24,split:.48},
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

  // Preserve the current fractional row, the active note and anything already
  // close to the guide. Join the first real beat beyond this short prefix.
  function join(points, time, rate, target, beatAt, rowTime) {
    if (!points) return null;
    const first = Math.min(target,Math.floor(beatAt(time)));
    const last = Math.max(target,Math.ceil(beatAt(time+.32*rate)));
    const boundary = rowTime(last)+.24*rate;
    const from = points.findIndex(t=>t >= boundary);
    if (from < 0 || last-first > 32) return null;
    const prefix = Array.from({length:last-first+1},(_,i)=>rowTime(first+i));
    return {chart:prefix.concat(points.slice(from)),target:target-first};
  }

  root.SeleneMoonChart = {arrange, join, difficulties, speeds};
})(window);
