import { ArrowUpRight } from 'lucide-react';
import type { ContributionDay } from '@/lib/contributions';
import { getContributions } from '@/lib/server/contributions';
import { HERO } from '@/content/hero';
import { cn } from '@/lib/utils';
import { BOX } from './box';

const LEVEL_CLASS: Record<ContributionDay['level'], string> = {
    0: 'bg-foreground/[0.07]',
    1: 'bg-primary/30',
    2: 'bg-primary/50',
    3: 'bg-primary/75',
    4: 'bg-primary',
};

const GITHUB = HERO.socials.find(({ label }) => label === 'GitHub')?.href;

/** Columns: fixed on small screens, where the year scrolls; filling the card from lg. */
const COLUMNS =
    'grid w-max shrink-0 gap-[2px] md:gap-[2px] grid-cols-[repeat(var(--weeks),10px)] lg:w-full lg:grid-cols-[repeat(var(--weeks),minmax(0,1fr))] xl:gap-[3px]';

const monthOf = (date: string) =>
    new Date(date).toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });

/** A year of work, straight from GitHub. */
export default async function SimpleActivity({
    className,
}: {
    className?: string;
}) {
    const data = await getContributions();
    if (!data) return null;

    const count = data.total.toLocaleString('en-US');
    const noun = data.total === 1 ? 'contribution' : 'contributions';
    // Date-only strings parse as UTC, so read the weekday in UTC too.
    const leadingBlanks = new Date(data.days[0].date).getUTCDay();
    const weeks = Math.ceil((leadingBlanks + data.days.length) / 7);

    // Each month's name goes under the week holding its first day.
    const months = data.days.flatMap(({ date }, index) =>
        date.endsWith('-01')
            ? [
                  {
                      date,
                      name: monthOf(date),
                      week: Math.floor((leadingBlanks + index) / 7) + 1,
                  },
              ]
            : [],
    );

    return (
        <section
            id="activity"
            aria-labelledby="activity-title"
            className={cn(BOX, 'flex flex-col justify-between p-5', className)}
        >
            <div className="mb-2.5 flex items-start justify-between gap-4">
                <h2
                    id="activity-title"
                    className="text-2xl font-semibold tabular-nums leading-9 tracking-tight lg:text-4xl"
                >
                    {count}{' '}
                    <span className="block text-sm font-normal leading-5 tracking-normal text-muted-foreground sm:max-lg:inline lg:mt-1">
                        {noun} in 12 months
                    </span>
                </h2>
                {GITHUB && (
                    <a
                        href={GITHUB}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-foreground/15 px-4 text-sm font-medium transition-colors hover:border-foreground/30 hover:bg-foreground/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:min-h-9 sm:px-3.5 sm:text-[0.8125rem]"
                    >
                        GitHub
                        <ArrowUpRight
                            aria-hidden
                            className="size-3.5 text-muted-foreground transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                        />
                    </a>
                )}
            </div>

            {/* flex-row-reverse starts the scroll at the right, on the latest
                weeks; mr-auto keeps the calendar left when it all fits. */}
            <div className="no-scrollbar flex flex-row-reverse overflow-x-auto">
                <div
                    role="img"
                    aria-label={`GitHub calendar: ${count} ${noun} in the last 12 months`}
                    style={{ '--weeks': weeks } as React.CSSProperties}
                    className="mr-auto lg:w-full"
                >
                    <div className={cn(COLUMNS, 'grid-flow-col grid-rows-7')}>
                        {Array.from({ length: leadingBlanks }, (_, index) => (
                            <span key={`blank-${index}`} />
                        ))}
                        {data.days.map((day) => (
                            <span
                                key={day.date}
                                className={cn(
                                    'aspect-square rounded-[2px]',
                                    LEVEL_CLASS[day.level],
                                )}
                            />
                        ))}
                    </div>
                    <div
                        className={cn(
                            COLUMNS,
                            'mt-2 h-4 text-[0.6875rem] leading-4 text-muted-foreground',
                        )}
                    >
                        {months.map(({ date, name, week }) => (
                            <span
                                key={date}
                                style={{ gridColumnStart: week }}
                                className={cn(
                                    'row-start-1 w-0 whitespace-nowrap',
                                    // No room for the name at the very end.
                                    week > weeks - 2 && 'hidden',
                                )}
                            >
                                {name}
                            </span>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}
