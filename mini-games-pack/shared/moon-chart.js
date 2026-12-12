// Keep the player's original media timestamps. Choose a pulse per phrase so
// small timing variation around a difficulty threshold cannot skip random beats.
(function (root) {
  'use strict';

  const difficulties = [
    {id:'easy',name:'简单',step:16,window:.42,perfect:.19,density:.75},
    {id:'normal',name:'普通',step:20,window:.32,perfect:.15,density:1},
    {id:'hard',name:'困难',step:24,window:.22,perfect:.11,density:1.25},
  ];
  function arrange(points, level, rate, difficulty) {
    if (!points || (!level && !difficulty)) return points;
    const output = [];
    const gap = level?.gap ?? .5;
    const spacing = rate * (difficulty ? {easy:.68,normal:.35,hard:.24}[difficulty.id] : gap);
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
        if (difficulty?.id === 'hard' && stride === 1 && i%2 === 0) {
          const dt = points[i+1]-t, adjacent = points[i+2]-points[i+1];
          if (dt >= .48*rate && dt <= .9*rate && Math.abs(dt-adjacent) < .14*dt) output.push(t+dt/2);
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

  root.SeleneMoonChart = {arrange, join, difficulties};
})(window);
