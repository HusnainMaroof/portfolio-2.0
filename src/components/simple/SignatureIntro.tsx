'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import { SIGNATURE, SIGNATURE_VIEWBOX } from '@/content/signature';
import { INTRO_SEEN_KEY } from '@/lib/preloader';

/** Well past the end of the intro (3s). */
const SAFETY_MS = 5000;
const SKIP_EVENTS = ['keydown', 'pointerdown', 'wheel', 'touchstart'];

/** Same signals as Preloader.tsx, so everything that waits for it still works. */
const finish = () => {
    const { dataset } = document.documentElement;
    if (dataset.preloaderStage === 'done') return;
    dataset.preloaderStage = 'done';
    dataset.preloaded = 'true';
    window.dispatchEvent(new Event('preloader:done'));
    try {
        sessionStorage.setItem(INTRO_SEEN_KEY, '1');
    } catch {
        // Private mode: the classic UI plays its long intro next time.
    }
};

/**
 * Each time the simple UI is opened or refreshed, the name writes itself like a signature, then
 * the page appears. All of it is CSS (globals.css, .signature-intro), so it
 * starts with the first paint and clears even if the scripts never load. Any
 * key, click or scroll skips it. Moving between pages does not replay it.
 */
export default function SignatureIntro() {
    // Switching from the classic UI mounts this when the page is long loaded.
    const [played] = useState(
        () =>
            typeof document !== 'undefined' &&
            document.documentElement.dataset.preloaderStage === 'done',
    );

    useEffect(() => {
        const playing = [
            ...document.querySelectorAll('.signature-intro, .intro-rise'),
        ].flatMap((element) => element.getAnimations());

        // Nothing plays with reduced motion: done at once.
        Promise.allSettled(playing.map((animation) => animation.finished)).then(
            finish,
        );

        const stop = () =>
            SKIP_EVENTS.forEach((name) =>
                window.removeEventListener(name, skip, true),
            );
        const skip = () => {
            stop();
            finish();
        };
        SKIP_EVENTS.forEach((name) =>
            window.addEventListener(name, skip, {
                capture: true,
                passive: true,
            }),
        );
        // In case the browser never reports the end. A background tab pauses
        // the intro, and it plays once the visitor opens the tab.
        const safety = window.setTimeout(() => {
            if (!document.hidden) finish();
        }, SAFETY_MS);
        return () => {
            stop();
            window.clearTimeout(safety);
        };
    }, []);

    if (played) return null;

    return (
        <div aria-hidden className="signature-intro">
            <svg
                viewBox={SIGNATURE_VIEWBOX}
                className="w-[min(84vw,600px)] overflow-visible"
            >
                <g transform="skewX(-14)">
                    {SIGNATURE.map(({ id, at, time, d }) => (
                        <path
                            key={id}
                            d={d}
                            pathLength={1}
                            className={
                                id === 'line' ? 'stroke-primary' : undefined
                            }
                            style={
                                {
                                    '--at': `${at}s`,
                                    '--time': `${time}s`,
                                } as CSSProperties
                            }
                        />
                    ))}
                </g>
            </svg>
        </div>
    );
}
