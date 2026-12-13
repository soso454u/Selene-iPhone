const asset=file=>new URL('./assets/'+file,import.meta.url).href;
export default function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){
addStyle("/* Moonlight and aurora share the same four touch lanes and key centres. */\n.mk {\n  --gold:#ffdf9f;--ink:#392844;--mist:#d9cff0;--line:#ffffff29;--shine:#ffd688;\n  display:flex;flex-direction:column;height:100%;min-height:0;padding:9px;gap:8px;\n  border-radius:22px;color:#fffaf2;font-variant-numeric:tabular-nums;\n  background:radial-gradient(ellipse at 10% 0,#685480,transparent 55%),linear-gradient(150deg,#30284c,#191832);\n}\n.mk.mk-night {--gold:#90f6fa;--ink:#152746;--mist:#c9cfef;--shine:#7dfaff;background:radial-gradient(ellipse at 85% 0,#42387a,transparent 50%),linear-gradient(155deg,#202653,#0b102a)}\n.mk [hidden]{display:none!important}\n.mk button {appearance:none;cursor:pointer;touch-action:manipulation;border:0;border-radius:12px;min-height:40px;padding:0 12px;font:inherit;font-weight:650;color:inherit;background:#ffffff16;-webkit-tap-highlight-color:transparent}\n.mk button:active {background:#ffffff38}\n.mk button:disabled {opacity:.45;cursor:default}\n.mk header,.mk-track,.mk #mkTempo {display:flex;align-items:center;justify-content:space-between;gap:6px}\n.mk header {display:grid;grid-template-columns:1fr .78fr 1fr 36px 36px;padding:0 2px 0 7px}\n.mk header div {display:grid;gap:2px}\n.mk header small,.mk-track {color:var(--mist);font-size:11px}\n.mk header strong {font-size:19px;line-height:1.12}\n.mk #mkCombo,.mk-track b {color:var(--gold)}\n.mk header button {width:36px;height:36px;min-height:36px;border:1px solid var(--line);padding:0;border-radius:50%;display:grid;place-items:center}\n.mk header svg {width:19px;height:19px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}\n#mkExpand[aria-pressed=false] path:last-child,#mkExpand[aria-pressed=true] path:first-child {display:none}\n.mk-track {padding:3px 5px;font-size:12px}\n.mk-track div {flex:1;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}\n.mk-track b {font-size:11px}\n\n.mk-board {\n  --strike:93%;position:relative;flex:1;min-height:0;overflow:hidden;outline:none;border-radius:17px;\n  isolation:isolate;contain:layout paint;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;\n  background:radial-gradient(ellipse at 40% var(--strike),#ffdfa6,transparent 45%),linear-gradient(#ccc8ed,#fae8e4 65%,#f7cdbc);\n}\n.mk-sky {position:absolute;inset:0;pointer-events:none;color:#fff9d9;opacity:.84;\n  background:radial-gradient(circle at 40% 20%,#fff 0 1px,transparent 1.5px) 0 0/87px 79px,\n    radial-gradient(circle at 20% 40%,#fff9 0 1px,transparent 1.4px) 0 0/49px 61px}\n.mk-sky svg {width:100%;display:block}\n.mk-depth {\n  position:absolute;inset:0;transform-origin:50% var(--strike);pointer-events:none;transform:perspective(1050px) rotateX(13deg);\n  --rail:#65568335;--wash:#fff9ef47;\n}\n.rhythm .mk-depth {transform:perspective(var(--depth,800px)) rotateX(36deg);--rail:#9dacf255;--wash:#ffffff09}\n.mk-depth::before {content:'';position:absolute;inset:-120% 0 calc(200% - var(--strike) - var(--strike));pointer-events:none;\n  background:repeating-linear-gradient(90deg,var(--wash),transparent calc(25% - 2px),var(--rail) calc(25% - 1px),var(--rail) 25%);\n  box-shadow:inset 1px 0 var(--rail)}\n.mk-roll,.mk-sheet {position:absolute;inset:0}\n.mk-sustain {\n  position:absolute;bottom:calc(100% - var(--strike));overflow:hidden;pointer-events:none;\n  contain:layout paint;\n}\n.mk-sustain.fading>div {opacity:0;transition:opacity 145ms ease-out}\n.mk-sustain>div {position:absolute;inset:0}\n.mk-trail {pointer-events:none;position:absolute;width:75%;color:#ffa9df}\n.mk-trail.hold {width:25%;color:#71f5eb}\n.mk-sustain .mk-trail {inset:0;width:100%}\n.mk-trail.hold i {display:none}\n.mk-trail.hold::before,.mk-trail.hold::after {\n  content:'';position:absolute;left:50%;transform:translateX(-50%);border-radius:5px;\n}\n.mk-trail.hold::before {\n  top:0;bottom:0;width:clamp(10px,17%,22px);\n  background:linear-gradient(90deg,#1fb9c8,#93fff5 35%,white 50%,#93fff5 65%,#1fb9c8);\n  box-shadow:inset 0 0 0 1px #e1fffc99;\n}\n.mk-trail.hold::after {top:0;width:34%;height:8px;background:white;box-shadow:0 0 0 2px currentColor}\n.mk-trail.left {transform:scaleX(-1)}\n/* Two L shapes. Each horizontal segment reaches its destination on a beat. */\n.mk-trail i {\n  position:absolute;left:16.6667%;width:33.3333%;top:var(--turn);bottom:0;\n  --line:6px;--half:3px;\n}\n.mk-trail i+i {left:50%;top:0;height:var(--turn);bottom:auto}\n.mk-trail i::before,.mk-trail i::after {\n  content:'';position:absolute;top:calc(-1 * var(--half));left:calc(-1 * var(--half));\n  border-radius:3px;background:currentColor;\n}\n.mk-trail i::before {height:calc(100% + var(--line));width:var(--line)}\n.mk-trail i::after {background:linear-gradient(currentColor,#ffeaf9,currentColor);width:calc(100% + var(--line));height:var(--line)}\n.mk-trail u,.mk-trail span,.mk-trail b {\n  position:absolute;z-index:1;left:100%;top:0;transform:translate(-50%,-50%);\n  width:14px;height:14px;border-radius:50%;background:white;box-shadow:0 0 0 3px currentColor;\n}\n.mk-trail u {left:0;width:10px;height:10px}\n.mk-trail b {width:21px;height:10px;border-radius:5px}\n.mk-note.held {opacity:0;pointer-events:none}\n\n.mk-note {\n  position:absolute;box-sizing:border-box;width:25%;height:15%;pointer-events:auto;transform:translateY(-50%);\n  z-index:1;display:grid;place-items:center;background:no-repeat center / 100% 100%;\n  color:#fff;line-height:1;font-size:12px;font-weight:750;text-shadow:0 1px 3px #005275;\n}\n.mk-note[data-kind=free] {background-image:var(--free-face)}\n.mk-wide .mk-note[data-kind=free] {background-image:var(--moonlit)}\n.mk-note.resolved {pointer-events:none}\n.mk-note::after {\n  content:'';position:absolute;inset:0;pointer-events:none;opacity:0;\n  background:radial-gradient(ellipse closest-side,#fff5,transparent);\n}\n.mk-note[data-lit]::after {opacity:1}\n.mk-board:not(.rhythm) .mk-note[data-lit]::after {\n  inset:6% 4%;border-radius:24%;box-shadow:inset 0 0 0 2px #ffdf95,0 0 10px #ffcf78;\n}\n.mk footer {pointer-events:none;position:absolute;inset:auto 0 0;display:flex;box-sizing:border-box;height:calc(200% - var(--strike) - var(--strike));padding:3px 0;align-items:stretch;font-weight:750;font-size:12px}\n.mk footer span {margin:0 2px;min-width:0;pointer-events:auto;display:grid;place-items:center;flex:1;border-radius:11px;background:#fff9ed9e;color:#765673;box-shadow:inset 0 0 0 1px #ffffff87,inset 0 -4px #6e45651c}\n.mk footer .active {background:linear-gradient(#fff3cb,#ffcf70);color:#543055;box-shadow:inset 0 0 0 2px #fffae6,inset 0 -4px #cd813c55,0 0 12px #ffc172}\n\n.mk .rhythm {\n  background:radial-gradient(ellipse at 50% 100%,#9953de77,transparent 60%),linear-gradient(#0d1031,#222558 74%,#131329);\n}\n.rhythm .mk-sky {opacity:.24;color:#a4befc}\n.rhythm .mk-note {height:10%}\n.mk .rhythm footer span {color:#dee7ff;background:linear-gradient(#373a746e,#201f4ace);box-shadow:inset 0 0 0 1px #abb1ff73,inset 0 2px 6px #afaef333}\n.mk .rhythm footer .active {color:#dfffff;background:linear-gradient(#235178,#273464);box-shadow:inset 0 0 0 1px #9dffff,0 0 9px #51e4ff77}\n/* Animate surface opacity. Interpolating currentColor repaints the\n   entire key and its shadow on every frame. */\n.mk .rhythm footer span {position:relative}\n.mk .rhythm.performing footer span {will-change:transform}\n.mk .rhythm.performing footer span::before {will-change:opacity}\n.mk .rhythm.performing .mk-contact {will-change:transform,opacity}\n.mk .rhythm.performing .mk-fx b {will-change:opacity}\n.mk .rhythm footer span::before {\n  content:'';position:absolute;inset:0;border-radius:inherit;opacity:0;pointer-events:none;\n  background:linear-gradient(#226171,#1e3451);\n  box-shadow:inset 0 0 0 2px #73fff1,0 0 10px #73fff155;\n  transition:opacity 185ms ease-out;\n}\n.mk .rhythm footer [data-glow=left]::before,.mk .rhythm footer [data-glow=right]::before {\n  background:linear-gradient(#743e72,#38284f);\n  box-shadow:inset 0 0 0 2px #ffa9df;\n}\n.mk .rhythm footer .pressed {color:transparent}\n/* Show contact on the first painted frame even if the next frame is late. */\n.mk .rhythm footer .pressed::before {opacity:1;transition-duration:45ms;transition-delay:-18ms}\n.mk-contact {\n  position:absolute;top:var(--strike);left:0;width:100%;height:0;\n  color:#75fff0;opacity:0;transition:opacity 190ms ease-in;\n}\n.mk-contact.slide {color:#ff95db}\n.mk-contact.on {opacity:1;transition:opacity 45ms ease-out -18ms}\n.mk-contact.settling {transition:transform 55ms ease-out,opacity 190ms ease-in}\n.mk-contact::before,.mk-contact::after {\n  content:'';position:absolute;left:50%;top:0;border-radius:50%;\n  transform:translate(-50%,-50%);pointer-events:none;\n}\n.mk-contact::before {\n  width:13px;height:13px;background:white;\n  box-shadow:0 0 0 3px currentColor,0 0 7px currentColor;\n}\n.mk-contact::after {\n  width:25px;height:25px;border:1px solid currentColor;\n  opacity:0;transform:translate(-50%,-50%) scale(2);\n  transition:transform 195ms ease-out,opacity 190ms ease-out;\n}\n.mk-contact.on::after {opacity:.85;transform:translate(-50%,-50%);transition:none}\n@media (prefers-reduced-motion:reduce) {\n  .mk .rhythm footer span::before,.mk .mk-contact,\n  .mk-contact::after,.mk-sustain.fading>div {transition:none!important}\n}\n\n/* A fixed set of four beams and four starbursts. */\n.mk-fx {pointer-events:none;position:absolute;inset:0;display:flex}\n.mk-fx i {flex:1;position:relative;color:var(--shine)}\n.mk-fx b,.mk-fx svg {position:absolute;width:100%;opacity:0}\n.mk-fx b {bottom:0;height:70%;background:radial-gradient(ellipse 58% 14% at 50% 90%,#fff 10%,currentColor 48%,transparent 95%),\n  linear-gradient(transparent,color-mix(in srgb,currentColor 40%,transparent) 88%,transparent)}\n/* Confine the rhythm flash to the keys. Keep its centre at the strike. */\n.mk .rhythm .mk-fx b {\n  height:32%;bottom:calc(96.8% - var(--strike));\n}\n@supports not (color:color-mix(in srgb,red,blue)) {\n  .mk-fx b {background:radial-gradient(ellipse 62% 15% at 50% 90%,#fff,currentColor,transparent)}\n}\n.mk-fx svg {top:var(--strike);left:0;translate:0 -62.5%;}\n.mk-feedback {pointer-events:none;position:absolute;top:3%;left:50%;transform:translateX(-50%);padding:4px 11px;border-radius:14px;color:var(--gold);background:#251c41d9;font-weight:700;font-size:12px;white-space:nowrap}\n.rhythm .mk-feedback {top:13%;padding:3px 8px;color:#ffdf99;background:#17103985;text-shadow:0 1px 3px #221946}\n.mk header strong {transform-origin:left center}\n.mk .mk-feedback {color:#c5faff;letter-spacing:.04em}\n.mk .mk-feedback.perfect {color:#ffe3a9}\n.mk-feedback:empty {display:none}\n.mk-count {position:absolute;inset:0;display:grid;align-content:center;justify-items:center;gap:12px;background:linear-gradient(#221938aa,#171536ec);color:var(--gold)}\n.mk-count strong {font-size:68px;line-height:1}\n.mk-count span {font-size:14px;font-weight:650;color:white}\n\n.mk-cover {position:absolute;inset:0;display:flex;align-items:center;flex-direction:column;padding:6px;overflow-y:auto;touch-action:pan-y;background:#1c173d9c}\n.mk-cover section {margin:auto 0;flex:none;display:grid;grid-template-columns:minmax(0,1fr);text-align:center;gap:7px;width:min(100%,322px);padding:14px;border:1px solid var(--line);border-radius:21px;background:linear-gradient(155deg,#524468,#241f3e 75%);box-shadow:0 12px 30px #12132a50}\n.rhythm .mk-cover section {background:linear-gradient(155deg,#343566,#191b42 75%)}\n.mk-cover svg {height:36px;width:46px;justify-self:center}\n.mk-cover h2 {font-size:21px;line-height:1.25;margin:0;letter-spacing:2px;overflow-wrap:anywhere}\n.mk-cover p {font-size:12px;color:var(--mist);line-height:1.5;white-space:pre-line;margin:0}\n.mk-cover section:has(#mkLibrary:not([hidden])) {padding:10px;gap:5px}\n.mk-cover section:has(#mkLibrary:not([hidden])) svg {display:none}\n.mk #mkStart,.mk #mkRetry,.mk #mkNext,.mk #mkPlay,.mk #mkResume,#mkModes [aria-pressed=true] {background:var(--gold);color:var(--ink)}\n.mk #mkTempo button {width:42px;font-size:18px}\n.mk #mkTempo b {font-size:14px}\n.mk #mkTap {border:1px dashed #b3b3e8;font-size:13px;color:#f8e8c4;background:none}\n#mkActions,#mkDifficulty,#mkModes {display:flex;gap:5px}\n#mkModes {padding:3px;background:#12112d88;border-radius:14px}\n#mkModes button,#mkActions button,#mkDifficulty button {flex:1;min-width:0;padding:0 2px;font-size:13px}\n#mkModes button {min-height:34px;background:transparent;color:var(--mist)}\n#mkModes button[aria-pressed=true] {background:var(--gold);color:var(--ink)}\n#mkDifficulty button {min-height:30px;font-size:12px}\n#mkDifficulty [aria-pressed=true] {background:#ffffff21;box-shadow:inset 0 0 0 1px var(--gold);color:var(--gold)}\n#mkLibrary {background:#12132e80;border-radius:15px;padding:4px}\n#mkLibrary nav {display:flex;align-items:center;gap:4px}\n#mkLibrary nav button {font-size:21px;min-height:34px;width:36px;padding:0}\n#mkLibrary select {flex:1;min-width:0;appearance:none;border:0;text-align:center;text-align-last:center;color:var(--gold);font:inherit;font-weight:700;background:transparent;min-height:36px}\n#mkLibrary option {color:#272644}\n#mkLevels {max-height:clamp(100px,19vh,152px);overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y}\n#mkLevels button {display:flex;gap:9px;align-items:center;text-align:left;width:100%;background:transparent;padding:6px 9px;min-height:46px;border-radius:9px}\n#mkLevels button:nth-child(odd) {background:#ffffff0d}\n#mkLevels button:active {background:#ffffff26}\n#mkLevels i,#mkLevels em {font-style:normal;font-size:12px;color:var(--gold)}\n.mk-jacket {\n  display:grid;place-items:end start;flex:none;width:34px;height:34px;box-sizing:border-box;\n  border-radius:8px;padding:2px 4px;font-weight:750;text-shadow:0 1px 2px #201631;\n  background:radial-gradient(circle at var(--moon) 32%,#fff6cd 0 13%,transparent 15%),\n    radial-gradient(circle at 23% 22%,white 1px,transparent 1.3px),\n    radial-gradient(circle at 40% 38%,#fff9 1px,transparent 1.3px),\n    linear-gradient(155deg,transparent 58%,#221940aa 59%),\n    linear-gradient(25deg,#2d2149 36%,transparent 37%),\n    linear-gradient(155deg,hsl(var(--tone) 46% 36%),hsl(var(--tone) 74% 79%) 68%,#ffd9ae);\n  box-shadow:inset 0 0 0 1px #ffffff30;\n}\n.mk-cover section>.mk-jacket {justify-self:center;width:74px;height:74px;border-radius:15px}\n.mk-wide .mk-cover section>.mk-jacket {width:42px;height:42px}\n#mkDifficulty button::before {\n  content:'';display:inline-block;width:11px;height:10px;margin-right:6px;opacity:.75;\n  background:linear-gradient(currentColor,currentColor) left bottom/3px 40% no-repeat;\n}\n#mkDifficulty button:nth-child(2)::before {background:linear-gradient(currentColor,currentColor) left bottom/3px 40% no-repeat,linear-gradient(currentColor,currentColor) center bottom/3px 70% no-repeat}\n#mkDifficulty button:last-child::before {background:currentColor;clip-path:polygon(0 60%,27% 60%,27% 100%,36% 100%,36% 30%,63% 30%,63% 100%,73% 100%,73% 0,100% 0,100% 100%,0 100%)}\n@keyframes mkReveal {from {opacity:.35;transform:translateY(6px)} to {opacity:1;transform:none}}\n@media (prefers-reduced-motion:no-preference) {\n  .mk-cover section {animation:mkReveal 160ms ease-out}\n  .mk-cover[data-phase=over] p {animation:mkReveal 240ms 65ms ease-out backwards}\n  .mk button {transition:transform 105ms ease-out}\n  .mk button:active:not(:disabled) {transform:scale(.97)}\n}\n#mkLevels span {min-width:0;flex:1;display:grid;gap:1px}\n#mkLevels strong,#mkLevels small {overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n#mkLevels strong {font-size:14px}\n#mkLevels small {font-size:11px;font-weight:450;color:var(--mist)}\n@media(max-height:610px){.mk-cover svg{display:none}.mk-cover button{min-height:36px}}\n\n/* The expanded game lives inside Selene's existing shadow tree. */\n:host([data-moon-stage]) {\n  position:fixed;inset:0;z-index:2147483600;pointer-events:auto;background:#111430;\n  overscroll-behavior:none;\n}\n.mk.mk-full {\n  position:fixed;z-index:100;box-sizing:border-box;overflow:hidden;margin:0;border-radius:0;\n  --top:env(safe-area-inset-top,0px);--right:env(safe-area-inset-right,0px);\n  --bottom:env(safe-area-inset-bottom,0px);--left:env(safe-area-inset-left,0px);\n  padding:max(10px,var(--top)) max(9px,var(--right)) max(8px,var(--bottom)) max(9px,var(--left));\n  overscroll-behavior:contain;pointer-events:auto;\n}\n.mk-full.mk-turned {\n  transform-origin:0 0;transform:rotate(90deg);\n  padding:max(5px,var(--right)) max(10px,var(--bottom)) max(5px,var(--left)) max(10px,var(--top));\n}\n.mk-full>header,.mk-full>.mk-board,.mk-full>.mk-track {width:100%;max-width:1060px;margin-inline:auto}\n.mk-full header {grid-template-columns:1fr .76fr 1fr 42px 42px 42px;padding:0}\n.mk-full header button {width:42px;height:42px}\n.mk-full header strong {font-size:clamp(16px,4.5vw,23px)}\n.mk-full .mk-cover {overscroll-behavior:contain}\n.mk-full .mk-cover section {width:100%;max-width:440px}\n.mk-full #mkLevels {max-height:clamp(126px,34vh,365px)}\n.mk-full footer span {font-size:15px;border-radius:15px}\n.mk-full .mk-note[data-kind=hold] {font-size:15px}\n/* Landscape uses the entire height for the approach. Scores and controls\n   sit in the open sky beside the narrow end of the projected lanes. */\n.mk-full.mk-wide {\n  display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr);isolation:isolate;\n  padding-top:var(--top);\n  background:var(--horizon) center / 100% 100% no-repeat,\n    radial-gradient(#fff9 .65px,transparent 1px) 0 0/49px 47px,\n    radial-gradient(#fdeaff77 .7px,transparent 1px) 0 0/83px 63px,\n    radial-gradient(ellipse at 87% 32%,#ffe5b86b,transparent 19%),\n    linear-gradient(#1a193e,#5d5193 34%,#eba7a9 61%,#342958);\n}\n.mk-wide.mk-turned {padding-top:var(--right)}\n.mk-wide.mk-night {\n  background-color:#4096db;background-blend-mode:normal,normal,normal,normal,luminosity;\n}\n.mk-wide>header,.mk-wide>.mk-track,.mk-wide>.mk-board {grid-area:1/1}\n.mk-wide>header {\n  display:grid;align-self:start;grid-template-columns:auto 1fr auto auto auto;\n  grid-template-rows:auto auto auto;gap:4px 7px;pointer-events:none;z-index:2;\n  padding:9px 5px;text-shadow:0 1px 4px #201337;\n}\n.mk-wide header button {pointer-events:auto;background:#181b41ae;grid-row:1}\n.mk-wide #mkRotate {grid-column:3}\n.mk-wide #mkExpand {grid-column:4}\n.mk-wide #mkPause {grid-column:5}\n.mk-wide header div {grid-column:1;align-self:center;display:flex;align-items:baseline;gap:6px}\n.mk-wide header div:first-child {grid-row:1}\n.mk-wide header div:nth-child(2) {grid-row:2}\n.mk-wide header div:last-of-type {grid-row:3}\n.mk-wide header strong {font-size:18px}\n.mk-wide header #mkScore {font-size:26px}\n.mk-wide header small {color:#ede4ff}\n.mk-wide>.mk-track {\n  z-index:1;align-self:end;justify-self:start;margin:0 0 14% 0;padding:3px;max-width:12%;\n  pointer-events:none;display:grid;gap:5px;color:#fff;font-size:11px;text-shadow:0 1px 4px #140e31;\n}\n.mk-wide .mk-track div {max-width:100%;min-width:0}\n.mk-wide>.mk-board {\n  --strike:90%;width:79%;height:100%;border-radius:0;background:transparent;\n  --surface:#171330;--edge:#f2c7a0;\n}\n.mk-wide>.rhythm {--surface:#111631;--edge:#86e9ff}\n/* Project the static lane surface behind the pads, leaving the moving\n   notes in front so that the note centre reaches the key centre. */\n.mk-wide .mk-sky svg,.mk-wide .mk-depth::before {display:none}\n.mk-wide .mk-sky {\n  opacity:1;background:none;transform-origin:50% var(--strike);\n  --rail:#e3dbff45;--wash:#e3dbff13;\n}\n.mk-wide .mk-sky,.mk-wide .mk-depth {\n  /* Both speeds enter from the same horizon without rescheduling notes. */\n  transform:perspective(var(--depth)) rotateX(29deg) scaleY(2);\n}\n.mk-wide .rhythm .mk-sky,.mk-wide .rhythm .mk-depth {transform:perspective(var(--depth)) rotateX(29deg) scaleY(1.05)}\n.mk-wide .mk-sky::before {\n  content:'';position:absolute;inset:-190% 0 14%;border-inline:3px solid var(--edge);\n  background:repeating-linear-gradient(90deg,var(--wash),transparent calc(25% - 2px),var(--rail) calc(25% - 1px),var(--rail) 25%),\n    linear-gradient(#10112c,transparent 80%,#9775ec20),var(--surface);\n  box-shadow:inset 0 0 0 4px #100e23,inset 0 0 0 5px #ffeaff69,0 0 0 4px #17152d;\n}\n/* The two projections end just under the opaque keybed, above the\n   strike point. Keep the four touch columns and the note layer unscaled. */\n.mk-wide .rhythm .mk-sky::before {bottom:18%}\n.mk-wide footer {\n  isolation:isolate;padding:6px 4px;\n  --cap:#715984;--base:#382b53;--rim:#ffd99b83;--lip:#946c88;\n}\n.mk-wide .rhythm footer {\n  --legend:#e1eaff;--cap:#39406a;--base:#1c2042;--rim:#a2ceff88;--lip:#546095;\n}\n.mk-wide footer::before {\n  content:'';position:absolute;inset:0;z-index:-1;border-radius:16px;\n  background:linear-gradient(180deg,#383551,#12132c 10%,#090c21 92%,#282844);\n  box-shadow:inset 0 1px 0 var(--rim),inset 0 -1px 0 #ada6e43d;\n}\n.mk-wide .mk-board footer span {\n  position:relative;border-radius:11px;color:var(--legend,#ffeacd);\n  background:radial-gradient(ellipse at 50% 0,#fff2,transparent 68%),\n    linear-gradient(var(--cap),var(--base) 87%);\n  box-shadow:inset 0 1px 0 var(--rim),inset 0 0 0 1px #ffffff21,\n    inset 0 -4px 0 #10102799,inset 0 -5px 0 var(--lip);\n}\n.mk-wide footer span::after {\n  content:'';position:absolute;bottom:12%;left:36%;right:36%;height:2px;\n  border-radius:2px;background:currentColor;opacity:.28;pointer-events:none;\n}\n.mk-wide footer span.pressed::after {opacity:0}\n.mk-wide .mk-board:not(.rhythm) footer .active {background:linear-gradient(#fff3cb,#ffcf70);color:#543055}\n.mk-wide .mk-feedback {\n  top:29%;font-size:17px;font-weight:800;background:transparent;\n  color:#ffe9ae;text-shadow:0 2px 2px #271733,0 0 7px #67304e;\n}\n.mk-wide .mk-cover,.mk-wide .mk-count {z-index:3;border-radius:16px}\n.mk-wide .mk-fx {z-index:2}\n.mk-wide .mk-cover {padding:4px}\n.mk-wide .mk-cover svg {display:none}\n.mk-wide .mk-cover section {max-width:460px;gap:5px;padding:9px}\n.mk-wide .mk-cover h2 {font-size:17px}\n.mk-wide .mk-cover button {min-height:34px}\n.mk-wide .mk-cover section:has(#mkLibrary:not([hidden])) {\n  width:100%;max-width:790px;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);align-items:center;\n}\n.mk-wide .mk-cover section:has(#mkLibrary:not([hidden]))>* {grid-column:1}\n.mk-wide .mk-cover section:has(#mkLibrary:not([hidden])) #mkLibrary {\n  grid-column:2;grid-row:1 / span 7;align-self:stretch;display:flex;flex-direction:column;\n}\n.mk-wide #mkLevels {flex:1 0 0;min-height:120px;max-height:310px}\n.mk-wide .mk-note {height:12%;background-size:min(100%,calc(var(--depth) * .32)) 100%}\n.mk-wide .mk-board:not(.rhythm) .mk-note[data-lit]::after {\n  inset-inline:0;margin:auto;width:min(92%,calc(var(--depth) * .294));\n}\n.mk-wide .rhythm .mk-note {height:17%;background-size:min(100%,calc(var(--depth) * .39)) 100%}\n.mk-wide .mk-fx svg {height:25%}\n".replace(/\.\.?\/assets\/([\w.-]+)/g,(_,file)=>asset(file)));
// Only song metadata ships with the game. Resolve one selection through Selene.
// Optional third field is a permanent score key. Original songs use their
// zero-based slot (0–159). Never reuse a retired key for another recording.
window.SeleneMoonChapters = [
  {name:"月亮初升", songs:[
    ["稻香", "周杰伦"],
    ["月亮之下", "黄龄"],
    ["Head in the Clouds", "Arrows in Action"],
    ["小幸运", "田馥甄"],
    ["West Coast Love", "Emotional Oranges"],
    ["Baby Blue", "Surfaces"],
    ["起风了", "买辣椒也用券"],
    ["My Bad", "salem ilese"],
    ["Apocalypse", "Cigarettes After Sex", 168],
    ["Count on Me", "Bruno Mars"],
  ]},
  {name:"云端漫步", songs:[
    ["pocket locket", "Alaina Castillo"],
    ["Tears On My Piano", "Charlie Puth"],
    ["告白气球", "周杰伦"],
    ["Confetti", "Charlotte Cardin"],
    ["Risk", "Gracie Abrams", 161],
    ["Animals", "Maroon 5"],
    ["You're So Annoying", "Tep No"],
    ["From The Start", "Laufey", 160],
    ["晴天", "周杰伦"],
    ["Right Hand", "Kid Travis"],
  ]},
  {name:"微风海岸", songs:[
    ["Step Up", "Lina"],
    ["Shape of You", "Ed Sheeran"],
    ["猜", "昏迷中心ComaCenter"],
    ["Feel The Love", "Lina"],
    ["有点甜", "汪苏泷"],
    ["The Less I Know The Better", "Tame Impala", 163],
    ["Would You Love Me Anyway", "Vicetone"],
    ["Levitating", "Dua Lipa"],
    ["Die Of A Broken Heart", "Olly Murs"],
    ["To My Soul", "Jerry Folk"],
  ]},
  {name:"心动电台", songs:[
    ["看我72变", "蔡依林"],
    ["GOLDEN GOOSE", "Connor Price"],
    ["Femme Like U", "Monaldin"],
    ["Treasure", "Bruno Mars"],
    ["Radio (Dum-Dum)", "宋雨琦"],
    ["Buttons", "The Pussycat Dolls"],
    ["恋爱ing", "五月天"],
    ["Bonnie & Clyde", "宋雨琦"],
    ["Like I Do", "J.Tajor"],
    ["Blinding Lights", "The Weeknd"],
  ]},
  {name:"霓虹街角", songs:[
    ["Toxic", "BoyWithUke"],
    ["I WANNA BE YOUR SLAVE", "Måneskin"],
    ["爱你", "王心凌"],
    ["Rodeo", "Trinix"],
    ["破晓", "南拳妈妈"],
    ["Dance Monkey", "Tones And I"],
    ["A Little Bit Harder Now", "She Wants Revenge"],
    ["Catch My Breath", "Keyveatz"],
    ["日不落", "蔡依林"],
    ["Sorry I Don't", "Kira"],
  ]},
  {name:"星光派对", songs:[
    ["White Jeep", "Omar+"],
    ["Can't Feel My Face", "The Weeknd"],
    ["Breathe, Be Happy (French Braids Remix)", "Tep No"],
    ["Marionette", "Cjbeards"],
    ["睫毛弯弯", "王心凌"],
    ["Diet Pepsi", "Addison Rae", 164],
    ["Low Down", "NVGUI"],
    ["Shake It Off", "Taylor Swift"],
    ["nothing2prove", "lilspirit"],
    ["Casual", "Chappell Roan", 162],
  ]},
  {name:"午夜列车", songs:[
    ["不潮不用花钱", "林俊杰"],
    ["I Can't Stop", "Livin Out Loud"],
    ["Mhm Mhm (Sebastien Remix Edit)", "Manuel Riva"],
    ["Uptown Funk", "Mark Ronson"],
    ["Want It", "J. Lisk"],
    ["Never Loved U", "Mullage"],
    ["美人鱼", "林俊杰"],
    ["Ooh I Like It", "Chiko Gee"],
    ["Baby Powder", "Jenevieve", 166],
    ["Bad Romance", "Lady Gaga"],
  ]},
  {name:"极光航线", songs:[
    ["Ms. Jackson", "Young Roddo"],
    ["Crush", "Marino"],
    ["霍元甲", "周杰伦"],
    ["假装水仙", "赛文斯"],
    ["Takeover", "NBSPLV"],
    ["Believer", "Imagine Dragons"],
    ["Lady Luck", "Chipper"],
    ["Turn Me On", "BikaBreezy"],
    ["舞娘", "蔡依林"],
    ["鸢尾花(Iris)", "段弋"],
  ]},
  {name:"流星追逐", songs:[
    ["Hvnly", "Jenevieve"],
    ["Don't Start Now", "Dua Lipa"],
    ["Hvn High", "Jenevieve"],
    ["Say You Want", "Kyden"],
    ["Super Star", "S.H.E"],
    ["Lemme Get Some", "Amanda Blank"],
    ["Everything Changes (But I Won't)", "Rose Gray"],
    ["Counting Stars", "OneRepublic"],
    ["波本酒", "Venoflame"],
    ["3 Minutes", "Magic FOX"],
  ]},
  {name:"破晓时分", songs:[
    ["将军", "周杰伦"],
    ["I Can't Fit In", "Marino"],
    ["Ain't It Fun", "Paramore", 167],
    ["Poker Face", "Lady Gaga"],
    ["微醺夜", "Veena"],
    ["反正", "老番茄"],
    ["快乐崇拜", "潘玮柏"],
    ["乌云天", "老番茄"],
    ["She's my boo", "xxxmiracle"],
    ["Bang Bang", "Jessie J"],
  ]},
  {name:"银河风暴", songs:[
    ["Namerakana 2.0", "Omar+"],
    ["PLAY BOY", "拜德盖Viigho"],
    ["本草纲目", "周杰伦"],
    ["MIDNIGHT2077", "Lambert凌"],
    ["Lone Digger", "Caravan Palace", 165],
    ["Thunder", "Imagine Dragons"],
    ["Ocean Hill", "Trinix"],
    ["Nobody's Lover", "Clara"],
    ["精舞门", "罗志祥"],
    ["Cry Baby", "The Neighbourhood"],
  ]},
  {name:"月光终章", songs:[
    ["Try It", "Aamir"],
    ["The Spectre", "Alan Walker"],
    ["Tongue Tied", "Theo Tams"],
    ["Second Nature", "Stalking Gia"],
    ["双截棍", "周杰伦"],
    ["Sugar", "Sofia Carson"],
    ["Sweet Dreams & Dynamite", "SeeB"],
    ["Wake Me Up", "Avicii"],
    ["Addicted", "Alex Parker"],
    ["Burnin", "Petit Biscuit"],
  ]},
  {name:"首尔夜拍", songs:[
    ["Magnetic", "ILLIT"],
    ["Hype Boy", "NewJeans"],
    ["Love 119", "RIIZE"],
    ["REBEL HEART", "IVE"],
    ["How Sweet", "NewJeans"],
    ["I AM", "IVE"],
    ["Drama", "aespa"],
    ["Supernova", "aespa"],
    ["like JENNIE", "JENNIE"],
    ["Whiplash", "aespa"],
  ]},
  {name:"汉江微风", songs:[
    ["Ditto", "NewJeans"],
    ["첫 만남은 계획대로 되지 않아", "TWS"],
    ["I DO ME", "KiiiKiii"],
    ["Bubble Gum", "NewJeans"],
    ["Sticky", "KISS OF LIFE"],
    ["The Chase", "Hearts2Hearts"],
    ["Super Shy", "NewJeans"],
    ["Supersonic", "fromis_9"],
    ["ETA", "NewJeans"],
    ["ATTITUDE", "IVE"],
  ]},
  {name:"弘大现场", songs:[
    ["Perfect Night", "LE SSERAFIM", 169],
    ["첫 눈", "EXO"],
    ["오늘만 I LOVE YOU", "BOYNEXTDOOR"],
    ["Drowning", "WOODZ"],
    ["HAPPY", "DAY6"],
    ["내 이름 맑음", "QWER"],
    ["녹아내려요", "DAY6"],
    ["고민중독", "QWER"],
    ["Welcome to the Show", "DAY6"],
    ["한 페이지가 될 수 있게", "DAY6"],
  ]},
  {name:"霓虹舞台", songs:[
    ["POWER", "G-DRAGON"],
    ["HOT", "LE SSERAFIM"],
    ["Blue Valentine", "NMIXX"],
    ["FAMOUS", "ALLDAY PROJECT"],
    ["XOXZ", "IVE"],
    ["DRIP", "BABYMONSTER"],
    ["Pink Venom", "BLACKPINK"],
    ["Armageddon", "aespa"],
    ["불타오르네 (FIRE)", "BTS"],
    ["JUMP", "BLACKPINK"],
  ]},
];

;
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
          // On alternating phrases draw a continuous, two-segment ribbon.
          // Its turning point and tail each occupy a real beat.
          if ((hard || row%16 === 15) && span <= 1.6 && span-gap <= .9 && at(index+2) < duration) {
            note.turn = at(index+1);
            note.end = at(index+2);
            note.path = [lane,lane+dir,lane+dir*2];
            index += 2;
          }
        } else if (slot === 1 && (hard || row%16 === 9) && gap >= .32 && time-last >= .32*rate) {
          notes.push({...note,lane:(lane+2)%4});
        }
      }
      previous = note.path?.[2] ?? lane;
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

;
// Pointer gestures and reusable visual feedback. Music belongs to Selene.
(function (root) {
  'use strict';

  // Positions use lane units, with the centre of D at 0 and K at 3.
  function createGesture(complete, highlight, follow) {
    const fingers = new Map();
    function drop(g,completed=false) {
      fingers.delete(g.id);
      g.note.held = false;
      highlight(g.pad,null,g.note,completed);
    }
    function finish(g,time) {
      drop(g,true);
      complete(g.note,g.delta,time<g.note.end);
    }
    function start(id,note,time,x,y,rate) {
      if (note.held || fingers.has(id)) return;
      const delta = (time-note.time)/rate;
      if (note.kind === 'free' || note.kind === 'tap') return complete(note,delta);
      const g = {id,note,x,y,delta,rate,pad:note.lane,leg:0};
      fingers.set(id,g);
      note.held = true;
      highlight(g.pad,note.kind,note);
    }
    function cross(g,time) {
      g.waiting = false;
      if (g.leg) return finish(g,time);
      highlight(g.pad,null,g.note);
      g.pad = g.note.path[++g.leg];
      highlight(g.pad,g.note.kind,g.note);
    }
    function move(id,time,x,y) {
      const g = fingers.get(id);
      if (!g) return;
      const {note,rate} = g;
      if (note.kind === 'hold') {
        if (Math.abs(x-g.x) > .78) drop(g);
        return;
      }
      const dir = note.kind === 'right' ? 1 : -1;
      const dx = (x-g.x)*dir;
      // Judge every sample, but paint only the latest position per frame.
      g.offset = dir*Math.max(0,Math.min(dx,note.path ? 2 : .32));
      if (!note.path) {
        if (dx >= .23 && dx > Math.abs(y-g.y)*.65 && time <= note.time+.32*rate) finish(g,time);
        return;
      }
      // Hold the current lane up to the corner. Both a quick flick at
      // the beat and a gradual transition must pass the same two gates.
      const target = g.leg ? note.end : note.turn;
      if (dx < g.leg-.78 || dx > g.leg+1.45 || Math.abs(y-g.y)>1.25) return drop(g);
      // A finger can settle before the window opens. Keep only the latest
      // position, never buffer a key press or a swipe that has moved back.
      g.waiting = false;
      if (dx < g.leg+.65 || time > target+.19*rate) return;
      if (time < target-.19*rate) {
        g.waiting = typeof id === 'number';
        return;
      }
      cross(g,time);
    }
    function arrow(code,time) {
      const direction = code === 'ArrowLeft' ? 'left' : code === 'ArrowRight' ? 'right' : null;
      if (!direction) return false;
      for (const g of fingers.values()) {
        if (typeof g.id !== 'string' || direction !== g.note.kind) continue;
        move(g.id,time,g.x+(g.leg+1)*(direction==='left' ? -1 : 1),g.y);
        return true;
      }
      return false;
    }
    function tick(time) {
      for (const g of fingers.values()) {
        const {note,rate} = g;
        if (note.kind === 'hold') {
          if (time >= note.end) finish(g,time);
        } else if (time > (note.path ? (g.leg ? note.end : note.turn)+.19*rate : note.time+.32*rate)) {
          drop(g);
        } else if (g.waiting && time >= (g.leg ? note.end : note.turn)-.19*rate) {
          cross(g,time);
        }
        if (note.held && g.offset != null) {
          follow?.(note,g.offset);
          g.offset = null;
        }
      }
    }
    function release(id,time,cancelled) {
      const g = fingers.get(id);
      if (!g) return;
      if (!cancelled && g.note.kind === 'hold' && time >= g.note.end-.075*g.rate) finish(g,time);
      else drop(g);
    }
    return {start,move,release,arrow,tick,has:id=>fingers.has(id),cancel(){ for (const g of fingers.values()) drop(g); }};
  }

  // Allocate animations once per board. Rewind the existing effect on a trill.
  function createEffects(board,reduced) {
    function effect(node,frames,duration) {
      const animation = node.animate?.(frames,{duration,easing:'ease-out'});
      animation?.cancel();
      return animation;
    }
    const lanes = [...board.querySelectorAll('.mk-fx i')].map((lane,i)=>[
      effect(lane.firstElementChild,[{opacity:.7},{opacity:0}],reduced?.matches ? 85 : 170),
      effect(lane.lastElementChild,[
        {opacity:1,transform:'scale(.55)'},
        {opacity:.95,transform:'translateY(-7px) scale(1.05)',offset:.35},
        {opacity:0,transform:'translateY(-26px) scale(1.2)'},
      ],235),
      effect(board.querySelectorAll('footer span')[i],[{transform:'scale(.95)'},{transform:'scale(1.015)',offset:.68},{transform:'scale(1)'}],145),
    ]);
    function play(animation) {
      if (!animation) return;
      // Start at this frame instead of waiting for the next ready time.
      const stamp = animation.timeline?.currentTime;
      if (stamp!=null) animation.startTime = stamp;
      else {
        animation.currentTime = 0;
        animation.play();
      }
    }
    const panel = board.parentNode;
    const pulse = effect(panel.querySelector('#mkCombo'),[
      {transform:'scale(1.14)'},{transform:'scale(1)'}],145);
    const points = effect(panel.querySelector('#mkScore'),[
      {transform:'translateY(-2px)'},{transform:'translateY(0)'}],135);
    const verdict = effect(board.querySelector('.mk-feedback'),[
      {opacity:1,transform:'translate(-50%,3px)'},
      {opacity:1,transform:'translate(-50%,0)',offset:.28},
      {opacity:1,offset:.7},{opacity:0,transform:'translate(-50%,-3px)'}],460);
    function reward() {
      if (reduced?.matches) return;
      play(pulse);
      play(points);
      play(verdict);
    }
    function touch(lane) {
      play(lanes[lane][0]);
      if (!reduced?.matches) play(lanes[lane][2]);
    }
    // Each contact stays on its original lane layer throughout the gesture.
    const contacts = [...board.querySelectorAll('.mk-contact')];
    const positions = [];
    function follow(note,offset) {
      const percent = Math.round(offset*1000)/10;
      if (positions[note.lane] === percent) return;
      positions[note.lane] = percent;
      contacts[note.lane].style.transform = 'translateX('+percent+'%)';
    }
    function contact(note,completed) {
      const light = contacts[note.lane];
      if (note.held) {
        light.classList.toggle('slide',note.kind!=='hold');
        light.classList.remove('settling');
        follow(note,0);
      } else if (completed && note.kind!=='hold') {
        // A flick may cross the last gate between two frames.
        light.classList.add('settling');
        follow(note,note.path ? note.path[2]-note.lane : note.kind==='right' ? .32 : -.32);
      }
      light.classList.toggle('on',note.held);
    }
    function strike(lane,perfect,sustained) {
      if (sustained) {
        play(lanes[lane][0]);
        return;
      }
      touch(lane);
      if (!reduced?.matches) {
        lanes[lane][1]?.effect?.target?.style.setProperty('color',perfect ? '#fffadc' : 'currentColor');
        play(lanes[lane][1]);
      }
    }
    function clear() {
      pulse?.cancel();
      points?.cancel();
      verdict?.cancel();
      positions.length = 0;
      for (const light of contacts) {
        light.className = 'mk-contact';
        light.style.transform = '';
        light.getAnimations?.().forEach(animation=>animation.cancel());
      }
      for (const lane of lanes) for (const animation of lane) animation?.cancel();
    }
    return {touch,reward,strike,contact,follow,clear};
  }

  root.SeleneMoonTouch = {createGesture, createEffects};
})(window);

;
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

;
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

;
(function (root) {
  'use strict';

  function createRoll(roll,pads) {
    // Alternate two short rolls. A roll is reset only after every note on
    // it has retired. Visible notes never have to be repositioned in bulk.
    const sheets = [0,1].map(()=>{
      const layer = document.createElement('div');
      layer.className = 'mk-sheet';
      roll.appendChild(layer);
      return {layer,pool:[],count:0};
    });
    const reduced = root.matchMedia?.('(prefers-reduced-motion: reduce)');
    function createTrail() {
      const trail = document.createElement('div');
      trail.className = 'mk-trail';
      trail.hidden = true;
      trail.innerHTML = '<i><u></u><span></span></i><i><u></u><b></b></i>';
      return trail;
    }
    // Keep the incoming trail on its moving sheet. Each starting lane owns
    // one clipped copy, so pressing or releasing never reparents nodes
    // under the scrolling layer.
    const holds = new Set();
    const ribbons = pads.map(()=>{
      const mask = document.createElement('div');
      const strip = document.createElement('div');
      const trail = createTrail();
      mask.className = 'mk-sustain';
      mask.hidden = true;
      strip.appendChild(trail);
      mask.appendChild(strip);
      roll.parentNode.insertBefore(mask,roll);
      return {mask,strip,trail};
    });
    // Use media seconds for both strips and sheets. Small corrections
    // change speed instead of seeking the ribbon at a corner.
    function syncHold(state,time,rate) {
      if (state.motion) correctMotion(state.motion,time-state.base,rate);
      else state.strip.style.transform = 'translateY('+Math.min(1,(time-state.base)/state.span)*100+'%)';
    }
    function release(state) {
      if (!state.note.done) state.note.trail.hidden = false;
      state.note = null;
      holds.delete(state);
      state.motion?.cancel();
      state.mask.hidden = state.trail.hidden = true;
      state.mask.classList.remove('releasing','fading');
    }
    function hold(note,time,rate,now) {
      const state = ribbons[note.lane];
      if (!note.held) {
        if (state.note===note) release(state);
        return;
      }
      // A fast repeat can claim a lane before its previous fade ends.
      if (state.note) release(state);
      const {mask,strip,trail} = state;
      state.note = note;
      state.base = Math.min(time,note.time);
      state.span = note.end-state.base;
      // Limit the clip to the occupied lanes, especially at high DPR.
      mask.style.left = note.trail.style.left;
      mask.style.width = note.path ? '75%' : '25%';
      mask.style.height = state.span*velocity+'%';
      trail.className = note.trail.className;
      if (note.path) trail.style.setProperty('--turn',(note.end-note.turn)/state.span*100+'%');
      note.trail.hidden = true;
      mask.hidden = trail.hidden = false;
      if (!state.motion && strip.animate) {
        state.motion = strip.animate([{transform:'translateY(0)'},{transform:'translateY(100%)'}],
          {duration:1000,fill:'both',easing:'linear'});
      }
      holds.add(state);
      if (state.motion) {
        const motion = state.motion;
        motion.effect.updateTiming({duration:state.span*1000});
        motion.playbackRate = rate;
        const elapsed = (time-state.base)*1000;
        if (motion.timeline?.currentTime!=null) motion.startTime = now-elapsed/rate;
        else {
          motion.currentTime = elapsed;
          motion.play();
        }
      } else syncHold(state,time,rate);
    }

    let current, velocity, check, lastRate, active = 0, first;
    function allocate(layer) {
      const node = document.createElement('div');
      node.className = 'mk-note';
      const trail = createTrail();
      layer.appendChild(trail);
      layer.appendChild(node);
      const fade = node.animate?.([
        {opacity:1,transform:'translateY(-50%) scale(1)'},
        {opacity:0,transform:'translateY(-50%) scale(.76,.55)'},
      ],{duration:92,easing:'ease-out',fill:'forwards'});
      fade?.cancel();
      return {node,trail,fade};
    }
    function add(note,time,rate,now) {
      if (time-current.base >= Math.min(7,400/velocity)) {
        const spare = sheets.find(sheet=>sheet!==current && !sheet.count);
        if (spare) startSheet(spare,time,rate,now);
      }
      const {node,trail} = Object.assign(note,current.pool.pop() || allocate(current.layer));
      note.sheet = current;
      current.count++;
      node.hidden = false;
      node.dataset.lane = note.lane;
      node.dataset.kind = note.kind;
      node.style.left = note.lane*25+'%';
      node.style.backgroundImage = note.kind==='free' ? '' : root.SeleneMoonArt[note.kind];
      node.textContent = note.kind==='hold' ? '按住' : '';
      trail.hidden = note.end === note.time;
      if (!trail.hidden) {
        const path = note.path;
        trail.className = 'mk-trail '+note.kind;
        trail.style.left = (path ? Math.min(...path) : note.lane)*25+'%';
        trail.style.height = (note.end-note.time)*velocity+'%';
        if (path) {
          const turn = (note.end-note.turn)/(note.end-note.time);
          trail.style.setProperty('--turn',turn*100+'%');
          node.dataset.slide = 'linked';
        }
      }
      node.style.top = 'calc(var(--strike) - '+(note.time-current.base)*velocity+'%)';
      if (!trail.hidden) trail.style.top = 'calc(var(--strike) - '+(note.end-current.base)*velocity+'%)';
    }
    function consume(note,earlyRelease) {
      const state = ribbons[note.lane];
      if (state.note===note) {
        // Early releases still have visible geometry. Let the same strip
        // keep moving under the mask as it fades, then retire it normally.
        // The held head is already invisible. Retire it with the strip.
        state.mask.classList.add('releasing');
        if (earlyRelease) state.mask.classList.add('fading');
        note.retire = performance.now()+(reduced?.matches ? 0 : 160);
        return;
      }
      note.trail.hidden = true;
      if (note.fade && !reduced?.matches && (note.kind==='free' || note.kind==='tap')) {
        note.node.classList.add('resolved');
        note.node.removeAttribute('data-lit');
        note.fade.play();
        note.retire = performance.now()+95;
      } else note.node.hidden = true;
    }
    function remove(note) {
      if (ribbons[note.lane].note===note) release(ribbons[note.lane]);
      if (note.retire && (note.kind==='tap' || note.kind==='free')) note.fade?.cancel();
      const {node,trail} = note;
      if (!node.hidden) node.hidden = true;
      if (!trail.hidden) trail.hidden = true;
      node.removeAttribute('data-next');
      node.removeAttribute('data-lit');
      node.removeAttribute('data-slide');
      node.className = 'mk-note';
      const sheet = note.sheet;
      sheet.pool.push({node,trail,fade:note.fade});
      if (!--sheet.count && sheet!==current) park(sheet);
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
    function park(sheet) {
      sheet.motion?.cancel();
      sheet.layer.style.willChange = '';
    }
    function startSheet(sheet,time,rate,now) {
      current = sheet;
      sheet.base = time;
      sheet.layer.style.willChange = 'transform';
      sheet.layer.style.transform = transform(0);
      if (sheet.motion && sheet.velocity === velocity) {
        sheet.motion.currentTime = 0;
        sheet.motion.play();
      } else {
        sheet.velocity = velocity;
        const frames = [{transform:transform(0)},{transform:transform(24)}];
        sheet.motion = sheet.layer.animate?.(frames,{duration:24000,easing:'linear',fill:'both'});
      }
      if (sheet.motion) {
        sheet.motion.playbackRate = rate;
        // Anchor each layer to the exact timestamp used for its media base.
        // A pending play() alone can choose a different frame on each handoff.
        if (sheet.motion.timeline?.currentTime!=null) sheet.motion.startTime = now;
      }
    }
    function begin(time,speed,rate,now) {
      velocity = speed/rate;
      check = 0;
      startSheet(sheets[0],time,rate,now);
    }
    function sync(time,now,rate) {
      const correct = now >= check || rate !== lastRate;
      if (holds.size && (!current.motion || correct)) {
        for (const state of holds) {
          // A fading WAAPI strip can finish on its own clock. Never seek it back.
          if (!state.note.done || !state.motion) syncHold(state,time,rate);
        }
      }
      if (!correct && current.motion) return;
      lastRate = rate;
      check = now+200;
      for (const sheet of sheets) {
        if (sheet.count) correctSheet(sheet,time,rate);
      }
    }
    function correctSheet({motion,layer,base},time,rate) {
      if (!motion) {
        layer.style.transform = transform(time-base);
        return;
      }
      correctMotion(motion,time-base,rate);
    }
    function correctMotion(motion,elapsed,rate) {
      const error = elapsed-motion.currentTime/1000;
      if (Math.abs(error)>.25*rate) {
        motion.currentTime = elapsed*1000;
        motion.playbackRate = rate;
        return;
      }
      // Do not chase sub-frame sampling jitter with frequent rate changes.
      const speed = Math.abs(error)<.012*rate ? rate :
        rate+Math.max(-.06*rate,Math.min(.06*rate,error*3));
      if (Math.abs(speed-motion.playbackRate)>.01 || (speed===rate && motion.playbackRate!==rate)) {
        if (motion.updatePlaybackRate) motion.updatePlaybackRate(speed);
        else motion.playbackRate = speed;
      }
    }
    function stop(time) {
      for (const state of holds) release(state);
      for (const sheet of sheets) {
        if (sheet.count) sheet.layer.style.transform = transform(time-sheet.base);
        park(sheet);
      }
    }
    return {begin,add,consume,remove,lights,sync,stop,hold};
  }
  root.SeleneMoonRoll = {createRoll};
})(window);

;
// 月光琴阶 · 四轨星谱。歌曲只取自小手机提供的 Selene 播放桥。
(function (root) {
  'use strict';

  const chapters = root.SeleneMoonChapters;
  const levels = chapters.flatMap(({songs},chapter) => songs.map(([title,artist,recordId],i) => ({
    title, artist, chapter, id:chapter*10+i, recordId:recordId ?? chapter*10+i, bpm:76+chapter*4, gap:.76-chapter*.035,
  })));

  // Stable chapter palettes and moon positions, independent of the music provider.
  function jacket(id) {
    return '--tone:'+(198+(id*37)%114)+';--moon:'+(58+id*13%24)+'%';
  }

  function createMoonKeys({ container, getRecord, onSaveRecord, music }) {
    const {arrange,difficulties,speeds} = root.SeleneMoonChart;
    let difficulty = difficulties[1], flow = speeds[1];
    container.innerHTML = `<section class="mk">
      <header><div><small>得分</small><strong id="mkScore">0</strong></div>
        <div><small>连击</small><strong id="mkCombo">0</strong></div>
        <div><small>最高分</small><strong id="mkBest"></strong></div>
        <button id="mkRotate" aria-label="切换横屏" hidden><svg viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="11" rx="2"/><path d="M17 10v5M4 4h9l-2-2m2 2-2 2"/></svg></button>
        <button id="mkExpand" aria-label="全屏演奏" aria-pressed="false"><svg viewBox="0 0 24 24">
          <path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/>
          <path d="M4 10h6V4m4 0v6h6m0 4h-6v6m-4 0v-6H4"/></svg></button>
        <button id="mkPause" aria-label="暂停" disabled>Ⅱ</button></header>
      <div class="mk-board" tabindex="-1" aria-label="点击最下方深色键所在列，或按 D、F、J、K">
        <div class="mk-sky" aria-hidden="true">
          <svg viewBox="0 0 300 160" preserveAspectRatio="xMidYMin slice">
            <path fill="currentColor" d="M183 22a41 41 0 1 0 35 49 36 36 0 0 1-35-49"/>
            <path stroke="currentColor" fill="none" d="M-20 127Q45 38 152 98T320 53M-20 134Q45 45 152 105T320 60"/>
            <path fill="currentColor" d="m144 22 2 8 7 2-7 2-2 8-2-8-7-2 7-2zM224 80l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM50 35l2 9 9 2-9 2-2 9-2-9-9-2 9-2z"/>
          </svg>
        </div>
        <footer><span>D</span><span>F</span><span>J</span><span>K</span></footer>
        <div class="mk-depth"><div class="mk-roll"></div></div>
        <div class="mk-fx" aria-hidden="true">${Array.from({length:4},()=>`<i><b></b><em class="mk-contact"></em><svg viewBox="0 0 80 48">
          <path d="M24 18l-6-7m44 0-6 7M40 12V3" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2"/>
          <path fill="currentColor" d="M40 13l4 13 13 4-13 4-4 12-4-12-13-4 13-4zM13 11l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM67 7l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>
        </svg></i>`).join('')}</div>
        <span class="mk-feedback"></span>
        <div class="mk-count" hidden><strong></strong><span>准备好，先点最下方深色键</span><button id="mkCancelLoad" hidden>返回选曲</button></div>
        <div class="mk-cover"><section>
          <svg viewBox="0 0 80 64" aria-hidden="true"><path fill="#ffe2a4" d="M41 4a27 27 0 1 0 25 36A25 25 0 0 1 41 4"/><path fill="#fff" d="M54 6l3 10 9 3-9 3-3 10-3-10-9-3 9-3zM17 7l1 5 5 1-5 1-1 5-1-5-5-1 5-1zM68 27l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z"/></svg>
          <i class="mk-jacket" hidden aria-hidden="true"></i>
          <h2>月光琴阶</h2><p></p>
          <div id="mkModes" role="group" aria-label="玩法">
            <button aria-pressed="true">自由点按</button><button aria-pressed="false">节奏演奏</button>
          </div>
          <div id="mkDifficulty" role="group" aria-label="点按速度" hidden>${speeds.map(d =>
            `<button aria-pressed="${d===flow}">${d.name}</button>`).join('')}</div>
          <div id="mkLibrary">
            <nav><button aria-label="上一章">‹</button><select aria-label="选择章节">${chapters.map((c,i)=>`<option value="${i}">${i+1} · ${c.name}</option>`).join('')}</select><button aria-label="下一章">›</button></nav>
            <div id="mkLevels"></div>
          </div>
          <button id="mkStart" hidden>开始演奏</button>
          <button id="mkNext" hidden>下一关</button>
          <button id="mkRetry" hidden>再来一遍</button>
          <div id="mkTempo"><button aria-label="减慢节奏">−</button><b></b><button aria-label="加快节奏">＋</button></div>
          <button id="mkTap">跟鼓点轻点 4–8 次</button>
          <div id="mkActions"><button id="mkPlay"></button><button id="mkPractice">无音乐练习</button></div>
          <button id="mkResume">继续</button>
          <button id="mkRestart" hidden>重新开始</button>
          <button id="mkReset">返回选曲</button>
        </section></div>
      </div>
      <div class="mk-track"><div></div><b></b></div>
    </section>`;
    const $ = selector => container.querySelector(selector);
    const panel = $('.mk');
    panel.style.setProperty('--horizon',root.SeleneMoonArt.horizon);
    panel.style.setProperty('--moonlit',root.SeleneMoonArt.moonlit);
    panel.style.setProperty('--free-face',root.SeleneMoonArt.free);
    const board = $('.mk-board'), roll = $('.mk-roll'), cover = $('.mk-cover');
    const scoreEl = $('#mkScore'), comboEl = $('#mkCombo'), bestEl = $('#mkBest');
    const tempo = $('#mkTempo'), play = $('#mkPlay'), practice = $('#mkPractice');
    const restart = $('#mkRestart'), resume = $('#mkResume'), reset = $('#mkReset'), pause = $('#mkPause');
    const song = $('.mk-track div'), speed = $('.mk-track b');
    const list = $('#mkLevels'), launch = $('#mkStart'), retry = $('#mkRetry'), count = $('.mk-count');
    const cancelLoad = $('#mkCancelLoad'), loadingLabel = $('.mk-count span');
    const feedback = $('.mk-feedback'), nextLevel = $('#mkNext');
    const modes = $('#mkModes');
    const difficultyBar = $('#mkDifficulty');
    const reduced = root.matchMedia?.('(prefers-reduced-motion: reduce)');
    const effects = root.SeleneMoonTouch.createEffects(board,reduced);
    let rhythm = false;
    const instructions = () => rhythm ? (difficulty.id === 'easy'
      ? '慢速 · 只需点按，落到键面时点'
      : (difficulty.id === 'hard' ? '快速 · 含半拍' : '常速') + ' · 长条按住，沿箭头滑动')
      : '深色键出现就能点，也可点下方对应列';
    function renderSpeeds() {
      difficultyBar.setAttribute('aria-label',rhythm ? '演奏难度' : '点按速度');
      [...difficultyBar.children].forEach((button,i) => {
        const option = (rhythm ? difficulties : speeds)[i];
        button.textContent = option.name;
        button.setAttribute('aria-pressed',String(option === (rhythm ? difficulty : flow)));
      });
    }
    modes.onclick = event => {
      if (event.target.tagName !== 'BUTTON') return;
      const next = event.target === modes.lastElementChild;
      if (next !== rhythm && !manual) {
        bpm = next ? 84 : flow.bpm;
        tempoLabel();
      }
      rhythm = next;
      board.classList.toggle('rhythm',rhythm);
      panel.classList.toggle('mk-night',rhythm);
      modes.firstElementChild.setAttribute('aria-pressed',String(!rhythm));
      modes.lastElementChild.setAttribute('aria-pressed',String(rhythm));
      renderSpeeds();
      $('.mk-cover p').textContent = instructions();
      renderChapter();
    };
    difficultyBar.onclick = event => {
      if (event.target.tagName !== 'BUTTON') return;
      const index = [...difficultyBar.children].indexOf(event.target);
      if (rhythm) difficulty = difficulties[index];
      else {
        flow = speeds[index];
        if (!manual) bpm = flow.bpm;
        tempoLabel();
      }
      renderSpeeds();
      $('.mk-cover p').textContent = instructions();
      renderChapter();
    };
    let flash, checkpoint;
    function hint(message) {
      if (feedback.textContent !== message) feedback.textContent = message;
      effects.reward();
      clearTimeout(flash);
      flash = setTimeout(() => { feedback.textContent = ''; },460);
    }
    const pads = [...board.querySelectorAll('footer span')];
    let chapter = 0, level = null, selection, replay, countdown, waitTimer, loadLimit, hits = 0, perfects = 0, longest, initialBpm;
    let phase = 'ready', bpm = flow.bpm, score = 0, combo = 0, best = getRecord().bestScore || 0;
    let lastTime = 0, frame, track = null, startedHere = false, operation = 0;
    bestEl.textContent = best;
    const tap = $('#mkTap');
    let duration, source, generation, analyzed, beats, pendingBeats, anchor, taps = [], manual = false, requestId = 0;

    let analyzing = false, chart, tempoBpm, timeline, rate = 1, travel;
    const notes = [], view = root.SeleneMoonRoll.createRoll(roll,pads);
    const stage = root.SeleneMoonStage.create(panel,board);
    const {column,height,measure} = stage;
    const gesture = root.SeleneMoonTouch.createGesture(scoreNote,(lane,kind,note,completed)=>{
      const pad = pads[lane];
      pad.classList.toggle('pressed',!!kind);
      // Keep the last tint on the fading overlay while the label returns.
      if (kind) pad.dataset.glow = kind;
      if (kind && lane!==note.lane) effects.strike(lane,false,true);
      if (!note.held || (kind && lane===note.lane)) effects.contact(note,completed);
      if (!kind && !note.held && !completed) {
        note.node.classList.remove('held');
        if (note.end>note.time) view.hold(note);
      }
    },effects.follow);
    function tempoLabel() {
      tempo.querySelector('b').textContent = speed.textContent = beats && (track || phase !== 'playing') ? '自动拍点' : `${bpm} BPM`;
    }
    function adoptBeats(points) {
      return chart.adopt(arrange(points,level,rate,rhythm && difficulty,flow),rate);
    }
    function selectSong(state) {
      if (document.hidden || phase === 'closed') return;
      if (state?.id !== source || state?.generation !== generation) {
        source = state?.id;
        generation = state?.generation;
        requestId++;
        pendingBeats = beats = anchor = null;
        taps = [];
        analyzing = analyzed = manual = false;
        tap.textContent = '跟鼓点轻点 4–8 次';
        tempoLabel();
      }
      if (!state?.trackId || state.loading || state.awaitingSource || manual || analyzed) return;
      analyzed = true;
      const request = ++requestId;
      const result = music.beatMap(state.trackId);
      if (!result) return;
      analyzing = true;
      tap.textContent = '拍点分析中 · 可手动跟拍';
      result.then(map => {
        if (request !== requestId || manual || phase === 'closed') return;
        const points = map?.beats;
        if (map?.ok && map.protocolVersion === 1 && map.trackId === state.trackId &&
            Number.isFinite(map.confidence) && map.confidence >= .6 && map.confidence <= 1 &&
            Array.isArray(points) && points.length >= 4 && points.length <= 100000 &&
            points.every((n,i) => Number.isFinite(n) && n >= 0 && n <= state.duration && (!i || n > points[i-1]))) {
          if (track && phase === 'playing' && !adoptBeats(points)) {
            pendingBeats = points;
            return;
          }
          beats = points;
          tempoLabel();
          tap.textContent = '已自动对拍 · 可手动跟拍';
        } else tap.textContent = '拍点不可靠 · 请手动跟拍';
      }).catch(() => {
        if (phase !== 'closed' && request === requestId && !manual) tap.textContent = '自动对拍不可用 · 请手动跟拍';
      }).finally(() => { if (request === requestId) analyzing = false; });
    }
    tap.onpointerdown = event => {
      if (event.button !== 0 || !music?.current()?.playing || phase === 'starting') return;
      const time = music.time(), gap = time - taps.at(-1);
      if (gap < .24 || gap > 1.25) taps = [];
      taps.push(time);
      if (taps.length > 8) taps.shift();
      manual = true; pendingBeats = null;
      tap.textContent = `已跟拍 ${taps.length} / 4`;
      if (taps.length < 4) return;
      // Least-squares line through the last 4–8 taps estimates period and phase.
      const middle = (taps.length - 1) / 2;
      const period = taps.reduce((sum,t,i) => sum + t*(i-middle),0) / taps.reduce((sum,t,i) => sum + (i-middle)**2,0);
      bpm = Math.round(60 / period);
      anchor = taps.reduce((sum,t) => sum+t,0)/taps.length - middle * 60/bpm;
      beats = null;
      tempoLabel();
      tap.textContent = `已对拍 · ${taps.length} 次 · 可继续`;
    };

    function showTrack(state) {
      selectSong(state);
      tap.hidden = !state?.playing || state.loading || !!level || phase === 'over';
      resume.disabled = !!track && (!state || state.loading);
      const label = state ? [state.title || '未知曲目', state.artist].filter(Boolean).join(' · ') : '可连接 Selene 或无音乐练习';
      const text = level ? level.title + ' · ' + level.artist : !track && ['playing','paused'].includes(phase) ? '无音乐练习' : label;
      if (song.textContent !== text) song.textContent = text;
      play.disabled = !state || state.loading;
      const action = state?.playing ? '跟随当前播放' : '用 Selene 播放';
      if (play.textContent !== action) play.textContent = action;
    }
    const library = $('#mkLibrary'), chapterSelect = $('select');
    function renderChapter() {
      chapterSelect.value = chapter;
      const rec = getRecord();
      const records = (rhythm ? rec.rhythmLevels?.[difficulty.id] : rec.levels) || {};
      list.innerHTML = levels.filter(item=>item.chapter === chapter).map(({id,title,artist,recordId}) =>
        `<button data-level="${id}"><i class="mk-jacket" style="${jacket(id)}">${String(id+1).padStart(2,'0')}</i><span><strong>${title}</strong><small>${artist}</small></span><em>${(records[recordId]?.score || records[recordId]?.clear) ? (records[recordId].clear ? '✓ ' : '') + Number(records[recordId].score) : '›'}</em></button>`).join('');
      list.scrollTop = 0;
    }
    chapterSelect.onchange = () => { chapter = Number(chapterSelect.value); renderChapter(); };
    library.querySelector('nav').onclick = event => {
      if (event.target.tagName !== 'BUTTON') return;
      chapter = (chapter + (event.target === chapterSelect.previousElementSibling ? -1 : 1) + chapters.length) % chapters.length;
      renderChapter();
    };
    function menu(next, reason, clear = false) {
      phase = next;
      if (pendingBeats) {
        beats = pendingBeats; pendingBeats = null;
        tap.textContent = '已自动对拍 · 可手动跟拍';
      }
      const unavailable = next === 'unavailable';
      const paused = next === 'paused', ready = next === 'ready', picking = next === 'pick';
      pause.disabled = true;
      count.hidden = true;
      cover.hidden = false;
      roll.hidden = !paused;
      cover.scrollTop = 0;
      const art = $('.mk-cover section > .mk-jacket');
      art.hidden = !level;
      if (level) art.style.cssText = jacket(level.id);
      $('.mk-cover section > svg').toggleAttribute('hidden',!!level);
      cover.dataset.phase = next;
      $('.mk-cover h2').textContent = ready ? '月光琴阶' : picking ? level.title : paused ? '已暂停' : reason;
      $('.mk-cover p').textContent = ready ? (reason || instructions()) :
        unavailable ? '请检查 Selene 的音源，或返回选曲换一首。' :
        next === 'recover' ? '可以从当前进度接上，或重新选曲。' : paused || picking ? reason :
        `${score} 分 · 最长 ${longest} 连击`+(clear ? `\n命中 ${hits} · 完美 ${perfects}` : '');
      modes.hidden = library.hidden = !ready;
      difficultyBar.hidden = !ready;
      if (ready) renderChapter();
      launch.hidden = !picking || !selection;
      retry.hidden = !['over','recover','unavailable'].includes(next) || !replay;
      retry.textContent = unavailable ? '重新加载' : '再来一遍';
      resume.textContent = next === 'recover' ? '从当前位置开始' : '继续';
      nextLevel.hidden = !clear || !level || level.id+1 >= levels.length;
      restart.hidden = !paused || !replay;
      resume.hidden = !paused && next !== 'recover';
      reset.hidden = ready;
      $('#mkActions').hidden = !ready;
      tempo.hidden = picking || !!level || next === 'over' || unavailable;
      tempoLabel();
      showTrack(music?.current());
      if (picking || next === 'over' || unavailable) tap.hidden = true;
    }
    function save(clear = false) {
      if (!score && !(clear && level)) return;
      best = Math.max(best, score);
      bestEl.textContent = best;
      const rec = getRecord(), patch = {bestScore:best,bestCombo:Math.max(rec.bestCombo || 0,longest)};
      if (level) {
        const id = level.recordId, records = rhythm ? rec.rhythmLevels?.[difficulty.id] : rec.levels;
        const old = records?.[id];
        const updated = {...records,[id]:{score:Math.max(old?.score || 0,score),clear:!!old?.clear || clear}};
        if (rhythm) patch.rhythmLevels = {...rec.rhythmLevels,[difficulty.id]:updated};
        else patch.levels = updated;
      }
      onSaveRecord(patch);
    }
    function stop(next, reason, clear = false) {
      operation++;
      gesture.cancel();
      effects.clear();
      clearTimeout(countdown);
      clearTimeout(checkpoint);
      clearTimeout(flash);
      feedback.textContent = '';
      clearTimeout(waitTimer);
      clearTimeout(loadLimit);
      music?.cancelSearch();
      cancelAnimationFrame(frame);
      board.classList.remove('performing');
      view.stop(lastTime);
      const state = music?.current();
      const owns = startedHere && state && state.id === track && state.generation === generation;
      const cancelSource = phase === 'starting' && state?.loading;
      startedHere = false;
      phase = next;
      if (owns && (state.playing || cancelSource)) music.pause();
      music?.cancelPlay();
      save(clear);
      if (next !== 'paused' && next !== 'recover') track = null;
      if (next === 'ready') {
        level = selection = replay = null;
        score = combo = longest = hits = perfects = 0;
      }
      if (next !== 'closed') menu(next, reason, clear);
    }
    function finish() { stop('over',level ? '关卡完成' : '演奏完成',true); }
    const clock = () => track ? music.time() : performance.now()/1000;
    const early = () => rhythm ? difficulty.window*rate : travel;
    function refresh(time,now) {
      // New keys enter above the viewport. Remove resolved notes individually,
      // including chords hit in reverse order and taps inside a sustained note.
      for (let i=notes.length-1;i>=0;i--) {
        if (!notes[i].done || now < notes[i].retire) continue;
        view.remove(notes[i]);
        notes.splice(i,1);
      }
      while (chart.peek() < duration && chart.peek() <= time+travel*1.48) {
        for (const note of chart.next()) {
          notes.push(note);
          view.add(note,time,rate,now);
        }
      }
      view.lights(notes,time,early(),!rhythm);
    }
    function tick(frameStamp) {
      if (phase !== 'playing') return;
      const now = performance.now();
      const status = timeline.update(now,clock());
      if (status === 'seek') return stop('paused','播放位置已跳转，点继续接上');
      const time = timeline.read(now);
      if (status === 'stall') {
        // A blocked main thread cannot deliver input. Skip only notes whose
        // window was lost, leaving the score and the player's clock alone.
        gesture.cancel();
        const recover = time+.12*rate;
        for (const n of notes) if (n.time < recover) n.done = true;
        if (chart.peek() < recover) chart.skip(recover);
      }
      lastTime = time;
      gesture.tick(time);
      if (time >= duration) return finish();
      const late = rhythm ? (difficulty.window+.045)*rate : travel*.15;
      for (const note of notes) {
        if (note.done || note.held || time-note.time <= late) continue;
        note.done = true;
        if (combo) comboEl.textContent = combo = 0;
      }
      refresh(time,now);
      // A beat map can end well before the outro. Only the player ends the song.
      // WAAPI samples the document timeline at the frame boundary. The
      // callback can run later, especially while the tavern is rendering.
      view.sync(timeline.read(frameStamp),now,rate);
      frame = requestAnimationFrame(tick);
    }
    function begin(state, continuing) {
      clearTimeout(loadLimit);
      phase = 'playing';
      board.classList.toggle('performing',rhythm);
      count.hidden = cover.hidden = true;
      roll.hidden = false;
      rate = state?.playbackRate || 1;
      duration = state?.duration || Infinity;
      measure();
      const now = performance.now();
      lastTime = clock();
      timeline = root.SeleneMoonChart.clock(now,lastTime,rate);
      const points = track && arrange(beats,level,rate,rhythm && difficulty,flow);
      const fallback = level ? level.bpm + (rhythm ? 0 : flow.extra) : bpm;
      tempoBpm = fallback * (rhythm && (!track || !manual) ? difficulty.density : 1);
      const lead = track ? (continuing ? .8 : rhythm ? 1.4 : 1) : rhythm ? 1.65 : Math.min(1.05,69/bpm);
      const start = lastTime+lead*rate;
      chart = root.SeleneMoonChart.sequence({
        points:points || null, start, origin:track ? (level ? 0 : anchor ?? 0) : start,
        bpm:tempoBpm, rate, difficulty:rhythm && difficulty, duration, seed:(level?.id ?? 0)+1,
      });
      if (!continuing && chart.peek() >= duration && start >= duration) return stop('over','已到曲尾');
      const velocity = rhythm ? difficulty.step : flow.step;
      // Projected top edge at 36 degrees is ~1.95 lane heights above
      // the keys. Leave a little headroom for the note cap.
      travel = (rhythm ? 205 : 107)*rate/velocity;
      for (const note of notes) view.remove(note);
      notes.length = 0;
      view.begin(lastTime,velocity,rate,now);
      refresh(lastTime,now);
      tempoLabel();
      if (!points) speed.textContent = (level ? '备用 ' : '')+Math.round(tempoBpm)+' BPM';
      board.focus({preventScroll:true});
      pause.disabled = false;
      showTrack(music?.current());
      frame = requestAnimationFrame(tick);
    }
    async function pick(item) {
      const token = ++operation;
      level = item;
      selection = null;
      menu('pick','正在 Selene 中查找 · '+item.artist);
      try {
        const result = await music?.findSong(item.title,item.artist);
        if (token !== operation) return;
        if (!result) throw Error();
        selection = result;
        menu('pick',`第 ${item.id+1} 关 · ${item.artist}\n${rhythm ? difficulty.name+'演奏' : flow.name+'点按'} · 整曲计分 · 漏键不断曲`);
      } catch {
        if (token === operation) menu('pick',music ? '当前音源未找到可用版本，请切换音源或选择其他歌曲。' : '请连接 Selene 播放器，或返回无音乐练习。');
      }
    }
    list.onclick = event => {
      const button = event.target.closest('[data-level]');
      if (button) pick(levels[Number(button.dataset.level)]);
    };

    // A selection may load asynchronously. Do not start the board until the
    // requested song is actually playing, and never seek a replacement track.
    async function connect(token, continuing, rewind) {
      if (operation !== token) return;
      phase = 'starting';
      $('.mk-count strong').textContent = '♫';
      loadingLabel.textContent = '正在准备…';
      if (!track) return begin(null, continuing);
      cancelLoad.hidden = false;
      // playTrack accepts a request before the player probes its sources.
      // Bound the whole operation, including promises that never settle.
      loadLimit = setTimeout(() => {
        if (operation === token && phase === 'starting') stop('unavailable','音源加载超时');
      },60000);
      try {
        let state = music.refresh();
        const restarting = !continuing && (rewind || !!level);
        if (level && !continuing && selection.matches(state)) track = state.id;
        if (level && !continuing && !selection.matches(state)) {
          track = 'pending-level';
          startedHere = true;
          await selection.play();
        } else {
          if (state?.id !== track) throw Error();
          if (restarting && !state.loading) {
            startedHere = true;
            // Some players restore a saved position during play(), overriding
            // this first seek. Verify against live playback below.
            await music.rewind(track).catch(() => {});
            if (operation !== token) return;
          }
          state = music.current();
          if (state?.id !== track) throw Error();
          if (!state.playing && !state.loading) {
            startedHere = true;
            await music.play(track);
          }
        }
        if (operation !== token) return;
        let idleSince, lastRead = 0;
        let analyzeUntil, firstPlaying, confirmedAt, retried = false, reloaded = false;
        const later = () => { waitTimer = setTimeout(ready,100); };
        async function ready() {
          if (token !== operation) return;
          try {
            const now = performance.now();
            // Trust playback events while buffering. A low-frequency snapshot
            // also covers WebViews that skipped the final ready event.
            let current = music.current();
            if (now-lastRead >= 1000 || (restarting && !analyzeUntil && current?.playing && !current.loading)) {
              lastRead = now;
              current = music.refresh();
            }
            if (operation !== token) return;
            if (level && !continuing && selection.matches(current)) replay.id = track = current.id;
            if (current && current.id !== track && track !== 'pending-level') return stop('ready','已切换歌曲');
            if (current?.id === track && current.loading) {
              idleSince = confirmedAt = firstPlaying = analyzeUntil = null;
              const label = 'Selene 正在加载音源…';
              if (loadingLabel.textContent !== label) loadingLabel.textContent = label;
              return later();
            }
            if (current?.id !== track || !current.playing || !current.duration) {
              idleSince ??= now;
              if (now-idleSince >= 10000) return stop('unavailable','播放器未开始播放');
              return later();
            }
            idleSince = null;
            selectSong(current);
            if (restarting && analyzeUntil == null) {
              firstPlaying ??= now;
              const elapsed = now-firstPlaying;
              const atStart = music.time() <= .65 + Math.min(elapsed,650)/1000*(current.playbackRate || 1);
              if (!atStart) {
                confirmedAt = null;
                loadingLabel.textContent = '正在返回曲头…';
                if (!retried && elapsed >= 300) {
                  retried = true;
                  await music.rewind(track).catch(() => {});
                } else if (elapsed >= 1400) {
                  if (!level || reloaded) return stop('recover','当前音源暂不支持回到曲头');
                  reloaded = true;
                  firstPlaying = null;
                  await selection.play();
                }
                if (operation === token) later();
                return;
              }
              // One stale zero while the source is switching is not a confirmation.
              confirmedAt ??= now;
              if (now-confirmedAt < 90) return later();
            }
            analyzeUntil ??= now+2000;
            if (level && analyzing && now < analyzeUntil) {
              if (loadingLabel.textContent !== '正在识别拍点…') loadingLabel.textContent = '正在识别拍点…';
              return later();
            }
            begin(current,continuing);
          } catch {
            if (operation === token) stop('unavailable','播放失败，请重新选曲');
          }
        }
        ready();
      } catch {
        if (operation === token) stop('unavailable','播放失败，请重新选曲');
      }
    }
    function start(id, continuing = false, rewind = false) {
      if (document.hidden || ['starting','playing','counting','closed'].includes(phase)) return;
      const token = ++operation;
      effects.clear();
      track = id || null;
      cover.hidden = true;
      roll.hidden = true;
      count.hidden = false;
      cancelLoad.hidden = true;
      if (continuing) return connect(token,true,false);
      if (!rewind) initialBpm = bpm;
      else bpm = initialBpm;
      replay = {id:track};
      score = combo = longest = hits = perfects = 0;
      scoreEl.textContent = comboEl.textContent = '0';
      phase = 'counting';
      for (const note of notes) view.remove(note);
      notes.length = 0;
      view.lights(notes,0,0,true);
      loadingLabel.textContent = rhythm ? difficulty.name+' · 落到键面时点按' : '准备好，先点最下方深色键';
      let remaining = 3;
      function step() {
        if (operation !== token) return;
        if (!remaining) return connect(token,false,rewind);
        const number = $('.mk-count strong');
        number.textContent = remaining--;
        if (!reduced?.matches) number.animate?.([
          {opacity:.55,transform:'scale(1.22)'},{opacity:1,transform:'scale(1)'}
        ],{duration:210,easing:'ease-out'});
        countdown = setTimeout(step,1000);
      }
      step();
    }
    function eventTime(event) {
      const now = performance.now();
      const delay = now-event.timeStamp;
      return timeline.read(delay >= 0 && delay < 180 ? event.timeStamp : now);
    }
    function hit(lane,event,x=lane,y=0) {
      const id = event.pointerId ?? event.code;
      if (gesture.has(id)) return;
      const time = eventTime(event);
      let best, distance = Infinity;
      for (const note of notes) {
        if (note.done || note.held || note.lane !== lane) continue;
        const delta = time-note.time;
        if (delta < -early() && (rhythm || event.target !== note.node)) break;
        if (delta > (rhythm ? difficulty.window*rate : travel*.15)) continue;
        // A direct touch on a free key selects that exact key. Pads and
        // keyboard take the bottom key, rhythm takes the nearest on this lane.
        if (!rhythm && event.target === note.node) { best = note; break; }
        if (best && !rhythm) continue;
        if (Math.abs(delta) < distance) { best = note; distance = Math.abs(delta); }
      }
      // Restore the small edge cushion of the earlier controls. Only fall
      // back across a divider when the touched lane has no playable note.
      if (!best && event.pointerId != null && Math.abs(x-lane) >= .36 && Math.abs(x-lane) <= .52) {
        const neighbor = lane + Math.sign(x-lane);
        for (const note of notes) {
          if (note.done || note.held || note.lane !== neighbor) continue;
          const delta = time-note.time;
          if (delta < -early() || delta > (rhythm ? difficulty.window*rate : travel*.15)) continue;
          if (!best || (rhythm && Math.abs(delta)<Math.abs(time-best.time))) best = note;
        }
        if (best) lane = neighbor;
      }
      if (!best) return effects.touch(lane);
      gesture.start(id,best,time,x,y,rate);
      if (best.held) {
        // Sustained keys already light up on contact. Avoid simultaneous
        // full-lane flashes and key scaling while the finger is down.
        best.node.classList.add('held');
        if (best.end>best.time) {
          // Judge at the input timestamp, but start the moving strip at the
          // current song position, including time spent in the input queue.
          const now = performance.now();
          view.hold(best,timeline.read(now),rate,now);
        }
        if (typeof id === 'number') {
          try { board.setPointerCapture(id); } catch { /* pointer already lifted */ }
        }
      }
      view.lights(notes,time,early(),!rhythm);
    }
    function scoreNote(note,delta,earlyRelease) {
      if (note.done) return;
      note.done = true;
      view.consume(note,earlyRelease);
      combo++;
      longest = Math.max(longest,combo);
      const perfect = Math.abs(delta) <= (rhythm ? difficulty.perfect : .15);
      // Let the contact ring carry sustained hits, with one short lane pulse.
      effects.strike(note.path?.[2] ?? note.lane,perfect,note.kind!=='tap' && note.kind!=='free');
      hits++;
      if (perfect) perfects++;
      score += perfect ? 150 : 100;
      feedback.classList.toggle('perfect',perfect);
      hint((note.kind === 'hold' ? '长按 · ' : note.path ? '滑轨 · ' : '')+(perfect ? '完美 +150' : '命中 +100'));
      comboEl.textContent = combo;
      scoreEl.textContent = score;
      // Keep the original reward checkpoints, outside the input handler.
      if (combo%20 === 0) checkpoint = setTimeout(save,80);
      if (!track && combo%20 === 0 && bpm < 200) {
        bpm = Math.min(200,bpm+10);
        tempoBpm = bpm * (rhythm ? difficulty.density : 1);
        chart.tempo(tempoBpm);
        speed.textContent = Math.round(tempoBpm)+' BPM';
      }
    }
    function keydown(event) {
      if (phase !== 'playing' || event.altKey || event.ctrlKey || event.metaKey) return;
      if (!event.repeat && gesture.arrow(event.code,eventTime(event))) { event.preventDefault(); event.stopPropagation(); return; }
      const lane = ['KeyD','KeyF','KeyJ','KeyK'].indexOf(event.code);
      if (lane < 0 && event.code !== 'Space') return;
      event.preventDefault(); event.stopPropagation();
      if (!event.repeat) lane < 0 ? pause.click() : hit(lane,event);
    }
    function move(event) {
      if (!gesture.has(event.pointerId)) return;
      const samples = event.getCoalescedEvents?.();
      if (samples?.length) {
        for (const sample of samples) {
          gesture.move(event.pointerId,eventTime(sample),column(sample),height(sample));
          if (!gesture.has(event.pointerId)) return;
        }
        const last = samples[samples.length-1];
        if (last.clientX===event.clientX && last.clientY===event.clientY && last.timeStamp===event.timeStamp) return;
      }
      gesture.move(event.pointerId,eventTime(event),column(event),height(event));
    }
    function release(event) {
      const id = event.pointerId ?? event.code;
      if (!gesture.has(id)) return;
      if (event.type === 'pointerup') move(event);
      gesture.release(id,eventTime(event),event.type !== 'keyup' && event.type !== 'pointerup');
    }
    board.onkeyup = board.onpointerup = board.onpointercancel = release;
    board.onpointermove = move;
    board.onlostpointercapture = event => { if (event.target === board) release(event); };
    board.onpointerdown = event => {
      if (event.button !== 0 || phase !== 'playing' || cover.contains(event.target)) return;
      event.preventDefault();
      const x = column(event);
      const pad = pads.indexOf(event.target);
      const lane = pad >= 0 ? pad : event.target.dataset.lane != null ? Number(event.target.dataset.lane) : Math.round(x);
      if (lane >= 0 && lane < 4) hit(lane,event,x,height(event));
    };
    const unsubscribe = music?.subscribe(state => {
      if (phase === 'closed') return;
      if (phase === 'starting' && level && startedHere && selection.matches(state)) {
        track = replay.id = state.id;
      }
      if (track && ['playing','paused'].includes(phase)) {
        if (phase === 'playing' && lastTime >= duration-.35 && (state?.id !== track || !state?.playing)) return finish();
        if (state?.id !== track) return stop('ready',state ? '已切换歌曲' : '播放器已断开');
        const newRate = state.playbackRate || 1;
        if (phase === 'playing' && rate !== newRate) {
          timeline.change(performance.now(),newRate);
          rate = newRate;
        }
        if (state.generation !== generation) return stop('ready','播放源已更新，请重新开始');
        if (phase === 'playing' && (!state.playing || state.loading)) return stop('paused','播放器已暂停或缓冲中');
      }
      if (!document.hidden && phase !== 'playing' && phase !== 'counting') showTrack(state);
    });
    function back() {
      operation++;
      music?.cancelSearch();
      selection = replay = level = track = null;
      score = combo = longest = hits = perfects = 0;
      scoreEl.textContent = comboEl.textContent = '0';
      menu('ready');
    }
    function hide() {
      if (document.hidden) stage.collapse();
      if (!document.hidden) showTrack(music?.current());
      else if (phase === 'playing') stop('paused','回到游戏后点继续');
      else if (phase === 'counting' || phase === 'starting') stop('over','准备已中断');
      else if (phase === 'pick' && !selection) back();
    }
    tempo.onclick = event => {
      if (event.target.tagName !== 'BUTTON') return;
      manual = true; pendingBeats = beats = null; taps = [];
      tap.textContent = '跟鼓点轻点 4–8 次';
      bpm = Math.max(60, Math.min(200, bpm + (event.target === tempo.firstElementChild ? -5 : 5)));
      tempoLabel();
    };
    play.onclick = () => { const state = music?.current(); if (state) start(state.id); };
    practice.onclick = () => start(null);
    launch.onclick = () => start('pending-level');
    nextLevel.onclick = () => {
      const next = levels[level.id+1];
      back();
      chapter = next.chapter;
      pick(next);
    };
    restart.onclick = retry.onclick = () => start(replay.id,false,true);
    pause.onclick = () => stop('paused',`${score} 分 · ${combo} 连击`);
    resume.onclick = () => start(track,true);
    cancelLoad.onclick = () => { if (phase === 'starting') stop('ready'); };
    reset.onclick = back;
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('keydown', keydown);
    menu('ready');
    return {
      destroy() {
        stage.destroy();
        unsubscribe?.();
        document.removeEventListener('visibilitychange', hide);
        window.removeEventListener('keydown', keydown);
        stop('closed');
      },
    };
  }

  root.MG_GAMES = root.MG_GAMES || {};
  root.MG_GAMES['moon-keys'] = {
    id: 'moon-keys',
    name: '月光琴阶',
    badge: '音乐',
    desc: '160 首歌 · 自由点按与节奏演奏',
    gradient: 'linear-gradient(145deg,#958ae9,#35345e)',
    icon: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 2a10 10 0 1 0 12 13A9 9 0 0 1 10 2"/><path d="m17 2 1.5 4L23 7.5 18.5 9 17 13l-1.5-4L11 7.5 15.5 6z"/></svg>',
    formatStat: rec => rec?.bestScore ? `最高 ${rec.bestScore} 分 · ${rec.bestCombo} 连击` : '四轨点奏 · Selene 音乐',
    create: createMoonKeys,
  };
})(typeof window !== 'undefined' ? window : globalThis);


}
