'use client';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useLenis } from 'lenis/react';
import React, { useEffect, useRef, useState } from 'react';
import { INTRO_SEEN_KEY } from '@/lib/preloader';

gsap.registerPlugin(useGSAP);

/** The CSS letter rise (globals.css): 13 letters, 50ms apart, 200ms each, after 80ms. */
const NAME_IN_MS = 80 + 12 * 50 + 200;
/**
 * How long the name stays on the closed curtain before it lifts. Long enough
 * for the heavy setup (the 3D coffee card) to finish out of sight, so the
 * reveal itself doesn't stutter.
 */
const HOLD_S = 0.6;

const Curtain = () => {
    const preloaderRef = useRef<HTMLDivElement>(null);
    // Scrolling is locked while the loader covers the page: scrolling under it
    // showed its bars and the name over the projects. Lenis is undefined on
    // the first render, so it is read through a ref, or the unlock at the end
    // would hold the stale undefined and never restart it.
    const lenis = useLenis();
    const lenisRef = useRef(lenis);
    lenisRef.current = lenis;
    const doneRef = useRef(false);

    const unlock = () => {
        doneRef.current = true;
        document.documentElement.style.overflow = '';
        lenisRef.current?.start();
        preloaderRef.current?.classList.add('pointer-events-none');
        // Lets things that wait for the reveal (the hero coffee card) start
        // the moment the page is uncovered, and late mounts read the flag.
        document.documentElement.dataset.preloaderStage = 'done';
        document.documentElement.dataset.preloaded = 'true';
        window.dispatchEvent(new Event('preloader:done'));
        // Timings show in DevTools' Performance panel (and to performance tests).
        performance.mark('preloader:done');
        try {
            sessionStorage.setItem(INTRO_SEEN_KEY, '1');
        } catch {
            // Private mode: the full intro plays again next time.
        }
    };

    // Lenis arrives a render later; stop it then if the loader is still up.
    useEffect(() => {
        if (lenis && !doneRef.current) {
            lenis.scrollTo(0, { immediate: true });
            lenis.stop();
        }
    }, [lenis]);

    useGSAP(
        () => {
            window.scrollTo(0, 0);
            document.documentElement.style.overflow = 'hidden';

            const tl = gsap.timeline({
                defaults: {
                    ease: 'power1.inOut',
                },
                onComplete: unlock,
            });

            // Earlier moments for the page to hook into (lib/preloader.ts):
            // `hold` while the curtain is still closed, `reveal` as it lifts.
            // Waiting for the very end made the coffee card, the counters and
            // Onee show up well after the hero was already on screen.
            const signal = (stage: 'hold' | 'reveal') => {
                document.documentElement.dataset.preloaderStage = stage;
                window.dispatchEvent(new Event(`preloader:${stage}`));
                performance.mark(`preloader:${stage}`);
            };

            // The name's letters rise in CSS from the first paint (globals.css,
            // .name-text), so they never wait for the JavaScript to load.
            // Here we only wait for them to land, if hydration beat them.
            // Later pages in the same session skip the name: a short lift.
            const returning = document.documentElement.dataset.returning === '1';
            const lettersLand = returning
                ? 0
                : Math.max(0, NAME_IN_MS - performance.now()) / 1000;

            tl.call(() => signal('hold'), undefined, lettersLand);

            // The original staggered lift: ten strips, 0.1s apart.
            tl.to('.preloader-item', {
                delay: returning ? 0 : HOLD_S,
                y: '100%',
                duration: 0.5,
                stagger: 0.1,
            })
                // Same moment the first strip starts to slide away.
                .call(() => signal('reveal'), undefined, '<')
                .to('.name-text span', { autoAlpha: 0 }, '<0.5')
                .to(preloaderRef.current, { autoAlpha: 0 }, '<1');

            // Never leave the page locked if the loader unmounts early.
            return () => {
                if (!doneRef.current) unlock();
            };
        },
        { scope: preloaderRef },
    );

    return (
        // z-[90]: sits above all page content, including the project cards'
        // z-10 internals, which live in the root stacking context, so nothing
        // leaks over the loader. Only the custom cursor (z-[100]) stays on top.
        <div className="preloader-root fixed inset-0 z-[90] flex" ref={preloaderRef}>
            <div className="preloader-item h-full w-[10%] bg-black"></div>
            <div className="preloader-item h-full w-[10%] bg-black"></div>
            <div className="preloader-item h-full w-[10%] bg-black"></div>
            <div className="preloader-item h-full w-[10%] bg-black"></div>
            <div className="preloader-item h-full w-[10%] bg-black"></div>
            <div className="preloader-item h-full w-[10%] bg-black"></div>
            <div className="preloader-item h-full w-[10%] bg-black"></div>
            <div className="preloader-item h-full w-[10%] bg-black"></div>
            <div className="preloader-item h-full w-[10%] bg-black"></div>
            <div className="preloader-item h-full w-[10%] bg-black"></div>

            {/* Always light: the curtain is black in both themes, and the
                inherited text colour is dark in the light theme. */}
            <p className="name-text flex whitespace-nowrap text-[clamp(2rem,8vw,110px)] font-name text-center text-[#f2efe8] absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 leading-none overflow-hidden">
                <span className="inline-block" style={{ "--i": 0 } as React.CSSProperties}>H</span>
                <span className="inline-block" style={{ "--i": 1 } as React.CSSProperties}>U</span>
                <span className="inline-block" style={{ "--i": 2 } as React.CSSProperties}>S</span>
                <span className="inline-block" style={{ "--i": 3 } as React.CSSProperties}>N</span>
                <span className="inline-block" style={{ "--i": 4 } as React.CSSProperties}>A</span>
                <span className="inline-block" style={{ "--i": 5 } as React.CSSProperties}>I</span>
                <span className="inline-block" style={{ "--i": 6 } as React.CSSProperties}>N</span>
                <span className="inline-block pl-[0.3em]" style={{ "--i": 7 } as React.CSSProperties}>M</span>
                <span className="inline-block" style={{ "--i": 8 } as React.CSSProperties}>A</span>
                <span className="inline-block" style={{ "--i": 9 } as React.CSSProperties}>R</span>
                <span className="inline-block" style={{ "--i": 10 } as React.CSSProperties}>O</span>
                <span className="inline-block" style={{ "--i": 11 } as React.CSSProperties}>O</span>
                <span className="inline-block" style={{ "--i": 12 } as React.CSSProperties}>F</span>
            </p>
        </div>
    );
};

/** The loading screen. Switching UI mounts it again, when there is nothing left to load. */
const Preloader = () => {
    const [played] = useState(
        () =>
            typeof document !== 'undefined' &&
            document.documentElement.dataset.preloaderStage === 'done',
    );
    return played ? null : <Curtain />;
};

export default Preloader;


