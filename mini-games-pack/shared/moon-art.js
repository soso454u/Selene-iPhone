// Cached SVG faces and aspect-preserving symbols. All art stays local to the game chunk.
// No paths are parsed or rebuilt in the input or animation loops.
(function (root) {
  'use strict';
  const image = (height,art,fit='none') => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 ${height}" preserveAspectRatio="${fit}">${art}</svg>`;
    return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")';
  };
  const star = 'M0-10Q1-1 9 0Q1 1 0 10Q-1 1-9 0Q-1-1 0-10';
  const glint = (x,y,size) => `<path transform="translate(${x} ${y}) scale(${size})" d="${star}"/>`;
  // Stretch the glass face to fill the lane, never the moon or arrows.
  const face = (height,plate,mark) => mark
    ? image(height,mark,'xMidYMid meet')+','+image(height,plate)
    : image(height,plate);
  const moonKey = (top,middle,base) => face(76,`
    <defs>
      <linearGradient id="ink" x2=".35" y2="1">
        <stop stop-color="${top}"/><stop offset=".48" stop-color="${middle}"/><stop offset="1" stop-color="${base}"/>
      </linearGradient>
    </defs>
    <path fill="url(#ink)" stroke="#fcf3ff" stroke-opacity=".65" stroke-width="1.5"
      d="M4 25Q4 9 21 6Q50 1 79 6Q96 9 96 25V52Q96 67 79 70Q50 75 21 70Q4 67 4 52Z"/>
    <path fill="#efdfff" opacity=".12" d="M6 30Q5 10 24 7Q67 0 89 13Q59 10 6 42Z"/>
    <path fill="none" stroke="#dfd2ff" stroke-opacity=".52" stroke-width="1.4"
      d="M12 21Q17 9 46 9M13 58Q49 78 87 55"/>
    `,`<defs>
      <linearGradient id="gold" x2=".3" y2="1">
        <stop stop-color="#fffce9"/><stop offset="1" stop-color="#ffc875"/>
      </linearGradient>
    </defs>
    <g fill="url(#gold)">
      <path d="M52 19A18 18 0 1 0 68 40A16 16 0 0 1 52 19Z"/>
      ${glint(60,28,.85)}${glint(70,20,.37)}${glint(24,46,.35)}
    </g>
    <path fill="#fff" opacity=".8" d="M21 30h2v2h-2zM76 44h2v2h-2zM60 55h2v2h-2z"/>`);
  function crystal(top,middle,base,mark) {
    return face(48,`
      <defs>
        <linearGradient id="gem" x2="0" y2="1">
          <stop stop-color="${top}"/><stop offset=".52" stop-color="${middle}"/><stop offset="1" stop-color="${base}"/>
        </linearGradient>
      </defs>
      <path d="M3 24Q3 10 19 7Q50 1 81 7Q97 10 97 24Q97 39 81 41Q50 46 19 41Q3 39 3 24Z"
        fill="url(#gem)" stroke="${top}" stroke-width="2"/>
      <path d="M5 24Q8 4 56 6Q28 8 5 29ZM94 19Q83 7 62 7Q86 16 94 29Z" fill="white" opacity=".38"/>
      <g stroke="#fff" fill="none" stroke-linecap="round">
        <path d="M15 13Q24 9 40 9" stroke-width="2.2" opacity=".9"/>
        <path d="M19 35Q50 46 81 34" stroke-width="1.3" opacity=".47"/>
      </g>
      `,mark && `<g fill="#fff">${mark}</g>`);
  }
  const arrow = '<path d="M33 15L45 24 33 33M52 15L64 24 52 33" stroke="white" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>';
  // A single still backdrop behind the two moving note layers.
  const horizon = image(50,`
    <g fill="#fff1c7">
      <path d="M85 12a5.2 5.2 0 1 0 6 6 5 5 0 0 1-6-6"/>
      ${glint(89,13,.133)}${glint(92,16,.069)}${glint(79,10,.068)}${glint(19,18,.125)}${glint(10,26,.07)}
    </g>
    <g fill="none" stroke="#ffe0ca" stroke-width=".09" opacity=".55">
      <path d="M0 20Q12 27 30 11M0 21Q12 27 26 15M77 12Q90 28 100 20M77 13Q90 28 100 21"/>
    </g>
    <path fill="#7263a0" opacity=".7" d="M0 31L5 30L11 27L20 30L28 25L53 31L77 28L84 24L94 29L100 27V50H0Z"/>
    <path fill="#443c79" d="M0 29L6 31L10 30L21 34L79 35L89 31L94 30L100 32V50H0Z"/>
    <path fill="#26244e" d="M0 32Q6 36 11 35L23 39H80L92 35L100 33V50H0Z"/>
    <path fill="#151736" d="M0 36Q9 40 19 40L86 43Q92 38 100 37V50H0Z"/>`);
  root.SeleneMoonArt = {
    horizon,
    moonlit:moonKey('#dfbdff','#8269ce','#4f348d'),
    free:moonKey('#7866a0','#443665','#231e42'),
    tap:crystal('#ede6ff','#a18bf9','#5840c7',glint(50,24,1.4)+glint(33,25,.41)+glint(67,23,.41)),
    hold:crystal('#bdfff9','#24bcbf','#086698',''),
    right:crystal('#ffe0f4','#ed85c6','#963784',arrow),
    left:crystal('#ffe0f4','#ed85c6','#963784','<g transform="translate(100 0) scale(-1 1)">'+arrow+'</g>'),
  };
})(window);
