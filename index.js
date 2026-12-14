// 酒馆新界面扩展的入口。等酒馆自己准备好（角色、设置都加载完）再搭界面。
// 保险：启动时出任何错都退回酒馆原版界面；按 Ctrl+Shift+U 可以随时在新界面和原版之间切换。
import { start, unmount, toggle } from './src/shell.js';

const ctx = globalThis.SillyTavern.getContext();
const types = ctx.eventTypes || ctx.event_types;

// APP_READY 在酒馆里是"补发"事件：就算扩展加载得晚，监听后也会立刻收到。
ctx.eventSource.on(types.APP_READY, () => {
    try {
        start();
    } catch (err) {
        console.error('[酒馆新界面] 启动失败，已退回原版界面', err);
        try { unmount(); } catch { /* 尽力而为 */ }
        // unmount 没清干净时再兜一次底，保证原版界面能用
        document.getElementById('rk-shell')?.remove();
        const el = document.documentElement;
        [...el.classList].filter(x => x === 'rk' || x.startsWith('rk-')).forEach(x => el.classList.remove(x));
        globalThis.toastr?.error?.('酒馆新界面启动失败，已退回原版界面。详情见浏览器控制台。');
    }
});

document.addEventListener('keydown', e => {
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'u') { e.preventDefault(); toggle(); }
});
