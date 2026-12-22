import type { ProjectFact } from '@/content/simple';
import { cn } from '@/lib/utils';

/**
 * Three facts side by side: the short answer big, what it means below. On
 * phones each is one line, which leaves the room to the picture.
 */
export default function ProjectFacts({
    facts,
    className,
}: {
    facts: readonly ProjectFact[];
    className?: string;
}) {
    return (
        <dl
            className={cn(
                'grid gap-y-1.5 sm:grid-cols-3 sm:divide-x sm:divide-foreground/10 md:gap-x-0 md:gap-y-1.5',
                className,
            )}
        >
            {facts.map(({ value, label }) => (
                <div
                    key={value}
                    className="flex flex-row-reverse items-baseline justify-end gap-x-2 sm:flex-col-reverse sm:items-stretch sm:px-5 sm:first:pl-0 sm:last:pr-0"
                >
                    <dt className="text-[0.8125rem] leading-snug text-muted-foreground">
                        {label}
                    </dt>
                    <dd className="shrink-0 text-base sm:text-lg font-semibold tabular-nums leading-snug tracking-tight">
                        {value}
                    </dd>
                </div>
            ))}
        </dl>
    );
}
