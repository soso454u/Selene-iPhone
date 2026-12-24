const { GAME_APPS } = require('../mini-games-pack/apps.cjs');

const APPS = {
    ...GAME_APPS,
    inSync: ['同频', 'blue', '现实天气、一起专注和系统日历'],
    notes: ['冰箱贴', 'sunset', '共享备忘录与桌面便利贴'],
    fortune: ['抽签馆', 'rose', '每日运势、宜忌与开场白'],
    sleep: ['作息', 'violet', '早安晚安打卡与熬夜警告'],
    hotsearch: ['热搜', 'sunset', '世界观实时热搜榜与热评'],
    radar: ['查岗', 'green', '好友此刻定位、状态与电量'],
    highlights: ['胶卷', 'pearl', '私密高光台词与回忆剪贴簿'],
    calendar: ['剧情日历', 'steel', '约定、订单和纪念日'],
    treehole: ['树洞日记','violet','私人日记与匿名心情'],
    phoneCalls: ['电话','green','剧情通话与来电记录'],
    wallet: ['钱包', 'green', '剧情红包与转账账单'],
    wishlist: ['共同清单', 'rose', '愿望与约定待办'],
    orders: ['生活订单', 'sunset', '外卖、快递与票根'],
    coupleSpace: ['手帐空间', 'rose', '清单、订单、日历、树洞与日常聚合'],
    weather: ['剧情天气', 'blue', '当前剧情地点与天气'],

    characterPhone: ['角色手机', 'violet', '查看角色的聊天、备忘录、浏览记录和购物车'],
    music: ['音乐', 'rose', 'Selene 音乐播放器'],
    messages: ['消息', 'green', '私聊与群聊'], contacts: ['通讯录', 'blue', '角色与联系人'], moments: ['朋友圈', 'sunset', '角色动态'],
    notifications: ['通知', 'rose', '近期互动'], settings: ['设置', 'steel', '预设与外观'], debug: ['调试', 'violet', '查看发给模型的内容'],
    redbook: ['小红书', 'rose', '图文与生活'], douyin: ['抖音', 'steel', '竖屏与记录'], weibo: ['微博', 'sunset', '话题与转发'], forum: ['论坛', 'blue', '帖子与讨论'], x: ['X', 'steel', '短动态与转发'], browser: ['浏览器', 'blue', '搜索人物、词条、新闻与论坛八卦'], album: ['相册', 'pearl', '保存的图片与角色相册'], imagegen: ['相机', 'steel', '拍照与画面生成'],
};

module.exports = { APPS };
