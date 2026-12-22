import type { PullRequest, PullRequestState } from '@/lib/data';
import { cn } from '@/lib/utils';

const LABELS: Record<PullRequestState, string> = {
    merged: 'Merged',
    landed: 'Landed by maintainers',
    review: 'In review',
};

/** Pull request numbers by state, each a link to GitHub to verify it. */
export default function PullRequestLinks({
    prs = [],
    project,
    className,
}: {
    prs?: PullRequest[];
    project: string;
    className?: string;
}) {
    const states = (Object.keys(LABELS) as PullRequestState[]).filter((state) =>
        prs.some((pr) => pr.state === state),
    );
    if (states.length === 0) return null;

    return (
        <dl className={cn('flex flex-wrap gap-x-5 text-sm', className)}>
            {states.map((state) => (
                <div key={state} className="flex flex-wrap items-center gap-x-1">
                    <dt className="mr-1 text-muted-foreground print:text-neutral-600">
                        {LABELS[state]}
                    </dt>
                    {prs
                        .filter((pr) => pr.state === state)
                        .map((pr) => (
                            <dd key={pr.href}>
                                <a
                                    href={pr.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex min-h-9 items-center rounded-sm px-1 tabular-nums underline decoration-foreground/25 underline-offset-4 transition-colors hover:text-primary hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:min-h-7 print:min-h-0 print:text-black"
                                >
                                    <span className="sr-only">
                                        {`${project} pull request `}
                                    </span>
                                    #{pr.number}
                                    <span className="sr-only">
                                        , opens in a new tab
                                    </span>
                                </a>
                            </dd>
                        ))}
                </div>
            ))}
        </dl>
    );
}
