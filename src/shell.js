// 新界面外壳。思路：
//   - 侧栏、首页、页头、设置工作区是扩展自己画的；
//   - 聊天消息区和输入栏用酒馆原生的（只换样式），保证其他扩展、正则、脚本照常工作；
//   - 酒馆原来的各个设置面板整块搬进"设置工作区"重新归类，功能还是酒馆自己的；
//   - 所有操作通过酒馆公开的接口或点它自己的按钮完成，不改酒馆的数据。
// 关掉扩展（或点"切回原版界面"）时，搬走的面板全部放回原位。

const KEY = 'tavernRedo';
const DEFAULTS = {
    enabled: true,
    theme: 'mist',        // 配色，见 THEMES
    font: 14.5,           // 聊天字号 px（电脑）
    fontM: 13,            // 聊天字号 px（手机）：手机和电脑分开记，屏幕小，合适的字号不一样
    col: 720,             // 聊天栏宽度 px（14.5px 的字一行四十多个，读着不累）
    msg: 'flat',          // flat 平铺 | bubble 气泡
    msgSkin: 'new',       // 消息长什么样由谁说了算：new 新界面 | theme 酒馆主题和自定义 CSS（这时下面几项消息样式都不起作用）
    headAuto: false,      // 聊天时往下读自动收起顶栏，往回滑再出来
    avatar: 'round',      // round | square | none
    showTime: true,
    showId: false,
    compact: false,
    background: true,     // 显示酒馆的聊天背景图
    reasoning: 'auto',    // 思维链样式：auto 酒馆主题里写了就用主题的 / new 新界面的 / theme 一律用酒馆的
    v: 4,                 // 设置的版本，升级时用来迁移旧设置
    side: true,           // 侧栏展开
    sort: 'recent',
    start: 'recent',      // 进入酒馆时：recent 最近聊天 | last 直接回到上次聊天 | home 角色
    colors: {},           // 自己改过的颜色，键见 COLORS；空表示用所选风格的默认色
    zoom: 100,            // 新界面整体大小 %（电脑）
    zoomM: 90,            // 新界面整体大小 %（手机）
    sideW: 272,           // 侧栏宽度 px
    sidePos: 'left',      // 侧栏位置 left | right
    headCompact: false,   // 页头用矮一点的
    radius: 12,           // 圆角 px
    pageW: 'auto',        // 聊天以外各页的宽度：auto 跟着窗口 | narrow | wide | full 铺满
    lh: 1.8,              // 聊天行距
    avatarSize: 36,       // 聊天头像大小 px
    quoteColor: true,     // 对话引号里的文字用强调色
    qr: true,             // 显示快捷回复条
    msgButtons: 'hover',  // 消息按钮：hover 鼠标移上去才显示 | always 一直显示
    anim: true,           // 过渡动画
    diag: true,           // 每页底部显示"复制页面结构"的入口（排查排版问题用）
    fastChat: false,      // 长聊天加速（实验）：屏幕外的消息不参与排版
    sideList: true,       // 侧栏显示"继续聊天"
    nav: ['recent', 'home', 'world', 'model', 'settings'],   // 侧栏里的入口和顺序。除了这五个，还可以放 "组:面板"，如 "settings:rm_extensions_block"
    sideCount: 30,        // 侧栏最多列几条
    sideDedupe: true,     // 侧栏里同一个角色只列最近的一次聊天
    sideText: true,       // 侧栏条目显示最后一句话
    wiMode: 'simple',     // 世界书条目：simple 只显示常用项 / full 全部
    cardClick: 'profile', // 点角色卡片：profile 进这个角色最近的聊天，并在旁边打开资料页 / chat 只进聊天
    view: 'card',         // 角色页视图：card 卡片 | list 列表
    cols: 0,              // 角色卡片每行几个（电脑）：0 自动
    colsM: 2,             // 角色卡片每行几个（手机）
    chatPins: [],         // 最近聊天页里置顶的聊天：[{ group?, avatar?, file_name }]，和酒馆自己欢迎页用的格式一样
    recentGroup: true,    // 最近聊天页按角色折叠：每个角色只显示最新的一段，其余收起
    // 每个面板里放进"常用"的选项（值是控件所在块或控件的 id），用户可以自己增减
    pins: {
        'left-nav-panel': ['openai_api-presets', 'temp_openai', 'openai_max_tokens', 'openai_max_context', 'stream_toggle'],
    },
    sub: {},              // 每个面板停在哪个分页
    extCur: '',           // 扩展页上次看的是哪个扩展
    allOpen: {},          // 每个面板"全部选项"是否展开
};

// 配色：只管颜色。[id, 名称, 侧栏色, 纸面色, 主色]（后三个只用来画色卡，真正的颜色在 style.css 里）。以后的"主题样式""布局"是另外的东西，不放这里。
const THEMES = [['mist', '雾蓝', '#eef1f5', '#ffffff', '#4b6ea9'], ['paper', '暖白', '#f2efe8', '#fffdf9', '#ae5f38'], ['ink', '墨白', '#f3f3f2', '#ffffff', '#1c1c1f'], ['sage', '青瓷', '#edf1eb', '#fcfdfb', '#4f7f66'], ['rose', '胭脂', '#f6eeee', '#fffbfb', '#b5536a'],
    ['graphite', '石墨', '#101113', '#17181b', '#e2946a'], ['midnight', '夜蓝', '#0d1118', '#131824', '#7aa2f7'], ['plum', '暮紫', '#131016', '#1a161e', '#c79ae6']];
// 可以自己改的颜色：[设置键, 名称, 说明]
const COLORS = [['acc', '主色', '按钮、选中项、链接'], ['bg', '页面背景', ''], ['side', '侧栏背景', ''], ['card', '卡片和输入框', ''], ['fg', '文字', ''], ['mut', '次要文字', '时间、说明'], ['quote', '对话文字', '引号里的话'], ['user', '自己的消息底色', '']];

// 设置工作区：把酒馆的九个面板归成三组。['look'] 是扩展自己的外观页。
const GROUPS = {
    world: { title: '世界书', icon: 'fa-book-atlas', panes: [['WorldInfo', '世界书']] },
    model: { title: '预设与接口', icon: 'fa-sliders', panes: [['left-nav-panel', '预设'], ['rm_api_block', '接口连接'], ['AdvancedFormatting', '格式']] },
    settings: { title: '设置', icon: 'fa-gear', panes: [['look', '外观'], ['layout', '布局'], ['chatlook', '聊天显示'], ['startup', '启动与其他'], ['user-settings-block', '酒馆主题与选项'], ['PersonaManagement', '用户身份'], ['Backgrounds', '背景'], ['rm_extensions_block', '扩展']] },
};

// 可以自己放进侧栏的页面，以及它们在侧栏里用的图标
const PANE_ICON = { 'left-nav-panel': 'fa-sliders', rm_api_block: 'rk-plug', AdvancedFormatting: 'rk-type', 'user-settings-block': 'rk-palette', PersonaManagement: 'fa-user', Backgrounds: 'rk-image', rm_extensions_block: 'rk-layers' };
const NAV_BASE = [['recent', '最近聊天', 'fa-clock-rotate-left'], ['home', '角色', 'fa-address-book'], ['world', '世界书', 'fa-book-atlas'], ['model', '预设与接口', 'fa-sliders'], ['settings', '设置', 'fa-gear']];
const NAV_ITEMS = [...NAV_BASE.map(([key, label, icon]) => ({ key, group: key, label, icon })),
    ...['model', 'settings'].flatMap(g => GROUPS[g].panes.map(([id, label]) => ({ key: `${g}:${id}`, group: g, pane: id, label, icon: PANE_ICON[id] || 'fa-gear' })))];
// "设置"拿掉就回不来了，所以它总在
const navList = () => { const keys = (S.nav || []).filter(k => NAV_ITEMS.some(x => x.key === k)); if (!keys.includes('settings')) keys.push('settings'); return keys.map(k => NAV_ITEMS.find(x => x.key === k)); };

const ctx = () => globalThis.SillyTavern.getContext();
let S;                       // 当前设置
let root;                    // #rk-shell
let page = 'recent';         // recent | home | chat | world | model | settings
let recents = null;          // 最近的聊天记录；null 表示还没读到
let tab = {};                // 每组当前的分页
let filter = { q: '', tag: null };
const OWN = ['look', 'layout', 'chatlook', 'startup'];   // 扩展自己的设置页
const PINNABLE = ['left-nav-panel', 'user-settings-block', 'AdvancedFormatting'];   // 选项一大堆、值得挑"常用"的面板；其余面板原样显示
const startPage = () => (S.start === 'home' ? 'home' : 'recent');
const BATCH = 60;            // 角色列表一次画多少个，滚到底再画下一批
let autoOpened = false;      // “回到上次聊天”只在启动时做一次
const moved = [];            // [节点, 占位注释]，用于还原
const listeners = [];

// ---------- 小工具 ----------
function h(spec, props, ...kids) {
    const [tagCls, id] = spec.split('#');
    const [tag, ...cls] = tagCls.split('.');
    const n = document.createElement(tag || 'div');
    if (cls.length) n.className = cls.join(' ');
    if (id) n.id = id;
    if (props && (typeof props !== 'object' || props instanceof Node || Array.isArray(props))) { kids.unshift(props); props = null; }
    for (const [k, v] of Object.entries(props || {})) {
        if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
        else if (k === 'data') Object.assign(n.dataset, v);
        else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : v);
    }
    n.append(...kids.flat().filter(k => k != null && k !== false));
    return n;
}
// 外壳自己的图标：细线条，和酒馆自带的粗实心图标区分开。没有画的就退回酒馆的图标字体。
const ICONS = {
    'fa-pen': 'M4 20l1-4.5L16.5 4a2 2 0 0 1 3 3L8 18.5zM14.5 6l3.5 3.5',
    'fa-wine-glass': 'M8 3h8l-.5 5a3.5 3.5 0 0 1-7 0zM12 12v7M8.5 20h7', 'fa-angles-left': 'M12 6l-6 6 6 6M18 6l-6 6 6 6',
    'fa-clock-rotate-left': 'M12 7.5V12l3 2M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4 5v3.5h3.5',
    'fa-address-book': 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.8c2 .7 3.3 2.5 3.7 5.2',
    'fa-book-atlas': 'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12M9 8h6', 'fa-sliders': 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4',
    'fa-gear': 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8',
    'fa-chevron-down': 'M6 9l6 6 6-6', 'rk-return': 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', 'fa-ellipsis': 'M6 12h.01M12 12h.01M18 12h.01', 'fa-trash': 'M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12M10 11v5M14 11v5', 'fa-chevron-up': 'M6 15l6-6 6 6', 'rk-layers': 'M12 3l8 4.5-8 4.5-8-4.5zM4 12l8 4.5 8-4.5M4 16.5L12 21l8-4.5', 'rk-plug': 'M9 3v5M15 3v5M7 8h10v4a5 5 0 0 1-10 0zM12 17v4', 'rk-image': 'M4 5h16v14H4zM4 16l4.5-4.5 4 4 3-3L20 17M15 9.5h.01',
    'rk-type': 'M5 7V5h14v2M12 5v14M9 19h6', 'rk-palette': 'M12 3a9 9 0 1 0 0 18c1.6 0 2-1 2-2 0-1.2-.6-2 1-2h2a4 4 0 0 0 4-4c0-5.5-4-10-9-10zM7.5 12h.01M9.5 8h.01M14.5 8h.01', 'fa-expand': 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', 'fa-compress': 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5', 'fa-right-from-bracket': 'M10 4H5v16h5M15 8l4 4-4 4M19 12H9',
    'fa-bars': 'M4 7h16M4 12h16M4 17h16', 'fa-plus': 'M12 5v14M5 12h14', 'fa-xmark': 'M6 6l12 12M18 6L6 18', 'fa-arrow-right': 'M5 12h14M13 6l6 6-6 6',
    'fa-id-card': 'M3 6h18v12H3zM8.5 12.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM5.5 16c.5-1.5 1.6-2.2 3-2.2s2.5.7 3 2.2M14 10h4M14 13.5h3',
    'fa-file-import': 'M14 3H6v18h12V7zM14 3v4h4M12 11v6M9.5 14.5L12 17l2.5-2.5', 'fa-table-cells-large': 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
    'fa-list': 'M8 7h12M8 12h12M8 17h12M4 7h.01M4 12h.01M4 17h.01', 'fa-list-check': 'M11 7h9M11 12h9M11 17h9M3.5 7l1.5 1.5L7.5 6M3.5 12l1.5 1.5L7.5 11M3.5 17l1.5 1.5L7.5 16', 'fa-check': 'M5 12.5l4.5 4.5L19 7.5', 'fa-keyboard': 'M3 7h18v10H3zM7 11h.01M11 11h.01M15 11h.01M8 14h8',
    'fa-user': 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20c.8-3.6 3.8-6 7.5-6s6.7 2.4 7.5 6', 'fa-users': 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.8c2 .7 3.3 2.5 3.7 5.2',
    'fa-face-smile': 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9 10h.01M15 10h.01M8.5 14.5c1 1.2 2.2 1.8 3.5 1.8s2.5-.6 3.5-1.8',
    'fa-wand-magic-sparkles': 'M5 19L16 8M14 6l4 4M18 3v3M20 5h-3M6 5v2M7 6H5', 'fa-thumbtack': 'M9 4h6l-1 6 3 3H7l3-3zM12 13v7',
};
function icon(name) {
    if (!ICONS[name]) return h(`i.fa-solid.${name}`);
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'rk-i'); svg.setAttribute('viewBox', '0 0 24 24');
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', ICONS[name]);
    svg.append(path);
    return svg;
}
const click = sel => { const all = document.querySelectorAll(sel); all[all.length - 1]?.click(); };
const save = () => { ctx().extensionSettings[KEY] = S; ctx().saveSettingsDebounced(); };

// 酒馆把"关着的抽屉"当成可以回收的：TauriTavern 会把关着的面板的内容整块摘掉省内存，
// 背景缩略图、扩展设置等也只在面板"开着"时才加载。所以面板搬进工作区显示时，要把它标成开着
// （pinnedOpen 让酒馆"点别处就自动关掉抽屉"的逻辑跳过它），离开时再按原样关上。
const opened = new Map();    // 面板 → 搬来之前的开合状态
function setPanelOpen(panel, on) {
    const c = panel.classList;
    if (on) {
        if (!opened.has(panel)) opened.set(panel, { open: c.contains('openDrawer'), pinned: c.contains('pinnedOpen') });
        c.add('openDrawer', 'pinnedOpen'); c.remove('closedDrawer');
    } else if (opened.has(panel)) {
        const was = opened.get(panel);
        opened.delete(panel);
        c.toggle('openDrawer', was.open); c.toggle('closedDrawer', !was.open); c.toggle('pinnedOpen', was.pinned);
    }
}
// 现在该开着的：工作区里正在看的那个面板，以及打开着的角色资料面板
function syncPanels() {
    const want = new Set();
    if (root && GROUPS[page] && !OWN.includes(tab[page])) want.add(tab[page]);
    if (root?.classList.contains('rk-char-open')) want.add('right-nav-panel');
    for (const panel of [...opened.keys()]) if (!want.has(panel.id)) setPanelOpen(panel, false);
    for (const id of want) { const panel = document.getElementById(id); if (panel) setPanelOpen(panel, true); }
    for (const [id, p] of Object.entries(panes)) p.watch?.(want.has(id));
    document.documentElement.classList.toggle('rk-dock', want.has('right-nav-panel'));   // 宽屏上资料页和聊天并排
}

function relocate(node, target) {
    if (!moved.some(m => m[0] === node)) {
        const mark = document.createComment('rk');
        node.before(mark);
        moved.push([node, mark]);
    }
    target.append(node);
}
function restore(node) {
    const i = moved.findIndex(m => m[0] === node);
    if (i < 0) return;
    moved[i][1].replaceWith(node);
    moved.splice(i, 1);
}

// ---------- 外观设置落到页面上 ----------
const hexOf = v => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = '#000'; c.fillStyle = v.trim(); return c.fillStyle.startsWith('#') ? c.fillStyle : '#000000'; };
const isDark = hex => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) < 150; };
function applyLook() {
    const el = document.documentElement;
    el.classList.add('rk');
    el.dataset.rkTheme = S.theme;
    el.dataset.rkMsg = S.msg;
    el.dataset.rkAvatar = S.avatar;
    el.dataset.rkPageW = S.pageW;
    syncBg();
    el.dataset.rkPage = page;
    const flags = { 'rk-compact': S.compact, 'rk-no-time': !S.showTime, 'rk-show-id': S.showId, 'rk-bg': S.background, 'rk-side-off': !S.side, 'rk-side-right': S.sidePos === 'right',
        'rk-head-compact': S.headCompact, 'rk-no-qr': !S.qr, 'rk-plain-quote': !S.quoteColor, 'rk-own-reasoning': S.reasoning === 'new' || (S.reasoning === 'auto' && !themeStyles('mes_reasoning')), 'rk-no-anim': !S.anim, 'rk-fast-chat': S.fastChat, 'rk-buttons-always': S.msgButtons === 'always' };
    for (const [cls, on] of Object.entries(flags)) el.classList.toggle(cls, !!on);
    const vars = { '--rk-font-d': S.font + 'px', '--rk-font-m': S.fontM + 'px', '--rk-col': S.col + 'px', '--rk-zoom-d': S.zoom / 100, '--rk-zoom-m': S.zoomM / 100, '--rk-sw-on': S.sideW + 'px', '--rk-r': S.radius + 'px', '--rk-lh': S.lh, '--rk-avs': S.avatarSize + 'px' };
    for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v);
    el.classList.toggle('rk-skin-theme', S.msgSkin === 'theme');
    if (!S.headAuto) el.classList.remove('rk-head-away');
    const chatEl = document.getElementById('chat');
    if (chatEl) {
        const pu = ctx().powerUserSettings || {}, on = S.msgSkin === 'theme';
        const own = { '--SmartThemeBodyColor': pu.main_text_color, '--SmartThemeEmColor': pu.italics_text_color, '--SmartThemeUnderlineColor': pu.underline_text_color, '--SmartThemeQuoteColor': pu.quote_text_color,
            '--SmartThemeBlurTintColor': pu.blur_tint_color, '--SmartThemeChatTintColor': pu.chat_tint_color, '--SmartThemeUserMesBlurTintColor': pu.user_mes_blur_tint_color, '--SmartThemeBotMesBlurTintColor': pu.bot_mes_blur_tint_color,
            '--SmartThemeShadowColor': pu.shadow_color, '--SmartThemeBorderColor': pu.border_color, '--SmartThemeBlurStrength': pu.blur_strength == null ? null : `${pu.blur_strength}px`, '--shadowWidth': pu.shadow_width == null ? null : String(pu.shadow_width),
            '--mainFontSize': pu.font_scale ? `calc(${pu.font_scale} * 16px)` : null };
        for (const [k, v] of Object.entries(own)) { if (on && v != null && v !== '') chatEl.style.setProperty(k, v); else chatEl.style.removeProperty(k); }
    }
    // 自己改过的颜色盖在所选风格上面
    for (const [key] of COLORS) { if (S.colors[key]) el.style.setProperty(`--rk-${key}`, S.colors[key]); else el.style.removeProperty(`--rk-${key}`); }
    if (S.colors.acc) el.style.setProperty('--rk-acc-fg', isDark(S.colors.acc) ? '#ffffff' : '#1a1a1a'); else el.style.removeProperty('--rk-acc-fg');
}

// 酒馆有没有真的放背景图（没选图时它放的是一张透明图）
function syncBg() {
    const has = ['bg1', 'bg_custom'].some(id => { const n = document.getElementById(id); const v = n ? getComputedStyle(n).backgroundImage : 'none'; return v !== 'none' && !/transparent\.png/.test(v); });
    document.documentElement.classList.toggle('rk-bg-img', has);
}

// ---------- 数据：角色 ----------
function characters() {
    const c = ctx();
    const tagName = Object.fromEntries((c.tags || []).map(t => [t.id, t.name]));
    const list = (c.characters || []).map((ch, i) => ({
        kind: 'char', id: i, key: ch.avatar, name: ch.name, avatar: c.getThumbnailUrl('avatar', ch.avatar),
        desc: ch.data?.creator_notes || ch.creatorcomment || ch.description || '',
        last: Number(ch.date_last_chat) || 0, fav: ch.fav === true || ch.fav === 'true',
        size: Number(ch.chat_size) || 0, data: Number(ch.data_size) || 0, made: ch.create_date, added: Number(ch.date_added) || 0,
        tags: ((c.tagMap || {})[ch.avatar] || []).map(id => tagName[id]).filter(Boolean),
    }));
    for (const g of c.groups || []) {
        list.push({ kind: 'group', id: g.id, name: g.name, avatar: null, desc: `群聊 · ${g.members?.length || 0} 人`, last: Number(g.date_last_chat) || 0, fav: !!g.fav, tags: [],
            size: Number(g.chat_size) || 0, data: 0, made: g.create_date, added: Number(g.date_added) || 0 });
    }
    return list;
}
// 角色页的排序，和原版酒馆角色列表的那一组对应。
// "聊天最多/最少"按的是酒馆给每个角色算好的聊天记录总大小（原版的 Most chats 也是按它排的），不是聊天文件的个数——个数要逐个角色去问，几千个角色时太慢。
const SORTS = [['recent', '最近聊天'], ['chats', '聊天最多'], ['chatsAsc', '聊天最少'], ['new', '最新添加'], ['old', '最早添加'],
    ['name', '名称 A→Z'], ['nameDesc', '名称 Z→A'], ['data', '设定最长'], ['dataAsc', '设定最短'], ['random', '随机']];
const madeCache = new Map();
// 添加时间：酒馆里有的是毫秒数，有的是它自己那种带 @ 的日期字符串
function madeAt(c) {
    const v = c.made;
    if (typeof v === 'number') return v;
    if (!v) return c.added;
    if (!madeCache.has(v)) {
        const m = ctx().timestampToMoment?.(v)?.valueOf?.();
        const p = String(v).match(/^(\d{4})-(\d{1,2})-(\d{1,2})\s*@\s*(\d{1,2})h\s*(\d{1,2})m\s*(\d{1,2})s/);
        madeCache.set(v, Number.isFinite(m) && m > 0 ? m : p ? new Date(+p[1], p[2] - 1, +p[3], +p[4], +p[5], +p[6]).getTime() : (Date.parse(v) || 0));
    }
    return madeCache.get(v) || c.added;
}
let randKeys = new Map();   // "随机"的顺序在重新选它之前保持不变，不然每搜一个字都会重洗一遍
function sorter(mode) {
    const byName = (a, b) => a.name.localeCompare(b.name, 'zh');
    const num = (get, dir) => (a, b) => dir * (get(a) - get(b)) || byName(a, b);
    const rand = c => { const k = `${c.kind}:${c.id}`; if (!randKeys.has(k)) randKeys.set(k, Math.random()); return randKeys.get(k); };
    return ({
        chats: num(c => c.size, -1), chatsAsc: num(c => c.size, 1), new: num(madeAt, -1), old: num(madeAt, 1),
        name: byName, nameDesc: (a, b) => byName(b, a), data: num(c => c.data, -1), dataAsc: num(c => c.data, 1), random: (a, b) => rand(a) - rand(b),
    })[mode] || ((a, b) => (b.fav - a.fav) || (b.last - a.last));
}
const fmtSize = n => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : n >= 1024 ? `${Math.round(n / 1024)} KB` : n ? `${n} B` : '没有聊天');
let recentTimer;
const loadRecentsSoon = () => { clearTimeout(recentTimer); recentTimer = setTimeout(loadRecents, 1500); };
// 最近的聊天记录：和酒馆欢迎页用的是同一个接口，每条是"某个角色的某一次聊天"
async function loadRecents() {
    const c = ctx();
    try {
        const res = await fetch('/api/chats/recent', { method: 'POST', headers: c.getRequestHeaders(), body: JSON.stringify({ max: 100, pinned: S.chatPins || [] }), cache: 'no-cache' });
        const data = res.ok ? await res.json() : [];
        const when = ts => { const m = c.timestampToMoment?.(ts); const v = m?.valueOf?.(); return Number.isFinite(v) ? v : (Date.parse(ts) || 0); };
        recents = (Array.isArray(data) ? data : []).map(r => {
            const id = r.group ? null : (c.characters || []).findIndex(x => x.avatar === r.avatar);
            const group = r.group ? (c.groups || []).find(g => g.id === r.group) : null;
            if (!group && (id === null || id < 0)) return null;
            return {
                kind: group ? 'group' : 'char', id: group ? group.id : id, name: group ? group.name : c.characters[id].name, raw: { group: r.group, avatar: r.avatar, file_name: r.file_name },
                avatar: group ? null : c.getThumbnailUrl('avatar', r.avatar), chat: String(r.file_name || '').replace(/\.jsonl$/, ''),
                text: String(r.mes || '').replace(/<[^>]+>/g, ' ').replace(/[*_`#>]+/g, '').replace(/\s+/g, ' ').trim(), count: Number(r.chat_items) || 0, last: when(r.last_mes),
            };
        }).filter(Boolean).sort((a, b) => b.last - a.last);
    } catch (err) {
        console.warn('[酒馆新界面] 读取最近聊天失败', err);
        recents = [];
    }
    if (root && S.start === 'last' && !autoOpened && !current() && recents[0]) { autoOpened = true; openChat(recents[0]); return; }
    autoOpened = true;
    if (root) { renderSide(); if (page === 'recent') renderRecent(); }
}
// 聊天文件名大多是酒馆自动起的"角色名 - 2026-09-02@08h56m46s548ms"，再加 imported、Branch #2 之类的后缀。
// 直接摆出来又长又像乱码，这里拆成：什么时候开始的 + 几个小标签；用户自己起的名字原样保留。
function chatLabel(r) {
    let t = String(r.chat || '');
    if (r.name && t.startsWith(`${r.name} - `)) t = t.slice(r.name.length + 3);
    const tags = [];
    t = t.replace(/\s*-?\s*Branch\s*#?(\d+)/gi, (_, n) => { tags.push(`分支 ${n}`); return ''; }).replace(/\s*\bimported\b/gi, () => { if (!tags.includes('导入')) tags.push('导入'); return ''; });
    let started = '';
    t = t.replace(/(\d{4})-(\d{1,2})-(\d{1,2})\s*@\s*(\d{1,2})h\s*(\d{1,2})m(?:\s*\d+s)?(?:\s*\d+ms)?/, (_, y, mo, d, hh, mm) => {
        started = `${Number(y) === new Date().getFullYear() ? '' : `${y}年`}${Number(mo)}月${Number(d)}日 ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`; return ''; });
    t = t.replace(/^[\s\-–—·]+|[\s\-–—·]+$/g, '');
    return { title: t, started, tags, text: [t, started && `${started} 开始`].filter(Boolean).join(' · ') || '未命名' };
}
// 预览取的是最后一条消息的尾巴，常常整段都是状态栏、变量、JSON。能挑出一句像话的就用那一句，挑不出来就不显示（由调用的地方换成别的信息）。
function cleanPreview(raw) {
    const text = String(raw || '').replace(/^[.…\s]+|[.…\s]+$/g, '');
    if (!text) return '';
    const noisy = t => (t.match(/[|{}\[\]"=<>_\\/]/g) || []).length;
    if (noisy(text) === 0) return text;
    // 按状态栏常用的分隔符切开，剥掉"[标签](谁):"这类前缀和没闭合的括号，留最长的一段像话的句子
    const parts = text.split(/[|｜]|\s{2,}|\]\s*\[|(?<=[。！？!?」”])\s*(?=\[)/).map(t => t
        .replace(/^.*[\])]\s*[:：]\s*/, '')                          // "状态: xx [标签](某人):" 整段前缀
        .replace(/^(?:[^\[\]()]*[\])]\s*)+[:：]?\s*/, '')          // 开头残留的 "…密](某人):"
        .replace(/^\s*(?:\[[^\]]*\]\s*)?(?:\([^)]*\)\s*)?[:：]?\s*/, '')   // 完整的 "[标签](某人):"
        .replace(/\s*\[[^\]]*\]?\s*$/, '')                          // 结尾的 "[心情: 平静]" 或没闭合的 "[短期"
        .replace(/[\])\s]+$/, '').trim())
        .filter(t => (t.match(/[一-龥]/g) || []).length >= 6 && noisy(t) === 0 && !/^[^，。！？,.!?\s]{0,8}[:：]/.test(t));
    return parts.sort((a, b) => b.length - a.length)[0] || '';
}
// 打开某一次聊天（不是角色当前的聊天）
function openChat(r) {
    const c = ctx();
    if (isCurrent(r) && String(c.getCurrentChatId?.() ?? '') === String(r.chat)) { go('chat'); return; }   // 已经开着的就是这一段
    if (r.kind === 'group') c.openGroupChat(r.id, r.chat); else c.selectCharacterById(r.id, { chatFile: r.chat });
    if (window.matchMedia('(max-width: 900px)').matches) root.classList.remove('rk-side-open');
}

function current() {
    const c = ctx();
    if (c.groupId) return { kind: 'group', id: c.groupId };
    if (c.characterId !== undefined && c.characterId !== null && c.characterId !== '') return { kind: 'char', id: Number(c.characterId) };
    return null;
}
// 这个角色 / 群聊是不是酒馆当前已经选中的那个
const isCurrent = item => { const cur = current(); return !!cur && cur.kind === item.kind && String(cur.id) === String(item.id); };
function open(item) {
    const c = ctx();
    // 酒馆对"已经选中的角色"不会再切一次（也就不会发出"聊天已切换"），所以这种情况直接回到聊天页
    if (isCurrent(item)) { go('chat'); return; }
    if (item.kind === 'group') c.openGroupChat(item.id); else c.selectCharacterById(item.id);
    if (window.matchMedia('(max-width: 900px)').matches) root.classList.remove('rk-side-open');
}
const avatarEl = (item, cls = 'rk-av') => item.avatar ? h(`img.${cls}`, { src: item.avatar, alt: '', loading: 'lazy', decoding: 'async' }) : h(`div.${cls}.rk-av-none`, icon(item.kind === 'group' ? 'fa-users' : 'fa-user'));
function ago(ts) {
    if (!ts) return '';
    const d = (Date.now() - ts) / 60000;
    if (d < 1) return '刚刚';
    if (d < 60) return `${Math.floor(d)} 分钟前`;
    if (d < 1440) return `${Math.floor(d / 60)} 小时前`;
    if (d < 43200) return `${Math.floor(d / 1440)} 天前`;
    const t = new Date(ts);
    return t.getFullYear() === new Date().getFullYear() ? `${t.getMonth() + 1}月${t.getDate()}日` : `${t.getFullYear()}/${t.getMonth() + 1}/${t.getDate()}`;
}

// ---------- 侧栏 ----------
function renderSide() {
    const side = root.querySelector('#rk-side');
    const cur = current();
    const curChat = ctx().getCurrentChatId?.();
    // 同一个角色聊过很多次时，侧栏只留最近的一次，并标出一共几段；完整列表在"最近聊天"页
    let list = recents || [];
    if (S.sideDedupe) {
        const seen = new Map();
        for (const r of list) { const k = r.kind + r.id; if (seen.has(k)) seen.get(k).more++; else seen.set(k, { ...r, more: 0 }); }
        list = [...seen.values()];
    }
    // 侧栏入口按用户排的顺序画。直达某一页的入口亮着时，它所属的"设置"/"预设与接口"不再同时亮
    const items = navList();
    const isOn = x => (x.pane ? page === x.group && tab[x.group] === x.pane : page === x.key && !items.some(y => y.pane && y.group === page && tab[page] === y.pane));
    const navOf = x => h('button.rk-nav', { class: `rk-nav${isOn(x) ? ' on' : ''}`, onclick: () => { if (x.pane) tab[x.group] = x.pane; go(x.group); if (x.pane) enter(); } }, icon(x.icon), h('span', x.label));
    side.replaceChildren(
        h('div.rk-brand', h('div.rk-logo', icon('fa-wine-glass')), h('b', '酒馆'), h('button.rk-ib.rk-side-edit', { title: '选择侧栏里放哪些页面', onclick: () => { tab.settings = 'layout'; go('settings'); enter(); } }, icon('fa-pen')), h('button.rk-ib', { title: '收起侧栏', onclick: () => toggleSide() }, icon('fa-angles-left'))),
        h('nav', items.map(navOf)),
        S.sideList ? h('div.rk-sec', '继续聊天') : h('div.rk-grow'),
        S.sideList && h('div.rk-recent', list.length ? list.slice(0, S.sideCount).map(r => h('button.rk-chat', { class: `rk-chat${cur && cur.kind === r.kind && cur.id === r.id && (S.sideDedupe || curChat === r.chat) ? ' on' : ''}`, title: r.chat, onclick: () => openChat(r) },
            avatarEl(r), h('span.rk-grow', h('span.rk-chat-top', h('b', r.name), r.more ? h('i.rk-badge', `${r.more + 1} 段`) : null, h('span.rk-grow'), h('small', ago(r.last))),
                S.sideText ? h(cleanPreview(r.text) ? 'span.rk-chat-text' : 'span.rk-chat-text.rk-rowmeta', cleanPreview(r.text) || `${r.count} 条消息`) : null))) : h('div.rk-empty', recents ? '还没有聊天记录' : '正在读取…')),
        h('div.rk-me', h('span.rk-grow', icon('fa-face-smile'), ' ', ctx().name1 || '用户'),
            h('button.rk-ib', { title: '只看正文', onclick: fullscreen }, icon('fa-expand')),
            h('button.rk-ib', { title: '切回原版界面', onclick: () => setEnabled(false) }, icon('fa-right-from-bracket'))),
    );
}
// 往下读时收起顶栏。聊天区的上边跟着顶栏走，所以收放的同一刻把滚动位置补回去，屏幕上的字不会跳
let lastChatTop = 0, headLock = 0;
function setHeadAway(on) {
    const el = document.documentElement, chat = document.getElementById('chat');
    if (!chat || el.classList.contains('rk-head-away') === on) return;
    const before = chat.getBoundingClientRect().top;
    el.classList.toggle('rk-head-away', on);
    chat.scrollTop += chat.getBoundingClientRect().top - before;
    lastChatTop = chat.scrollTop; headLock = performance.now() + 260;
}
function onChatScroll(e) {
    if (!root || !S.headAuto || page !== 'chat') return;
    const t = e.currentTarget.scrollTop;
    if (performance.now() < headLock) { lastChatTop = t; return; }
    const d = t - lastChatTop;
    if (Math.abs(d) < 28) return;
    lastChatTop = t;
    setHeadAway(d > 0 && t > 60);
}
function toggleSide() {
    if (window.matchMedia('(max-width: 900px)').matches) { root.classList.toggle('rk-side-open'); return; }
    S.side = !S.side; save(); applyLook();
}
// 只看正文：侧栏、页头、输入栏全部收起，只留聊天内容；右下角留一个小把手，可以临时叫出输入栏或退出
function fullscreen() {
    const el = document.documentElement;
    const on = el.classList.toggle('rk-immersive');
    el.classList.remove('rk-immersive-input');
    if (on && page !== 'chat' && current()) go('chat');
}

// ---------- 页头 ----------
function renderHead() {
    const head = root.querySelector('#rk-head');
    const menu = h('button.rk-ib.rk-menu', { title: '侧栏', onclick: toggleSide }, icon('fa-bars'));
    if (page === 'chat') {
        const c = ctx();
        const cur = current();
        const item = characters().find(x => cur && x.kind === cur.kind && x.id === cur.id) || { name: c.name2 || '', kind: 'char' };
        const act = (title, ic, fn) => h('button.rk-ib', { title, onclick: fn }, icon(ic));
        head.replaceChildren(menu, avatarEl(item, 'rk-av'), h('div.rk-grow', h('b', item.name), h('small', `${(c.chat || []).length} 条消息`)),
            act('聊天记录', 'fa-clock-rotate-left', () => click('#option_select_chat')),
            act('开新聊天', 'fa-plus', () => click('#option_start_new_chat')),
            act('角色资料', 'fa-id-card', () => toggleChar(true)),
            act('只看正文', 'fa-expand', fullscreen),
            act('关闭聊天', 'fa-xmark', () => click('#option_close_chat')));
        return;
    }
    // 有聊天开着时，别的页面右上角都有一个"回到聊天"：头像 + 字（手机上是头像 + 箭头），点一下直接回去，不用再从聊天记录里找
    const cur = current();
    const curItem = cur && (characters().find(x => x.kind === cur.kind && x.id === cur.id) || { name: ctx().name2 || '', kind: cur.kind, id: cur.id });
    const back = curItem ? h('button.rk-back', { type: 'button', title: `回到和「${curItem.name}」的聊天`, onclick: () => go('chat') }, avatarEl(curItem, 'rk-av'), h('span', '回到聊天'), icon('rk-return')) : null;
    if (page === 'home' || page === 'recent') {
        head.replaceChildren(menu, h('div.rk-grow', h('b', page === 'home' ? '角色' : '最近聊天')), back || '',
            h('button.rk-ib', { title: '导入角色', onclick: () => click('#character_import_button') }, icon('fa-file-import')),
            h('button.rk-btn.rk-new', { title: '新建角色', onclick: () => { toggleChar(false); click('#rm_button_create'); } }, icon('fa-plus'), h('span', '新建角色')));
        return;
    }
    const g = GROUPS[page];
    head.replaceChildren(menu, h('div', h('b', g.title)),
        h('div.rk-tabs.rk-grow', g.panes.length > 1 ? g.panes.map(([id, label]) => h('button', { class: tab[page] === id ? 'on' : '', onclick: () => { tab[page] = id; render(); enter(); } }, label)) : null),
        back || h('button.rk-ib', { title: '只看正文', onclick: fullscreen }, icon('fa-expand')));
    revealOn(head.querySelector('.rk-tabs'));
}
// 一排标签放不下、要横着滑时，把正选中的那个滑到中间，不然看不出自己在哪一页
function revealOn(bar) {
    const on = bar?.querySelector(':scope > .on');
    if (on && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = on.offsetLeft - bar.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2;
}

// ---------- 首页：角色 ----------
let bulk = null;   // 多选时是一个 Set，装着选中角色的头像文件名（酒馆里角色的唯一标识）；平时是 null
async function deleteChars(items) {
    if (!items.length) return;
    const c = ctx();
    try {
        const box = h('input', { type: 'checkbox' });
        const names = items.slice(0, 8).map(x => `「${x.name}」`).join('') + (items.length > 8 ? ` 等 ${items.length} 个` : '');
        const body = h('div', h('h3', `删除这 ${items.length} 个角色？`), h('p', names), h('label.checkbox_label', { style: 'justify-content:center' }, box, h('span', '同时删除它们的聊天记录')),
            h('p', h('small', '删掉就找不回来了。正开着的聊天会先被关掉。')));
        const ok = await c.callGenericPopup(body, c.POPUP_TYPE.CONFIRM, '', { okButton: '删除', cancelButton: '取消' });
        if (!ok) return;
        const mods = await loadTavernMods();
        if (typeof mods.deleteChars !== 'function') throw new Error('这个版本的酒馆没有提供删除角色的函数');
        const keys = items.map(x => x.key);
        toast('info', `正在删除 ${keys.length} 个角色…`);
        await mods.deleteChars(keys, { deleteChats: box.checked });
        const left = keys.filter(k => (ctx().characters || []).some(x => x.avatar === k)).length;
        bulk = null;
        left ? toast('warning', `删掉了 ${keys.length - left} 个，还有 ${left} 个没删掉`) : toast('success', `已删除 ${keys.length} 个角色`);
    } catch (err) { console.error('[酒馆新界面] 批量删除失败', err); toast('error', `删除失败：${err.message || err}`); }
    render(); loadRecentsSoon();
}
function renderHome() {
    const home = root.querySelector('#rk-home');
    const all = characters();
    const tags = [...new Set(all.flatMap(c => c.tags))].slice(0, 24);
    const q = filter.q.trim().toLowerCase();
    let list = all.filter(c => (!q || c.name.toLowerCase().includes(q) || c.desc.toLowerCase().includes(q)) && (!filter.tag || (filter.tag === '★' ? c.fav : c.tags.includes(filter.tag))));
    list.sort(sorter(S.sort));
    // 卡片右下角平时写"多久前聊过"；按聊天多少或添加时间排的时候，改成写排序依据的那个数，不然看不出为什么是这个顺序
    const footNote = c => (/^chats/.test(S.sort) ? fmtSize(c.size) : S.sort === 'new' || S.sort === 'old' ? (madeAt(c) ? new Date(madeAt(c)).toLocaleDateString('zh-CN') : '') : ago(c.last));
    const chip = (label, value) => h('button', { class: filter.tag === value ? 'on' : '', onclick: () => { filter.tag = value; renderHome(); } }, label);
    let timer;
    const search = h('input.rk-input', { type: 'search', placeholder: `搜索 ${all.length} 个角色`, value: filter.q, oninput: e => { filter.q = e.target.value; clearTimeout(timer); timer = setTimeout(renderGrid, 120); } });
    const grid = h('div.rk-grid', { class: `rk-grid rk-view-${S.view}` });
    // 每行几个：电脑和手机各记一个（手机屏幕窄，合适的数不一样）。只在「设置 → 启动与其他」里改，角色页上不放这个下拉
    grid.style.setProperty('--rk-gt', S.cols ? `repeat(${S.cols}, minmax(0, 1fr))` : 'repeat(auto-fill, minmax(260px, 1fr))');
    grid.style.setProperty('--rk-gt-m', `repeat(${S.colsM || 1}, minmax(0, 1fr))`);
    // 一格窄到放不下"左图右字"时，卡片改成上图下字；再窄就只留图和名字
    gridRO?.disconnect();
    gridRO = new ResizeObserver(() => {
        const w = S.view === 'card' ? parseFloat(getComputedStyle(grid).gridTemplateColumns) : NaN;
        grid.classList.toggle('rk-tile', w < 215); grid.classList.toggle('rk-tile-s', w < 132);
    });
    gridRO.observe(grid);
    const viewBtn = (v, ic, title) => h('button', { type: 'button', title, class: S.view === v ? 'on' : '', onclick: () => { S.view = v; save(); renderHome(); } }, icon(ic));
    // 点卡片：默认进聊天并在旁边打开这个角色的资料页（和原版酒馆点角色一样）；设置里可以改成只进聊天，那时卡片上有个铅笔进资料页
    const pick = c => (S.cardClick === 'chat' ? open(c) : editChar(c));
    // 多选：点卡片变成勾选。只能选角色——群聊的删除走的是另一套，这里不混在一起
    const bulkBar = h('div.rk-bulkbar');
    const drawBulk = () => {
        if (!bulk) return;
        const n = bulk.size;
        const pool = shownNow().filter(c => c.key);
        const allOn = pool.length > 0 && pool.every(c => bulk.has(c.key));
        bulkBar.replaceChildren(h('b', n ? `已选 ${n} 个` : '点卡片来选'),
            h('button.rk-btn.small', { type: 'button', disabled: !pool.length, onclick: () => { for (const c of pool) allOn ? bulk.delete(c.key) : bulk.add(c.key); for (const el of grid.querySelectorAll('.rk-card[data-key]')) el.classList.toggle('rk-sel', bulk.has(el.dataset.key)); drawBulk(); } }, allOn ? '取消全选' : `全选这 ${pool.length} 个`),
            h('span.rk-grow'),
            h('button.rk-btn.small.danger', { type: 'button', disabled: !n, onclick: () => deleteChars(all.filter(c => c.key && bulk.has(c.key))) }, icon('fa-trash'), '删除'),
            h('button.rk-btn.small', { type: 'button', onclick: () => { bulk = null; renderHome(); } }, '完成'));
    };
    const toggleSel = (c, el) => { if (!c.key) { toast('info', '群聊不能在这里批量删除'); return; } bulk.has(c.key) ? bulk.delete(c.key) : bulk.add(c.key); el.classList.toggle('rk-sel', bulk.has(c.key)); drawBulk(); };
    const cardOf = c => bulk ? h('div.rk-card', { role: 'checkbox', tabIndex: 0, 'data-key': c.key || null, class: `rk-card${bulk.has(c.key) ? ' rk-sel' : ''}${c.key ? '' : ' rk-nosel'}`, onclick: e => toggleSel(c, e.currentTarget), onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleSel(c, e.currentTarget); } } },
        h('i.rk-check', icon('fa-check')),
        avatarEl(c, 'rk-cover'), h('div.rk-card-body', h('b', c.fav ? h('i.fa-solid.fa-star.rk-star') : null, c.name), h('p', c.desc || '还没有简介'),
            h('div.rk-card-foot', c.tags.slice(0, 3).map(t => h('span.rk-tag', t)), h('span.rk-grow'), h('small', footNote(c)))))
    : h('div.rk-card', { role: 'button', tabIndex: 0, onclick: () => pick(c), onkeydown: e => { if (e.key === 'Enter' && e.target === e.currentTarget) pick(c); } },
        S.cardClick === 'chat' ? h('button.rk-ib.rk-card-edit', { type: 'button', title: '查看资料', onclick: e => { e.stopPropagation(); editChar(c); } }, icon('fa-pen')) : null,
        avatarEl(c, 'rk-cover'), h('div.rk-card-body', h('b', c.fav ? h('i.fa-solid.fa-star.rk-star') : null, c.name), h('p', c.desc || '还没有简介'),
            h('div.rk-card-foot', c.tags.slice(0, 3).map(t => h('span.rk-tag', t)), h('span.rk-grow'), h('small', footNote(c)))));
    // 角色可能有几千个：一次只画一批，滚到底部的"哨兵"进入视野时再画下一批
    let watcher;
    const shownNow = () => { const qq = filter.q.trim().toLowerCase(); return list.filter(c => !qq || c.name.toLowerCase().includes(qq) || c.desc.toLowerCase().includes(qq)); };
    const renderGrid = () => {
        watcher?.disconnect();
        const shown = shownNow();
        drawBulk();
        grid.replaceChildren();
        if (!shown.length) { grid.append(h('div.rk-empty', all.length ? '没有符合条件的角色' : '还没有角色，点右上角"新建角色"或"导入"')); return; }
        let drawn = 0;
        const sentinel = h('div.rk-sentinel');
        const more = () => {
            sentinel.remove();
            grid.append(...shown.slice(drawn, drawn + BATCH).map(cardOf));
            drawn += BATCH;
            if (drawn < shown.length) grid.append(sentinel);
        };
        watcher = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) more(); }, { root: home, rootMargin: '600px' });
        more();
        watcher.observe(sentinel);
    };
    home.replaceChildren(h('div.rk-wrap',
        h('div.rk-tools', search, h('select.rk-input.rk-sort', { title: '排序', onchange: e => { S.sort = e.target.value; if (S.sort === 'random') randKeys = new Map(); save(); renderHome(); } },
            SORTS.map(([v, t]) => h('option', { value: v, selected: (SORTS.some(x => x[0] === S.sort) ? S.sort : 'recent') === v }, t))),
            h('div.rk-seg', viewBtn('card', 'fa-table-cells-large', '卡片视图'), viewBtn('list', 'fa-list', '列表视图')),
            h('button', { type: 'button', title: '多选（批量删除）', class: `rk-ib rk-bulk-btn${bulk ? ' on' : ''}`, onclick: () => { bulk = bulk ? null : new Set(); renderHome(); } }, icon('fa-list-check'))),
        h('div.rk-chips', chip('全部', null), chip('★ 收藏', '★'), tags.map(t => chip(t, t))),
        bulk ? bulkBar : null,
        grid));
    home.scrollTop = 0;
    renderGrid();
}

// 酒馆自己的"改名""删除聊天"函数没有放进扩展接口里，这里按第三方扩展惯用的相对路径把它的模块引进来（和酒馆正在用的是同一份，不会重复加载）。
let tavernMods;
function loadTavernMods() {
    if (globalThis.__tavernRedoTest?.mods) return Promise.resolve(globalThis.__tavernRedoTest.mods);
    if (!tavernMods) {
        const base = new URL('../../../../../', import.meta.url);
        tavernMods = Promise.all([import(new URL('script.js', base).href), import(new URL('scripts/group-chats.js', base).href)]).then(([a, b]) => {
            if (typeof a.renameGroupOrCharacterChat !== 'function' || typeof a.deleteCharacterChatByName !== 'function') throw new Error('这个版本的酒馆没有提供改名/删除聊天的函数');
            return { rename: a.renameGroupOrCharacterChat, deleteChar: a.deleteCharacterChatByName, deleteGroup: b.deleteGroupChatByName, setCharChat: a.updateRemoteChatName, deleteChars: a.deleteCharacter };
        });
        tavernMods.catch(() => { tavernMods = null; });
    }
    return tavernMods;
}
const toast = (kind, text) => globalThis.toastr?.[kind]?.(text);
const samePin = (p, r) => p.file_name === r.raw.file_name && (p.group || '') === (r.raw.group || '') && (p.avatar || '') === (r.raw.avatar || '');
const isPinned = r => (S.chatPins || []).some(p => samePin(p, r));
const isOpenNow = r => isCurrent(r) && String(ctx().getCurrentChatId?.() ?? '') === String(r.chat);
function togglePin(r) {
    S.chatPins = isPinned(r) ? S.chatPins.filter(p => !samePin(p, r)) : [...(S.chatPins || []), { ...r.raw }];
    save(); renderRecent(); loadRecents();
}
async function renameRecent(r) {
    const c = ctx();
    try {
        const name = await c.callGenericPopup('给这段聊天起个名字', c.POPUP_TYPE.INPUT, r.chat);
        if (!name || typeof name !== 'string' || name.trim() === r.chat) return;
        const mods = await loadTavernMods();
        const wasCurrentOfChar = r.kind === 'char' && c.characters[r.id]?.chat === r.chat;
        const done = await mods.rename(r.kind === 'group' ? { groupId: String(r.id), oldFileName: r.chat, newFileName: name.trim(), loader: false } : { characterId: String(r.id), oldFileName: r.chat, newFileName: name.trim(), loader: false });
        if (!done) return;
        // 这个角色"当前聊天"指的就是它、而角色又没开着时，酒馆不会自己把指针改过去
        if (wasCurrentOfChar && c.characters[r.id]?.chat !== done) await mods.setCharChat?.(r.id, done);
        if (isPinned(r)) { S.chatPins = S.chatPins.map(p => (samePin(p, r) ? { ...p, file_name: `${done}.jsonl` } : p)); save(); }
        toast('success', '已改名');
        await loadRecents();
    } catch (err) { console.error('[酒馆新界面] 改名失败', err); toast('error', `改名失败：${err.message || err}`); }
}
async function deleteRecent(r) {
    const c = ctx();
    if (isOpenNow(r)) { toast('warning', '这段聊天正开着。先切到别的聊天，再回来删它。'); return; }
    try {
        const l = chatLabel(r);
        const ok = await c.callGenericPopup(`删除「${r.name}」的这段聊天？\n${l.text} · ${r.count} 条消息\n删掉就找不回来了。`, c.POPUP_TYPE.CONFIRM);
        if (!ok) return;
        const mods = await loadTavernMods();
        if (r.kind === 'group') await mods.deleteGroup(r.id, r.chat); else await mods.deleteChar(String(r.id), r.chat);
        if (isPinned(r)) { S.chatPins = S.chatPins.filter(p => !samePin(p, r)); save(); }
        toast('success', '已删除');
        await loadRecents();
    } catch (err) { console.error('[酒馆新界面] 删除失败', err); toast('error', `删除失败：${err.message || err}`); }
}
// 每行右边"⋯"点出来的小菜单
let rowPop = null;
function closeRowPop() { rowPop?.remove(); rowPop = null; document.removeEventListener('pointerdown', onPopAway, true); }
function onPopAway(e) { if (rowPop && !rowPop.contains(e.target)) closeRowPop(); }
function openRowMenu(btn, r) {
    closeRowPop();
    const item = (ic, text, fn, cls = '') => h(`button${cls}`, { type: 'button', onclick: () => { closeRowPop(); fn(); } }, icon(ic), text);
    rowPop = h('div.rk-pop', item('fa-thumbtack', isPinned(r) ? '取消置顶' : '置顶', () => togglePin(r)), item('fa-pen', '改名', () => renameRecent(r)), item('fa-trash', '删除', () => deleteRecent(r), '.danger'));
    root.append(rowPop);
    // 新界面在整体缩放里，按钮的位置和菜单的位置用的是同一把尺子；只有屏幕的宽高要换算过来
    const z = parseFloat(getComputedStyle(root).zoom) || 1, b = btn.getBoundingClientRect(), W = window.innerWidth / z, H = window.innerHeight / z;
    rowPop.style.left = `${Math.max(8, Math.min(b.right - rowPop.offsetWidth, W - rowPop.offsetWidth - 8))}px`;
    rowPop.style.top = `${b.bottom + rowPop.offsetHeight + 8 > H ? b.top - rowPop.offsetHeight - 4 : b.bottom + 4}px`;
    setTimeout(() => document.addEventListener('pointerdown', onPopAway, true), 0);
}

// ---------- 最近聊天页（进入酒馆默认显示） ----------
let recentQ = '';
function renderRecent() {
    const home = root.querySelector('#rk-home');
    closeRowPop();
    const all = recents || [];
    const hour = new Date().getHours();
    const hello = hour < 5 ? '夜深了' : hour < 11 ? '早上好' : hour < 13 ? '中午好' : hour < 18 ? '下午好' : '晚上好';
    const tagsOf = l => l.tags.map(t => h('i.rk-badge', t));
    const metaOf = r => `${r.count} 条消息`;
    const pinMark = r => (isPinned(r) ? h('i.rk-pinmark', { title: '已置顶' }, icon('fa-thumbtack')) : null);
    const menuBtn = r => h('button.rk-rowmenu', { type: 'button', title: '置顶、改名、删除', onclick: e => { e.stopPropagation(); openRowMenu(e.currentTarget, r); } }, icon('fa-ellipsis'));
    // 第一行：名字 + 这段聊天的名字或开始时间；第二行：最后一句话，读不出像话的句子时换成"多少条消息"
    const lineTwo = r => { const t = cleanPreview(r.text); return h(t ? 'span.rk-rowtext' : 'span.rk-rowtext.rk-rowmeta', t || metaOf(r)); };
    const rowBtn = r => { const l = chatLabel(r); return h('button.rk-rowitem', { title: r.chat, onclick: () => openChat(r) },
        avatarEl(r, 'rk-av'),
        h('span.rk-grow', h('span.rk-rowtop', h('b', r.name), pinMark(r), l.title ? h('small.rk-file', l.title) : null, tagsOf(l), h('span.rk-grow'), h('small', ago(r.last))), lineTwo(r)),
        h('small.rk-count', `${r.count} 条`)); };
    const rowOf = (r, extra = null) => h(extra ? 'div.rk-rowwrap.rk-hasmore' : 'div.rk-rowwrap', rowBtn(r), extra, menuBtn(r));
    const subOf = r => { const l = chatLabel(r); return h('div.rk-rowwrap', h('button.rk-rowitem.rk-subrow', { title: r.chat, onclick: () => openChat(r) },
        h('span.rk-grow', h('span.rk-rowtop', h('span.rk-subname', l.title || (l.started ? `${l.started} 开始` : '未命名')), pinMark(r), tagsOf(l), h('span.rk-grow'), h('small', ago(r.last))), lineTwo(r)),
        h('small.rk-count', `${r.count} 条`)), menuBtn(r)); };
    // 按角色折叠：同一个角色（或群聊）的聊天归成一组，只露出最新的一段，其余点一下展开
    const keyOf = r => `${r.kind}:${r.id}`;
    const groupOf = (items, head, label) => {
        const [latest, ...older] = items, k = keyOf(latest);
        const wrap = h('div.rk-grp', { class: `rk-grp${openGroups.has(k) ? ' open' : ''}` });
        const more = older.length ? h('button.rk-fold', { type: 'button', title: `${latest.name} 还有 ${older.length} 段更早的聊天`, 'aria-expanded': String(openGroups.has(k)),
            onclick: () => { const on = wrap.classList.toggle('open'); if (on) openGroups.add(k); else openGroups.delete(k); more.setAttribute('aria-expanded', String(on)); } }, label(older.length), icon('fa-chevron-down')) : null;
        wrap.append(...[head(latest, more), older.length ? h('div.rk-subrows', older.map(subOf)) : null].filter(Boolean));
        return wrap;
    };
    const heroOf = r => { const l = chatLabel(r); return h('div.rk-rowwrap.rk-herowrap', h('button.rk-hero', { onclick: () => openChat(r) }, avatarEl(r, 'rk-av'),
        h('span.rk-grow', h('span.rk-rowtop', h('b', r.name), l.title ? h('small.rk-file', l.title) : null, tagsOf(l), h('span.rk-grow'), h('small', ago(r.last))), h('p', cleanPreview(r.text) || metaOf(r))),
        h('span.rk-go', '继续', icon('fa-arrow-right'))), menuBtn(r)); };
    const body = h('div.rk-recent-body');
    const renderBody = () => {
        const q = recentQ.trim().toLowerCase();
        if (q) {   // 搜索：不分组、不分置顶，直接列出对得上的
            const hit = all.filter(r => `${r.name}\n${r.chat}\n${r.text}`.toLowerCase().includes(q));
            body.replaceChildren(h('div.rk-labelrow', h('span.rk-label', hit.length ? `找到 ${hit.length} 段` : '没有对得上的聊天')), hit.length ? h('div.rk-rows', hit.map(r => rowOf(r))) : '');
            return;
        }
        const pinned = all.filter(isPinned), list = all.filter(r => !isPinned(r));
        const [first, ...rest] = list;
        const groups = new Map();
        for (const r of list) { if (!groups.has(keyOf(r))) groups.set(keyOf(r), []); groups.get(keyOf(r)).push(r); }
        const grouped = S.recentGroup !== false;
        const [firstGroup, ...restGroups] = [...groups.values()];
        const modeBtn = (on, text) => h('button', { type: 'button', class: grouped === on ? 'on' : '', onclick: () => { S.recentGroup = on; save(); renderRecent(); } }, text);
        const others = grouped ? restGroups.map(g => groupOf(g, (r, more) => rowOf(r, more), n => `另 ${n} 段`)) : rest.map(r => rowOf(r));
        body.replaceChildren(...[
            pinned.length ? h('div.rk-labelrow', h('span.rk-label', '置顶')) : null,
            pinned.length ? h('div.rk-rows.rk-pinned', pinned.map(r => rowOf(r))) : null,
            first && heroOf(first),
            grouped && firstGroup?.length > 1 ? groupOf(firstGroup, (r, more) => h('div.rk-grphead-hero', more), n => `${first.name} 还有 ${n} 段更早的聊天`) : null,
            list.length > 1 ? h('div.rk-labelrow', h('span.rk-label', others.length ? (grouped ? '其他角色' : '更早') : ''), h('div.rk-seg', modeBtn(true, '按角色'), modeBtn(false, '按时间'))) : null,
            others.length ? h('div.rk-rows', others) : null,
            !all.length && recents ? h('div.rk-empty', h('button.rk-btn.primary', { onclick: () => go('home') }, '去选一个角色')) : null].filter(Boolean));
    };
    let timer;
    home.replaceChildren(h('div.rk-wrap',
        h('h2', `${hello}，${ctx().name1 || '你好'}`),
        h('p.rk-sub', all.length ? '接着上次的聊，或者从下面挑一段。' : recents ? '还没有聊天记录。' : '正在读取最近聊天…'),
        all.length > 5 ? h('input.rk-input.rk-recent-search', { type: 'search', placeholder: '搜索角色、聊天名、最后一句话', value: recentQ, oninput: e => { recentQ = e.target.value; clearTimeout(timer); timer = setTimeout(renderBody, 120); } }) : null,
        body));
    renderBody();
}

// ---------- 设置工作区 ----------
// 块的标识：自己的 id，或里面第一个带 id 的控件
const blockKey = b => b.id || b.querySelector('input[id], select[id], textarea[id]')?.id || '';
// 面板刚搬进来时还没挂到页面上，所以在面板和"常用"区里找，不能用 document.getElementById
// 聊天记录弹窗里每条的预览是最后一条消息的原文，常常夹着一堆 <status>、<details> 之类的标签和注释，看不出在聊什么。
// 这里只改"显示出来的字"：算一份去掉标签的放在属性上，由样式显示；酒馆自己的内容不动。
let chatsWatch = null, gridRO = null;
const openGroups = new Set();   // 最近聊天页里展开着的角色（只在这次打开期间记着）
function watchChatList() {
    const list = document.getElementById('select_chat_div');
    if (!list) return;
    const clean = t => t.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<\/?[a-zA-Z_][^<>]{0,200}>/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s*\|\s*/g, ' · ').replace(/\s+/g, ' ').replace(/^[\s.…·]+/, '').trim();
    const run = () => {
        for (const m of list.querySelectorAll('.select_chat_block_mes')) { const t = cleanPreview(clean(m.textContent || '').replace(/ · /g, ' | ')); if (m.dataset.rkPre !== t) m.dataset.rkPre = t; }
        const who = ctx().name2 || '';
        for (const n of list.querySelectorAll('.select_chat_block_filename')) { const l = chatLabel({ chat: (n.textContent || '').replace(/\.jsonl$/, ''), name: who }); const t = [l.title, l.started && `${l.started} 开始`, ...l.tags].filter(Boolean).join(' · ') || '未命名'; if (n.dataset.rkName !== t) n.dataset.rkName = t; }
    };
    let timer;
    chatsWatch = new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(run, 30); });
    chatsWatch.observe(list, { childList: true, subtree: true });
    run();
}

// 排查用：把一页的结构（标签、id、类名、是否隐藏、尺寸）复制出来。不含任何文字、输入内容和属性值，所以不会带出聊天、角色卡或密钥。
// 我本地的预览没法装你的扩展和主题，真实页面长什么样只能靠这个。
function outline(node, title) {
    const lines = [`酒馆新界面 ${VERSION}（样式 ${cssVersion() || '?'}）· ${title} · ${innerWidth}x${innerHeight} · ${ctx().mainApi || ''}`];
    const desc = n => n.tagName.toLowerCase() + (/^[\w-]{1,50}$/.test(n.id) ? '#' + n.id : '') + [...n.classList].filter(c => /^[\w-]{1,40}$/.test(c)).slice(0, 7).map(c => '.' + c).join('')
        + (n.style.display ? ` [inline display:${n.style.display}]` : '') + (n.hidden ? ' [hidden]' : '') + (n.dataset.rkSec ? ` {${n.dataset.rkSec}}` : '') + ('rkWrap' in n.dataset ? ' {wrap}' : '');
    const walk = (n, depth) => {
        if (depth > 14 || lines.length > 1200) return;
        let prev = '', same = 0;
        for (const c of n.children) {
            if (/^(OPTION|SCRIPT|STYLE|BR|svg|path)$/i.test(c.tagName)) continue;
            const d = desc(c);
            if (d === prev) { if (++same === 3) lines.push('  '.repeat(depth) + '（同样的还有…）'); if (same >= 3) continue; } else { prev = d; same = 0; }
            const r = c.getBoundingClientRect(), cs = getComputedStyle(c);
            lines.push('  '.repeat(depth) + d + (cs.display === 'none' ? ' 不显示' : ` ${Math.round(r.width)}x${Math.round(r.height)} ${cs.display}`));
            if (cs.display !== 'none') walk(c, depth + 1);
        }
    };
    walk(node, 0);
    return lines.join('\n');
}

// 版本：脚本的版本来自 manifest.json，样式的版本写在 style.css 里（--rk-cssv）。两个对不上，说明浏览器还拿着旧的样式文件——
// 那样会出现"明明更新了，页面还是老样子"。设置页最下面会显示，复制页面结构时也带上。
let VERSION = '?';
const cssVersion = () => getComputedStyle(document.documentElement).getPropertyValue('--rk-cssv').trim().replace(/["']/g, '');
const staleCss = () => VERSION !== '?' && cssVersion() !== VERSION;
function loadVersion() {
    fetch(new URL('../manifest.json', import.meta.url), { cache: 'no-cache' }).then(r => r.json()).then(m => {
        VERSION = String(m.version || '?');
        if (root && staleCss()) toast('warning', `酒馆新界面已是 ${VERSION}，但样式文件还是旧的（${cssVersion() || '更早的版本'}）。请强制刷新页面（电脑按 Ctrl+F5），或重启酒馆。`);
        if (root && page === 'settings') render();
    }).catch(() => {});
}

function diagButton(getNode, title) {
    return h('button.rk-diag', { type: 'button', onclick: async () => {
        const text = outline(getNode(), title);
        try { await navigator.clipboard.writeText(text); window.toastr?.success('已复制这一页的结构，直接粘贴发给开发者就行（里面没有任何文字内容）', '酒馆新界面'); }
        catch { const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/plain' })), download: `tavern-redo-${title}.txt` }); a.click(); window.toastr?.info('没法直接复制，已改为下载成文件', '酒馆新界面'); }
    } }, '这页排版不对？点这里复制页面结构，发给开发者');
}

function pinTarget(id, ...scopes) {
    const sel = '#' + CSS.escape(id);
    const el = scopes.map(n => n.querySelector(sel)).find(Boolean);
    return el && (el.matches('.range-block, label.checkbox_label') ? el : el.closest('.range-block, label.checkbox_label') || el);
}

function buildPane(id) {
    const pane = h('section.rk-pane', { data: { pane: id } });
    if (OWN.includes(id)) { pane.classList.add('rk-own'); pane.append(lookPane(id)); return pane; }
    const panel = document.getElementById(id);
    if (!panel) { pane.append(h('div.rk-empty', '这个版本的酒馆里没有找到这个面板')); return pane; }
    if (!PINNABLE.includes(id)) {
        pane.classList.add('rk-plain');
        if (id === 'WorldInfo') {
            // 世界书条目的选项很多，大部分平时用不上：默认只留关键字和内容，其余收起，右上角可以切到"全部"
            const seg = h('div.rk-seg');
            const set = m => { S.wiMode = m; save(); pane.dataset.wi = m; for (const b of seg.children) b.classList.toggle('on', b.dataset.k === m); };
            seg.append(...[['simple', '常用'], ['full', '全部']].map(([k, t]) => h('button', { type: 'button', data: { k }, onclick: () => set(k) }, t)));
            pane.append(h('div.rk-panebar', h('span.rk-grow', h('small', '"常用"只显示关键字、内容和位置；扫描、分组、递归这些高级项在"全部"里')), seg));
            set(S.wiMode === 'full' ? 'full' : 'simple');
        }
        if (id === 'rm_api_block') apiStatus(pane, panel);
        if (id === 'rm_extensions_block') extPage(pane, panel);
        relocate(panel, pane);
        if (S.diag) pane.append(diagButton(() => pane, id));
        return pane;
    }
    // 页面顶部的分页：这个面板自己的几页 + "常用"（自己挑的选项）。右边的"自己选"打开后，其他分页里每个选项上会出现图钉。
    const fav = h('div.rk-fav');
    const favCard = h('div.rk-favcard', h('p.rk-hint', '这里还是空的。点右上角"自己选"，再到其他分页里，给想要的选项点一下"＋ 加入常用"。'), fav);
    const seg = h('div.rk-seg');
    const editBtn = h('button.rk-btn.small', { type: 'button', onclick: () => setEditing(!pane.classList.contains('rk-editing')) }, icon('fa-thumbtack'), h('span', '自己选'));
    // 预设页在"聊天补全"下分成三页；其他接口类型的结构不同，就整页显示
    const tabsOf = () => (id === 'left-nav-panel' && ctx().mainApi === 'openai' ? [['prompts', '提示词'], ['params', '参数'], ['more', '其他']]
        : id === 'user-settings-block' ? [['theme', '主题外观'], ['chat', '聊天与消息'], ['misc', '角色与杂项'], ['css', '自定义 CSS']] : [['all', '全部']]);
    const setSub = k => { const changed = pane.dataset.sub && pane.dataset.sub !== k; S.sub[id] = k; save(); pane.dataset.sub = k; for (const b of seg.children) b.classList.toggle('on', b.dataset.k === k); revealOn(seg); pane.syncPins?.();
        if (changed && pane.isConnected && !pane.hidden) { const w = root.querySelector('#rk-work'); w.scrollTop = 0; keeper?.reset(); } };
    const setEditing = on => { pane.classList.toggle('rk-editing', on); editBtn.lastChild.textContent = on ? '完成' : '自己选'; if (on && pane.dataset.sub === 'fav') setSub(tabsOf()[0][0]); };
    pane.refreshSub = () => {
        const tabs = [...tabsOf(), ['fav', '常用']];
        seg.replaceChildren(...tabs.map(([k, t]) => h('button', { type: 'button', data: { k }, onclick: () => setSub(k) }, t)));
        pane.dataset.api = ctx().mainApi || '';
        setSub(tabs.some(([k]) => k === S.sub[id]) ? S.sub[id] : tabs[0][0]);
    };
    const wrap = h('div.rk-panelwrap');
    relocate(panel, wrap);
    pane.append(h('div.rk-subbar', seg, h('span.rk-grow'), editBtn), h('p.rk-edit-hint', '给想要的选项点一下右上角的"＋ 加入常用"，选好后点"完成"。选中的会集中出现在"常用"这一页，原来的位置也还留着。'), wrap, favCard);
    if (S.diag) pane.append(diagButton(() => pane, id));
    pane.refreshSub();

    const blocks = pane.blocks = new Set();   // 加过图钉的块；切回原版时要逐个清理（它们可能正被酒馆摘在页面外）
    // 钉住的选项只在看"常用"页时才搬过去，其余时候留在原位——不然"参数"页里就缺了温度、上下文这些最常用的。
    const sync = pane.syncPins = () => {
        const pins = (S.pins[id] || []).filter(k => !k.endsWith('_api-presets'));   // 选预设那一块每页都在，不用钉
        const show = pane.dataset.sub === 'fav';
        for (const b of [...fav.children]) if (!show || !pins.includes(b.dataset.rkKey)) restore(b);
        for (const b of blocks) if (b.dataset.rkKey && !pins.includes(b.dataset.rkKey)) b.classList.remove('rk-pinned');
        let found = 0;
        for (const key of pins) {
            const b = pinTarget(key, fav, panel);
            if (!b) continue;
            found++;
            b.dataset.rkKey = key; b.classList.add('rk-pinned'); blocks.add(b);
            if (show) relocate(b, fav);
        }
        favCard.classList.toggle('rk-none', !found);
    };
    // 预设页的分页不能按"它在哪个容器里"来分：别的扩展会把这些块挪进自己的折叠框（比如包一层"预设设置"）。
    // 所以直接给每一块标上它属于哪一页（data-rk-sec），包着它们的外层标成 data-rk-wrap。
    const tagSections = () => {
        if (id !== 'left-nav-panel') return;
        const params = panel.querySelector('#range_block_openai'), pm = panel.querySelector('#completion_prompt_manager');
        const pmUnit = pm && (pm.closest('.range-block') || pm);
        const isWrap = n => (params && n !== params && n.contains(params)) || (pmUnit && n !== pmUnit && n.contains(pmUnit));
        const skip = '[id$="_api-presets"], #kobold_api-settings, #novel_api-settings, #textgenerationwebui_api-settings, #range_block, #range_block_novel, #range_block_textgenerationwebui, #common-gen-settings-block, .rk-fav';
        const set = (n, sec) => { if (n.dataset.rkSec !== sec) n.dataset.rkSec = sec; };
        for (const n of panel.querySelectorAll('.range-block, .inline-drawer, .tt-gp-bar')) {
            if (n.closest(skip)) continue;
            if (isWrap(n)) { if (!('rkWrap' in n.dataset)) n.dataset.rkWrap = ''; if (n.dataset.rkSec) delete n.dataset.rkSec; continue; }
            if (n.parentElement.closest('[data-rk-sec]')) { if (n.dataset.rkSec) delete n.dataset.rkSec; continue; }   // 套在另一块里面的，跟着外面那块走
            set(n, pmUnit && (n === pmUnit || pmUnit.contains(n)) ? 'prompts' : params && params.contains(n) ? (n.matches('.inline-drawer') ? 'prompts' : 'params') : 'more');
        }
        // 和它们并排的零碎（分隔线、说明文字之类）跟着同一页走
        for (const u of panel.querySelectorAll('[data-rk-sec="more"], [data-rk-sec="params"]')) {
            for (const c of u.parentElement.children) {
                if (c.dataset.rkSec || 'rkWrap' in c.dataset || c.matches('.rk-pin') || isWrap(c) || c === params || c === pmUnit || c.closest(skip)) continue;
                set(c, u.dataset.rkSec);
            }
        }
    };
    // 给每个可钉的块加图钉。面板的内容可能晚到（TauriTavern 把关着的面板内容摘走，打开后才放回；
    // 酒馆也会重画扩展设置之类的列表），所以这一步可以反复执行，面板显示期间内容一变就补一次。
    const decorate = prune => {
        // 酒馆重画后丢弃的旧块不用再记着。只在内容确实在页面上时清（刚打开的一瞬间内容可能还没被放回来）
        if (prune) for (const b of blocks) if (!panel.contains(b) && !fav.contains(b)) blocks.delete(b);
        tagSections();
        for (const b of panel.querySelectorAll('.range-block, label.checkbox_label')) {
            if (b.closest('.range-block') !== b && b.closest('.range-block')) continue;
            if (b.closest('[id$="prompt_manager"]')) continue;   // 提示词列表不是"选项"
            if (b.querySelector(':scope > .rk-pin')) { blocks.add(b); continue; }
            const key = blockKey(b);
            if (!key) continue;
            blocks.add(b);
            b.classList.add('rk-pinnable');
            b.append(h('button.rk-pin', { type: 'button', title: '放进/移出常用', onclick: e => {
                e.preventDefault(); e.stopPropagation();
                const pins = S.pins[id] || (S.pins[id] = []);
                const k = b.dataset.rkKey || key;
                const i = pins.indexOf(k);
                if (i >= 0) pins.splice(i, 1); else pins.push(key);
                save(); sync();
            } }));
        }
        sync();
    };
    let timer;
    const watcher = new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(() => decorate(true), 60); });
    pane.watch = on => { watcher.disconnect(); clearTimeout(timer); if (on) { decorate(); watcher.observe(panel, { childList: true, subtree: true }); } };
    decorate();
    return pane;
}

// 扩展页：左边是扩展列表，右边只显示选中那个扩展的设置。
// 原版是两列折叠框，展开后内容挤在半栏里，其余地方空着；扩展一多还要上下找。手机上屏幕窄，仍然是一列折叠框。
function extPage(pane, panel) {
    pane.classList.add('rk-ext');
    const list = h('div.rk-ext-list');
    const search = h('input.rk-ext-search', { type: 'search', placeholder: '搜索扩展…', oninput: () => fill() });
    pane.append(h('aside.rk-ext-nav', search, list));
    const head = d => d.querySelector(':scope > .inline-drawer-toggle, :scope > .inline-drawer-header');
    const drawers = () => [...panel.querySelectorAll('#extensions_settings .inline-drawer, #extensions_settings2 .inline-drawer')].filter(d => !d.parentElement.closest('.inline-drawer') && head(d));
    const nameOf = d => ((head(d).querySelector('b') || head(d)).textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40) || '未命名扩展';
    const wide = () => matchMedia('(min-width: 901px)').matches;
    const select = (d, user) => {
        // 先用酒馆自己的方式把它展开（有的扩展第一次展开时才生成内容），再标成"当前"
        const ic = head(d).querySelector('.inline-drawer-icon');
        if (wide() && ic && ic.classList.contains('down')) head(d).click();
        for (const x of drawers()) x.toggleAttribute('data-rk-cur', x === d);
        if (user) { S.extCur = nameOf(d); save(); root.querySelector('#rk-work').scrollTop = 0; }
        for (const b of list.children) b.classList.toggle('on', b.dataset.n === nameOf(d));
    };
    const fill = () => {
        const all = drawers();
        for (const d of all) d.dataset.rkExt = '';
        const q = search.value.trim().toLowerCase();
        list.replaceChildren(...all.filter(d => !q || nameOf(d).toLowerCase().includes(q)).map(d => h('button', { type: 'button', data: { n: nameOf(d) }, onclick: () => select(d, true) }, nameOf(d))));
        if (!all.length) { list.append(h('p.rk-hint', '还没有扩展的设置项')); return; }
        const cur = all.find(d => d.hasAttribute('data-rk-cur')) || all.find(d => nameOf(d) === S.extCur) || all[0];
        select(cur, false);
    };
    let timer;
    const watcher = new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(fill, 120); });
    pane.watch = on => { watcher.disconnect(); clearTimeout(timer); if (on) { fill(); watcher.observe(panel, { childList: true, subtree: true }); } };
}

// 接口连接页顶上的状态卡：连没连上、连的是什么、连接和测试按钮。
// 状态文字和按钮都取自酒馆当前显示的那一种接口（它们各有一套），点击也是转给酒馆自己的按钮。
function apiStatus(pane, panel) {
    const dot = h('i.rk-dot2'), text = h('b', '…'), sub = h('small');
    const connect = h('button.rk-btn.primary', { type: 'button', onclick: () => active()?.querySelector('.api_button')?.click() }, '连接');
    const test = h('button.rk-btn', { type: 'button', onclick: () => panel.querySelector('#test_api_button')?.click() }, '发一条测试消息');
    pane.append(h('div.rk-status', dot, h('span.rk-grow', text, sub), test, connect));
    const active = () => [...panel.querySelectorAll('#kobold_horde, #kobold_api, #novel_api, #textgenerationwebui_api, #openai_api')].find(n => n.style.display !== 'none');
    const sync = () => {
        const block = active();
        const raw = block?.querySelector('.online_status_text')?.textContent.trim() || '';
        const st = ctx().onlineStatus;
        const ok = st !== undefined ? !!st && st !== 'no_connection' : !!block?.querySelector('.online_status_indicator.success');
        dot.classList.toggle('on', ok);
        text.textContent = ok ? '已连接' : '未连接';
        const api = panel.querySelector('#main_api'), src = panel.querySelector('#chat_completion_source');
        const pick = n => n?.selectedOptions?.[0]?.textContent.trim() || '';
        sub.textContent = [pick(api), block?.id === 'openai_api' ? pick(src) : '', ok && raw ? raw : ''].filter(Boolean).join(' · ');
        connect.hidden = !block?.querySelector('.api_button');
        test.hidden = block?.id !== 'openai_api';
    };
    let timer;
    pane.watch = on => { clearInterval(timer); if (on) { sync(); timer = setInterval(sync, 1000); } };
}

function lookPane(kind) {
    const rerender = () => { applyLook(); render(); };
    const row = (label, hint, control) => h('label.rk-row', h('span.rk-grow', h('b', label), hint ? h('small', hint) : null), control);
    const seg = (key, options) => h('div.rk-seg', options.map(([v, t]) => h('button', { type: 'button', class: S[key] === v ? 'on' : '', onclick: e => { e.preventDefault(); S[key] = v; save(); rerender(); } }, t)));
    const range = (key, min, max, step, unit = '') => { const out = h('output', S[key] + unit); return h('span.rk-range', h('input', { type: 'range', min, max, step, value: S[key], oninput: e => { S[key] = Number(e.target.value); out.textContent = S[key] + unit; applyLook(); }, onchange: save }), out); };
    const sw = key => h('input.rk-switch', { type: 'checkbox', checked: S[key], onchange: e => { S[key] = e.target.checked; save(); rerender(); } });
    const box = (title, ...rows) => h('div.rk-box', h('h4', title), ...rows);
    // 大小类的设置手机和电脑分开记：这里改的是当前这台设备的
    const phone = window.matchMedia('(max-width: 900px)').matches;
    const deviceNote = phone ? '手机和电脑分开记，这里调的是手机上的' : '手机和电脑分开记，这里调的是电脑上的';

    if (kind === 'look') {
        const live = getComputedStyle(document.documentElement);
        const color = ([key, name, hint]) => h('label.rk-color', h('input', { type: 'color', value: S.colors[key] || hexOf(live.getPropertyValue(`--rk-${key}`)), oninput: e => { S.colors[key] = e.target.value; applyLook(); }, onchange: () => { save(); render(); } }),
            h('span.rk-grow', h('b', name, S.colors[key] ? h('i.rk-dot', { title: '已自定义' }) : null), hint ? h('small', hint) : null));
        return h('div.rk-look',
            box('配色', h('div.rk-themes', THEMES.map(([id, name, c1, c2, c3]) => h('button', { type: 'button', class: `rk-theme${S.theme === id ? ' on' : ''}`, data: { t: id }, onclick: () => { S.theme = id; S.colors = {}; save(); rerender(); } }, h('span.rk-swatch', h('i', { style: `background:${c1}` }), h('i', { style: `background:${c2}` }), h('i', { style: `background:${c3}` })), name))),
                h('p.rk-hint', '换配色会把下面自己改过的颜色恢复成这套配色的默认色。')),
            box('酒馆原来的主题', row('酒馆主题、自定义 CSS', '还在原来的地方，照常生效：消息、思维链这些由主题 CSS 写的样式会保留。主题里的界面配色在新界面下不起作用，配色用上面这几项', h('button.rk-btn.small', { type: 'button', onclick: e => { e.preventDefault(); tab.settings = 'user-settings-block'; render(); enter(); } }, '打开'))),
            h('div.rk-box', h('div.rk-boxhead', h('h4', '自己配色'), h('button.rk-btn.small', { type: 'button', disabled: !Object.keys(S.colors).length, onclick: () => { S.colors = {}; save(); rerender(); } }, '恢复默认颜色')),
                h('div.rk-colors', COLORS.map(color))),
            box('形状', row('圆角', '卡片、消息、输入框的圆角大小', range('radius', 0, 22, 1, 'px')), row('过渡动画', '关掉更省电，低配设备更流畅', sw('anim'))));
    }
    if (kind === 'layout') {
        return h('div.rk-look',
            box('整体', row('界面大小', `侧栏、页头、设置页整体放大或缩小；聊天正文的字号在"聊天显示"里调。${deviceNote}`, range(phone ? 'zoomM' : 'zoom', 70, 130, 5, '%')),
                row('页头高度', null, seg('headCompact', [[false, '标准'], [true, '矮']]))),
            box('内容宽度', row('聊天栏宽度', '电脑上消息这一栏最宽多少', range('col', 600, 1600, 20, 'px')),
                row('页面宽度', '聊天以外的各页。手机上始终铺满', seg('pageW', [['auto', '自动'], ['narrow', '窄'], ['wide', '宽'], ['full', '铺满']]))),
            box('侧栏里的聊天列表',
                row('显示"继续聊天"列表', null, sw('sideList')),
                row('同一角色只列最近一次', '关掉后每一段聊天都单独列出', sw('sideDedupe')),
                row('显示最后一句话', '方便分清每段聊天聊到哪了', sw('sideText')),
                row('最多列几条', null, range('sideCount', 5, 40, 1, ' 条'))),
            (b => { b.classList.add('rk-col2'); return b; })(box('侧栏',
                h('div.rk-row.rk-row-block', h('span', h('b', '侧栏里的入口'), h('small', '用箭头调顺序，用 × 拿掉；下面可以把别的页面加进来。拿掉的页面随时能在这里加回去（"设置"不能拿掉，不然就回不到这一页了）')),
                    h('div.rk-navedit', navList().map((x, i, all) => { const move = d => e => { e.preventDefault(); const keys = all.map(y => y.key); const j = i + d; [keys[i], keys[j]] = [keys[j], keys[i]]; S.nav = keys; save(); rerender(); };
                        return h('div.rk-navrow', icon(x.icon), h('span.rk-grow', x.label),
                            h('button.rk-ib', { type: 'button', title: '上移', disabled: i === 0, onclick: move(-1) }, icon('fa-chevron-up')), h('button.rk-ib', { type: 'button', title: '下移', disabled: i === all.length - 1, onclick: move(1) }, icon('fa-chevron-down')),
                            h('button.rk-ib', { type: 'button', title: x.key === 'settings' ? '"设置"不能拿掉' : '从侧栏拿掉', disabled: x.key === 'settings', onclick: e => { e.preventDefault(); S.nav = all.map(y => y.key).filter(k => k !== x.key); save(); rerender(); } }, icon('fa-xmark'))); })),
                    (() => { const have = new Set(navList().map(x => x.key)); const rest = NAV_ITEMS.filter(x => !have.has(x.key)); return rest.length ? h('div.rk-pick', h('small.rk-pick-label', '可以加的：'), rest.map(x => h('button', { type: 'button', onclick: e => { e.preventDefault(); S.nav = [...navList().map(y => y.key), x.key]; save(); rerender(); } }, icon('fa-plus'), x.label))) : null; })()),
                row('位置', '手机上始终从左边滑出', seg('sidePos', [['left', '左边'], ['right', '右边']])),
                row('宽度', null, range('sideW', 200, 400, 4, 'px')),
                row('默认展开', '收起后点页头左边的按钮可以叫出来', sw('side')))));
    }
    if (kind === 'chatlook') {
        return h('div.rk-look',
            box('消息', row('消息长什么样', '"酒馆主题的"：消息的样子完全交给你在酒馆里选的主题和自定义 CSS，这一组里下面几项和上面的字号、行距对消息不再起作用', seg('msgSkin', [['new', '新界面的'], ['theme', '酒馆主题的']])),
                row('往下读时收起顶栏', '聊天页里往下滑，顶栏让出位置；往回滑一点它就回来', sw('headAuto')),
                row('消息样式', '平铺像文档，气泡像聊天软件', seg('msg', [['flat', '平铺'], ['bubble', '气泡']])),
                row('字号', deviceNote, range(phone ? 'fontM' : 'font', 10, 22, 0.5, 'px')),
                row('行距', null, range('lh', 1.4, 2.4, 0.05)),
                row('紧凑排列', '减小消息之间的间距', sw('compact')),
                row('思维链样式', themeStyles('mes_reasoning') ? '检测到你的酒馆主题里写了思维链样式，"自动"会用主题的' : '"自动"：酒馆主题里写了思维链样式就用主题的，否则用新界面的', seg('reasoning', [['auto', '自动'], ['new', '新界面'], ['theme', '酒馆主题']])),
                row('显示"复制页面结构"入口', '各设置页底部的一行小字，排版出问题时点它，把结构发给开发者；不含任何文字内容。改动后刷新生效', sw('diag')),
                row('长聊天加速（实验）', '屏幕外的消息不参与排版，几百条的长聊天滚动更顺；如果发现滚动位置乱跳就关掉', sw('fastChat')),
                row('对话文字用强调色', '引号里的话和旁白用不同颜色', sw('quoteColor'))),
            box('头像', row('形状', null, seg('avatar', [['round', '圆形'], ['square', '方形'], ['none', '不显示']])),
                row('大小', null, range('avatarSize', 24, 64, 2, 'px'))),
            box('消息上的信息', row('显示时间', null, sw('showTime')), row('显示消息编号', null, sw('showId')),
                row('消息按钮', '编辑、更多等小按钮', seg('msgButtons', [['hover', '移上去才显示'], ['always', '一直显示']]))),
            box('输入栏与背景', row('显示快捷回复条', null, sw('qr')), row('显示聊天背景图', '用酒馆"背景"里选的图片', sw('background'))));
    }
    return h('div.rk-look',
        box('启动', row('进入酒馆时显示', '"上次聊天"会直接打开最近的那一次聊天', seg('start', [['recent', '最近聊天'], ['last', '上次聊天'], ['home', '角色']])),
            row('最近聊天页', '"按角色折叠"：每个角色只显示最新的一段，其余点一下展开', seg('recentGroup', [[true, '按角色折叠'], [false, '按时间全部列出']])),
            row('角色页默认视图', null, seg('view', [['card', '卡片'], ['list', '列表']])),
            row('卡片每行几个（电脑）', '自动：按宽度能放几个放几个', seg('cols', [[0, '自动'], [2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6'], [8, '8']])),
            row('卡片每行几个（手机）', '3 个以上时卡片只显示图和名字', seg('colsM', [[1, '1'], [2, '2'], [3, '3'], [4, '4']])),
            row('点角色时', '都会进这个角色最近的聊天。"连资料一起"：同时在旁边打开资料页，右上角可以关；"只进聊天"：资料页从卡片上的铅笔或聊天页头进', seg('cardClick', [['profile', '连资料一起'], ['chat', '只进聊天']])),
            row('角色页排序', null, h('select.rk-input', { onchange: e => { S.sort = e.target.value; save(); rerender(); } }, SORTS.map(([v, t]) => h('option', { value: v, selected: S.sort === v }, t))))),
        box('其他',
            row('恢复全部默认设置', '外观、布局、聊天显示、启动都恢复；"常用"里自己选的选项不受影响', h('button.rk-btn', { type: 'button', onclick: e => { e.preventDefault(); const keep = { pins: S.pins, allOpen: S.allOpen, enabled: true }; S = { ...structuredClone(DEFAULTS), ...keep }; save(); rerender(); } }, '恢复默认')),
            row('切回原版界面', '随时可以再切回来', h('button.rk-btn', { type: 'button', onclick: e => { e.preventDefault(); setEnabled(false); } }, '切回原版')),
            row('版本', staleCss() ? `样式文件还是旧的（${cssVersion() || '更早的版本'}），页面可能和说明对不上。请强制刷新（电脑按 Ctrl+F5），或重启酒馆。` : null, h('span.rk-ver', { class: `rk-ver${staleCss() ? ' warn' : ''}` }, VERSION))));
}

const panes = {};
let shownPane = '';
let keeper = null;

// 酒馆和别的扩展重画列表时，常常是"先清空、过一会儿再填回去"。清空的那一下页面变矮，滚动位置就被挤回顶部了
// （原版里它们会自己把原来那个滚动容器滚回去，但新界面的滚动容器换了）。这里记住用户滚到哪儿，内容长回来后放回去。
function keepScroll(el, content) {
    let want = 0, lastH = el.scrollHeight, until = 0;
    // 变矮是在排版时发生的：ResizeObserver 先知道，"被挤上去"的那次 scroll 事件下一帧才到，所以由前者判断、后者只管忽略
    el.addEventListener('scroll', () => { if (performance.now() > until) want = el.scrollTop; }, { passive: true });
    const ro = new ResizeObserver(() => {
        const hNow = el.scrollHeight, now = performance.now();
        if (hNow < lastH - 20 && want > hNow - el.clientHeight + 1) until = now + 2000;
        else if (now < until && hNow - el.clientHeight >= want - 1) { el.scrollTop = want; until = 0; }
        lastH = hNow;
    });
    ro.observe(content);
    extras.push({ remove: () => ro.disconnect() });
    return { reset() { want = el.scrollTop; until = 0; lastH = el.scrollHeight; } };
}
function renderWork() {
    const work = root.querySelector('#rk-work');
    const g = GROUPS[page];
    tab[page] ||= g.panes[0][0];
    const id = tab[page];
    let wrap = work.querySelector(':scope > .rk-wrap');
    if (!wrap) { work.append(wrap = h('div.rk-wrap')); keeper = keepScroll(work, wrap); }
    // 自己的设置页每次重画（内容随设置变化）。
    // 原生面板只搬一次，之后一直留在页面上、不看时只是隐藏：酒馆自己的代码随时会按 id 找里面的控件，
    // 面板要是离开了页面，那些代码就会悄悄失效。
    wrap.querySelectorAll(':scope > .rk-pane.rk-own').forEach(n => n.remove());
    const pane = OWN.includes(id) ? buildPane(id) : (panes[id] ||= buildPane(id));
    if (pane.parentNode !== wrap) wrap.append(pane);
    for (const p of wrap.children) p.hidden = p !== pane;
    if (shownPane !== id) { work.scrollTop = 0; keeper?.reset(); }
    shownPane = id;
}

// ---------- 角色资料面板（酒馆原生的角色管理，停靠在右边） ----------
// 编辑某个角色的资料：酒馆只能编辑"当前选中"的角色，所以先选中它，等聊天切过去后再打开资料面板
let wantChar = false;
function editChar(item) {
    if (isCurrent(item)) { go('chat'); if (!root.classList.contains('rk-char-open')) toggleChar(true); return; }
    wantChar = true;
    setTimeout(() => { wantChar = false; }, 4000);   // 酒馆没切过去（比如正在生成）就作罢
    open(item);
}

let charWatch;
function toggleChar(showSelected) {
    const dock = root.querySelector('#rk-char');
    const panel = document.getElementById('right-nav-panel');
    if (!panel) return;
    if (!dock.contains(panel)) {
        relocate(panel, dock.querySelector('.rk-char-body'));
        if (S.diag && !dock.querySelector(':scope > .rk-diag')) dock.append(diagButton(() => dock, 'right-nav-panel'));
        // 酒馆用 data-menu-type 记着这个面板现在是"编辑角色 / 新建角色 / 群聊…"，标题跟着它变
        charWatch = new MutationObserver(charHead);
        charWatch.observe(panel, { attributes: true, attributeFilter: ['data-menu-type'] });
        buildProfile(panel);
    }
    const willOpen = !(showSelected && root.classList.contains('rk-char-open'));
    root.classList.toggle('rk-char-open', willOpen);
    syncPanels();
    if (willOpen && showSelected) click('#rm_button_selected_ch');
    charHead();
}
// 角色资料页自己加的两样东西：名片上的名字，和"描述 / 开场白 / 创作者备注"分页。
// 其余都是酒馆原生的表单控件，只用样式重排，没有搬动，所以保存、词符统计这些逻辑照常。
const extras = [];
function buildProfile(panel) {
    const block = panel.querySelector('#avatar-and-name-block'), form = panel.querySelector('#form_create');
    if (!block || !form || form.querySelector('.rk-pf-tabs')) return;
    const name = h('div.rk-pf-name', h('b'), h('small'));
    block.append(name);
    const tabs = h('div.rk-seg.rk-pf-tabs');
    const setTab = k => { form.dataset.rkTab = k; for (const b of tabs.children) b.classList.toggle('on', b.dataset.k === k); };
    tabs.append(...[['desc', '描述'], ['first', '开场白'], ['notes', '创作者备注']].map(([k, t]) => h('button', { type: 'button', data: { k }, onclick: () => setTab(k) }, t)));
    (form.querySelector('#spoiler_free_desc') || form.lastChild).before(tabs);
    // "角色世界书"：原版是打开世界书抽屉并选中这本书。新界面里没有抽屉，所以先切到世界书页（这样酒馆不会再去开它自己的抽屉），
    // 再确保选中的是这本书（TauriTavern 里面板内容是晚一点才接回来的，所以等它出现）。角色没绑定世界书时酒馆弹的是选择窗口，不管它。
    const toWorld = e => {
        const btn = e.target.closest?.('#world_button');
        if (!btn || e.shiftKey || e.altKey || !btn.classList.contains('world_set')) return;
        const c = ctx(), book = c.characters?.[c.characterId]?.data?.extensions?.world;
        if (!book) return;
        tab.world = 'WorldInfo'; go('world');
        let tries = 0;
        const pick = () => {
            if (!root) return;
            const sel = document.getElementById('world_editor_select');
            const opt = sel && [...sel.options].find(o => o.textContent.trim() === book);
            if (opt) { if (!opt.selected) { sel.value = opt.value; sel.dispatchEvent(new Event('change', { bubbles: true })); } return; }
            if (++tries < 20) setTimeout(pick, 150);
        };
        setTimeout(pick, 150);
    };
    panel.addEventListener('click', toWorld, true);
    extras.push(name, tabs, { remove: () => { delete form.dataset.rkTab; panel.removeEventListener('click', toWorld, true); } });
    setTab('desc');
}
function closeChar() {
    if (!root?.classList.contains('rk-char-open')) return;
    root.classList.remove('rk-char-open');
    syncPanels();
}
function charHead() {
    const panel = document.getElementById('right-nav-panel');
    if (!root || !panel) return;
    const mode = panel.dataset.menuType || 'characters';
    root.dataset.charMode = mode;
    const [title, sub] = mode === 'character_edit' ? ['角色资料', ''] : mode === 'create' ? ['新建角色', ''] : mode.startsWith('group') ? ['群聊', mode === 'group_create' ? '新建群聊' : '群聊资料'] : ['角色', ''];
    const pf = root.querySelector('.rk-pf-name');
    if (pf) { const c = ctx(), last = Number(c.characters?.[c.characterId]?.date_last_chat) || 0; pf.firstChild.textContent = c.name2 || ''; pf.lastChild.textContent = last ? `最近聊天 ${ago(last)}` : ''; }
    root.querySelector('.rk-char-title').textContent = title;
    root.querySelector('.rk-char-sub').textContent = sub;
}

// 用户在酒馆"自定义 CSS"里有没有写到某个东西（比如思维链）。写了的话那部分就听主题的。
function themeStyles(word) {
    const css = ctx().powerUserSettings?.custom_css ?? document.getElementById('custom-style')?.textContent ?? '';
    return css.includes(word);
}

// ---------- 进场动画 ----------
// 只动透明度和位移（不触发重新排版），只在真的换了页面或分页时播一次；数据刷新引起的重画不播。
function enter() {
    if (!S.anim || !root) return;
    const el = page === 'chat' ? document.getElementById('chat') : root.querySelector(GROUPS[page] ? '#rk-work' : '#rk-home');
    if (!el) return;
    el.classList.remove('rk-enter');
    void el.offsetWidth;
    el.classList.add('rk-enter');
    el.addEventListener('animationend', () => el.classList.remove('rk-enter'), { once: true });
}

// ---------- 路由 ----------
function go(p) {
    const changed = p !== page;
    page = p;
    document.documentElement.classList.remove('rk-head-away');
    if (p !== 'chat') root.classList.remove('rk-char-open');
    if (p !== 'home') bulk = null;
    root.classList.remove('rk-side-open');
    render();
    if (changed) enter();
}
function render() {
    document.documentElement.dataset.rkPage = page;
    if (GROUPS[page]) tab[page] ||= GROUPS[page].panes[0][0];   // 要在画顶栏之前定下来，不然第一次进来没有标签是亮的
    root.dataset.page = GROUPS[page] ? 'work' : page === 'recent' ? 'home' : page;
    renderSide(); renderHead();
    if (page === 'home') renderHome();
    if (page === 'recent') renderRecent();
    if (GROUPS[page]) renderWork();
    syncPanels();
}
function onChatChanged() {
    const cur = current();
    const before = page;
    if (cur) page = 'chat'; else if (page === 'chat') page = startPage();
    render();
    if (cur || before !== page) enter();
    // 资料面板：刚才点的是"编辑资料"就打开；聊天关了就收起；其余情况跟着酒馆刷新标题
    if (cur && wantChar) { if (!root.classList.contains('rk-char-open')) toggleChar(true); }
    else if (!cur && root.dataset.charMode === 'character_edit') closeChar();
    wantChar = false;
    charHead();
    loadRecents();
}

// ---------- 开关 ----------
export function mount() {
    if (root) return;
    root = h('div#rk-shell',
        h('div#rk-sheet'),
        h('aside#rk-side'),
        h('header#rk-head'),
        h('section#rk-home'),
        h('section#rk-work'),
        h('aside#rk-char', h('div.rk-char-head', h('span.rk-grow', h('b.rk-char-title', '角色资料'), h('small.rk-char-sub')), h('button.rk-ib', { title: '关闭', onclick: closeChar }, icon('fa-xmark'))), h('div.rk-char-body')),
        h('div#rk-immersive-bar',
            h('button', { title: '显示/收起输入栏', onclick: () => document.documentElement.classList.toggle('rk-immersive-input') }, icon('fa-keyboard')),
            h('button', { title: '退出只看正文', onclick: fullscreen }, icon('fa-compress'))),
        h('div#rk-scrim', { onclick: () => root.classList.remove('rk-side-open') }));
    document.body.append(root);
    applyLook();
    { const mo = new MutationObserver(syncBg); for (const id of ['bg1', 'bg_custom']) { const n = document.getElementById(id); if (n) mo.observe(n, { attributes: true, attributeFilter: ['style', 'class'] }); } extras.push({ remove: () => mo.disconnect() }); }
    page = current() ? 'chat' : startPage();
    render();
    loadRecents();
    const c = ctx();
    const T = c.eventTypes || c.event_types;
    const on = (type, fn) => { if (!type) return; c.eventSource.on(type, fn); listeners.push([type, fn]); };
    on(T.CHAT_CHANGED, onChatChanged);
    for (const t of [T.CHARACTER_EDITED, T.CHARACTER_DELETED, T.CHARACTER_DUPLICATED, T.CHARACTER_RENAMED, T.CHARACTER_PAGE_LOADED, T.GROUP_UPDATED]) on(t, () => render());
    on(T.MAIN_API_CHANGED, () => panes['left-nav-panel']?.refreshSub?.());
    watchChatList();
    document.getElementById('chat')?.addEventListener('scroll', onChatScroll, { passive: true });
    on(T.SETTINGS_UPDATED, () => { if (root && S.msgSkin === 'theme') applyLook(); });   // 在酒馆里换了主题，聊天区的颜色跟着换
    for (const t of [T.MESSAGE_RECEIVED, T.MESSAGE_SENT, T.MESSAGE_DELETED]) on(t, () => { if (page === 'chat') renderHead(); });
    for (const t of [T.MESSAGE_RECEIVED, T.MESSAGE_SENT, T.CHARACTER_DELETED, T.CHAT_DELETED, T.GROUP_CHAT_DELETED]) on(t, loadRecentsSoon);
}

export function unmount() {
    if (!root) return;
    const c = ctx();
    for (const [type, fn] of listeners.splice(0)) c.eventSource.removeListener?.(type, fn);
    charWatch?.disconnect(); charWatch = null;
    document.getElementById('chat')?.removeEventListener('scroll', onChatScroll); document.documentElement.classList.remove('rk-head-away', 'rk-skin-theme');
    { const chatEl = document.getElementById('chat'); if (chatEl) [...chatEl.style].filter(k => k.startsWith('--SmartTheme') || k === '--shadowWidth' || k === '--mainFontSize').forEach(k => chatEl.style.removeProperty(k)); }
    chatsWatch?.disconnect(); chatsWatch = null; closeRowPop(); gridRO?.disconnect(); gridRO = null;
    document.querySelectorAll('[data-rk-pre]').forEach(n => { delete n.dataset.rkPre; });
    document.querySelectorAll('[data-rk-name]').forEach(n => { delete n.dataset.rkName; });
    for (const n of extras.splice(0)) n.remove();
    for (const p of Object.values(panes)) p.watch?.(false);
    for (const panel of [...opened.keys()]) setPanelOpen(panel, false);
    while (moved.length) restore(moved[moved.length - 1][0]);
    for (const p of Object.values(panes)) for (const b of p.blocks || []) { b.querySelector(':scope > .rk-pin')?.remove(); b.classList.remove('rk-pinnable', 'rk-pinned'); delete b.dataset.rkKey; }
    document.querySelectorAll('.rk-pin, .rk-diag').forEach(n => n.remove());
    document.querySelectorAll('[data-rk-sec], [data-rk-wrap], [data-rk-ext], [data-rk-cur]').forEach(n => { delete n.dataset.rkSec; delete n.dataset.rkWrap; delete n.dataset.rkExt; n.removeAttribute('data-rk-cur'); });
    for (const k of Object.keys(panes)) delete panes[k];
    shownPane = '';
    root.remove(); root = null;
    const el = document.documentElement;
    [...el.classList].filter(x => x === 'rk' || x.startsWith('rk-')).forEach(x => el.classList.remove(x));
    for (const k of Object.keys(el.dataset)) if (k.startsWith('rk')) delete el.dataset[k];
    [...el.style].filter(k => k.startsWith('--rk-')).forEach(k => el.style.removeProperty(k));
}

function setEnabled(on) {
    S.enabled = on; save();
    if (on) { document.getElementById('rk-enable')?.remove(); mount(); }
    else { unmount(); showEnableButton(); }
}
// 原版界面下留一个小按钮，用来切回新界面
function showEnableButton() {
    if (document.getElementById('rk-enable')) return;
    document.body.append(h('button#rk-enable', { title: '切换到新界面', onclick: () => setEnabled(true) }, icon('fa-wand-magic-sparkles'), ' 新界面'));
}

// 在新界面和原版之间切换（快捷键 Ctrl+Shift+U 用）
export function toggle() { if (S) setEnabled(!root); }

export function start() {
    const stored = ctx().extensionSettings[KEY] || {};
    S = { ...structuredClone(DEFAULTS), ...stored, colors: { ...(stored.colors || {}) }, pins: { ...DEFAULTS.pins, ...(stored.pins || {}) }, allOpen: { ...(stored.allOpen || {}) }, sub: { ...(stored.sub || {}) } };
    if (!Array.isArray(stored.nav)) S.nav = [...DEFAULTS.nav, ...(Array.isArray(stored.sideExtra) ? stored.sideExtra : [])];   // 0.7.0 里另加的入口并进来
    // 旧版本存下来的设置：聊天背景以前默认不显示，很容易让人以为背景丢了，升级时改成显示一次
    const from = stored.v || 1;
    if (from < 2) S.background = true;
    if (from < 3) S.cardClick = 'profile';   // 0.2.0 短暂把默认值设成了"只进聊天"
    if (from < 4) { if (S.col === 820) S.col = DEFAULTS.col; delete S.workW; }   // 没改过聊天栏宽度的换成新的默认值；"设置页宽度"换成了各页共用的 pageW
    if (from < 4) { S.v = 4; ctx().extensionSettings[KEY] = S; ctx().saveSettingsDebounced(); }
    if (S.enabled) mount(); else showEnableButton();
    loadVersion();
    globalThis.tavernRedo = { go, setEnabled, get settings() { return S; }, set(k, v) { S[k] = v; save(); applyLook(); if (root) render(); }, tab(group, id) { tab[group] = id; go(group); } };
}
