'use client';

import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';

gsap.registerPlugin(useGSAP);

export default function Template({ children }: { children: React.ReactNode }) {
    const scope = useRef<HTMLDivElement>(null);

    // Scoped to this template's own cover, so a cover left behind by the
    // previous page can't swallow the reveal.
    useGSAP(
        () => {
            // First load of the site: the preloader is the entrance. Playing
            // this page-change wipe too showed a green flash and a sliding
            // panel through the lifting curtain. Just get the covers out of
            // the way; the wipe is for moving between pages. The simple UI
            // has no wipe at all, and switching UI brings its own animation.
            const { ui, preloaderStage, uiSwitching } = document.documentElement.dataset;
            if (
                ui === 'simple' ||
                preloaderStage !== 'done' ||
                uiSwitching !== undefined
            ) {
                gsap.set('.page-transition', { yPercent: -100 });
                gsap.set('.page-transition--inner', { yPercent: -100, y: 0 });
                return;
            }

            gsap.timeline({ defaults: { ease: 'power2.inOut' } })
                // y: 0 drops the pixel offset GSAP reads from the
                // translate-y-full class; kept, it went stale when the window
                // got shorter and left a green band across the page.
                .fromTo(
                    '.page-transition--inner',
                    { yPercent: 100, y: 0 },
                    { yPercent: 0, duration: 0.15 },
                )
                .to('.page-transition--inner', {
                    yPercent: -100,
                    duration: 0.15,
                })
                .to(
                    '.page-transition',
                    { yPercent: -100, duration: 0.35 },
                    '<',
                );
        },
        { scope },
    );

    return (
        <div ref={scope}>
            <div className="page-transition pointer-events-none fixed left-0 top-0 z-[5] h-screen w-screen overflow-hidden bg-background-light">
                <div className="page-transition--inner fixed left-0 top-0 z-[5] h-screen w-screen translate-y-full bg-primary"></div>
            </div>

            {children}
        </div>
    );
}
