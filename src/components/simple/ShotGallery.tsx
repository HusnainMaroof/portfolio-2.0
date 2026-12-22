'use client';

import { useEffect, useRef, useState, type TouchEvent } from 'react';
import { flushSync } from 'react-dom';
import Image from 'next/image';
import type { ProjectPicture } from '@/content/simple';
import { cn } from '@/lib/utils';
import { FOCUS } from './box';

interface Props {
    /** The project's device picture. A plain screen is already in `shots`. */
    main: ProjectPicture;
    /** Names from SIMPLE_PROJECTS[slug].shots. */
    shots: readonly string[];
    title: string;
    /** Load the first picture straight away. */
    priority?: boolean;
    /** Extra classes for the big picture's frame. */
    frameClassName?: string;
    className?: string;
}

const SIZES = '(min-width: 1024px) 65vw, 100vw';
const REVEAL_MS = 700;
/** A finger has to travel this far sideways to change the picture. */
const SWIPE = 40;

const shotSrc = (shot: string) => `/projects/shots/${shot}.webp`;

/** `id` is new for every pick, so a picture that comes back loads again. */
interface Layer {
    id: number;
    index: number;
}

interface PictureProps {
    alt: string;
    priority: boolean;
    onReady?: () => void;
}

/** The device picture, always shown whole. */
function MainPicture({
    picture: { src, kind },
    alt,
    priority,
    onReady,
}: PictureProps & { picture: ProjectPicture }) {
    return (
        <>
            {kind === 'photo' && (
                // Its own background, blurred, fills the space at the sides.
                <Image
                    src={src}
                    alt=""
                    fill
                    sizes="200px"
                    draggable={false}
                    className="scale-125 object-cover blur-2xl"
                />
            )}
            <div
                className={cn(
                    'absolute',
                    kind === 'photo'
                        ? 'inset-y-0 left-1/2 aspect-[4/3] -translate-x-1/2 [mask-image:linear-gradient(to_right,transparent,#000_12%,#000_96%,transparent)]'
                        : 'inset-3 sm:inset-5',
                )}
            >
                <Image
                    src={src}
                    alt={alt}
                    fill
                    sizes={SIZES}
                    priority={priority}
                    loading={onReady && !priority ? 'eager' : undefined}
                    onLoad={onReady}
                    onError={onReady}
                    draggable={false}
                    className="object-contain"
                />
            </div>
        </>
    );
}

/**
 * One big picture and all of them small below it. The picked one grows over
 * the old one as a circle out of its small picture.
 */
export default function ShotGallery({
    main,
    shots,
    title,
    priority = false,
    className,
    frameClassName,
}: Props) {
    // null is the device picture.
    const pictures = main.kind === 'screen' ? shots : [null, ...shots];
    const count = pictures.length;

    const [shown, setShown] = useState<Layer>({ id: 0, index: 0 });
    /** The picked picture, until it covers the shown one. */
    const [next, setNext] = useState<Layer | null>(null);
    const picked = (next ?? shown).index;
    const lastId = useRef(0);

    const frame = useRef<HTMLDivElement>(null);
    const incoming = useRef<HTMLDivElement>(null);
    const strip = useRef<HTMLUListElement>(null);
    const animation = useRef<Animation | null>(null);
    const touch = useRef<{ x: number; y: number } | null>(null);

    useEffect(() => () => animation.current?.cancel(), []);

    const pick = (index: number) => {
        if (index === picked) return;
        // Picked again halfway: go on from the one that was growing.
        let base = shown;
        if (animation.current) {
            animation.current.cancel();
            animation.current = null;
            base = next ?? shown;
            setShown(base);
        }
        setNext(index === base.index ? null : { id: ++lastId.current, index });

        const list = strip.current;
        const small = list?.children[index] as HTMLElement | undefined;
        if (list && small) {
            list.scrollTo({
                left:
                    small.offsetLeft -
                    (list.clientWidth - small.offsetWidth) / 2,
                behavior: 'smooth',
            });
        }
    };

    /** Runs once the picked picture has loaded, so it never grows in empty. */
    const reveal = (picture: Layer) => {
        const layer = incoming.current;
        const box = frame.current?.getBoundingClientRect();
        const small =
            strip.current?.children[picture.index]?.getBoundingClientRect();
        if (!layer || !box || !small || animation.current) return;

        const done = () => {
            animation.current = null;
            flushSync(() => {
                setShown(picture);
                setNext(null);
            });
        };
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            done();
            return;
        }
        const x = small.left + small.width / 2 - box.left;
        const y = box.height;
        const radius = Math.hypot(Math.max(x, box.width - x), y);
        const run = layer.animate(
            [
                { clipPath: `circle(0px at ${x}px ${y}px)` },
                { clipPath: `circle(${radius}px at ${x}px ${y}px)` },
            ],
            {
                duration: REVEAL_MS,
                easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
                fill: 'forwards',
            },
        );
        animation.current = run;
        run.onfinish = () => {
            done();
            run.cancel();
        };
    };

    const onTouchEnd = (event: TouchEvent) => {
        const start = touch.current;
        touch.current = null;
        if (!start) return;
        const { clientX, clientY } = event.changedTouches[0];
        const by = clientX - start.x;
        if (Math.abs(by) < SWIPE || Math.abs(by) < Math.abs(clientY - start.y))
            return;
        pick((picked + (by < 0 ? 1 : -1) + count) % count);
    };

    return (
        <section aria-label={`Screens of ${title}`} className={className}>
            <div
                ref={frame}
                onTouchStart={({ touches }) => {
                    const { clientX, clientY } = touches[0];
                    touch.current = { x: clientX, y: clientY };
                }}
                onTouchEnd={onTouchEnd}
                className={cn(
                    'relative isolate aspect-[16/10] w-full touch-pan-y overflow-hidden rounded-2xl border border-foreground/10',
                    frameClassName,
                )}
            >
                {(next === null ? [shown] : [shown, next]).map((layer) => {
                    const { id, index } = layer;
                    const shot = pictures[index];
                    const isNext = layer === next;
                    const props: PictureProps = {
                        alt: `${title}, screen ${index + 1} of ${count}`,
                        priority: priority && index === 0,
                        onReady: isNext ? () => reveal(layer) : undefined,
                    };
                    return (
                        <div
                            key={id}
                            ref={isNext ? incoming : undefined}
                            // Hidden until it has loaded.
                            style={
                                isNext ? { clipPath: 'circle(0px)' } : undefined
                            }
                            className="absolute inset-0 overflow-hidden bg-[color-mix(in_oklab,hsl(var(--foreground))_4%,hsl(var(--background)))]"
                        >
                            {shot === null ? (
                                <MainPicture picture={main} {...props} />
                            ) : (
                                <Image
                                    src={shotSrc(shot)}
                                    alt={props.alt}
                                    fill
                                    sizes={SIZES}
                                    priority={props.priority}
                                    loading={
                                        isNext && !props.priority
                                            ? 'eager'
                                            : undefined
                                    }
                                    onLoad={props.onReady}
                                    onError={props.onReady}
                                    draggable={false}
                                    className="object-cover object-top"
                                />
                            )}
                        </div>
                    );
                })}
            </div>

            <ul
                ref={strip}
                className="no-scrollbar relative -mx-1 mt-2 flex gap-2 overflow-x-auto overscroll-x-contain p-1"
            >
                {pictures.map((shot, index) => (
                    <li
                        key={shot ?? 'main'}
                        className="min-w-[4.5rem] max-w-[5.5rem] flex-1 sm:min-w-12"
                    >
                        <button
                            type="button"
                            aria-label={`Show screen ${index + 1} of ${count}`}
                            aria-pressed={index === picked}
                            onClick={() => pick(index)}
                            className={cn(
                                'relative block h-12 w-full overflow-hidden rounded-xl border transition duration-300',
                                FOCUS,
                                index === picked
                                    ? 'border-primary ring-1 ring-primary'
                                    : 'border-foreground/15 opacity-55 hover:opacity-100',
                            )}
                        >
                            <Image
                                src={shot === null ? main.src : shotSrc(shot)}
                                alt=""
                                fill
                                sizes="96px"
                                draggable={false}
                                className={
                                    shot === null && main.kind === 'cutout'
                                        ? 'object-contain p-1'
                                        : 'object-cover object-top'
                                }
                            />
                        </button>
                    </li>
                ))}
            </ul>
        </section>
    );
}
