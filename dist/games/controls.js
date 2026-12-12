const asset=file=>new URL('./assets/'+file,import.meta.url).href;
export default function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){
addStyle("/* 各休闲/益智游戏的独立界面主题。仅作用于存在对应游戏画布的页面，避免互相污染。 */\n\n/* 甜点消消乐：甜品店操作台，工具做成小号烘焙模具 */\n.mg-body:has(#m3Canvas) {\n  background: #fff8f3;\n  color: #553a43;\n}\n.mg-body:has(#m3Canvas) .m3-top-card {\n  border: 1px solid #f0d9d3;\n  border-radius: 12px;\n  background: #fffdfb;\n  box-shadow: 0 3px 10px rgba(118, 69, 73, 0.06);\n}\n.mg-body:has(#m3Canvas) .m3-moves-badge {\n  border-radius: 10px;\n  background: #6f3948;\n  box-shadow: none;\n}\n.mg-body:has(#m3Canvas) .m3-goal-tag,\n.mg-body:has(#m3Canvas) .pc-level-pill {\n  border: 1px solid #eccbc5;\n  background: #fff1ec;\n  color: #854757;\n  box-shadow: none;\n}\n.mg-body:has(#m3Canvas) .m3-progress {\n  background: #f2e4df;\n}\n.mg-body:has(#m3Canvas) .m3-canvas-wrap {\n  border-radius: 12px;\n  box-shadow: 0 5px 16px rgba(118, 69, 73, 0.1);\n}\n.mg-body:has(#m3Canvas) .pc-orb-bar {\n  gap: 7px;\n}\n.mg-body:has(#m3Canvas) .pc-orb-btn {\n  border-radius: 10px;\n  border: 1px solid #ead8d2;\n  background: #fff;\n  box-shadow: 0 2px 0 #e8d5cf;\n}\n.mg-body:has(#m3Canvas) .pc-orb-btn:active {\n  transform: translateY(2px);\n  box-shadow: none;\n}\n\n/* 水晶俄罗斯方块：深色街机框体，信息面板和按键强调功能性 */\n.tetris-ui {\n  --tetris-line: #34415e;\n  --tetris-text: #dce8ff;\n  flex: 1 1 auto;\n  min-height: 0;\n  display: flex;\n  flex-direction: column;\n  color: var(--tetris-text);\n}\n.mg-body:has(.tetris-ui) { background: #111827; }\n.tetris-ui .mg-chip {\n  border-color: var(--tetris-line);\n  background: #1b2538;\n  color: #f3f7ff;\n  box-shadow: none;\n}\n.tetris-ui .mg-chip .label { color: #8fa3c7; }\n.tetris-ui .mg-btn.soft {\n  border: 1px solid #3b4c6c;\n  background: #22304a;\n  color: #c8d8f5;\n  box-shadow: 0 2px 0 #0b1220;\n}\n.tetris-ui .mg-btn.dark {\n  background: #2563eb;\n  box-shadow: 0 3px 0 #173c91;\n}\n.tetris-ui .tt-box {\n  border: 1px solid var(--tetris-line);\n  border-radius: 6px;\n  background: #182235;\n  box-shadow: none;\n}\n.tetris-ui .tt-box-label { color: #8fa3c7; }\n.tetris-ui .tt-canvas {\n  border: 2px solid #3b82f6;\n  border-radius: 4px;\n  box-shadow: 0 0 0 4px #182235;\n}\n.tetris-ui .tt-guide { color:#a8bcdf; font-size:11px; text-align:center; line-height:1.7 }\n@container (max-height:460px) { .tetris-ui .tt-guide { display:none } }\n\n/* 迷宫吃豆人：街机迷宫，黄色只用于方向和关键操作 */\n.mg-body:has(#pmCanvas) { background: #090e1d; }\n.mg-body:has(#pmCanvas) .mg-chip {\n  border-color: #25345d;\n  background: #111b36;\n  color: #f5f7ff;\n  box-shadow: none;\n}\n.mg-body:has(#pmCanvas) .mg-chip .label { color: #7f91bd; }\n.mg-body:has(#pmCanvas) .mg-btn.soft {\n  border: 1px solid #35446c;\n  background: #17213e;\n  color: #d7e0fa;\n  box-shadow: 0 2px 0 #050914;\n}\n.mg-body:has(#pmCanvas) .pm-wrap {\n  flex: 0 0 auto;\n  border-radius: 6px;\n  background: #050914;\n  box-shadow: 0 0 0 1px #263661;\n}\n.mg-body:has(#pmCanvas) .pm-canvas { border-radius: 4px; }\n.mg-body:has(#pmCanvas) .tt-key {\n  border: 1px solid #806c1c;\n  border-radius: 6px;\n  background: #272713;\n  color: #f8d94a;\n  box-shadow: 0 3px 0 #050914;\n}\n.mg-body:has(#pmCanvas) .mg-tip { color: #8190b5; }\n\n/* 2048：纸质数字棋盘，暖灰与棕色，不使用彩色渐变 */\n.mg-body:has(#m2Canvas) { background: #f4f0e9; }\n.mg-body:has(#m2Canvas) .mg-chip {\n  border-color: #ddd4c8;\n  background: #fffdfa;\n  color: #554c43;\n  box-shadow: none;\n}\n.mg-body:has(#m2Canvas) .mg-chip .label { color: #9a8e81; }\n.mg-body:has(#m2Canvas) .mg-btn.soft {\n  border: 1px solid #d8cec1;\n  background: #e9e1d7;\n  color: #65594d;\n  box-shadow: 0 2px 0 #c8bcae;\n}\n.mg-body:has(#m2Canvas) .jg-wrap {\n  flex: 0 0 auto;\n  padding: 7px;\n  border-radius: 8px;\n  background: #a89684;\n  box-shadow: 0 4px 12px rgba(79, 64, 49, 0.15);\n}\n.mg-body:has(#m2Canvas) .jg-canvas { border: 0 !important; border-radius: 4px; }\n.mg-body:has(#m2Canvas) .tt-key {\n  border: 1px solid #c9bcac;\n  border-radius: 7px;\n  background: #fffaf2;\n  color: #766453;\n  box-shadow: 0 3px 0 #b8aa99;\n}\n.mg-body:has(#m2Canvas) .mg-tip { color: #8a7b6b; }\n\n/* 合成大西瓜：水果铺台面，浅青色背景与橙色边框 */\n.mg-body:has(#suCanvas) { background: #eff9f5; }\n.mg-body:has(#suCanvas) .mg-chip {\n  border-color: #c9e3d7;\n  background: #fff;\n  color: #285f4a;\n  box-shadow: none;\n}\n.mg-body:has(#suCanvas) .mg-chip .label { color: #6e9b88; }\n.mg-body:has(#suCanvas) .mg-btn.soft {\n  border: 1px solid #bcdacb;\n  background: #fff;\n  color: #32765b;\n  box-shadow: 0 2px 0 #c3dcd0;\n}\n.mg-body:has(#suCanvas) .jg-wrap {\n  flex: 0 0 auto;\n  padding: 7px;\n  border: 1px solid #e6b887;\n  border-radius: 10px;\n  background: #fff6e8;\n  box-shadow: 0 4px 12px rgba(108, 99, 65, 0.1);\n}\n.mg-body:has(#suCanvas) .jg-canvas { border: 0 !important; border-radius: 6px; }\n.mg-body:has(#suCanvas) .mg-tip { color: #668776; }\n\n/* 软萌叠叠乐：薄荷桌面，牌槽与道具更像桌游配件 */\n.mg-body:has(#tmBoard) { background: #f1f7f3; }\n.mg-body:has(#tmBoard) .mg-chip,\n.mg-body:has(#tmBoard) .pc-level-pill {\n  border: 1px solid #d2e2d8;\n  background: #fff;\n  color: #426453;\n  box-shadow: none;\n}\n.mg-body:has(#tmBoard) .mg-btn.soft {\n  border: 1px solid #cbded2;\n  background: #fff;\n  color: #426453;\n  box-shadow: 0 2px 0 #c5d8cc;\n}\n.mg-body:has(#tmBoard) .tm-stage {\n  border: 1px solid #d6e5dc;\n  border-radius: 12px;\n  background: #e8f1eb;\n}\n.mg-body:has(#tmBoard) .tm-tile {\n  border-radius: 8px;\n  box-shadow: 0 2px 0 rgba(63, 88, 71, 0.18);\n}\n.mg-body:has(#tmBoard) .tm-reserve,\n.mg-body:has(#tmBoard) .tm-dock {\n  border-color: #cbdcd1;\n  background: #fbfdfb;\n}\n.mg-body:has(#tmBoard) .pc-orb-btn {\n  border: 1px solid #d1e0d6;\n  border-radius: 9px;\n  background: #fff;\n  box-shadow: 0 2px 0 #c5d8cc;\n}\n\n/* 华容道拼图：手账图册，画布像照片卡纸 */\n.mg-body:has(#jgCanvas) { background: #f7f3f8; }\n.mg-body:has(#jgCanvas) .mg-chip,\n.mg-body:has(#jgCanvas) .pc-level-pill {\n  border: 1px solid #ded4e4;\n  background: #fff;\n  color: #65546f;\n  box-shadow: none;\n}\n.mg-body:has(#jgCanvas) .mg-btn.soft {\n  border: 1px solid #d8cbe0;\n  background: #fff;\n  color: #70597e;\n  box-shadow: 0 2px 0 #d9cede;\n}\n.mg-body:has(#jgCanvas) .jg-wrap {\n  flex: 0 0 auto;\n  padding: 9px;\n  border: 1px solid #e0d6e4;\n  border-radius: 5px;\n  background: #fff;\n  box-shadow: 0 4px 12px rgba(78, 57, 87, 0.1);\n}\n.mg-body:has(#jgCanvas) .jg-canvas { border-radius: 2px; }\n.mg-body:has(#jgCanvas) .pc-orb-btn {\n  border: 1px solid #ddd2e2;\n  border-radius: 6px;\n  background: #fff;\n  box-shadow: 0 2px 0 #d9cede;\n}\n\n/* 暖木推箱子：木工作坊，控件用布面与木色，棋盘保持原绘制 */\n.mg-body:has(#skCanvas) { background: #f2eee7; }\n.mg-body:has(#skCanvas) .mg-chip,\n.mg-body:has(#skCanvas) .pc-level-pill {\n  border: 1px solid #d5c7b4;\n  background: #fffaf0;\n  color: #655342;\n  box-shadow: none;\n}\n.mg-body:has(#skCanvas) .mg-btn.soft {\n  border: 1px solid #cdbba4;\n  background: #fffaf0;\n  color: #6c5540;\n  box-shadow: 0 2px 0 #bfae97;\n}\n.mg-body:has(#skCanvas) .sk-board-wrap {\n  padding: 7px;\n  border: 1px solid #b8a188;\n  border-radius: 6px;\n  background: #79634c;\n  box-shadow: 0 4px 12px rgba(62, 46, 31, 0.16);\n}\n.mg-body:has(#skCanvas) .sk-canvas { border-radius: 2px; }\n.mg-body:has(#skCanvas) .tt-key {\n  border: 1px solid #bfae97;\n  border-radius: 6px;\n  background: #fffaf0;\n  color: #6c5540;\n  box-shadow: 0 3px 0 #aa967c;\n}\n.mg-body:has(#skCanvas) .mg-tip { color: #85725e; }\n\n@media (prefers-reduced-motion: reduce) {\n  .mg-body .pc-orb-btn,\n  .mg-body .tt-key { transition: none; }\n}\n\n/* 逻辑坐标与实际显示尺寸分开，留出底部按键与选关空间。 */\n.mg-body:has(:is(.tetris-ui,#pmCanvas,#m2Canvas,#jgCanvas,#suCanvas,#skCanvas,#tmBoard)) {\n  container-type:size;\n  padding:8px;\n}\n.mg-body .mg-modal { max-height:100%; overflow:auto; overscroll-behavior:contain }\n.mg-body :is(.tt-key,.pc-orb-btn,.tm-tile,.mg-btn) { touch-action:manipulation }\n.tetris-ui #ttCanvas { width:min(250px,calc(100% - 86px),calc(50cqh - 50px)) !important; height:auto !important; aspect-ratio:1/2 }\n.tetris-ui .tt-main { align-items:center; margin:auto 0 }\n.tetris-ui #ttDrop { min-height:40px; flex:none }\n.mg-body #pmCanvas { width:min(100%,345px,calc((100cqh - 184px) * .882)) !important; height:auto !important; flex:none }\n.mg-body:has(#pmCanvas) .mg-hud { gap:4px; flex-wrap:nowrap }\n.mg-body:has(#pmCanvas) .mg-stat-group { flex-wrap:nowrap; min-width:0; gap:3px }\n.mg-body:has(#pmCanvas) .mg-chip { padding:5px; flex:none }\n.mg-body:has(#pmCanvas) #pmLvlBtn { min-width:0; flex:auto; overflow:hidden }\n#pmLvl { overflow:hidden; text-overflow:ellipsis; white-space:nowrap }\n.mg-body:has(#pmCanvas) .mg-btn { padding:6px 8px; flex:none }\n.mg-body :is(#jgCanvas,#m2Canvas,#suCanvas,#skCanvas) { width:100% !important; height:auto !important; box-shadow:none; flex:none }\n.mg-body #suCanvas { aspect-ratio:348/438 }\n.mg-body:has(#suCanvas) .jg-wrap { width:min(100%,calc((100cqh - 108px) * .795)); margin:auto }\n.mg-body:has(#m2Canvas) .jg-wrap { width:min(100%,100cqh - 178px); margin:auto }\n.mg-body:has(#jgCanvas) .jg-wrap { width:min(100%,100cqh - 135px); margin:auto }\n.mg-body #skCanvas { max-width:min(354px,100cqh - 200px); aspect-ratio:1 }\n.mg-body:has(#skCanvas) .mg-hud { display:grid; grid-template-columns:1fr auto auto auto; gap:4px }\n#skLvlPill { grid-column:span 3; height:30px; text-overflow:ellipsis; white-space:nowrap; overflow:hidden }\n.mg-body:has(#skCanvas) .mg-hud button { min-height:30px }\n#tmBoard { max-width:100%; aspect-ratio:332/338; height:auto !important; max-height:100%; flex:0 1 auto; min-height:0 }\n#tmBoard .tm-tile { padding:0; font-size:clamp(18px,6.5cqw,24px) }\n.mg-body:has(#tmBoard) .tm-dock { flex:none }\n.mg-body:has(#tmBoard) .tm-reserve:empty { display:none }\n.mg-body:has(:is(#jgCanvas,#m3Canvas,#tmBoard)) .pc-orb-icon { background:none; box-shadow:none; width:auto; height:25px; font-size:17px; color:inherit }\n.mg-body:has(:is(#jgCanvas,#m3Canvas,#tmBoard)) .pc-orb-label { color:inherit; background:none; box-shadow:none; padding:1px 3px; white-space:nowrap }\n.mg-body:has(#m3Canvas) .pc-orb-btn { color:#854757 }\n.mg-body:has(#jgCanvas) .pc-orb-btn { color:#70597e }\n.mg-body:has(#tmBoard) .pc-orb-btn { color:#326652 }\n@container (max-height:570px) {\n  .mg-body:has(#pmCanvas) .mg-tip,.mg-body:has(#skCanvas) .mg-tip { display:none }\n  .mg-body #pmCanvas { width:min(100%,calc((100cqh - 159px) * .882)) !important }\n  .mg-body #skCanvas { max-width:min(354px,100cqh - 178px) }\n}\n.mg-body:has(#suCanvas) .mg-hud { flex-wrap:wrap; justify-content:center; gap:5px }\n.mg-body:has(#suCanvas) .mg-stat-group { flex-wrap:nowrap }\n.mg-body:has(#suCanvas) .mg-chip { padding:4px 6px }\n.mg-body:has(#suCanvas) .mg-btn { padding:6px 7px }\n\n/* 以游戏容器高度计算画板上限，桌面模拟器和手机共用。 */\n.mg-body:has(> :is(.dtx-root,.rhx-root,.bs-root,.tt-root,.ddv2,.pcv2)) { container-type:size; padding:8px; background:#10121c; overflow:hidden; overscroll-behavior:contain }\n.mg-body :is(.dtx-root,.rhx-root,.bs-root,.tt-root,.ddv2) { --tone:#4abf99; --shade:#253d3b; margin:auto 0; padding:0; border:none; background:none; box-shadow:none; gap:6px; flex:none }\n.mg-body .rhx-root { --tone:#f19ec7; --shade:#542847 }\n.mg-body .tt-root { --tone:#b9a3fb; --shade:#443669 }\n.mg-body .ddv2 { --tone:#ffcb73; --shade:#543f28 }\n.mg-body .bs-root { --tone:#8edbef; --shade:#234c60 }\n.mg-body :is(.dtx-stage,.rhx-stage,.tt-stage,.bs-stage,.ddv2 .dd-stage) { margin-inline:auto; border-radius:4px; box-shadow:0 0 0 2px #34384a; flex:none; overflow:hidden }\n.mg-body .dtx-stage { max-width:calc((100cqh - 173px) * .875) }\n.mg-body .rhx-stage { max-width:calc((100cqh - 116px) * .792) }\n.mg-body .bs-stage { max-width:calc((100cqh - 70px) * .6667) }\n.mg-body .tt-stage { max-width:calc((100cqh - 72px) * .7778) }\n.mg-body .ddv2 .dd-stage { max-width:min(320px,calc((100cqh - 267px) * .914)) }\n.mg-body :is(.ddv2,.tt-root,.bs-root) canvas { image-rendering:pixelated; touch-action:none }\n.mg-body :is(.rhx-bar,.dtx-bar,.ddv2 .dd-topbar,.bs-bar,.tt-bar) { flex-wrap:nowrap; gap:3px }\n.mg-body :is(.rhx-seg,.dtx-seg,.bs-seg,.tt-seg) { border:0; padding:0; border-radius:4px; background:transparent; gap:3px }\n.mg-body :is(.rhx-tool,.rhx-pill,.dtx-tool,.dtx-pill,.tt-chip,.bs-chip,.ddv2 .dd-chip) { min-height:34px; min-width:34px; padding:4px 8px; color:#cbd3e9; font-size:11px; border:0; border-radius:4px; background:#25293d; box-shadow:none; white-space:nowrap; touch-action:manipulation }\n.mg-body :is(.rhx-tool,.rhx-pill,.dtx-tool,.dtx-pill,.tt-chip,.bs-chip,.ddv2 .dd-chip).on { background:var(--tone); color:#11131c; box-shadow:none }\n.mg-body :is(.dtx-cell,.rhx-cell,.ddv2 .dd-hud) { border-radius:4px; border:0; background:#1a1d2c; box-shadow:none }\n.mg-body :is(.dtx-panel,.rhx-panel,.tt-panel,.bs-panel,.ddv2 .dd-card) { background:#181b2c; padding:12px; border:2px solid var(--tone); border-radius:3px; box-shadow:5px 5px 0 #090b12; max-height:96%; overflow:auto; overscroll-behavior:contain }\n.mg-body :is(.dtx-ov,.rhx-ov,.tt-ov,.bs-ov) { background:#080b16ad }\n.mg-body :is(.dtx-title,.rhx-title,.tt-title,.bs-title) { color:var(--tone); text-shadow:2px 2px var(--shade); font-size:21px }\n.mg-body :is(.bs-how div,.tt-how div,.dtx-how,.rhx-how) { background:#0f1220; border-radius:3px; line-height:1.55; border:0 }\n.mg-body :is(.dtx-btn,.rhx-bigbtn,.tt-go,.bs-go,.ddv2 .dd-card .go) { background:var(--tone); color:#10121c; box-shadow:0 3px 0 var(--shade); border-radius:4px; min-height:38px }\n.mg-body :is(.dtx-key,.ddv2 .dd-up,.ddv2 .dd-skill) { border-radius:5px; box-shadow:0 3px 0 #080b12; border:1px solid #424862; background:#262c43; color:#edf1ff; touch-action:manipulation }\n.mg-body :is(.dtx-key,.ddv2 .dd-up,.ddv2 .dd-skill):active { background:var(--shade); border-color:var(--tone); transform:translateY(2px) }\n.mg-body .dtx-key.on { border-color:var(--tone); background:var(--shade) }\n.mg-body .ddv2 .dd-skill.emp { color:#8ad9f8 }\n.mg-body .ddv2 .dd-skill.over { color:#ffbd8c }\n.mg-body :is(.rhx-notice,.tt-tip,.ddv2 .dd-tip,.bs-tip) { color:#a8b1ce }\n.mg-body .bs-dash { background:#1c4561; border:2px solid var(--tone); box-shadow:0 3px 0 #111827 }\n.mg-body .rhx-pill { padding-inline:5px }\n.mg-body .ac-pause-veil { border-radius:3px !important }\n@container (max-width:360px) {\n  .mg-body :is(.rhx-tool,.rhx-pill,.dtx-tool,.dtx-pill,.tt-chip,.bs-chip,.ddv2 .dd-chip) { padding-inline:5px }\n}\n@container (max-height:620px) {\n  .mg-body :is(.rhx-notice,.tt-tip,.ddv2 .dd-tip,.bs-tip) { display:none }\n  .mg-body .rhx-stage { max-width:calc((100cqh - 96px) * .792) }\n  .mg-body .ddv2 .dd-stage { max-width:min(320px,calc((100cqh - 232px) * .914)) }\n  .mg-body .tt-stage { max-width:calc((100cqh - 52px) * .7778) }\n  .mg-body .bs-stage { max-width:calc((100cqh - 48px) * .6667) }\n  .mg-body :is(.dtx-panel,.rhx-panel,.tt-panel,.bs-panel) { padding:8px; width:96% }\n  .mg-body :is(.bs-how,.tt-how,.dtx-how,.rhx-how) { font-size:11px; margin:5px auto; gap:3px }\n  .mg-body :is(.tt-how div,.bs-how div) { padding:4px 5px }\n  .mg-body .tt-tower { display:none }\n}\n/* 针织画保留暖色织物和绣框，线轴留足手指空间。 */\n.mg-body:has(> .pcv2) { background:#f6eadc }\n.mg-body .pc-stage.pcv2 { border-radius:5px; box-shadow:none; background:radial-gradient(#e2cfc6 1px,transparent 1px) 0 0/9px 9px, #f6eadc }\n.mg-body .pcv2 .pc-hoop-ring { max-width:clamp(140px,100cqh - 388px,300px); border-radius:10px }\n.mg-body .pcv2 :is(.pc-dock2,.pc-garage2,.pc-card) { background:#fffbf4; border:1px solid #d4bba9; border-radius:9px; box-shadow:0 2px #ccb39f }\n.mg-body .pcv2 .pc-card { max-height:95%; overflow:auto }\n.mg-body .pcv2 .pc-tool { background:#874461; box-shadow:0 2px #66314d; border-radius:5px; text-shadow:none }\n.mg-body .pcv2 .pc-tool.blue { background:#3f658c }\n.mg-body .pcv2 .pc-tool.green { background:#386a59 }\n.mg-body .pcv2 .pc-tool.orange { background:#985427 }\n.mg-body .pcv2 .pc-round { background:#874461; box-shadow:none; border-radius:6px; min-width:36px; height:36px }\n@container (max-height:650px) {\n  .mg-body .pcv2 .pc-queue { flex-direction:row; justify-content:center; margin-top:0 }\n  .mg-body .pcv2 .pc-queue .pc-ball { width:19px; height:19px; margin:0 -2px }\n}\n.mg-body .pcv2 .pc-lane2 { min-height:0; background:#e9dcce; border-radius:6px; box-shadow:none }\n.mg-body .pcv2 :is(.pc-more,.pc-lane-empty) { color:#684f46 }\n.mg-body .pcv2 .pc-garage2 { gap:5px; padding-block:6px; outline:none }\n.mg-body .pcv2 .pc-round.help { background:#695b82; box-shadow:none }\n@container (max-height:650px) {\n  .mg-body .pcv2 .pc-hoop-ring { max-width:clamp(126px,100cqh - 349px,295px) }\n  .mg-body .pcv2 .pc-more { position:absolute; bottom:0; right:0; background:#fff; border-radius:2px }\n  .mg-body .pcv2 .pc-lane2 { position:relative }\n}\n\n/* 对局页固定，提示悬在顶部，不占用棋盘、方向键的高度。 */\n.mg-body.no-scroll { overflow:clip; overscroll-behavior:none }\n.mg-body :is(.dtx-root,.tt-root,.bs-root,.ddv2,.sr-root) { position:relative }\n.mg-body :is(.dtx-warn,.dd-pen,.mg-run-notice) { position:absolute; inset:0 0 auto; z-index:50; pointer-events:none; animation:mgNotice 4s forwards; background:#542534; color:#ffebdf; font-size:11px; padding:7px; border-radius:6px }\n@keyframes mgNotice { 0%,80% {opacity:1} 100% {opacity:0;visibility:hidden} }\n\n.rhx-bar [hidden] { display:none !important }\n.rhx-live { display:flex; gap:6px; align-items:center }\n.rhx-live button { display:grid; place-items:center }\n#rdTempo { font:700 12px ui-monospace,monospace; padding-inline:5px; color:#f4accf }\n:is(.rhx-stage,.tt-stage,.tetris-ui) canvas { cursor:pointer; -webkit-tap-highlight-color:transparent }\n/* 地牢主线按章选择，固定画板内完成续玩。 */\n.dtx-chapter { display:grid;grid-template-columns:38px 1fr 38px;align-items:center;margin-top:9px;background:#242a3d;border-block:1px solid #3b4859 }\n.dtx-chapter button,.dtx-return { appearance:none;border:0;background:transparent;cursor:pointer;color:var(--tone);touch-action:manipulation }\n.dtx-chapter button { min-height:48px;font-size:27px }\n.dtx-chapter button:disabled { opacity:.2;cursor:default }\n.dtx-chapter strong { color:#fff2d1;font-size:14px }\n.dtx-chapter small { display:block;color:#b5c2df;font-size:11px;margin-top:3px }\n.dtx-return { margin-top:7px;min-height:32px;font-size:12px }\n.dtx-intro .dtx-how div { display:block }\n.dtx-intro .dtx-best { color:#aec6cd }\n@container (max-height:550px){\n  .dtx-intro .dtx-chapter{ margin-top:5px }\n  .dtx-intro .dtx-how{ padding:4px 6px;font-size:10.5px }\n  .dtx-intro .dtx-best{ margin-bottom:5px }\n}\n.dtx-chapter strong { position:relative;display:grid;align-content:center;min-height:48px }\n.dtx-chapter strong:has(select)::after { content:'▾';position:absolute;right:3px;top:5px;color:var(--tone) }\n.dtx-chapter strong:focus-within { outline:1px solid var(--tone) }\n#dtChapter { position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:16px }\n.dtx-intro { animation:none }\n@container (max-height:550px) {\n  .mg-body .dtx-stats { margin:6px 0;gap:3px }\n  .mg-body .dtx-stat { padding:3px 2px }\n  .mg-body .dtx-note { margin:0 0 5px }\n  .mg-body .dtx-return { margin-top:4px }\n}\n".replace(/\.\.?\/assets\/([\w.-]+)/g,(_,file)=>asset(file)));
// Selene 小手机 · 像素游戏公共工具：统一调色板、字符串像素图精灵缓存、3×5 像素字体、Q版形象像素化、粒子/飘字/震屏
(function (root) {
  'use strict';

  // 基于 Sweetie-16 扩展的统一调色板，所有像素游戏共用，保证配色协调
  const PAL = {
    ink: '#1a1c2c', plum: '#5d275d', red: '#b13e53', orange: '#ef7d57', yellow: '#ffcd75',
    lime: '#a7f070', green: '#38b764', teal: '#257179', navy: '#29366f', blue: '#3b5dc9',
    sky: '#41a6f6', cyan: '#73eff7', white: '#f4f4f4', silver: '#94b0c2', slate: '#566c86',
    steel: '#333c57', void: '#10121c', pink: '#f58ac0', purple: '#8f4fd0', brown: '#8a5a3c',
    bark: '#4e3426', gold: '#f8b84a', skin: '#f2c6a0', blood: '#73172d',
  };

  // 统一尺寸规范：16px 逻辑格；主角与普通怪物占 1 格高，精英 1.25 格，Boss 2 格
  const SIZE = { tile: 16, hero: 16, mob: 14, elite: 20, boss: 32 };

  const spriteCache = new Map();

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, w | 0);
    c.height = Math.max(1, h | 0);
    return c;
  }

  // rows: 字符串数组，'.' 或 ' ' 为透明；colors: { 字符: 颜色 }
  function sprite(rows, colors, opts = {}) {
    const key = opts.key || rows.join('\n') + '|' + JSON.stringify(colors) + '|' + (opts.outline || '');
    const hit = spriteCache.get(key);
    if (hit) return hit;
    const pad = opts.outline ? 1 : 0;
    const w = rows.reduce((m, r) => Math.max(m, r.length), 0);
    const h = rows.length;
    const c = makeCanvas(w + pad * 2, h + pad * 2);
    const g = c.getContext('2d');
    for (let y = 0; y < h; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        const col = colors[ch] || PAL[colors[ch]] || null;
        if (!col) continue;
        g.fillStyle = col;
        g.fillRect(x + pad, y + pad, 1, 1);
      }
    }
    const out = opts.outline ? outline(c, opts.outline) : c;
    spriteCache.set(key, out);
    return out;
  }

  function outline(src, color = PAL.ink) {
    const w = src.width;
    const h = src.height;
    const sg = src.getContext('2d');
    const data = sg.getImageData(0, 0, w, h).data;
    const c = makeCanvas(w, h);
    const g = c.getContext('2d');
    g.fillStyle = color;
    const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (solid(x, y)) continue;
        if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) g.fillRect(x, y, 1, 1);
      }
    }
    g.drawImage(src, 0, 0);
    return c;
  }

  // 水平翻转（朝向）
  function flipX(src) {
    const key = src;
    if (flipX.cache.has(key)) return flipX.cache.get(key);
    const c = makeCanvas(src.width, src.height);
    const g = c.getContext('2d');
    g.translate(src.width, 0);
    g.scale(-1, 1);
    g.drawImage(src, 0, 0);
    flipX.cache.set(key, c);
    return c;
  }
  flipX.cache = new WeakMap();

  // 纯色剪影（受击闪白）
  function silhouette(src, color = '#ffffff') {
    const cache = silhouette.cache.get(src) || {};
    if (cache[color]) return cache[color];
    const c = makeCanvas(src.width, src.height);
    const g = c.getContext('2d');
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = color;
    g.fillRect(0, 0, c.width, c.height);
    cache[color] = c;
    silhouette.cache.set(src, cache);
    return c;
  }
  silhouette.cache = new WeakMap();

  // 把用户矢量 Q 版形象降采样成硬边像素小人，保证与像素世界同一比例与画风
  function pixelateImage(img, w, h, opts = {}) {
    const c = makeCanvas(w, h);
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, w, h);
    const id = g.getImageData(0, 0, w, h);
    const d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 110) {
        d[i + 3] = 0;
      } else {
        d[i + 3] = 255;
        // 轻度色阶量化，去掉抗锯齿产生的脏中间色
        d[i] = Math.round(d[i] / 24) * 24;
        d[i + 1] = Math.round(d[i + 1] / 24) * 24;
        d[i + 2] = Math.round(d[i + 2] / 24) * 24;
      }
    }
    g.putImageData(id, 0, 0);
    return opts.outline === false ? c : outline(c, opts.outline || PAL.ink);
  }

  // 3×5 像素字体（数字、大写字母与常用符号），用于伤害数字、分数、连击提示
  const GLYPHS = {
    0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001',
    5: '111100111001111', 6: '111100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001111',
    A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
    F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
    K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
    P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
    U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
    Z: '111001010100111', '+': '000010111010000', '-': '000000111000000', x: '000101010101000', '!': '010010010000010',
    ':': '000010000010000', '/': '001001010100100', '%': '101001010100101', '.': '000000000000010', ' ': '000000000000000',
  };
  const glyphCache = new Map();

  function glyph(ch, color) {
    const k = ch + color;
    if (glyphCache.has(k)) return glyphCache.get(k);
    const bits = GLYPHS[ch] || GLYPHS[String(ch).toUpperCase()] || GLYPHS[' '];
    const c = makeCanvas(3, 5);
    const g = c.getContext('2d');
    g.fillStyle = color;
    for (let i = 0; i < 15; i++) if (bits[i] === '1') g.fillRect(i % 3, (i / 3) | 0, 1, 1);
    glyphCache.set(k, c);
    return c;
  }

  function textWidth(str, scale = 1) {
    return String(str).length * 4 * scale - scale;
  }

  // align: 'left' | 'center' | 'right'；默认带 1px 深色描边保证任意背景可读
  function drawText(ctx, str, x, y, opts = {}) {
    const s = String(str);
    const scale = opts.scale || 1;
    const color = opts.color || PAL.white;
    const shadow = opts.shadow === undefined ? PAL.ink : opts.shadow;
    const w = textWidth(s, scale);
    let sx = Math.round(opts.align === 'center' ? x - w / 2 : opts.align === 'right' ? x - w : x);
    const sy = Math.round(y);
    const prevSmooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    for (const ch of s) {
      if (shadow) {
        const sg = glyph(ch, shadow);
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) {
          ctx.drawImage(sg, sx + dx * scale, sy + dy * scale, 3 * scale, 5 * scale);
        }
      }
      ctx.drawImage(glyph(ch, color), sx, sy, 3 * scale, 5 * scale);
      sx += 4 * scale;
    }
    ctx.imageSmoothingEnabled = prevSmooth;
    return w;
  }

  // 方块粒子池
  function createParticles(max = 260) {
    const pool = [];
    return {
      spawn(x, y, opts = {}) {
        const n = opts.count || 8;
        for (let i = 0; i < n && pool.length < max; i++) {
          const a = opts.angle !== undefined ? opts.angle + (Math.random() - 0.5) * (opts.spread || Math.PI * 2) : Math.random() * Math.PI * 2;
          const sp = (opts.speed || 60) * (0.4 + Math.random() * 0.8);
          pool.push({
            x, y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            g: opts.gravity || 0,
            life: (opts.life || 0.5) * (0.6 + Math.random() * 0.6),
            t: 0,
            size: opts.size || (Math.random() < 0.5 ? 1 : 2),
            color: Array.isArray(opts.color) ? opts.color[(Math.random() * opts.color.length) | 0] : opts.color || PAL.white,
          });
        }
      },
      update(dt) {
        for (let i = pool.length - 1; i >= 0; i--) {
          const p = pool[i];
          p.t += dt;
          if (p.t >= p.life) {
            pool[i] = pool[pool.length - 1];
            pool.pop();
            continue;
          }
          p.vy += p.g * dt;
          p.vx *= 0.96;
          p.vy *= 0.96;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        }
      },
      draw(ctx) {
        for (const p of pool) {
          ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
        }
        ctx.globalAlpha = 1;
      },
      clear() { pool.length = 0; },
      get size() { return pool.length; },
    };
  }

  // 像素飘字（伤害、得分、连击）
  function createFloaters(max = 40) {
    const list = [];
    return {
      add(x, y, str, opts = {}) {
        if (list.length >= max) list.shift();
        list.push({ x, y, str: String(str), color: opts.color || PAL.white, scale: opts.scale || 1, life: opts.life || 0.8, t: 0, rise: opts.rise || 18 });
      },
      update(dt) {
        for (let i = list.length - 1; i >= 0; i--) {
          list[i].t += dt;
          if (list[i].t >= list[i].life) list.splice(i, 1);
        }
      },
      draw(ctx) {
        for (const f of list) {
          const k = f.t / f.life;
          const pop = k < 0.15 ? 1 + (0.15 - k) * 3 : 1;
          ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
          drawText(ctx, f.str, f.x, f.y - easeOutCubic(Math.min(1, k * 1.4)) * f.rise, { color: f.color, scale: Math.max(1, Math.round(f.scale * pop)), align: 'center' });
        }
        ctx.globalAlpha = 1;
      },
      clear() { list.length = 0; },
    };
  }

  // 基于 trauma 的震屏，强度平方衰减，像素取整避免模糊
  function createShake() {
    let trauma = 0;
    let ox = 0;
    let oy = 0;
    return {
      add(v) { trauma = Math.min(1, trauma + v); },
      update(dt) {
        trauma = Math.max(0, trauma - dt * 1.8);
        const m = trauma * trauma * 4;
        ox = Math.round((Math.random() * 2 - 1) * m);
        oy = Math.round((Math.random() * 2 - 1) * m);
      },
      get x() { return ox; },
      get y() { return oy; },
      reset() { trauma = 0; ox = 0; oy = 0; },
    };
  }

  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function easeOutBack(t) { const c1 = 1.70158; const c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  function easeInOutQuad(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  // 整数倍缩放画布：逻辑分辨率 w×h，CSS 宽度铺满容器，像素边缘保持锐利
  function setupPixelCanvas(canvas, w, h) {
    canvas.width = w;
    canvas.height = h;
    canvas.style.imageRendering = 'pixelated';
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return ctx;
  }

  function buildSprite(rows, pal, flat) {
    const h = rows.length;
    let w = 0;
    rows.forEach((r) => { if (r.length > w) w = r.length; });
    const cv = makeCanvas(w + 2, h + 2);
    const g = cv.getContext('2d');
    const solid = (x, y) => y >= 0 && y < h && x >= 0 && x < rows[y].length && rows[y][x] !== '.' && !!pal[rows[y][x]];
    for (let y = -1; y <= h; y++) {
      for (let x = -1; x <= w; x++) {
        if (solid(x, y)) {
          g.fillStyle = flat || pal[rows[y][x]];
          g.fillRect(x + 1, y + 1, 1, 1);
        } else if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) {
          g.fillStyle = flat || '#100b16';
          g.fillRect(x + 1, y + 1, 1, 1);
        }
      }
    }
    return cv;
  }
  function bobRows(rows, split) {
    const blank = '.'.repeat(rows[0].length);
    return [blank, ...rows.slice(0, split - 1), ...rows.slice(split)];
  }

  const SLIME_A = [
    '................', '................', '................', '................',
    '......gggg......', '....gglllggg....', '...glwwllgggg...', '..glwwlggggggg..',
    '..gllgggggggdg..', '.ggggkggggkgggd.', '.gggkkgggkkgggd.', '.ggggggggggggdd.',
    '.gggggmmggggddd.', '..dgggggggggdd..', '...dddddddddd...', '................',
  ];
  const SLIME_B = [
    '................', '................', '................', '................', '................',
    '.....gggggg.....', '...gglllgggg....', '..glwwllggggg...', '.glwwlgggggggdg.',
    '.gllggkggggkggd.', 'gggggkkggggkkggd', 'ggggggggggggggdd', 'gggggggmmgggdddd',
    '.dggggggggggddd.', '..dddddddddddd..', '................',
  ];

  root.SelenePixelKit = {
    buildSprite, bobRows, SLIME_A, SLIME_B,
    PAL,
    SIZE,
    makeCanvas,
    sprite,
    outline,
    flipX,
    silhouette,
    pixelateImage,
    drawText,
    textWidth,
    createParticles,
    createFloaters,
    createShake,
    setupPixelCanvas,
    lerp,
    clamp,
    easeOutCubic,
    easeOutBack,
    easeInOutQuad,
  };
})(typeof window !== 'undefined' ? window : globalThis);

;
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


}
