/**
 * "Lite" mode for low-end devices: the page keeps its look but drops the
 * effects that cost frames (floating dots, the 3D coffee card, smooth wheel
 * scrolling, blur), and Onee's idle motion runs at a lower frame rate.
 *
 * Decided twice:
 * 1. Before the first paint (LITE_BOOT_SCRIPT in <head>), from what the
 *    browser says about the device: data saver, reduced motion, a 2G
 *    connection, or little memory and few cores. Sets <html data-lite="1">,
 *    so CSS can react with no flash.
 * 2. After the intro, by watching real frame times for two seconds
 *    (watchFrameRate). A device that can't keep up switches to lite on the
 *    spot, and stays lite for the rest of the visit.
 *
 * iPhones are never judged by core count: Safari under-reports it.
 */
export const LITE_KEY = 'perf-lite';
export const LITE_EVENT = 'perf:lite';

export const LITE_BOOT_SCRIPT = `try{var d=document.documentElement,n=navigator,c=n.connection||{},m=n.deviceMemory||8,k=n.hardwareConcurrency||8,ios=/iP(hone|ad|od)/.test(n.userAgent);if(sessionStorage.getItem('${LITE_KEY}')||matchMedia('(prefers-reduced-motion: reduce)').matches||c.saveData||/2g/.test(c.effectiveType||'')||m<=2||(!ios&&k<=2)||(!ios&&k<=4&&m<=4))d.dataset.lite='1'}catch(e){}`;

export const isLite = () =>
    typeof document !== 'undefined' && document.documentElement.dataset.lite === '1';

/** Runs `callback` now if the page is lite, or the moment it becomes lite. */
export const onLite = (callback: () => void) => {
    if (isLite()) {
        callback();
        return () => {};
    }
    window.addEventListener(LITE_EVENT, callback, { once: true });
    return () => window.removeEventListener(LITE_EVENT, callback);
};

export const enterLite = () => {
    if (isLite()) return;
    document.documentElement.dataset.lite = '1';
    try {
        sessionStorage.setItem(LITE_KEY, '1');
    } catch {
        // Private mode: lite for this page only.
    }
    window.dispatchEvent(new Event(LITE_EVENT));
};

/** How long frames are watched, and what counts as a dropped one. */
const WATCH_MS = 2000;
const SLOW_FRAME_MS = 40; // under 25fps
const MAX_SLOW_SHARE = 0.25;

/**
 * Watches frame times for two seconds while the tab is visible. If more than
 * a quarter of the frames take over 40ms, the device can't keep up: lite.
 */
export const watchFrameRate = () => {
    if (isLite()) return () => {};
    let raf = 0;
    let last = 0;
    let started = 0;
    let frames = 0;
    let slow = 0;

    const tick = (now: number) => {
        if (document.hidden) {
            // A hidden tab has no frames to judge; start over when it returns.
            last = 0;
            started = 0;
            frames = 0;
            slow = 0;
        } else if (last) {
            frames++;
            if (now - last > SLOW_FRAME_MS) slow++;
        }
        if (!started) started = now;
        last = now;
        if (now - started < WATCH_MS) {
            raf = requestAnimationFrame(tick);
        } else if (frames > 20 && slow / frames > MAX_SLOW_SHARE) {
            enterLite();
        }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
};
