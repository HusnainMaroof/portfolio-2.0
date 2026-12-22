import Image from 'next/image';
import type { ProjectPicture } from '@/content/simple';

/** Fills its side of the slide; each kind of picture sits there its own way. */
export default function DevicePicture({
    picture: { src, kind },
    title,
    priority,
}: {
    picture: ProjectPicture;
    title: string;
    priority: boolean;
}) {
    const image = (fit: string) => (
        <Image
            src={src}
            alt={`${title} on screen`}
            fill
            sizes="(min-width: 1024px) 560px, 100vw"
            priority={priority}
            draggable={false}
            className={fit}
        />
    );

    if (kind === 'photo') {
        // Fades into the box instead of ending in a hard edge.
        return (
            <div className="absolute inset-0 sm:[mask-image:linear-gradient(to_right,transparent,#000_22%)]">
                {image('object-cover object-[50%_35%]')}
            </div>
        );
    }
    if (kind === 'screen') {
        return (
            <div className="absolute inset-x-[8%] -bottom-2 top-[12%] overflow-hidden rounded-t-xl shadow-lg shadow-black/25 ring-1 ring-foreground/10 sm:left-0">
                {image('object-cover object-top')}
            </div>
        );
    }
    return (
        <div className="absolute inset-4 sm:left-0">
            {image('object-contain')}
        </div>
    );
}
