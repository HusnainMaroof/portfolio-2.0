'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { ReactLenis, useLenis } from 'lenis/react';
import { onLite } from '@/lib/device';

/** Areas with a scroll of their own (the info on short screens) keep it. */
const scrollsItself = (node: HTMLElement) =>
    node.scrollHeight > node.clientHeight + 1 &&
    /auto|scroll/.test(getComputedStyle(node).overflowY);

/**
 * Smooth wheel scrolling (Lenis) with the feel of the classic UI. Touch, the
 * keyboard and the scrollbar stay the browser's own.
 */
export default function SmoothWheel() {
    const lenis = useLenis();
    const pathname = usePathname();

    // Weak devices and reduced motion: plain scrolling.
    useEffect(() => {
        if (!lenis) return;
        return onLite(() => {
            lenis.options.smoothWheel = false;
        });
    }, [lenis]);

    // A scroll still gliding must not carry over to the next page.
    useEffect(() => {
        lenis?.scrollTo(window.scrollY, { immediate: true, force: true });
    }, [lenis, pathname]);

    return (
        <ReactLenis
            root
            options={{ autoRaf: true, lerp: 0.12, prevent: scrollsItself }}
        />
    );
}
