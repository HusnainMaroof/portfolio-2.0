import { ArrowUpRight, ChevronDown } from 'lucide-react';
import PullRequestLinks from '@/components/PullRequestLinks';
import { MERGED_COUNT, OPEN_SOURCE } from '@/lib/data';
import { cn } from '@/lib/utils';

const VISIBLE = 6;

function OpenSourceRow({ item }: { item: (typeof OPEN_SOURCE)[number] }) {
    return (
        <li className="py-3 sm:py-4">
            <div className="flex flex-wrap items-center justify-between gap-x-4">
                <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group/link inline-flex min-h-11 items-center gap-1 rounded-sm font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:min-h-0"
                >
                    {item.project}
                    <span className="sr-only">, opens in a new tab</span>
                    <ArrowUpRight
                        aria-hidden="true"
                        className="size-4 text-muted-foreground transition-colors group-hover/link:text-foreground"
                    />
                </a>
                <span
                    className={cn(
                        'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium',
                        item.group === 'merged'
                            ? 'bg-primary/15 text-primary'
                            : 'bg-foreground/[0.07]',
                    )}
                >
                    {item.status}
                </span>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {item.summary}
            </p>
            <PullRequestLinks
                prs={item.prs}
                project={item.project}
                className="mt-1.5"
            />
        </li>
    );
}

export default function SimpleOpenSource() {
    const visible = OPEN_SOURCE.slice(0, VISIBLE);
    const rest = OPEN_SOURCE.slice(VISIBLE);

    return (
        <section id="open-source" aria-labelledby="open-source-title">
            <div className="mb-5 flex items-baseline justify-between">
                <h2
                    id="open-source-title"
                    className="font-name text-3xl italic"
                >
                    Open source
                </h2>
                <span className="text-sm tabular-nums text-muted-foreground">
                    {MERGED_COUNT} merged pull requests
                </span>
            </div>

            <ul className="divide-y divide-foreground/10 border-y border-foreground/10">
                {visible.map((item) => (
                    <OpenSourceRow key={item.href} item={item} />
                ))}
            </ul>

            {rest.length > 0 && (
                <details className="group">
                    <summary className="mt-1 flex min-h-11 w-fit list-none items-center gap-1 rounded-sm text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary [&::-webkit-details-marker]:hidden">
                        <span className="group-open:hidden">Show all</span>
                        <span className="hidden group-open:inline">
                            Show less
                        </span>
                        <ChevronDown
                            aria-hidden="true"
                            className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none"
                        />
                    </summary>
                    <ul className="mt-1 divide-y divide-foreground/10 border-y border-foreground/10">
                        {rest.map((item) => (
                            <OpenSourceRow key={item.href} item={item} />
                        ))}
                    </ul>
                </details>
            )}
        </section>
    );
}
