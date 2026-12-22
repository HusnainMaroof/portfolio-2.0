'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import Link from 'next/link';
import { useLenis } from 'lenis/react';
import {
    Briefcase,
    GitPullRequest,
    House,
    Layers,
    LayoutGrid,
    Send,
} from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';
import { GENERAL_INFO } from '@/lib/data';
import { cn } from '@/lib/utils';
import { BOX, FOCUS } from './box';

const SECTIONS = [
    { id: 'home', label: 'Home', short: 'Home', Icon: House },
    { id: 'projects', label: 'Projects', short: 'Projects', Icon: LayoutGrid },
    { id: 'experience', label: 'Experience', short: 'Work', Icon: Briefcase },
    {
        id: 'open-source',
        label: 'Open source',
        short: 'Open source',
        Icon: GitPullRequest,
    },
    { id: 'stack', label: 'Stack', short: 'Stack', Icon: Layers },
] as const;

/** Up to here the page counts as "Home". */
const HOME_END = 60;
/** Space kept above a section after jumping to it. */
const OFFSET = 24;

interface Props {
    /** Off the home page the sections are links back to it. */
    onHome?: boolean;
}

/**
 * Floats at the bottom of the screen: jumps to a section and switches the
 * theme. On wide screens it lies over the left column, so it needs the same
 * width and side space as the columns in SimpleHome and SimpleProject. Small
 * screens, where the info scrolls away, also get email.
 */
export default function Toolbar({ onHome = false }: Props) {
    const lenis = useLenis();
    const [active, setActive] = useState(onHome ? 0 : 1);
    const list = useRef<HTMLUListElement>(null);
    /** Where the marker lies: the labels are not equally wide. */
    const [marker, setMarker] = useState<{ x: number; width: number }>();
    /** Set while a click scrolls the page, so the marker goes straight there. */
    const jumping = useRef(false);

    useEffect(() => {
        const item = list.current?.children[active + 1] as HTMLElement;
        if (!item) return;
        const place = () =>
            setMarker({ x: item.offsetLeft, width: item.offsetWidth });
        place();
        // Late fonts and a turned phone move the items.
        const observer = new ResizeObserver(place);
        observer.observe(item);
        return () => observer.disconnect();
    }, [active]);

    useEffect(() => {
        if (!onHome) return;
        let frame = 0;
        const update = () => {
            frame = 0;
            if (jumping.current) return;
            let index = 0;
            if (window.scrollY > HOME_END) {
                SECTIONS.forEach(({ id }, i) => {
                    const top = document
                        .getElementById(id)
                        ?.getBoundingClientRect().top;
                    if (top !== undefined && top < window.innerHeight * 0.45) {
                        index = i;
                    }
                });
            }
            setActive(index);
        };
        const schedule = () => {
            if (!frame) frame = requestAnimationFrame(update);
        };
        const release = (event: Event) => {
            // Lenis moves the page in many small scrolls, each with its own
            // end; it reports the real one itself (see jump).
            if (event.type === 'scrollend' && lenis?.isScrolling) return;
            jumping.current = false;
            schedule();
        };
        update();
        window.addEventListener('scroll', schedule, { passive: true });
        window.addEventListener('resize', schedule);
        const ends = ['scrollend', 'wheel', 'touchstart', 'keydown'];
        ends.forEach((name) =>
            window.addEventListener(name, release, { passive: true }),
        );
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('scroll', schedule);
            window.removeEventListener('resize', schedule);
            ends.forEach((name) => window.removeEventListener(name, release));
        };
    }, [onHome, lenis]);

    const jump = (event: MouseEvent, index: number) => {
        // Off the home page, or opening in a new tab: a normal link.
        if (!onHome || event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        const section = document.getElementById(SECTIONS[index].id);
        const top =
            index === 0 || !section
                ? 0
                : Math.max(
                      HOME_END + 16,
                      window.scrollY +
                          section.getBoundingClientRect().top -
                          OFFSET,
                  );
        const still = window.matchMedia(
            '(prefers-reduced-motion: reduce)',
        ).matches;
        setActive(index);
        // Already there: no scroll, so no scrollend to release the marker.
        jumping.current = Math.abs(top - window.scrollY) > 1;
        if (lenis && !still) {
            lenis.scrollTo(top, {
                duration: 1.2,
                onComplete: () => {
                    jumping.current = false;
                },
            });
        } else {
            window.scrollTo({ top, behavior: still ? 'auto' : 'smooth' });
        }
    };

    const nav = (
        <nav
            aria-label="Sections"
            className={cn(
                BOX,
                'pointer-events-auto flex flex-1 items-center rounded-2xl p-1 shadow-lg shadow-black/25',
            )}
        >
            <ul ref={list} className="relative flex flex-1">
                <li
                    aria-hidden
                    style={{
                        width: marker?.width,
                        transform: `translateX(${marker?.x ?? 0}px)`,
                    }}
                    className={cn(
                        'absolute inset-y-0 left-0 rounded-xl bg-primary/15 transition-[transform,width] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none',
                        !marker && 'hidden',
                    )}
                />
                {SECTIONS.map(({ id, label, short, Icon }, index) => (
                    <li key={id} className="relative flex-auto">
                        <Link
                            href={id === 'home' ? '/' : `/#${id}`}
                            aria-label={label}
                            aria-current={
                                index === active ? 'location' : undefined
                            }
                            onClick={(event) => jump(event, index)}
                            className={cn(
                                'flex h-12 flex-col items-center justify-center gap-1 whitespace-nowrap rounded-xl px-1 text-[0.625rem] font-medium leading-none transition-colors',
                                FOCUS,
                                index === active
                                    ? 'text-primary'
                                    : 'text-muted-foreground hover:text-foreground',
                            )}
                        >
                            <Icon
                                aria-hidden
                                strokeWidth={1.8}
                                className="size-[1.125rem]"
                            />
                            <span className="max-[359px]:sr-only">{short}</span>
                        </Link>
                    </li>
                ))}
            </ul>
            <span aria-hidden className="mx-0.5 h-6 w-px bg-foreground/15" />
            <ThemeToggle
                size={40}
                className="shrink-0 rounded-xl bg-transparent text-muted-foreground hover:text-foreground"
            />
        </nav>
    );

    return (
        <div className="pointer-events-none fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-md items-center gap-2 px-3 lg:bottom-4 lg:left-[var(--side)] lg:right-auto lg:mx-0 lg:w-[17rem] lg:px-0 xl:w-[18rem] print:hidden">
            {nav}
            <a
                href={`mailto:${GENERAL_INFO.email}`}
                aria-label="Email me"
                className={cn(
                    'pointer-events-auto grid size-14 shrink-0 place-items-center rounded-2xl bg-foreground text-background shadow-lg shadow-black/25 transition-colors hover:bg-foreground/85 lg:hidden',
                    FOCUS,
                )}
            >
                <Send aria-hidden strokeWidth={1.8} className="size-5" />
            </a>
        </div>
    );
}
