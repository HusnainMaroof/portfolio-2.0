'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const SLIDE_MS = 5000;

/**
 * A row of slides that moves by itself until someone takes over. The list has
 * to end with a copy of its first slide.
 */
export function useSlider(count: number) {
    const track = useRef<HTMLUListElement>(null);
    const shown = useRef(0);
    const [current, setCurrent] = useState(0);
    const [playing, setPlaying] = useState(true);
    /** The pointer or keyboard is on the slider: hold still meanwhile. */
    const [held, setHeld] = useState(false);
    const [inView, setInView] = useState(false);

    const scrollToSlide = useCallback((index: number) => {
        const el = track.current;
        if (!el) return;
        const still = window.matchMedia(
            '(prefers-reduced-motion: reduce)',
        ).matches;
        el.scrollTo({
            left: index * el.clientWidth,
            behavior: still ? 'instant' : 'smooth',
        });
    }, []);

    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setPlaying(false);
        }
    }, []);

    useEffect(() => {
        if (!playing || held || !inView) return;
        const timer = window.setInterval(() => {
            // After the last slide comes the copy of the first one.
            if (!document.hidden) scrollToSlide(shown.current + 1);
        }, SLIDE_MS);
        return () => window.clearInterval(timer);
    }, [playing, held, inView, scrollToSlide]);

    // Several sliders can share a page: only the ones on screen move.
    useEffect(() => {
        const el = track.current;
        if (!el) return;
        const observer = new IntersectionObserver(
            ([entry]) => setInView(entry.isIntersecting),
            { threshold: 0.6 },
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    // A resize changes the slide width: stay on the same slide.
    useEffect(() => {
        const el = track.current;
        if (!el) return;
        const observer = new ResizeObserver(() => {
            el.scrollTo({
                left: shown.current * el.clientWidth,
                behavior: 'instant',
            });
        });
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    const onScroll = () => {
        const el = track.current;
        if (!el) return;
        const position = el.scrollLeft / el.clientWidth;
        const index = Math.round(position) % count;
        shown.current = index;
        setCurrent(index);
        // On the copy: jump to the real first slide, which looks the same.
        if (position >= count - 0.002) {
            el.scrollTo({ left: 0, behavior: 'instant' });
        }
    };

    const go = (index: number) => {
        setPlaying(false);
        scrollToSlide(index);
    };

    return {
        track,
        onScroll,
        current,
        go,
        /** For the element around the slides and their dots. */
        hold: {
            onMouseEnter: () => setHeld(true),
            onMouseLeave: () => setHeld(false),
            onFocus: () => setHeld(true),
            onBlur: () => setHeld(false),
            onTouchStart: () => setPlaying(false),
        },
    };
}

export type Slider = ReturnType<typeof useSlider>;
