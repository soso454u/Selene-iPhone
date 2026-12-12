// 单指方向手势。棋盘只响应一次，连续移动游戏按步长重新取原点。
(function (root) {
  'use strict';
  function bind(canvas, move, { distance = 18, repeat = false, tap, enabled = () => true } = {}) {
    let origin = null;
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', (e) => {
      if (!enabled() || origin || !e.isPrimary || e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      origin = { id: e.pointerId, x: e.clientX, y: e.clientY };
    });
    function track(e) {
      if (origin?.id !== e.pointerId) return;
      if (!enabled()) { origin=null; return; }
      const dx = e.clientX - origin.x, dy = e.clientY - origin.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < distance) return;
      origin = repeat ? { id: e.pointerId, x: e.clientX, y: e.clientY, dragged:true } : null;
      if (Math.abs(dx) > Math.abs(dy)) move(0, Math.sign(dx));
      else move(Math.sign(dy), 0);
    }
    function release(e) { if (origin?.id === e.pointerId) origin = null; }
    canvas.addEventListener('pointermove', track);
    canvas.addEventListener('pointerup', track);
    canvas.addEventListener('pointerup', e=>{
      if(origin?.id!==e.pointerId)return;
      const wasTap=!origin.dragged;
      release(e);
      if(wasTap&&enabled())tap?.(e);
    });
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('lostpointercapture', release);
    return () => { origin = null; };
  }
  root.SeleneSwipe = { bind };
})(window);
