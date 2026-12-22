'use client';

import type { ComponentProps, MouseEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { canReveal, revealFrom } from '@/lib/reveal';
import { waitUntil } from '@/lib/wait-until';

/** The old page stays frozen while the new one loads, so don't wait long. */
const MAX_WAIT_MS = 2000;

interface Props extends Omit<ComponentProps<typeof Link>, 'href' | 'onClick'> {
    /** A path on this site, without a query or hash. */
    href: string;
}

/**
 * A link whose page opens like the theme switch: as a circle growing out of
 * the link. Without the animation it is a normal link.
 */
export default function RevealLink({ href, ...rest }: Props) {
    const router = useRouter();

    const open = (event: MouseEvent<HTMLAnchorElement>) => {
        // Opening in a new tab or window, or saving: leave it to the browser.
        if (
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey ||
            !canReveal()
        ) {
            return;
        }
        event.preventDefault();
        revealFrom(event.currentTarget, () => {
            router.push(href);
            // Next sets the URL as it puts the page on screen.
            return waitUntil(
                () => window.location.pathname === href,
                MAX_WAIT_MS,
            );
        });
    };

    // Load the whole page ahead of the click, so the circle starts at once.
    return <Link prefetch {...rest} href={href} onClick={open} />;
}
