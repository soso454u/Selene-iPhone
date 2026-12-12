// Q版半身与头像共用一套图层，衣服编号与像素形象共用 looks。
(function(root){
  'use strict';
  const ink='#493142', cream='#fffaf1';
  const pair=svg=>svg+`<g transform="translate(200 0) scale(-1 1)">${svg}</g>`;
  const group=(transform,svg)=>`<g transform="${transform}">${svg}</g>`;
  function details({mix,skin,outfit,eye}, cfg) {
    const c=outfit.main, shadow=mix(c,ink,.47), light=mix(c,cream,.46);
    const defs=`<defs>
      <linearGradient id="vdSkin" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${skin.shade}"/><stop offset=".55" stop-color="${skin.fill}"/><stop offset=".87" stop-color="${skin.fill}"/><stop offset="1" stop-color="${mix(skin.shade,'#ffacb3',.3)}"/></linearGradient>
      <linearGradient id="vdIris" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#382436"/><stop offset=".45" stop-color="${mix(eye.top,ink,.5)}"/><stop offset=".78" stop-color="${eye.mid}"/><stop offset="1" stop-color="${eye.bot}"/></linearGradient>
      <radialGradient id="vdRouge"><stop stop-color="${cfg.blush===1?'#ff935f':'#ff759d'}" stop-opacity=".66"/><stop offset="1" stop-color="#ff91a6" stop-opacity="0"/></radialGradient>
      <linearGradient id="vdCloth" x1="0" x2="0" y1="0" y2="1"><stop stop-color="${shadow}"/><stop offset=".36" stop-color="${c}"/><stop offset=".85" stop-color="${c}"/><stop offset="1" stop-color="${mix(shadow,c,.4)}"/></linearGradient>
    </defs>`;
    const hands=pair(`<circle cx="64" cy="166" r="10" fill="${skin.fill}" stroke="#402b40" stroke-width="3.4"/>`);
    const cheeks=pair(`<ellipse cx="69" cy="113" rx="14" ry="7.5" fill="url(#vdRouge)"/>
      <path d="M66 112l-1 2m5-2-1 2m5-2-1 2" fill="none" stroke="#e47482" stroke-width="1.1"/><circle cx="65" cy="110" r="1.3" fill="#fff"/>`);
    return {defs,hands,cheeks};
  }
  // 所有刘海从左鬓内缘 (59,84) 走到右鬓内缘 (141,84)，发顶、鬓角与刘海只描一次边。
  const fringe={
    airy:'C75 82 93 70 100 54C107 70 125 82 141 84',
    blunt:'Q68 86 79 85L81 81L83 85Q100 87 117 85L119 81L121 85Q132 86 141 84',
    hime:'L70 84L72 76L73 85Q100 87 127 85L128 76L130 84H141',
    sidewave:'Q62 81 65 75C81 89 105 92 119 68Q132 70 141 84',
    middle:'C69 72 83 67 86 73Q88 78 80 83C96 85 98 64 100 54C102 64 104 85 120 83Q112 78 114 73C117 67 131 72 141 84',
    part37:'Q62 70 75 60C82 82 111 92 132 79L141 84',
    messy:'Q62 74 73 69L67 84Q83 82 94 71Q92 81 87 87Q105 83 109 67Q110 80 127 86L123 75Q132 82 141 84',
    hanfu:'Q80 80 100 51Q120 80 141 84',
    slick:'C66 48 86 66 100 58C122 62 134 55 141 84',
    forward:'Q65 73 82 68Q81 80 76 84Q94 81 99 70L98 87Q113 83 117 69Q133 76 141 84',
    perm:'Q67 70 79 86Q90 68 102 86Q114 63 126 84Q135 77 141 84',
    spiky:'Q62 76 69 70L64 85Q79 81 88 68L86 82Q95 80 103 64Q103 76 112 86L118 70Q128 82 134 82L133 75Q139 80 141 84',
    none:'C65 65 79 57 100 57S135 65 141 84'
  };
  function frontHair(hair,style,bangs){
    const crown=style===15?'C152 69 152 58 159 48Q147 49 139 54Q134 36 116 26L117 38Q97 24 81 33L88 38Q63 40 51 54L56 58Q44 70 47 87':
      style===19?'C153 22 47 22 47 87':'C152 54 134 35 100 35S48 54 47 87';
    const long=[0,1,6,7,9,11,17,20,22,24].includes(style);
    const right=style===5?'Q144 103 140 126L151 126Q154 101 153 87':long?'C148 105 136 121 144 137C142 122 155 109 153 87':'C145 94 141 108 142 116Q154 107 153 87';
    const left=style===5?'Q46 101 49 126L60 126Q56 103 59 84':long?'C45 109 58 122 56 137C64 121 52 105 59 84':'Q46 107 58 116C59 108 55 94 59 84';
    const outline=`M59 84${fringe[bangs]||fringe.airy}${right}${crown}${left}Z`;
    const parted=bangs==='airy'||bangs==='middle'||bangs==='hanfu';
    const shine=parted?pair('<path d="M62 69Q70 52 89 49M61 75l-1 2"/>'):'<path d="M64 64Q76 51 94 51M107 51Q118 51 126 55M133 60l2 2"/>';
    const wisps=parted?pair('<path d="M97 48Q92 67 70 75M100 37l-1 7"/>'):
      bangs==='sidewave'?'<path d="M117 51Q107 68 73 80"/>':bangs==='blunt'||bangs==='hime'?'<path d="M78 68Q79 74 81 81M122 68Q121 74 119 81"/>':'<path d="M62 72Q69 60 79 59M125 58Q136 65 139 74"/>';
    return `<path d="${outline}" fill="url(#amHairGrad)" stroke="${hair.dark}" stroke-width="3.2"/>
      <g fill="none" stroke="${hair.dark}" opacity=".42" stroke-width="1.8">${wisps}</g>
      <g fill="none" stroke="${hair.hi}" opacity=".76" stroke-width="3.6">${shine}</g>`;
  }
  function eyes(style) {
    const large=style===7;
    const lash=style===10?'M65 96Q73 87 87 97':style===2?'M63 89Q66 94 70 92Q80 87 87 95':'M66 91Q67 94 70 93Q79 86 87 95';
    const spark=style===0||style===11?'<path d="M81 99l1.3 3 2.7 1-2.7 1.1L81 107l-1.2-2.9-2.8-1.1 2.8-1Z" fill="#fff4c8"/>':'';
    const single=`<ellipse cx="78" cy="100" rx="10.8" ry="11.3" fill="#fffaf3"/>
      <ellipse cx="78" cy="100" rx="${style===3?8.6:9.1}" ry="${style===3?8.8:10.3}" fill="url(#vdIris)" stroke="#422638" stroke-width="1.9"/>
      <ellipse cx="78" cy="98" rx="4.8" ry="6.8" fill="#331f35" opacity=".84"/>
      <path d="M72 104q3 5 9 3" stroke="${style===11?'#ffd788':'#ffe4cc'}" stroke-width="2" opacity=".8" fill="none"/>
      <path d="${lash}" fill="none" stroke="#432336" stroke-width="3.4"/>
      <circle cx="74.6" cy="95.7" r="3.1" fill="#fff"/><circle cx="83.2" cy="98" r="1.25" fill="#fff"/>${spark}
      ${style===13?'<path d="M67 106q-6 8 0 8t0-8" fill="#91dbf9" stroke="#5397c9"/>':''}`;
    const left=large?group('translate(78 100) scale(1.12) translate(-78 -100)',single):single;
    if(style===6)return left+'<path d="M112 102q10-12 20 0" stroke="#432336" stroke-width="4" fill="none"/>';
    return pair(left);
  }
  const bunnyBow=pair(`<path d="M101 39C79 36 69 7 78 5C88 1 98 21 101 39Z" fill="#fff0ea" stroke="${ink}" stroke-width="2.6"/><path d="M96 33Q80 19 81 11Q90 14 96 33" fill="#f795ae"/>
    <path d="M100 37Q79 23 80 42Q82 54 100 41Z" fill="#f9839e" stroke="#883e5d" stroke-width="2.5"/><path d="M87 37l5 2" stroke="#ffc3cb" stroke-width="2.5"/>`)+`<circle cx="100" cy="39" r="5.3" fill="#ffbdc9" stroke="#883e5d" stroke-width="2.3"/>`;
  const spray=`<path d="M151 168Q133 147 140 135L165 146L176 140Q174 152 151 168Z" fill="#fff2d5" stroke="${ink}" stroke-width="2.5"/><path d="M147 149q-14-18 4-11l8 4q22-14 7 7" fill="#569b73" stroke="#346452" stroke-width="2"/>`+
    [[158,134,'#ec829c'],[147,140,'#ffe0af'],[167,143,'#bc9add']].map(([x,y,color])=>`<g transform="translate(${x} ${y})">${[0,72,144,216,288].map(r=>`<circle transform="rotate(${r})" cy="-4" r="4" fill="${color}"/>`).join('')}<circle r="3" fill="#fff5ad"/></g>`).join('')+'<path d="M145 156l12 4m-11 5 10-8" stroke="#e36279" stroke-width="3"/>';
  root.SeleneVectorDoll={details,eyes,bunnyBow,spray,group,pair,frontHair};
})(window);
