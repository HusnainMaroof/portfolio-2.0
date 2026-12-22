'use client';

import { Children, useEffect, useRef, type ReactNode } from 'react';
import { STACK_QUERY } from '@/lib/stack';

/** Space kept above a pinned card. */
const TOP = 16;
/** What the floating toolbar covers; on wide screens it is beside the cards. */
const TOOLBAR = 78;
const TOOLBAR_BESIDE = '(min-width: 1024px)';
/** How far a card may overflow a short screen and still stack. */
const MAX_OVERFLOW = 24;
/** A covered card shrinks and fades like in the classic UI. */
const COVERED_SCALE = 0.92;
const COVERED_OPACITY = 0.06;

/**
 * Cards that pin at the top of the screen while the next one slides over.
 * Without JavaScript, with reduced motion, or when a card is taller than the
 * screen, they simply follow one another.
 */
export default function CardStack({ children }: { children: ReactNode }) {
    const root = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = root.current;
        if (!el) return;
        const cards = Array.from(el.children) as HTMLElement[];
        const inners = cards.map(
            (card) => card.firstElementChild as HTMLElement,
        );
        const motion = window.matchMedia(STACK_QUERY);
        let stacked = false;
        let height = 0;
        let frame = 0;

        const draw = () => {
            frame = 0;
            cards.forEach((card, i) => {
                const next = cards[i + 1];
                const top = card.getBoundingClientRect().top;
                // 0 until the next card arrives, 1 once it covers this one.
                const covered =
                    stacked && next
                        ? Math.min(
                              1,
                              Math.max(
                                  0,
                                  1 -
                                      (next.getBoundingClientRect().top - top) /
                                          height,
                              ),
                          )
                        : 0;
                const { style } = inners[i];
                style.transform = covered
                    ? `scale(${1 - (1 - COVERED_SCALE) * covered})`
                    : '';
                style.opacity = covered
                    ? String(1 - (1 - COVERED_OPACITY) * covered ** 2)
                    : '';
            });
        };
        const schedule = () => {
            if (!frame) frame = requestAnimationFrame(draw);
        };

        const measure = () => {
            el.style.removeProperty('--card-height');
            height = Math.max(...inners.map((inner) => inner.offsetHeight));
            const screen =
                window.innerHeight -
                (window.matchMedia(TOOLBAR_BESIDE).matches ? 0 : TOOLBAR);
            const room = screen - TOP;
            stacked = motion.matches && height <= room + MAX_OVERFLOW;
            el.toggleAttribute('data-stacked', stacked);
            if (stacked) {
                // One height for all, so no card sticks out under another.
                el.style.setProperty('--card-height', `${height}px`);
                el.style.setProperty(
                    '--card-top',
                    `${Math.min(TOP, screen - height - 8)}px`,
                );
            }
            draw();
        };

        measure();
        window.addEventListener('scroll', schedule, { passive: true });
        window.addEventListener('resize', measure);
        motion.addEventListener('change', measure);
        // Late fonts change the height of the text.
        document.fonts.ready.then(measure);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('scroll', schedule);
            window.removeEventListener('resize', measure);
            motion.removeEventListener('change', measure);
        };
    }, []);

    return (
        <div
            ref={root}
            className="group/stack flex flex-col gap-5 data-[stacked]:gap-[35vh]"
        >
            {Children.map(children, (child) => (
                <div className="group-data-[stacked]/stack:sticky group-data-[stacked]/stack:top-[var(--card-top)]">
                    <div className="origin-top will-change-transform [&>*]:min-h-[var(--card-height)]">
                        {child}
                    </div>
                </div>
            ))}
        </div>
    );
}
