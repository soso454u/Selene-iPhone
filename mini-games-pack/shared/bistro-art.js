// 小熊食堂的前厅、客人、餐具和食材。SVG 各层可独立响应点单和上菜动作。
(function(root){
  'use strict';
  const svg=(view,body,cls='')=>`<svg ${cls==='ki-hall'?'preserveAspectRatio="none"':''} class="${cls}" aria-hidden="true" viewBox="${view}" xmlns="http://www.w3.org/2000/svg" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
  const hall=svg('0 0 400 210',`<defs>
    <linearGradient id="kiSky" x2="0" y2="1"><stop stop-color="#89c7cd"/><stop offset="1" stop-color="#fff3cd"/></linearGradient>
    <pattern id="kiBricks" width="48" height="28" patternUnits="userSpaceOnUse"><path fill="#ce7554" d="M0 0h48v28H0z"/><path d="M0 0h48M0 14h48M24 0v14M0 14v14" fill="none" stroke="#f0986b" stroke-width="2"/></pattern>
    <pattern id="kiAwning" width="48" height="52" patternUnits="userSpaceOnUse"><path fill="#588873" d="M0 0h24v37a12 12 0 01-24 0z"/><path fill="#fff0c7" d="M24 0h24v37a12 12 0 01-24 0z"/><path d="M0 39h48" stroke="#7f503e" opacity=".15" stroke-width="4"/></pattern></defs>
    <rect width="400" height="210" fill="url(#kiBricks)"/><path fill="#835039" d="M10 24h278v160H10z"/><rect x="15" y="26" width="268" height="150" fill="url(#kiSky)"/>
    <path d="M0 125Q56 63 149 126T289 87V181H0" fill="#aab979"/>
    ${[24,71,97,152,205,255].map((x,i)=>`<g transform="translate(${x} ${112+(i*23)%37})"><circle cy="-9" r="22" fill="${['#698c64','#99ad62','#efab60'][i%3]}"/><circle cx="-8" cy="-18" r="13" fill="#fff9a4" opacity=".27"/><path d="M0-20V40M0 0l-9-8" stroke="#6b785e" stroke-width="3"/></g>`).join('')}
    <path d="M40 155L118 35h18L61 155m18 0l69-120h7L89 155" fill="#fff" opacity=".25"/>
    <path d="M86 45v135m107-135v135M11 154h277" stroke="#965f40" stroke-width="9"/><path d="M86 45v135m107-135v135M11 154h277" stroke="#efbe84" stroke-width="4"/>
    <rect y="172" width="400" height="38" fill="#507665"/>
    <rect x="295" y="56" width="95" height="82" rx="4" fill="#8b5234" stroke="#633524" stroke-width="3"/><rect x="301" y="62" width="83" height="70" rx="2" fill="#355652" stroke="#e9ad70" stroke-width="3"/>
    <g fill="#fff3ce" font-family="Georgia" font-weight="bold" text-anchor="middle"><text x="343" y="80" font-size="12">MENU</text><text x="343" y="118" font-size="9">★　★　★</text></g>
    <path d="M311 88h64m-63 6h32m15 0h13m-62 6h30m20 0h14" stroke="#f4d9a1" stroke-width="2"/>
    <g transform="translate(345 164)">${[-1,-.6,0,.6,1].map((v,i)=>`<ellipse transform="rotate(${v*63})" cy="-17" rx="7" ry="19" fill="${i%2?'#668955':'#9eae5c'}" stroke="#405b42" stroke-width="2"/>`).join('')}<path fill="#ffdfa4" stroke="#91563f" stroke-width="3" d="M-21-5H21L16 28H-16z"/><path d="M-20 3h40" stroke="#e49b6e" stroke-width="6"/></g>
    <rect y="189" width="400" height="21" fill="#da9760"/>
    <rect width="400" height="52" fill="url(#kiAwning)"/>
    <path d="M53 0v52" stroke="#835739" stroke-width="3"/><circle cx="53" cy="68" r="17" fill="#fff4b8"/><path d="M26 67q5-25 27-25t27 25z" fill="#ce6241" stroke="#873f34" stroke-width="3"/><path d="M38 57l6-6" stroke="#ffa474" stroke-width="4"/>`,'ki-hall');
  function guest(i) {
    const n=i%5,coat=['#c37b48','#f1efdf','#e3a861','#a99b9a','#f1c89f'][n],shirt=['#729e83','#da7665','#6492ad','#9e7391','#d59c45'][n];
    const ears=n===1?'<path d="M27 41Q12-8 32 5Q39 9 43 34M60 37Q64-5 77 5Q84 12 74 40"/><path d="M30 16l5 16m39-17-6 17" stroke="#edb4a1" stroke-width="6"/>':n===2?'<path d="M16 50L18 14L44 28M58 28L84 14L85 50Z"/>':'<circle cx="22" cy="35" r="13"/><circle cx="78" cy="35" r="13"/><path d="M17 35q4-10 11-2m45 1q8-7 10 2" stroke="#a86045" fill="none" stroke-width="5"/>';
    return svg('0 0 100 113',`<g stroke="#683e31" stroke-width="2.7" fill="${coat}">${ears}<path fill="${shirt}" d="M11 116Q12 72 50 72T89 116"/><path fill="#fff2ce" d="M25 84L37 99L50 89L63 99L75 84"/>
      <path d="M11 53C15 10 84 11 89 53C104 107-4 107 11 53Z"/>
      <path d="M18 52Q26 25 52 28" stroke="#fff9d9" opacity=".32" stroke-width="5" fill="none"/>
      <ellipse cx="50" cy="70" rx="17" ry="12" fill="#fff0cb" stroke="none"/>
      <g fill="#492c26" stroke="none"><ellipse cx="30" cy="57" rx="3" ry="4"/><ellipse cx="70" cy="57" rx="3" ry="4"/><ellipse cx="50" cy="65" rx="5" ry="3.5"/></g>
      <path d="M50 67v4m-7 1q3 4 7-1q4 5 7 1" stroke-width="2" fill="none"/>
      <path d="M21 66l5 1m48 0 5-1" stroke="#f08c77" stroke-width="5"/>
      ${n===0?'<path d="M41 25Q22 8 42 13L51 20L61 11Q80 10 61 28Z" fill="#da694a"/><circle cx="51" cy="21" r="5" fill="#ffcd60"/>':n===3?'<path d="M18 52h65"/><circle cx="30" cy="57" r="12" fill="none"/><circle cx="70" cy="57" r="12" fill="none"/>':n===4?'<path d="M14 32Q21 9 52 12T87 32Z" fill="#709c70"/><path d="M38 31h52" stroke-width="5"/>':''}
      <ellipse cx="23" cy="109" rx="11" ry="8"/><ellipse cx="77" cy="109" rx="11" ry="8"/></g>`);
  }
  const pan=svg('0 0 210 174',`<rect x="16" y="24" width="159" height="137" rx="17" fill="#73655a" stroke="#734533" stroke-width="4"/><rect x="16" y="17" width="159" height="130" rx="15" fill="#aaa89a" stroke="#765342" stroke-width="3"/><ellipse cx="94" cy="96" rx="70" ry="55" fill="#f69445"/>
    <ellipse cx="94" cy="79" rx="86" ry="68" fill="#bd5240" stroke="#5c392e" stroke-width="4"/><ellipse cx="94" cy="70" rx="86" ry="65" fill="#473c3c" stroke="#362b2d" stroke-width="4"/>
    <ellipse cx="94" cy="70" rx="81" ry="61" fill="#635552" stroke="#9e8275" stroke-width="3"/><ellipse cx="94" cy="72" rx="65" ry="48" fill="#493e3d"/>
    <path d="M41 64C44 35 99 27 131 43M132 98Q120 110 101 111" stroke="#928278" stroke-width="5" fill="none"/>
    <path d="M152 117L194 159" stroke="#4f332d" stroke-width="24"/><path d="M153 118L194 159" stroke="#b97446" stroke-width="17"/><path d="M159 120l32 31" stroke="#de9760" stroke-width="4"/>`);
  const plate=svg('0 0 160 140',`<ellipse cx="80" cy="78" rx="76" ry="58" fill="#a1643f" opacity=".35"/><ellipse cx="80" cy="71" rx="76" ry="59" fill="#e1d4bf" stroke="#865c46" stroke-width="3"/><ellipse cx="80" cy="65" rx="76" ry="58" fill="#fffaf0" stroke="#875941" stroke-width="3"/><ellipse cx="80" cy="65" rx="69" ry="51" stroke="#759b86" stroke-width="3" fill="none"/><ellipse cx="80" cy="66" rx="54" ry="38" fill="#f2eada"/>`);
  const colors={cabbage:'#71ad4a',lemon:'#ffdb62',tomato:'#f45e3d',strawberry:'#f15b60',grape:'#9571c5',corn:'#ffc844',blueberry:'#6f7fc9',peach:'#ffa296',watermelon:'#7eae55',carrot:'#fa8737',potato:'#e6b568',rose:'#e15668',cherry:'#b94457',pumpkin:'#ee862d',tulip:'#e380b4',pineapple:'#efb94c',sakurafruit:'#ec9db1',mango:'#ffbc3b',goldapple:'#ffcc52',sunflower:'#edb337'};
  const art={egg:'<path fill="#fff9e3" d="M5 26Q7 8 23 10Q36 3 42 16Q52 34 34 37Q9 44 5 26Z"/><circle cx="26" cy="23" r="10" fill="#ffb932"/>',
    rice:'<path fill="#fff8db" d="M7 25Q3 19 10 15Q11 8 18 10Q21 4 29 9Q38 5 39 15Q46 16 43 27"/><path fill="#e3eff1" d="M4 23H45Q41 41 25 41T4 23Z"/><path d="M9 30H40" stroke="#5790aa"/>',
    milk:'<path fill="#fff9e8" d="M12 16L18 7H32L37 16V42H12Z"/><path fill="#7cb8bc" d="M12 20H37V35H12ZM17 4H33V9H17Z"/><circle cx="24" cy="28" r="5" fill="#fff"/>',
    butter:'<path fill="#ffe498" d="M4 20L28 9L44 17V32L18 41L4 33Z"/><path d="M4 20L18 27L44 17M18 27V41" fill="#fff5bd"/>',
    onion:'<g fill="#73b955">'+Array.from({length:12},(_,i)=>`<circle cx="${11+i%4*9}" cy="${13+Math.floor(i/4)*10+i%2*4}" r="6"/><circle cx="${11+i%4*9}" cy="${13+Math.floor(i/4)*10+i%2*4}" r="2" fill="#def1a3" stroke="none"/>`).join('')+'</g>'};
  function food(id) {
    const leaf=id==='cabbage',color=colors[id]||'#efa444';
    const base=leaf?'<path d="M20 41Q6 37 8 23C-3 11 12 4 18 9Q29 0 34 11Q49 11 40 27Q37 40 20 41Z"/><path stroke="#e6efaa" stroke-width="4" d="M22 38L24 13M22 32L12 19M23 35L36 18"/>':id==='carrot'?'<path d="M6 41Q17 2 32 16T6 41"/><path fill="#7ba752" d="M30 16Q23 0 36 7L42 4Q49 17 30 16"/>':'<ellipse cx="24" cy="27" rx="17" ry="15"/><path fill="#81ac54" d="M24 15Q5 13 14 6L23 10Q36-1 38 8Q37 15 24 15Z"/><path d="M13 25l4-5" stroke="#fff2bc" stroke-width="4"/>';
    const cond=['salt','sugar','pepper'].includes(id);
    return svg('0 0 48 48',`<g fill="${color}" stroke="#865139" stroke-width="2">${cond?`<rect x="11" y="12" width="26" height="31" rx="6" fill="${id==='pepper'?'#a57455':'#fff8e3'}"/><rect x="12" y="6" width="24" height="10" rx="3" fill="${id==='sugar'?'#ef927e':id==='salt'?'#80b4b1':'#a06243'}"/><path d="M17 22v12" stroke="white" stroke-width="4"/>`:art[id]||base}</g>`);
  }
  root.SeleneBistroArt={hall,guest,pan,plate,food};
})(window);
