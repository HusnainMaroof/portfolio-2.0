'use client';

import { useEffect } from 'react';
import { watchFrameRate } from '@/lib/device';
import { afterPreloaderStage } from '@/lib/preloader';

/**
 * Checks, once the intro is over, whether this device keeps up with the
 * page; if not, the page switches to lite mode (see lib/device.ts).
 * Renders nothing.
 */
export default function PerfMode() {
    useEffect(() => {
        let stopWatch = () => {};
        // Give the page a moment to settle after the curtain lifts.
        let timer = 0;
        const stopStage = afterPreloaderStage('done', () => {
            timer = window.setTimeout(() => {
                stopWatch = watchFrameRate();
            }, 800);
        });
        return () => {
            stopStage();
            window.clearTimeout(timer);
            stopWatch();
        };
    }, []);

    return null;
}
