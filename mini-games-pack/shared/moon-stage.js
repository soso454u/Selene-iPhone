// Page-sized play surface. Do not lock the device orientation, request native
// fullscreen or change the tavern's document, keyboard or scroll settings.
(function (root) {
  'use strict';

  function create(panel,board) {
    const expand = panel.querySelector('#mkExpand');
    const rotate = panel.querySelector('#mkRotate');
    const viewport = panel.ownerDocument.defaultView.visualViewport;
    let full = false, sideways = false, turned = false, rect, queued;

    function measure() {
      rect = board.getBoundingClientRect();
      // Projection uses local CSS pixels. Touch coordinates are in the
      // potentially scaled, rotated viewport.
      const depth = Math.max(1,board.clientHeight)*(panel.classList.contains('mk-wide') ? 1.04 : 1.65)+'px';
      if (board.style.getPropertyValue('--depth') !== depth) board.style.setProperty('--depth',depth);
    }
    function layout() {
      queued = null;
      if (full) {
        const v = root.moonStage?.viewport() || {
          left:viewport?.offsetLeft || 0, top:viewport?.offsetTop || 0,
          width:viewport?.width || root.innerWidth, height:viewport?.height || root.innerHeight,
        };
        const portrait = v.height>v.width;
        turned = portrait && sideways;
        rotate.hidden = !portrait;
        rotate.setAttribute('aria-label',turned ? '恢复竖屏' : '切换横屏');
        rotate.setAttribute('aria-pressed',String(turned));
        panel.classList.toggle('mk-turned',turned);
        panel.classList.toggle('mk-wide',!portrait || turned);
        Object.assign(panel.style,{
          left:(v.left+(turned ? v.width : 0))+'px', top:v.top+'px',
          width:(turned ? v.height : v.width)+'px', height:(turned ? v.width : v.height)+'px',
        });
      }
      measure();
    }
    function resize() {
      if (!queued) queued = requestAnimationFrame(layout);
    }
    function toggle(value) {
      if (value===full) return;
      full = value;
      sideways = turned = false;
      root.moonStage?.expand(full);
      panel.classList.toggle('mk-full',full);
      expand.setAttribute('aria-label',full ? '退出全屏' : '全屏演奏');
      expand.setAttribute('aria-pressed',String(full));
      if (!full) {
        panel.classList.remove('mk-turned','mk-wide');
        rotate.hidden = true;
        for (const key of ['left','top','width','height']) panel.style.removeProperty(key);
      }
      layout();
    }
    function refocus(event) {
      // Buttons such as "back to songs" disappear on click. Keep Escape
      // scoped to this game, never listen for it on the tavern document.
      if (full && event.target.closest('button:disabled,button[hidden]')) board.focus({preventScroll:true});
    }
    function key(event) {
      if (full && event.key==='Escape') {
        event.preventDefault();
        event.stopPropagation();
        toggle(false);
        expand.focus({preventScroll:true});
      }
    }
    expand.onclick = () => {
      toggle(!full);
      board.focus({preventScroll:true});
    };
    rotate.onclick = () => {
      sideways = !sideways;
      layout();
      board.focus({preventScroll:true});
    };
    const observer = typeof ResizeObserver==='function' ? new ResizeObserver(measure) : null;
    observer?.observe(board);
    root.addEventListener('resize',resize);
    viewport?.addEventListener('resize',resize);
    panel.addEventListener('keydown',key);
    panel.addEventListener('click',refocus);
    return {
      measure,
      column:e=>4*(turned ? (e.clientY-rect.top)/rect.height : (e.clientX-rect.left)/rect.width)-.5,
      height:e=>4*(turned ? -e.clientX/rect.height : e.clientY/rect.width),
      collapse:()=>toggle(false),
      destroy() {
        observer?.disconnect();
        root.removeEventListener('resize',resize);
        viewport?.removeEventListener('resize',resize);
        panel.removeEventListener('keydown',key);
        panel.removeEventListener('click',refocus);
        if (queued) cancelAnimationFrame(queued);
        toggle(false);
      },
    };
  }
  root.SeleneMoonStage = {create};
})(window);
