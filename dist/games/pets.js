const asset=file=>new URL('./assets/'+file,import.meta.url).href;
export default function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){
addStyle(".fb-root {\n  position: absolute;\n  z-index: 80;\n  touch-action: none;\n  cursor: grab;\n  user-select: none;\n  -webkit-user-select: none;\n}\n.fb-root:active { cursor: grabbing; }\n.fb-ctrl-row {\n  position: absolute;\n  top: -22px;\n  right: 0;\n  display: flex;\n  justify-content: flex-end;\n  gap: 4px;\n  opacity: 0;\n  transform: translateY(4px);\n  pointer-events: none;\n  transition: opacity 0.18s ease, transform 0.18s ease;\n}\n.fb-root:hover .fb-ctrl-row,\n.fb-root.fb-show-ctrl .fb-ctrl-row {\n  opacity: 0.92;\n  transform: translateY(0);\n  pointer-events: auto;\n}\n.fb-root.fb-dragging .fb-ctrl-row {\n  opacity: 0;\n  pointer-events: none;\n}\n.fb-mini-btn {\n  appearance: none;\n  border: 1px solid rgba(255, 255, 255, 0.85);\n  width: 20px;\n  height: 20px;\n  border-radius: 50%;\n  background: rgba(30, 32, 48, 0.72);\n  color: #fff;\n  font-size: 11px;\n  line-height: 1;\n  display: grid;\n  place-items: center;\n  cursor: pointer;\n}\n.fb-stage {\n  position: relative;\n  display: flex;\n  align-items: flex-end;\n  gap: -6px;\n  filter: drop-shadow(0 6px 12px rgba(24, 20, 48, 0.28));\n}\n.fb-avatar {\n  width: 68px;\n  height: 68px;\n  object-fit: contain;\n  pointer-events: none;\n}\n.fb-pet.companion {\n  width: 42px;\n  height: 42px;\n  margin-left: -14px;\n  margin-bottom: 2px;\n  object-fit: contain;\n  pointer-events: none;\n}\n.fb-pet.solo {\n  width: 62px;\n  height: 62px;\n  object-fit: contain;\n  pointer-events: none;\n}\n.fb-bubble {\n  position: absolute;\n  bottom: calc(100% + 26px);\n  right: 0;\n  width: max-content;\n  max-width: 220px;\n  padding: 5px 10px;\n  border-radius: 14px;\n  background: rgba(255, 255, 255, 0.96);\n  color: #2d2642;\n  font-size: 11px;\n  font-weight: 800;\n  white-space: nowrap;\n  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.18);\n  border: 1.5px solid #e9d5ff;\n  opacity: 0;\n  transform: translateY(6px);\n  transition: opacity 0.18s ease, transform 0.18s ease;\n  pointer-events: none;\n}\n.fb-bubble.show {\n  opacity: 1;\n  transform: translateY(0);\n}\n.fb-hop {\n  animation: fbHop 0.36s cubic-bezier(0.22, 1, 0.36, 1);\n}\n@keyframes fbHop {\n  0% { transform: translateY(0) scale(1); }\n  45% { transform: translateY(-14px) scale(1.06, 0.96); }\n  100% { transform: translateY(0) scale(1); }\n}\n.fb-heart {\n  position: absolute;\n  top: 4px;\n  left: 50%;\n  font-size: 16px;\n  pointer-events: none;\n  animation: fbFloatUp 0.72s ease-out forwards;\n}\n@keyframes fbFloatUp {\n  0% { opacity: 1; transform: translate(-50%, 0) scale(0.8); }\n  100% { opacity: 0; transform: translate(-50%, -32px) scale(1.25); }\n}\n".replace(/\.\.?\/assets\/([\w.-]+)/g,(_,file)=>asset(file)));
// Selene 小手机 · 奇迹盲盒掉落 + 16只Q版小宠物图鉴（支持宠物换装）+ Q版捏人稀有部件解锁系统
(function (root) {
  'use strict';

  const DROP_STATE_KEY = 'selene_phone_drops_state_v1';
  const EQUIP_PET_KEY = 'selene_phone_equipped_pet_v1';
  const PET_DRESS_KEY = 'selene_phone_pet_dress_v1';

  // 基础免费开放的捏人部件索引（男女款各有免费基础款，其余全部通过盲盒随机掉落解锁）
  const BASE_AVATAR_PARTS = {
    species: [0],
    skin: [0, 1, 2],
    hairStyle: [0, 3, 10, 12, 19, 24, 25, 26],
    hairColor: [2, 3, 6],
    earStyle: [0, 1, 2, 3],
    eyeStyle: [0, 1, 3, 10, 11],
    eyeColor: [0, 2, 5],
    noseStyle: [0, 1, 2, 3],
    mouthStyle: [0, 1, 3, 8, 9],
    blush: [0, 5],
    headAcc: [0, 1],
    glasses: [0],
    outfit: [0, 2, 11, 22, 23, 24, 25, 26, 34, 36, 38, 40, 41, 45, 47, 53, 54, 56, 57, 58, 59],
    outfitColor: [0, 2, 4, 10, 11],
    handItem: [0, 16],
    bg: [0, 2, 4],
  };

  // 所有可掉落的 Q 版捏人稀有部件清单
  const DROPPABLE_PARTS = [
    // 种族（10种）
    { cat: 'species', idx: 1, name: '软萌猫崽种族', rarity: 'SR', icon: '🐱' },
    { cat: 'species', idx: 2, name: '长耳兔兔种族', rarity: 'SR', icon: '🐰' },
    { cat: 'species', idx: 3, name: '毛绒小熊种族', rarity: 'SR', icon: '🐻' },
    { cat: 'species', idx: 4, name: '小恶魔种族', rarity: 'SSR', icon: '😈' },
    { cat: 'species', idx: 5, name: '天使精灵种族', rarity: 'SSR', icon: '👼' },
    { cat: 'species', idx: 6, name: '小狐仙种族', rarity: 'SSR', icon: '🦊' },
    { cat: 'species', idx: 7, name: '垂耳小狗种族', rarity: 'SR', icon: '🐶' },
    { cat: 'species', idx: 8, name: '龙族少年种族', rarity: 'SSR', icon: '🐉' },
    { cat: 'species', idx: 9, name: '赛博机械种族', rarity: 'SSR', icon: '🤖' },
    // 肤色
    { cat: 'skin', idx: 3, name: '蜜桃肤色', rarity: 'R', icon: '🍑' },
    { cat: 'skin', idx: 4, name: '小麦肤色', rarity: 'R', icon: '☀️' },
    { cat: 'skin', idx: 5, name: '浅紫灵肤色', rarity: 'SR', icon: '🔮' },
    // 发型（27款男女通用）
    { cat: 'hairStyle', idx: 1, name: '软萌双马尾', rarity: 'SR', icon: '🎀' },
    { cat: 'hairStyle', idx: 2, name: '元气丸子头', rarity: 'R', icon: '🍡' },
    { cat: 'hairStyle', idx: 4, name: '狼尾短发', rarity: 'SR', icon: '🐺' },
    { cat: 'hairStyle', idx: 5, name: '公主切长直', rarity: 'SR', icon: '👑' },
    { cat: 'hairStyle', idx: 6, name: '单侧高马尾', rarity: 'R', icon: '✨' },
    { cat: 'hairStyle', idx: 7, name: '慵懒低双马尾', rarity: 'R', icon: '🌙' },
    { cat: 'hairStyle', idx: 8, name: '羊角小卷', rarity: 'SR', icon: '🐑' },
    { cat: 'hairStyle', idx: 9, name: '法式麻花辫', rarity: 'R', icon: '🌾' },
    { cat: 'hairStyle', idx: 11, name: '星云大波浪', rarity: 'SSR', icon: '🌌' },
    { cat: 'hairStyle', idx: 13, name: '清爽三七分(男)', rarity: 'R', icon: '👦' },
    { cat: 'hairStyle', idx: 14, name: '帅气大背头(男)', rarity: 'SR', icon: '😎' },
    { cat: 'hairStyle', idx: 15, name: '热血刺猬头(男)', rarity: 'SR', icon: '⚡' },
    { cat: 'hairStyle', idx: 16, name: '韩系中分卷(男)', rarity: 'SR', icon: '✨' },
    { cat: 'hairStyle', idx: 17, name: '古风束发高马尾', rarity: 'SSR', icon: '⚔️' },
    { cat: 'hairStyle', idx: 18, name: '慵懒中长卷(男)', rarity: 'SR', icon: '🌊' },
    { cat: 'hairStyle', idx: 20, name: '仙气长直发', rarity: 'SR', icon: '❄️' },
    { cat: 'hairStyle', idx: 21, name: '猫耳双丸子', rarity: 'SR', icon: '🐱' },
    { cat: 'hairStyle', idx: 22, name: '侧编单麻花', rarity: 'R', icon: '🌸' },
    { cat: 'hairStyle', idx: 23, name: '美式微分碎发(男)', rarity: 'SR', icon: '💫' },
    // 发色
    { cat: 'hairColor', idx: 0, name: '丁香紫发色', rarity: 'SR', icon: '💜' },
    { cat: 'hairColor', idx: 1, name: '樱花粉发色', rarity: 'SR', icon: '🌸' },
    { cat: 'hairColor', idx: 4, name: '海盐蓝发色', rarity: 'R', icon: '🩵' },
    { cat: 'hairColor', idx: 5, name: '薄荷绿发色', rarity: 'R', icon: '🌿' },
    { cat: 'hairColor', idx: 7, name: '银白发色', rarity: 'SR', icon: '🤍' },
    { cat: 'hairColor', idx: 8, name: '莓果红发色', rarity: 'R', icon: '🍓' },
    { cat: 'hairColor', idx: 9, name: '奶茶灰发色', rarity: 'R', icon: '🧋' },
    { cat: 'hairColor', idx: 10, name: '蜜桃橘发色', rarity: 'R', icon: '🍊' },
    { cat: 'hairColor', idx: 11, name: '极光青发色', rarity: 'SSR', icon: '💎' },
    // 耳朵形状
    { cat: 'earStyle', idx: 4, name: '酷炫耳钉', rarity: 'R', icon: '💎' },
    { cat: 'earStyle', idx: 5, name: '羽翼仙耳', rarity: 'SSR', icon: '🪽' },
    { cat: 'earStyle', idx: 6, name: '机械耳饰', rarity: 'SR', icon: '🎧' },
    { cat: 'earStyle', idx: 7, name: '珍珠耳坠', rarity: 'SR', icon: '🫧' },
    // 鼻子
    { cat: 'noseStyle', idx: 4, name: '鼻贴创可贴', rarity: 'R', icon: '🩹' },
    { cat: 'noseStyle', idx: 5, name: '萌宠小鼻', rarity: 'SR', icon: '🐾' },
    { cat: 'noseStyle', idx: 6, name: '精致鼻影', rarity: 'R', icon: '✨' },
    // 眼型 & 瞳色
    { cat: 'eyeStyle', idx: 2, name: '温柔猫眼', rarity: 'R', icon: '🐱' },
    { cat: 'eyeStyle', idx: 4, name: '酷酷半眯眼', rarity: 'R', icon: '😎' },
    { cat: 'eyeStyle', idx: 5, name: '爱心眼', rarity: 'SR', icon: '💖' },
    { cat: 'eyeStyle', idx: 6, name: '眨眼 Wink', rarity: 'R', icon: '😉' },
    { cat: 'eyeStyle', idx: 7, name: '水汪汪大眼', rarity: 'SR', icon: '🥺' },
    { cat: 'eyeStyle', idx: 8, name: '高冷细眼', rarity: 'R', icon: '✨' },
    { cat: 'eyeStyle', idx: 9, name: '十字星瞳', rarity: 'SSR', icon: '🌟' },
    { cat: 'eyeStyle', idx: 12, name: '异色双瞳', rarity: 'SSR', icon: '🔮' },
    { cat: 'eyeStyle', idx: 13, name: '泪眼汪汪', rarity: 'SR', icon: '💧' },
    { cat: 'eyeStyle', idx: 14, name: '狐狸媚眼', rarity: 'SR', icon: '🦊' },
    { cat: 'eyeStyle', idx: 15, name: '机械扫描瞳', rarity: 'SSR', icon: '🤖' },
    { cat: 'eyeColor', idx: 1, name: '莓粉瞳色', rarity: 'R', icon: '🩷' },
    { cat: 'eyeColor', idx: 3, name: '翠绿瞳色', rarity: 'R', icon: '💚' },
    { cat: 'eyeColor', idx: 4, name: '琥珀瞳色', rarity: 'R', icon: '🧡' },
    { cat: 'eyeColor', idx: 6, name: '冰青瞳色', rarity: 'R', icon: '🧊' },
    { cat: 'eyeColor', idx: 7, name: '玫红瞳色', rarity: 'R', icon: '🌹' },
    { cat: 'eyeColor', idx: 8, name: '绯红瞳色', rarity: 'SR', icon: '❤️' },
    { cat: 'eyeColor', idx: 9, name: '幻紫瞳色', rarity: 'SR', icon: '🔮' },
    // 嘴巴 & 腮红
    { cat: 'mouthStyle', idx: 2, name: '开心大笑嘴', rarity: 'R', icon: '😄' },
    { cat: 'mouthStyle', idx: 4, name: '傲娇嘟嘴', rarity: 'R', icon: '😤' },
    { cat: 'mouthStyle', idx: 5, name: '吐舌卖萌', rarity: 'SR', icon: '😋' },
    { cat: 'mouthStyle', idx: 6, name: '小虎牙笑', rarity: 'SR', icon: '😼' },
    { cat: 'mouthStyle', idx: 7, name: '帅气勾唇', rarity: 'R', icon: '😏' },
    { cat: 'mouthStyle', idx: 10, name: '咬唇微张', rarity: 'SR', icon: '💋' },
    { cat: 'mouthStyle', idx: 11, name: '叼草酷嘴', rarity: 'SR', icon: '🌾' },
    { cat: 'mouthStyle', idx: 12, name: '惊讶O型嘴', rarity: 'R', icon: '😮' },
    { cat: 'mouthStyle', idx: 13, name: '坏笑露牙', rarity: 'SSR', icon: '😈' },
    { cat: 'blush', idx: 1, name: '蜜桃晕染', rarity: 'R', icon: '🍑' },
    { cat: 'blush', idx: 2, name: '可爱雀斑', rarity: 'R', icon: '✨' },
    { cat: 'blush', idx: 3, name: '元气创可贴', rarity: 'SR', icon: '🩹' },
    { cat: 'blush', idx: 4, name: '爱心贴纸', rarity: 'SR', icon: '💗' },
    // 头饰（20种）
    { cat: 'headAcc', idx: 2, name: '闪耀小皇冠', rarity: 'SSR', icon: '👑' },
    { cat: 'headAcc', idx: 3, name: '大蝴蝶结', rarity: 'R', icon: '🎀' },
    { cat: 'headAcc', idx: 4, name: '画家贝雷帽', rarity: 'SR', icon: '🎨' },
    { cat: 'headAcc', idx: 5, name: '天使光环', rarity: 'SSR', icon: '😇' },
    { cat: 'headAcc', idx: 6, name: '恶魔小角', rarity: 'SR', icon: '😈' },
    { cat: 'headAcc', idx: 7, name: '小雏菊发饰', rarity: 'R', icon: '🌼' },
    { cat: 'headAcc', idx: 8, name: '巫师尖帽', rarity: 'SSR', icon: '🧙' },
    { cat: 'headAcc', idx: 9, name: '毛线针织帽', rarity: 'R', icon: '🧶' },
    { cat: 'headAcc', idx: 10, name: '星星发夹', rarity: 'R', icon: '⭐' },
    { cat: 'headAcc', idx: 11, name: '头戴式耳机', rarity: 'SR', icon: '🎧' },
    { cat: 'headAcc', idx: 12, name: '街头鸭舌帽', rarity: 'R', icon: '🧢' },
    { cat: 'headAcc', idx: 13, name: '运动发带', rarity: 'R', icon: '🏃' },
    { cat: 'headAcc', idx: 14, name: '头顶墨镜', rarity: 'SR', icon: '🕶️' },
    { cat: 'headAcc', idx: 15, name: '古风玉冠', rarity: 'SSR', icon: '👑' },
    { cat: 'headAcc', idx: 16, name: '猫耳发箍', rarity: 'SR', icon: '🐱' },
    { cat: 'headAcc', idx: 17, name: '兔耳蝴蝶结', rarity: 'SR', icon: '🐰' },
    { cat: 'headAcc', idx: 18, name: '暗夜恶魔环', rarity: 'SSR', icon: '🔮' },
    { cat: 'headAcc', idx: 19, name: '小蜜蜂触角', rarity: 'R', icon: '🐝' },
    // 眼镜/脸饰
    { cat: 'glasses', idx: 1, name: '圆框眼镜', rarity: 'R', icon: '👓' },
    { cat: 'glasses', idx: 2, name: '酷炫墨镜', rarity: 'SR', icon: '🕶️' },
    { cat: 'glasses', idx: 3, name: '星星墨镜', rarity: 'SR', icon: '🌟' },
    { cat: 'glasses', idx: 4, name: '单边眼罩', rarity: 'SSR', icon: '🏴‍☠️' },
    { cat: 'glasses', idx: 5, name: '甜酷口罩', rarity: 'R', icon: '😷' },
    // 穿搭（22套） & 配色
    { cat: 'outfit', idx: 1, name: '奶油蓬蓬裙', rarity: 'SR', icon: '👗' },
    { cat: 'outfit', idx: 3, name: '学院小西装', rarity: 'SR', icon: '🧥' },
    { cat: 'outfit', idx: 4, name: '星夜斗篷', rarity: 'SSR', icon: '🌌' },
    { cat: 'outfit', idx: 5, name: '女仆围裙', rarity: 'SSR', icon: '🎀' },
    { cat: 'outfit', idx: 6, name: '运动夹克', rarity: 'R', icon: '🎽' },
    { cat: 'outfit', idx: 7, name: '古风小袄', rarity: 'SSR', icon: '🏮' },
    { cat: 'outfit', idx: 8, name: '元气背带裤', rarity: 'R', icon: '👖' },
    { cat: 'outfit', idx: 9, name: '毛绒睡衣', rarity: 'SR', icon: '🧸' },
    { cat: 'outfit', idx: 10, name: '帅气皮衣', rarity: 'SR', icon: '🧥' },
    { cat: 'outfit', idx: 12, name: '机能马甲', rarity: 'SR', icon: '🦺' },
    { cat: 'outfit', idx: 13, name: '篮球球衣', rarity: 'R', icon: '🏀' },
    { cat: 'outfit', idx: 14, name: '英伦风衣', rarity: 'SR', icon: '🧥' },
    { cat: 'outfit', idx: 15, name: '王子礼服', rarity: 'SSR', icon: '🤴' },
    { cat: 'outfit', idx: 16, name: '学院毛衣马甲', rarity: 'R', icon: '🧶' },
    { cat: 'outfit', idx: 17, name: '朋克铆钉夹克', rarity: 'SR', icon: '🎸' },
    { cat: 'outfit', idx: 18, name: '洛丽塔蕾丝裙', rarity: 'SSR', icon: '🎀' },
    { cat: 'outfit', idx: 19, name: '古风武侠劲装', rarity: 'SSR', icon: '🗡️' },
    { cat: 'outfit', idx: 20, name: '萌趣宇航服', rarity: 'SSR', icon: '🚀' },
    { cat: 'outfit', idx: 21, name: '夏日海岛衬衫', rarity: 'R', icon: '🌴' },
    { cat: 'outfit', idx: 27, name: '奶油风大衣', rarity: 'R', icon: '🧥' },
    { cat: 'outfit', idx: 28, name: '新中式盘扣旗袍', rarity: 'SR', icon: '🏮' },
    { cat: 'outfit', idx: 29, name: '赛博机能冲锋衣', rarity: 'SR', icon: '⚡' },
    { cat: 'outfit', idx: 30, name: '哥特暗黑礼服', rarity: 'SSR', icon: '🦇' },
    { cat: 'outfit', idx: 31, name: '甜心草莓吊带裙', rarity: 'SR', icon: '🍓' },
    { cat: 'outfit', idx: 32, name: '白大褂医生服', rarity: 'R', icon: '🩺' },
    { cat: 'outfit', idx: 33, name: '校园JK格子裙', rarity: 'R', icon: '🎀' },
    { cat: 'outfit', idx: 35, name: '魔法学院长袍', rarity: 'SSR', icon: '🪄' },
    { cat: 'outfit', idx: 37, name: '和风浴衣', rarity: 'SR', icon: '🎐' },
    { cat: 'outfit', idx: 39, name: '护士小披肩', rarity: 'R', icon: '💉' },
    { cat: 'outfit', idx: 42, name: '街头工装裤', rarity: 'R', icon: '🧰' },
    { cat: 'outfit', idx: 43, name: '侦探风衣', rarity: 'SR', icon: '🔍' },
    { cat: 'outfit', idx: 44, name: '飞行员夹克', rarity: 'R', icon: '✈️' },
    { cat: 'outfit', idx: 46, name: '唐装小袄', rarity: 'SR', icon: '🧧' },
    { cat: 'outfit', idx: 48, name: '森林精灵斗篷', rarity: 'SSR', icon: '🍃' },
    { cat: 'outfit', idx: 49, name: '海盗船长服', rarity: 'SR', icon: '🏴‍☠️' },
    { cat: 'outfit', idx: 50, name: '舞台亮片服', rarity: 'SR', icon: '✨' },
    { cat: 'outfit', idx: 51, name: '奶茶店员围裙', rarity: 'R', icon: '🧋' },
    { cat: 'outfit', idx: 52, name: '机甲战衣', rarity: 'SSR', icon: '🤖' },
    { cat: 'outfit', idx: 55, name: '学院背心裙', rarity: 'R', icon: '🎒' },
    { cat: 'outfitColor', idx: 1, name: '草莓奶配色', rarity: 'R', icon: '🍓' },
    { cat: 'outfitColor', idx: 12, name: '复古牛仔配色', rarity: 'R', icon: '👖' },
    { cat: 'outfitColor', idx: 13, name: '森林墨绿配色', rarity: 'SR', icon: '🌲' },
    { cat: 'outfitColor', idx: 3, name: '抹茶绿配色', rarity: 'R', icon: '🍵' },
    { cat: 'outfitColor', idx: 5, name: '奶油杏配色', rarity: 'R', icon: '🍮' },
    { cat: 'outfitColor', idx: 6, name: '酒红配色', rarity: 'SR', icon: '🍷' },
    { cat: 'outfitColor', idx: 7, name: '雾霾紫配色', rarity: 'R', icon: '🪻' },
    { cat: 'outfitColor', idx: 8, name: '雪白配色', rarity: 'R', icon: '❄️' },
    { cat: 'outfitColor', idx: 9, name: '深海蓝配色', rarity: 'SR', icon: '🌊' },
    // 手持小物（16种）
    { cat: 'handItem', idx: 1, name: '星光魔法棒', rarity: 'SSR', icon: '🪄' },
    { cat: 'handItem', idx: 2, name: '草莓奶茶', rarity: 'SR', icon: '🧋' },
    { cat: 'handItem', idx: 3, name: '小熊玩偶', rarity: 'SR', icon: '🧸' },
    { cat: 'handItem', idx: 4, name: '掌上游戏机', rarity: 'SR', icon: '🎮' },
    { cat: 'handItem', idx: 5, name: '发光小星星', rarity: 'R', icon: '⭐' },
    { cat: 'handItem', idx: 6, name: '粉色讨伐棒', rarity: 'SSR', icon: '⚔️' },
    { cat: 'handItem', idx: 7, name: '元气小花束', rarity: 'R', icon: '💐' },
    { cat: 'handItem', idx: 8, name: '冰美式咖啡', rarity: 'R', icon: '☕' },
    { cat: 'handItem', idx: 9, name: '复古相机', rarity: 'SR', icon: '📷' },
    { cat: 'handItem', idx: 10, name: '摇滚电吉他', rarity: 'SSR', icon: '🎸' },
    { cat: 'handItem', idx: 11, name: '热血小篮球', rarity: 'R', icon: '🏀' },
    { cat: 'handItem', idx: 12, name: '街头滑板', rarity: 'SR', icon: '🛹' },
    { cat: 'handItem', idx: 13, name: '星光魔法书', rarity: 'SSR', icon: '📖' },
    { cat: 'handItem', idx: 14, name: '草莓大蛋糕', rarity: 'SR', icon: '🍰' },
    { cat: 'handItem', idx: 15, name: '应援荧光棒', rarity: 'R', icon: '✨' },
    // 背景
    { cat: 'bg', idx: 1, name: '樱花爱心背景', rarity: 'R', icon: '🌸' },
    { cat: 'bg', idx: 3, name: '梦境紫云背景', rarity: 'SR', icon: '☁️' },
  ];

  // 8 款宠物可穿戴装扮（在家园用金币购买并随时给小宠物换装！）
  const PET_ACCESSORIES = [
    { id: 'none', name: '原味裸奔', icon: '✨', cost: 0 },
    { id: 'bow', name: '甜美蝴蝶结', icon: '🎀', cost: 60 },
    { id: 'scarf', name: '暖暖小红围巾', icon: '🧣', cost: 80 },
    { id: 'sakura', name: '头顶小樱花', icon: '🌸', cost: 90 },
    { id: 'shades', name: '潮酷小墨镜', icon: '🕶️', cost: 120 },
    { id: 'tophat', name: '绅士小礼帽', icon: '🎩', cost: 150 },
    { id: 'crown', name: '闪耀小皇冠', icon: '👑', cost: 200 },
    { id: 'halo', name: '天使小光环', icon: '😇', cost: 240 },
  ];

  // 16 只插画小宠物+ 5 款盲盒隐藏皮肤（乌萨奇 / 摇摆小狗 / 小八 / 吉伊）
  const PETS = [
    { id: 'pet-shiba', name: '布丁柴犬', rarity: 'R', bg: '#f7e8bf', body: '#f4a261', ear: '#d97706', belly: '#fff7ed', type: 'dog', desc: '摇尾巴陪你闯关的暖心小柴' },
    { id: 'pet-mochi', name: '团子白猫', rarity: 'R', bg: '#f8e2eb', body: '#ffffff', ear: '#fda4af', belly: '#fff1f2', type: 'cat', desc: '软乎乎像糯米团子一样的小白猫' },
    { id: 'pet-bunny', name: '垂耳奶兔', rarity: 'R', bg: '#f5e7d8', body: '#fff1e6', ear: '#fbcfe8', belly: '#ffffff', type: 'rabbit', desc: '最喜欢在推箱子和农场里蹦跳' },
    { id: 'pet-bear', name: '蜂蜜小熊', rarity: 'R', bg: '#eee0c4', body: '#c68b59', ear: '#8d5524', belly: '#fde68a', type: 'bear', desc: '怀里藏着一罐甜甜的蜂蜜' },
    { id: 'pet-corgi', name: '柯基团子', rarity: 'R', bg: '#f7e2cd', body: '#fb923c', ear: '#c2410c', belly: '#ffffff', type: 'dog', desc: '圆滚滚小短腿的元气小柯基' },
    { id: 'pet-fox', name: '星尾小狐', rarity: 'SR', bg: '#f5dcc4', body: '#fb923c', ear: '#9a3412', belly: '#fff7ed', type: 'fox', desc: '尾巴尖闪着微弱星光的小狐狸' },
    { id: 'pet-penguin', name: '围巾企鹅', rarity: 'SR', bg: '#dcecf3', body: '#334155', ear: '#0ea5e9', belly: '#ffffff', type: 'penguin', desc: '戴着小红围巾的冬日小企鹅' },
    { id: 'pet-frog', name: '荷叶青蛙', rarity: 'SR', bg: '#dff0df', body: '#4ade80', ear: '#16a34a', belly: '#dcfce7', type: 'frog', desc: '头顶一片小荷叶，带来好运气' },
    { id: 'pet-owl', name: '月光猫头鹰', rarity: 'SR', bg: '#e7e0f1', body: '#8b5cf6', ear: '#5b21b6', belly: '#ede9fe', type: 'owl', desc: '夜晚也在默默为你加油的智者' },
    { id: 'pet-panda', name: '滚滚熊猫', rarity: 'SR', bg: '#e5e7e8', body: '#ffffff', ear: '#1e293b', belly: '#f8fafc', type: 'panda', desc: '爱吃竹笋和奶油蛋糕的国宝团子' },
    { id: 'pet-dragon', name: '奶油小龙', rarity: 'SSR', bg: '#d8eee1', body: '#34d399', ear: '#fbbf24', belly: '#fef9c3', type: 'dragon', desc: '会吐出彩虹泡泡的稀有奶油龙' },
    { id: 'pet-unicorn', name: '极光独角兽', rarity: 'SSR', bg: '#eee0f1', body: '#ffffff', ear: '#f472b6', belly: '#fae8ff', type: 'unicorn', desc: '传说级梦幻小马，自带独角星辉' },
    { id: 'pet-ghost', name: '糖果幽灵', rarity: 'SSR', bg: '#e3e3f0', body: '#f8fafc', ear: '#a78bfa', belly: '#e0e7ff', type: 'ghost', desc: '爱吃草莓糖的软萌小幽灵' },
    { id: 'pet-magiccat', name: '紫星魔法猫', rarity: 'SSR', bg: '#e6dcf0', body: '#a855f7', ear: '#fde047', belly: '#f3e8ff', type: 'magiccat', desc: '戴着小巫师帽的 Selene 专属灵宠' },
    { id: 'pet-snowfox', name: '九尾雪狐', rarity: 'SSR', bg: '#e1eaf3', body: '#f8fafc', ear: '#93c5fd', belly: '#eff6ff', type: 'fox', desc: '踏雪而来的灵气小白狐，种地收益拉满' },
    { id: 'pet-alien', name: '星际小外星人', rarity: 'SSR', bg: '#dcefe6', body: '#4ade80', ear: '#fde047', belly: '#dcfce7', type: 'alien', desc: '头顶发光小天线的宇宙萌物' },
    { id: 'pet-usagi-angel', name: '天使乌萨奇', rarity: 'SP', hidden: true, imgSrc: asset('usagi.png'), bg: 'linear-gradient(135deg,#fff6d6,#ffcfdf,#ffd166)', desc: '【隐藏皮肤】手持爱心弓箭的天使乌萨奇，庄园幸运暴击拉满！' },
    { id: 'pet-usagi-coffee', name: '咖啡乌萨奇', rarity: 'SP', hidden: true, imgSrc: asset('usagi_coffee.png'), bg: 'linear-gradient(135deg,#fef3c7,#fdba74,#d97706)', desc: '【隐藏皮肤】戴着针织帽端着热咖啡的冬日乌萨奇！' },
    { id: 'pet-usagi-peace', name: '比耶乌萨奇', rarity: 'SP', hidden: true, imgSrc: asset('usagi_peace.gif'), bg: 'linear-gradient(135deg,#fef9c3,#fde047,#fb923c)', desc: '【隐藏皮肤】双手比耶元气蹦跳的乌萨奇！' },
    { id: 'pet-usagi-gentleman', name: '西装乌萨奇', rarity: 'SP', hidden: true, imgSrc: asset('usagi_gentleman.gif'), bg: 'linear-gradient(135deg,#e2e8f0,#94a3b8,#fde68a)', desc: '【隐藏皮肤】戴着单片眼镜的绅士名侦探乌萨奇！' },
    { id: 'pet-hachi', name: '小八猫', rarity: 'SP', hidden: true, imgSrc: asset('hachi_stand.png'), bg: 'linear-gradient(135deg,#e0f2fe,#93c5fd,#c4b5fd)', desc: '【隐藏皮肤】温柔又努力的小八，认真照看每一寸农田！' },
    { id: 'pet-hachi-dance', name: '碎步小八', rarity: 'SP', hidden: true, imgSrc: asset('hachi_dance.gif'), bg: 'linear-gradient(135deg,#bae6fd,#60a5fa,#a78bfa)', desc: '【隐藏皮肤】开心到原地踏小碎步的小八！' },
    { id: 'pet-chii', name: '吉伊卡哇', rarity: 'SP', hidden: true, imgSrc: asset('chii.gif'), bg: 'linear-gradient(135deg,#ffe4e6,#fbcfe8,#fef3c7)', desc: '【隐藏皮肤】软萌又勇敢的小吉伊，虽然爱哭但超努力！' },
    { id: 'pet-momonga', name: '卖萌飞鼠', rarity: 'SP', hidden: true, imgSrc: asset('momonga_wiggle.gif'), bg: 'linear-gradient(135deg,#ede9fe,#c4b5fd,#fbcfe8)', desc: '【隐藏皮肤】扭来扭去“快夸我可爱”的小飞鼠莫莫伽！' },
    { id: 'pet-dog-gif', name: '摇摆小狗', rarity: 'SP', hidden: true, imgSrc: asset('dog.gif'), bg: 'linear-gradient(135deg,#dcfce7,#86efac,#fde68a)', desc: '【隐藏皮肤】元气满满眨大眼的小狗狗，看一眼就开心！' },
    { id: 'pet-dog-angel', name: '天使小狗', rarity: 'SP', hidden: true, imgSrc: asset('dog_angel.gif'), bg: 'linear-gradient(135deg,#fef9c3,#bae6fd,#fbcfe8)', desc: '【隐藏皮肤】头顶天使光环扇动小翅膀的乖乖小狗！' },
    { id: 'pet-dog-rose', name: '玫瑰小狗', rarity: 'SP', hidden: true, imgSrc: asset('dog_rose.gif'), bg: 'linear-gradient(135deg,#ffe4e6,#fb7185,#fda4af)', desc: '【隐藏皮肤】害羞递上红玫瑰的浪漫小狗！' },
    { id: 'pet-dog-heart', name: '比心小狗', rarity: 'SP', hidden: true, imgSrc: asset('dog_heart.gif'), bg: 'linear-gradient(135deg,#fce7f3,#f472b6,#fb7185)', desc: '【隐藏皮肤】怀抱大爱心贴贴的甜心小狗！' },
    { id: 'pet-dog-clover', name: '幸运草小狗', rarity: 'SP', hidden: true, imgSrc: asset('dog_clover.gif'), bg: 'linear-gradient(135deg,#dcfce7,#4ade80,#a7f3d0)', desc: '【隐藏皮肤】举着四叶草给你带来金色大丰收的小狗！' },
    { id: 'pet-dog-cookie', name: '饼干小狗', rarity: 'SP', hidden: true, imgSrc: asset('dog_cookie.gif'), bg: 'linear-gradient(135deg,#fef3c7,#fbbf24,#fdba74)', desc: '【隐藏皮肤】淡定啃小饼干的摸鱼小狗！' },
    { id: 'pet-dog-knife', name: '小刀黑化狗', rarity: 'SP', hidden: true, imgSrc: asset('dog_knife.gif'), bg: 'linear-gradient(135deg,#cbd5e1,#64748b,#f43f5e)', desc: '【隐藏皮肤】“谁敢偷我的菜？”护院超凶的暗黑小狗！' },
    { id: 'pet-spongebob-hula', name: '草裙海绵宝宝', rarity: 'SP', hidden: true, imgSrc: asset('spongebob.svg'), bg: 'linear-gradient(135deg,#fef08a,#4ade80,#38bdf8)', desc: '【隐藏皮肤】戴粉色小花跳草裙舞的海绵宝宝，比奇堡农场快乐担当！' },
    { id: 'pet-patrick-bag', name: '纸袋头派大星', rarity: 'SP', hidden: true, imgSrc: asset('patrick_bag.svg'), bg: 'linear-gradient(135deg,#fbcfe8,#c084fc,#fdba74)', desc: '【隐藏皮肤】套着牛皮纸袋偷偷观察田地的派大星！' },
    { id: 'pet-patrick-bottle', name: '水桶头派大星', rarity: 'SP', hidden: true, imgSrc: asset('patrick_bottle.svg'), bg: 'linear-gradient(135deg,#bae6fd,#38bdf8,#f9a8d4)', desc: '【隐藏皮肤】顶着蓝色水桶帽“哇哦”呆萌招手的派大星！' }
  ];

  function loadPetDressMap() {
    try { return JSON.parse(localStorage.getItem(PET_DRESS_KEY) || '{}') || {}; } catch { return {}; }
  }

  function getPetDress(petId) {
    return loadPetDressMap()[petId] || 'none';
  }

  function setPetDress(petId, accId) {
    const map = loadPetDressMap();
    map[petId] = accId || 'none';
    try {
      localStorage.setItem(PET_DRESS_KEY, JSON.stringify(map));
      const eq = getEquippedPet();
      if (eq && eq.id === petId) equipPet(petId); // 同步刷新已佩戴宠物数据 URI
      else window.dispatchEvent(new CustomEvent('selene:pet-changed', { detail: eq }));
    } catch {}
  }

  // 插画以 100×100 摆放。四个数依次是：头部中心 x、头顶 y、眼睛 y、两眼间距。
  const PET_ART = {
    'pet-shiba': [asset('pet-shiba.webp'), 48, 23, 49, 25],
    'pet-mochi': [asset('pet-mochi.webp'), 49, 24, 52, 25],
    'pet-bunny': [asset('pet-bunny.webp'), 50, 22, 52, 25],
    'pet-bear': [asset('pet-bear.webp'), 51, 19, 48, 26],
    'pet-corgi': [asset('pet-corgi.webp'), 52, 26, 49, 24],
    'pet-fox': [asset('pet-fox.webp'), 41, 25, 52, 25],
    'pet-penguin': [asset('pet-penguin.webp'), 50, 19, 49, 25],
    'pet-frog': [asset('pet-frog.webp'), 50, 17, 43, 37],
    'pet-owl': [asset('pet-owl.webp'), 50, 22, 54, 26],
    'pet-panda': [asset('pet-panda.webp'), 50, 22, 54, 25],
    'pet-dragon': [asset('pet-dragon.webp'), 51, 23, 56, 26],
    'pet-unicorn': [asset('pet-unicorn.webp'), 48, 25, 57, 25],
    'pet-ghost': [asset('pet-ghost.webp'), 53, 28, 54, 24],
    'pet-magiccat': [asset('pet-magiccat.webp'), 49, 14, 58, 24],
    'pet-snowfox': [asset('pet-snowfox.webp'), 51, 30, 57, 22],
    'pet-alien': [asset('pet-alien.webp'), 51, 28, 59, 29],
  };
  // place 返回配饰的中心点、宽度和倾斜角。
  const PET_WEAR = {
    bow: { src: asset('pet-wear-bow.webp'), ratio: 0.734, place: (x, top) => [x + 17, top + 5, 25, 14] },
    scarf: { src: asset('pet-wear-scarf.webp'), ratio: 0.789, place: (x, top, eye) => [x + 1, eye + 28, 45, 0] },
    sakura: { src: asset('pet-wear-sakura.webp'), ratio: 0.953, place: (x, top) => [x - 18, top + 6, 19, -10] },
    shades: { src: asset('pet-wear-shades.webp'), ratio: 0.43, place: (x, top, eye, gap) => [x, eye, gap * 1.96, 0] },
    tophat: { src: asset('pet-wear-tophat.webp'), ratio: 0.828, place: (x, top) => [x + 2, top - 6, 33, 5] },
    crown: { src: asset('pet-wear-crown.webp'), ratio: 0.617, place: (x, top) => [x, top - 3, 32, 0] },
    halo: { src: asset('pet-wear-halo.webp'), ratio: 0.422, place: (x, top) => [x, top - 13, 36, 0] },
  };

  function composePet(pet, dress, link) {
    const [src, x, top, eye, gap] = PET_ART[pet.id];
    const wear = PET_WEAR[dress];
    let layer = '';
    if (wear) {
      const [cx, y, w, tilt] = wear.place(x, top, eye, gap), h = w * wear.ratio, cy = Math.max(y, h / 2 + 1);
      layer = `<image href="${link(wear.src)}" x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" transform="rotate(${tilt} ${cx} ${cy})"/>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" overflow="visible"><image href="${link(src)}" width="100" height="100"/>${layer}</svg>`;
  }

  function renderPetSVG(pet, overrideDress) {
    if (!pet) return '';
    if (pet.imgSrc) {
      return `<img class="mg-pet-asset-img" src="${pet.imgSrc}" alt="${pet.name}" draggable="false" />`;
    }
    return composePet(pet, overrideDress || getPetDress(pet.id), (src) => src);
  }

  // 作为 <img> 使用的 SVG 不能再去加载外部图片，换装时要先把图层读成 data URI。
  const inlined = new Map();
  function inline(src) {
    if (src.startsWith('data:')) return src;
    if (!inlined.has(src)) {
      inlined.set(src, '');
      fetch(src).then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status))))).then((blob) => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      })).then((uri) => {
        inlined.set(src, uri);
        window.dispatchEvent(new CustomEvent('selene:pet-changed', { detail: getEquippedPet() }));
      }).catch(() => { /* 读取失败时继续显示没有配饰的宠物 */ });
    }
    return inlined.get(src);
  }

  function petDataUri(pet, overrideDress) {
    if (!pet) return '';
    if (pet.imgSrc) return pet.imgSrc;
    const src = PET_ART[pet.id][0], dress = overrideDress || getPetDress(pet.id);
    if (!PET_WEAR[dress]) return src;
    const layers = [src, PET_WEAR[dress].src].map(inline);
    return layers.every(Boolean) ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(composePet(pet, dress, inline)) : src;
  }

  function loadState() {
    try {
      const raw = JSON.parse(localStorage.getItem(DROP_STATE_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        return {
          boxes: Number(raw.boxes) || 0,
          unlockedParts: Array.isArray(raw.unlockedParts) ? raw.unlockedParts : [],
          pets: raw.pets && typeof raw.pets === 'object' ? raw.pets : {},
        };
      }
    } catch {}
    return { boxes: 1, unlockedParts: [], pets: {} };
  }

  function saveState(st) {
    try { localStorage.setItem(DROP_STATE_KEY, JSON.stringify(st)); } catch {}
  }

  function partKey(cat, idx) { return `${cat}:${idx}`; }

  function isPartUnlocked(cat, idx) {
    if ((BASE_AVATAR_PARTS[cat] || []).includes(idx)) return true;
    const st = loadState();
    return st.unlockedParts.includes(partKey(cat, idx));
  }

  function grantBox(count = 1) {
    const st = loadState();
    st.boxes += count;
    saveState(st);
    return st.boxes;
  }

  function pickByTier(items, targetTier, order) {
    const start = order.indexOf(targetTier);
    for (let i = Math.max(0, start); i < order.length; i++) {
      const tierList = items.filter((x) => x.rarity === order[i]);
      if (tierList.length) return tierList[Math.floor(Math.random() * tierList.length)];
    }
    for (let i = Math.max(0, start) - 1; i >= 0; i--) {
      const tierList = items.filter((x) => x.rarity === order[i]);
      if (tierList.length) return tierList[Math.floor(Math.random() * tierList.length)];
    }
    return items[Math.floor(Math.random() * items.length)];
  }

  function openBox() {
    const st = loadState();
    if (st.boxes <= 0) return null;
    st.boxes -= 1;

    const lockedPets = PETS.filter((p) => !st.pets[p.id]);
    const lockedParts = DROPPABLE_PARTS.filter((pt) => !st.unlockedParts.includes(partKey(pt.cat, pt.idx)));

    let reward = null;
    const pickPet = lockedPets.length > 0 && (lockedParts.length === 0 || Math.random() < 0.36);
    if (pickPet) {
      const r = Math.random();
      const targetTier = r < 0.01 ? 'SP' : r < 0.02 ? 'SSR' : r < 0.26 ? 'SR' : 'R';
      const chosen = pickByTier(lockedPets, targetTier, ['SP', 'SSR', 'SR', 'R']);
      st.pets[chosen.id] = 1;
      reward = { kind: 'pet', pet: chosen, isNew: true, star: 1 };
    } else if (lockedParts.length > 0) {
      const r = Math.random();
      const targetTier = r < 0.01 ? 'SSR' : r < 0.26 ? 'SR' : 'R';
      const chosen = pickByTier(lockedParts, targetTier, ['SSR', 'SR', 'R']);
      st.unlockedParts.push(partKey(chosen.cat, chosen.idx));
      reward = { kind: 'part', part: chosen, isNew: true };
    } else {
      const chosen = PETS[Math.floor(Math.random() * PETS.length)];
      st.pets[chosen.id] = (st.pets[chosen.id] || 1) + 1;
      reward = { kind: 'pet', pet: chosen, isNew: false, star: st.pets[chosen.id] };
    }

    saveState(st);
    try { window.dispatchEvent(new CustomEvent('selene:drop-unlocked', { detail: reward })); } catch {}
    return reward;
  }

  function getEquippedPet() {
    try {
      const raw = localStorage.getItem(EQUIP_PET_KEY);
      if (!raw) return null;
      const id = raw.startsWith('{') ? JSON.parse(raw)?.id : raw;
      return PETS.find((p) => p.id === id) || null;
    } catch { return null; }
  }

  function equipPet(petId) {
    const pet = petId ? PETS.find((p) => p.id === petId) : null;
    try {
      if (pet) {
        const payload = { id: pet.id, name: pet.name, rarity: pet.rarity, dress: getPetDress(pet.id), svgUri: petDataUri(pet) };
        localStorage.setItem(EQUIP_PET_KEY, JSON.stringify(payload));
        window.dispatchEvent(new CustomEvent('selene:pet-changed', { detail: payload }));
      } else {
        localStorage.removeItem(EQUIP_PET_KEY);
        window.dispatchEvent(new CustomEvent('selene:pet-changed', { detail: null }));
      }
    } catch {}
    return pet;
  }

  function resetAll() {
    try {
      localStorage.removeItem(DROP_STATE_KEY);
      localStorage.removeItem(EQUIP_PET_KEY);
      localStorage.removeItem(PET_DRESS_KEY);
      window.dispatchEvent(new CustomEvent('selene:pet-changed', { detail: null }));
    } catch {}
  }

  root.SeleneDrops = {
    BASE_AVATAR_PARTS,
    DROPPABLE_PARTS,
    PET_ACCESSORIES,
    PETS,
    renderPetSVG,
    petDataUri,
    getPetDress,
    setPetDress,
    loadState,
    isPartUnlocked,
    grantBox,
    openBox,
    getEquippedPet,
    equipPet,
    resetAll,
  };
})(typeof window !== 'undefined' ? window : globalThis);

;
// Selene 小手机 · 桌面悬浮桌宠挂件（支持：我的Q版小人 / 随行小宠物 / 双人同框）
(function (root) {
  'use strict';

  const BUDDY_CFG_KEY = 'selene_phone_floating_buddy_v1';
  const AVATAR_SVG_KEY = 'selene_phone_custom_avatar_svg_v1';

  const LINES = {
    both: [
      '今天也要开心摸鱼呀～',
      '推箱子交给我们俩！',
      '主人快去拆盲盒吧 🎁',
      '双倍可爱，贴贴 (｡･ω･｡)ﾉ♡',
      '休息一下喝口水吧 ✨',
      '冲呀！下一关必过！',
    ],
    avatar: [
      '我是你的 Q 版分身 ✨',
      '今天想换哪套穿搭呢？',
      '戳我干嘛呀嘿嘿～',
      '随时陪你逛小手机！',
      '去推箱子大显身手吧！',
    ],
    pet: [
      '呜哇～主人贴贴！🐾',
      '咕噜咕噜…想吃小零食',
      '我会给你带来好运气 ✨',
      '快带我去推箱子玩！',
      '盲盒里还有我的小伙伴哦～',
    ],
  };

  function loadCfg() {
    try {
      const raw = JSON.parse(localStorage.getItem(BUDDY_CFG_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        return {
          ...raw,
          enabled: Boolean(raw.enabled),
          mode: ['both', 'avatar', 'pet'].includes(raw.mode) ? raw.mode : 'both',
          x: typeof raw.x === 'number' ? raw.x : null,
          y: typeof raw.y === 'number' ? raw.y : null,
        };
      }
    } catch {}
    return { enabled: false, mode: 'both', x: null, y: null };
  }

  function saveCfg(cfg) {
    try {
      localStorage.setItem(BUDDY_CFG_KEY, JSON.stringify(cfg));
      window.dispatchEvent(new CustomEvent('selene:floating-buddy-changed', { detail: cfg }));
    } catch {}
  }

  function getAvatarSrc() {
    try {
      if(root.SeleneAntiCheat && localStorage.getItem('selene_phone_custom_avatar_v1')) return root.SeleneAntiCheat.getPlayerAvatarInfo().uri;
      const svg = localStorage.getItem(AVATAR_SVG_KEY);
      if (svg) return svg;
    } catch {}
    return asset('selene-chibi.svg');
  }

  function getPetInfo() {
    const D = root.SeleneDrops;
    if (!D) return null;
    const eq = D.getEquippedPet();
    if (eq) return { name: eq.name, src: D.petDataUri(eq) };
    // 若尚未佩戴，则自动展示第一只已拥有宠物或默认布丁柴犬预览
    const st = D.loadState();
    const firstId = Object.keys(st.pets || {})[0];
    const fallback = (firstId && D.PETS.find((p) => p.id === firstId)) || D.PETS[0];
    return fallback ? { name: fallback.name, src: D.petDataUri(fallback) } : null;
  }

  let mountedHost = null;
  let elRoot = null;
  let bubbleTimer = null;
  let ctrlTimer = null;
  let observer, drag;

  function bounds() {
    return {
      maxX: Math.max(8, mountedHost.clientWidth - elRoot.offsetWidth - 8),
      maxY: Math.max(44, mountedHost.clientHeight - elRoot.offsetHeight - 12),
    };
  }

  // Legacy x/y stay readable. Map new drags between the preview and the taller home screen.
  function position(cfg = loadCfg()) {
    if (!elRoot || drag || !cfg.enabled) return;
    const {maxX, maxY} = bounds();
    const x = Number.isFinite(cfg.rx) ? 8 + cfg.rx * (maxX - 8) : cfg.x ?? maxX;
    const y = Number.isFinite(cfg.ry) ? 44 + cfg.ry * (maxY - 44) : cfg.y ?? maxY - 56;
    elRoot.style.left = `${Math.max(8, Math.min(maxX, x))}px`;
    elRoot.style.top = `${Math.max(44, Math.min(maxY, y))}px`;
  }

  function revealControlsTemporarily() {
    if (!elRoot) return;
    elRoot.classList.add('fb-show-ctrl');
    if (ctrlTimer) clearTimeout(ctrlTimer);
    ctrlTimer = setTimeout(() => {
      if (elRoot) elRoot.classList.remove('fb-show-ctrl');
    }, 2600);
  }

  function render() {
    if (!mountedHost) return;
    const cfg = loadCfg();
    if (!cfg.enabled) {
      if (elRoot) elRoot.style.display = 'none';
      return;
    }
    if (!elRoot) createDom();
    elRoot.style.display = 'block';

    const avatarSrc = getAvatarSrc();
    const petInfo = getPetInfo();
    const showAvatar = cfg.mode === 'both' || cfg.mode === 'avatar';
    const showPet = (cfg.mode === 'both' || cfg.mode === 'pet') && Boolean(petInfo);

    const stage = elRoot.querySelector('.fb-stage');
    stage.innerHTML = `
      ${showAvatar ? `<img class="fb-avatar" src="${avatarSrc}" alt="Q版小人" draggable="false" />` : ''}
      ${showPet ? `<img class="fb-pet ${showAvatar ? 'companion' : 'solo'}" src="${petInfo.src}" alt="${petInfo.name}" draggable="false" />` : ''}
    `;

    const modeBtn = elRoot.querySelector('.fb-mode-btn');
    if (modeBtn) {
      modeBtn.textContent = cfg.mode === 'both' ? '👥' : cfg.mode === 'avatar' ? '🧑' : '🐾';
      modeBtn.title = cfg.mode === 'both' ? '双人同框（点此切换）' : cfg.mode === 'avatar' ? '仅Q版小人（点此切换）' : '仅小宠物（点此切换）';
    }

    position(cfg);
  }

  function showBubble(text) {
    if (!elRoot) return;
    const b = elRoot.querySelector('.fb-bubble');
    if (!b) return;
    b.textContent = text;
    b.classList.add('show');
    if (bubbleTimer) clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => b.classList.remove('show'), 2600);
  }

  function triggerTapFeedback() {
    if (!elRoot) return;
    revealControlsTemporarily();
    const cfg = loadCfg();
    const pool = LINES[cfg.mode] || LINES.both;
    const line = pool[Math.floor(Math.random() * pool.length)];
    showBubble(line);

    const stage = elRoot.querySelector('.fb-stage');
    if (stage) {
      stage.classList.remove('fb-hop');
      void stage.offsetWidth;
      stage.classList.add('fb-hop');
    }
    const spark = document.createElement('span');
    spark.className = 'fb-heart';
    spark.textContent = ['💖', '✨', '⭐', '🐾'][Math.floor(Math.random() * 4)];
    elRoot.appendChild(spark);
    setTimeout(() => spark.remove(), 750);
  }

  function createDom() {
    elRoot = document.createElement('div');
    elRoot.className = 'fb-root';
    elRoot.innerHTML = `
      <div class="fb-bubble"></div>
      <div class="fb-ctrl-row">
        <button type="button" class="fb-mini-btn fb-mode-btn" title="切换显示模式">👥</button>
        <button type="button" class="fb-mini-btn fb-hide-btn" title="收起悬浮窗">×</button>
      </div>
      <div class="fb-stage"></div>
    `;
    mountedHost.appendChild(elRoot);

    elRoot.querySelector('.fb-mode-btn').onclick = (e) => {
      e.stopPropagation();
      const cfg = loadCfg();
      const nextMap = { both: 'avatar', avatar: 'pet', pet: 'both' };
      cfg.mode = nextMap[cfg.mode] || 'both';
      saveCfg(cfg);
      revealControlsTemporarily();
      showBubble(cfg.mode === 'both' ? '切换：小人+宠物同框！' : cfg.mode === 'avatar' ? '切换：仅显示Q版小人' : '切换：仅显示小宠物');
    };

    elRoot.querySelector('.fb-hide-btn').onclick = (e) => {
      e.stopPropagation();
      const cfg = loadCfg();
      cfg.enabled = false;
      saveCfg(cfg);
    };

    // 自由拖拽 + 轻点戳一戳互动
    const handle = elRoot;
    elRoot.addEventListener('pointerdown', (e) => {
      if (drag || e.button !== 0 || e.isPrimary === false || e.target.closest('.fb-mini-btn')) return;
      const hostRect = mountedHost.getBoundingClientRect();

      drag = {
        pid: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        origX: elRoot.offsetLeft, origY: elRoot.offsetTop,
        scale: hostRect.width / mountedHost.offsetWidth || 1,
        ...bounds(),
        moved: false,
      };
      try { handle.setPointerCapture(e.pointerId); } catch { drag = null; }
    });

    function move(e) {
      if (drag?.pid !== e.pointerId || handle !== elRoot) return;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (!drag.moved && Math.hypot(dx, dy) > 6) {
        drag.moved = true;
        elRoot.classList.add('fb-dragging');
        elRoot.classList.remove('fb-show-ctrl');
      }
      if (!drag.moved) return;
      const {maxX, maxY} = drag;
      const nx = Math.max(8, Math.min(maxX, drag.origX + dx / drag.scale));
      const ny = Math.max(44, Math.min(maxY, drag.origY + dy / drag.scale));
      elRoot.style.left = `${nx}px`;
      elRoot.style.top = `${ny}px`;
    }
    handle.addEventListener('pointermove', move);

    function finishDrag(event) {
      if (drag?.pid !== event.pointerId || handle !== elRoot) return;
      const commit = event.type === 'pointerup';
      if (commit) move(event);
      const {moved, maxX, maxY} = drag;
      drag = null;
      handle.classList.remove('fb-dragging');
      if (!commit) return position();
      if (!moved) return triggerTapFeedback();
      const cfg = loadCfg();
      cfg.x = parseFloat(handle.style.left);
      cfg.y = parseFloat(handle.style.top);
      if (maxX > 8) cfg.rx = (cfg.x - 8) / (maxX - 8);
      if (maxY > 44) cfg.ry = (cfg.y - 44) / (maxY - 44);
      // A move changes no artwork or controls. Keep the existing image nodes alive.
      try { localStorage.setItem(BUDDY_CFG_KEY, JSON.stringify(cfg)); } catch {}
      position(cfg);
    }
    for (const type of ['pointerup','pointercancel','lostpointercapture']) handle.addEventListener(type, finishDrag);
  }

  function destroy() {
    window.removeEventListener('selene:avatar-changed', render);
    window.removeEventListener('selene:pet-changed', render);
    window.removeEventListener('selene:floating-buddy-changed', render);
    clearTimeout(ctrlTimer);
    clearTimeout(bubbleTimer);
    observer?.disconnect();
    observer = drag = null;
    elRoot?.remove();
    mountedHost = elRoot = null;
  }

  function mount(hostEl) {
    if (mountedHost) destroy();
    mountedHost = hostEl;
    render();
    if (typeof ResizeObserver === 'function') {
      observer = new ResizeObserver(() => position());
      observer.observe(hostEl);
    }
    window.addEventListener('selene:avatar-changed', render);
    window.addEventListener('selene:pet-changed', render);
    window.addEventListener('selene:floating-buddy-changed', render);
  }

  function setEnabled(enabled, mode) {
    const cfg = loadCfg();
    cfg.enabled = Boolean(enabled);
    if (mode && ['both', 'avatar', 'pet'].includes(mode)) cfg.mode = mode;
    saveCfg(cfg);
    if (cfg.enabled) {
      setTimeout(() => showBubble('悬浮挂件已上线！拖我或戳我玩～'), 80);
    }
    return cfg;
  }

  function toggle(mode) {
    const cfg = loadCfg();
    return setEnabled(!cfg.enabled, mode || cfg.mode);
  }

  function renderToggleBar(host) {
    if (!host) return;
    const cfg = loadCfg();
    host.innerHTML = `
      <span>桌面悬浮窗：</span>
      <button type="button" class="mg-btn ${cfg.enabled ? '' : 'soft'}" data-buddy-toggle style="padding:4px 10px;font-size:11px">${cfg.enabled ? '已开启' : '已关闭'}</button>
      <button type="button" class="mg-btn soft" data-buddy-mode style="padding:4px 8px;font-size:11px">${cfg.mode === 'both' ? '小人与宠物' : cfg.mode === 'avatar' ? '仅小人' : '仅宠物'}</button>
    `;
    host.querySelector('[data-buddy-toggle]').onclick = () => {
      toggle();
      renderToggleBar(host);
    };
    host.querySelector('[data-buddy-mode]').onclick = () => {
      const next = { both: 'avatar', avatar: 'pet', pet: 'both' };
      setEnabled(true, next[cfg.mode] || 'both');
      renderToggleBar(host);
    };
  }

  root.SeleneFloatingBuddy = {
    mount,
    destroy,
    renderToggleBar,
    loadCfg,
    setEnabled,
    toggle,
    refresh: render,
  };
})(typeof window !== 'undefined' ? window : globalThis);


}
