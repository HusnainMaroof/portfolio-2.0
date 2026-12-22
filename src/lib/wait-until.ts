/**
 * Resolves once `done()` is true; rejects after `maxMs`. Uses a timer, because
 * animation frames stop while a view transition waits for the new page.
 */
export const waitUntil = (done: () => boolean, maxMs: number) =>
    new Promise<void>((resolve, reject) => {
        const started = performance.now();
        const timer = window.setInterval(() => {
            if (done()) {
                window.clearInterval(timer);
                resolve();
            } else if (performance.now() - started > maxMs) {
                window.clearInterval(timer);
                reject(new Error('Took too long'));
            }
        }, 16);
    });
