import Image from 'next/image';
import { SIMPLE_VIDEO, VIDEO_REEL } from '@/content/simple';
import { cn } from '@/lib/utils';
import { BOX } from './box';

/**
 * The tall box: plays SIMPLE_VIDEO, or, while there is none, a slow reel of
 * project screens.
 */
export default function VideoBox({ className }: { className?: string }) {
    if (SIMPLE_VIDEO) {
        return (
            <section
                aria-label="Video"
                className={cn(BOX, 'min-h-52', className)}
            >
                <video
                    src={SIMPLE_VIDEO.src}
                    poster={SIMPLE_VIDEO.poster}
                    aria-label={SIMPLE_VIDEO.label}
                    controls
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    className="absolute inset-0 size-full object-cover"
                />
            </section>
        );
    }

    return (
        <div aria-hidden className={cn(BOX, 'group min-h-52', className)}>
            {/* Two copies: the loop restarts where the second one begins. */}
            <div className="reel absolute inset-x-0 top-0 group-hover:[animation-play-state:paused]">
                {[...VIDEO_REEL, ...VIDEO_REEL].map((src, index) => (
                    <div key={index} className="px-2.5 pt-2.5 sm:px-3 sm:pt-3">
                        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
                            <Image
                                src={src}
                                alt=""
                                fill
                                sizes="(min-width: 1024px) 280px, 50vw"
                                className="object-cover object-top"
                            />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
