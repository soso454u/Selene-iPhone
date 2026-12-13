// Cached SVG faces and aspect-preserving symbols. All art stays local to the game chunk.
// No paths are parsed or rebuilt in the input or animation loops.
(function (root) {
  'use strict';
  const image = (height,art,fit='none') => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 ${height}" preserveAspectRatio="${fit}">${art}</svg>`;
    return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")';
  };
  // Keep directional symbols proportional as the key face stretches.
  const face = (height,plate,mark) => mark
    ? image(height,mark,'xMidYMid meet')+','+image(height,plate)
    : image(height,plate);
  // A narrow, luminous edge marks the beat. Keep the transparent touch area.
  function key(light,tint,mark='') {
    return face(48,`
      <defs><linearGradient id="surface" x2="0" y2="1">
        <stop stop-color="${light}"/><stop offset="1" stop-color="${tint}"/>
      </linearGradient></defs>
      <path d="M6 32 12 17Q13 15 16 15H84Q87 15 88 17L94 32Z" fill="url(#surface)"/>
      <path d="M6 32H94" stroke="${light}" stroke-width="2" stroke-linecap="round"/>`,mark);
  }
  const arrow = '<path d="M36 16L45 23 36 30M51 16L60 23 51 30" stroke="#732a67" stroke-width="4" stroke-linejoin="round" fill="none"/>';
  const free = image(72,`
    <defs><linearGradient id="ice" x2="0" y2="1">
      <stop stop-color="#f3f6ff"/><stop offset="1" stop-color="#abbaef"/>
    </linearGradient></defs>
    <path d="M7 46 10 26Q10 23 14 23H86Q90 23 90 26L93 46Q93 49 89 49H11Q7 49 7 46Z" fill="url(#ice)"/>
    <path d="M10 47H90" stroke="#fff" stroke-width="2"/>`);
  root.SeleneMoonArt = {
    free,
    taps:[key('#ffe2ef','#f57ba8'),key('#def6ff','#59adff'),
      key('#e0fff5','#4acbb4'),key('#fff3d8','#ffbd66')],
    hold:key('#dffffb','#41d5c3','<path d="M34 24H66" stroke="#187267" stroke-width="3" stroke-linecap="round"/>'),
    right:key('#ffe3fa','#ef83ce',arrow),
    left:key('#ffe3fa','#ef83ce','<g transform="translate(100 0) scale(-1 1)">'+arrow+'</g>'),
  };
})(window);
