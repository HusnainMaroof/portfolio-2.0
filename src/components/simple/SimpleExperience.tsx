import { ChevronDown } from 'lucide-react';
import { SIMPLE_EXPERIENCE } from '@/content/simple';
import { MY_EXPERIENCE } from '@/lib/data';
import { cn } from '@/lib/utils';

export default function SimpleExperience() {
    return (
        <section id="experience" aria-labelledby="experience-title">
            <div className="mb-5 flex items-baseline justify-between">
                <h2 id="experience-title" className="font-name text-3xl italic">
                    Experience
                </h2>
            </div>

            {/* ml-[5px]: the dots sit on the line, so half of one sticks out. */}
            <ol className="relative ml-[5px] space-y-8 border-l border-foreground/10 pl-6">
                {MY_EXPERIENCE.map((job) => (
                    <li key={job.company} className="relative">
                        {/* The solid backing hides the line behind the dot. */}
                        <span
                            aria-hidden="true"
                            className="absolute -left-[29.5px] top-[7px] rounded-full bg-background"
                        >
                            <span
                                className={cn(
                                    'block size-2.5 rounded-full',
                                    job.duration.endsWith('Present')
                                        ? 'bg-primary'
                                        : 'bg-foreground/30',
                                )}
                            />
                        </span>

                        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                            <h3 className="font-semibold">{job.company}</h3>
                            <span className="text-sm tabular-nums text-muted-foreground">
                                {job.duration}
                            </span>
                        </div>
                        <p className="text-sm text-muted-foreground">
                            {job.title}
                        </p>
                        {SIMPLE_EXPERIENCE[job.company] && (
                            <p className="mt-2 text-[0.9375rem] leading-relaxed">
                                {SIMPLE_EXPERIENCE[job.company]}
                            </p>
                        )}

                        <details className="group mt-1">
                            <summary className="flex min-h-11 w-fit list-none items-center gap-1 rounded-sm text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary [&::-webkit-details-marker]:hidden">
                                More details
                                <span className="sr-only">
                                    {` about ${job.company}`}
                                </span>
                                <ChevronDown
                                    aria-hidden="true"
                                    className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none"
                                />
                            </summary>
                            <ul className="list-disc space-y-2 pb-1 pl-5 pt-1 text-sm leading-relaxed text-muted-foreground marker:text-foreground/30">
                                {job.highlights.map((highlight) => (
                                    <li key={highlight}>{highlight}</li>
                                ))}
                            </ul>
                        </details>
                    </li>
                ))}
            </ol>
        </section>
    );
}
