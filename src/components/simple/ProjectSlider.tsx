'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { SIMPLE_PROJECTS } from '@/content/simple';
import { PROJECTS } from '@/lib/data';
import { cn } from '@/lib/utils';
import { BOX, FOCUS } from './box';
import DevicePicture from './DevicePicture';
import SliderDots from './SliderDots';
import { useSlider } from './useSlider';

const COUNT = PROJECTS.length;
const NAMES = PROJECTS.map(({ title }) => title);

const ACTION = `inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors sm:min-h-10 ${FOCUS}`;

/** Every project, one at a time. Moves by itself until someone takes over. */
export default function ProjectSlider({ className }: { className?: string }) {
    const slider = useSlider(COUNT);

    return (
        <section
            aria-label="Featured projects"
            aria-roledescription="carousel"
            {...slider.hold}
            className={cn(BOX, className)}
        >
            <ul
                ref={slider.track}
                onScroll={slider.onScroll}
                className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
            >
                {[...PROJECTS, PROJECTS[0]].map((project, index) => {
                    const copy = index === COUNT;
                    const { line, picture } = SIMPLE_PROJECTS[project.slug];
                    return (
                        <li
                            key={copy ? 'copy' : project.slug}
                            inert={copy}
                            aria-label={
                                copy ? undefined : `${index + 1} of ${COUNT}`
                            }
                            className="flex w-full shrink-0 snap-start snap-always flex-col sm:flex-row-reverse"
                        >
                            <Link
                                href={`/projects/${project.slug}`}
                                tabIndex={-1}
                                aria-hidden
                                draggable={false}
                                className="relative aspect-[16/10] shrink-0 overflow-hidden sm:aspect-auto sm:min-h-[21rem] sm:w-[60%]"
                            >
                                <DevicePicture
                                    picture={picture}
                                    title={project.title}
                                    priority={index === 0}
                                />
                            </Link>
                            <div className="flex flex-1 flex-col px-5 pb-[4.75rem] pt-3 sm:justify-center sm:pl-7 sm:pr-4 sm:pt-7">
                                <h2 className="text-2xl font-semibold leading-tight tracking-tight xl:text-[1.75rem]">
                                    {project.title}
                                </h2>
                                <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted-foreground">
                                    {line}
                                </p>
                                <div className="mt-5 flex flex-wrap gap-2">
                                    <Link
                                        href={`/projects/${project.slug}`}
                                        className={`${ACTION} bg-foreground text-background hover:bg-foreground/85`}
                                    >
                                        Case study
                                        <span className="sr-only">
                                            {` of ${project.title}`}
                                        </span>
                                    </Link>
                                    {project.liveUrl && (
                                        <a
                                            href={project.liveUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className={`${ACTION} border border-foreground/15 hover:border-foreground/30 hover:bg-foreground/[0.06]`}
                                        >
                                            Live site
                                            <ArrowUpRight
                                                aria-hidden
                                                className="size-3.5 text-muted-foreground"
                                            />
                                            <span className="sr-only">
                                                {` of ${project.title}, opens in a new tab`}
                                            </span>
                                        </a>
                                    )}
                                </div>
                            </div>
                        </li>
                    );
                })}
            </ul>

            <SliderDots
                slider={slider}
                names={NAMES}
                className="absolute bottom-4 left-3 sm:bottom-5 sm:left-5"
            />
        </section>
    );
}
