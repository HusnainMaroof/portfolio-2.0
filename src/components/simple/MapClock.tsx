'use client';

import { useEffect, useState } from 'react';

const REFRESH_MS = 30_000;
/** Pakistan is UTC+5 all year. */
const OFFSET_MINUTES = 5 * 60;

const FORMAT = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Karachi',
    hour: '2-digit',
    minute: '2-digit',
});

/** How the time in Islamabad compares with the visitor's own. */
function compare(now: Date): string {
    const minutes = OFFSET_MINUTES + now.getTimezoneOffset();
    if (minutes === 0) return 'Same time as you';
    const hours = Math.abs(minutes) / 60;
    const gap =
        hours < 1
            ? `${Math.abs(minutes)} minutes`
            : `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
    return `${gap} ${minutes > 0 ? 'ahead of' : 'behind'} you`;
}

/** Empty until mounted, so it never mismatches the server. */
export default function MapClock() {
    const [now, setNow] = useState<Date | null>(null);

    useEffect(() => {
        const update = () => setNow(new Date());
        update();
        const timer = window.setInterval(update, REFRESH_MS);
        return () => window.clearInterval(timer);
    }, []);

    return (
        <div className="flex min-h-5 flex-wrap items-baseline gap-x-2 text-[0.8125rem] leading-5 text-muted-foreground">
            {now && (
                <>
                    <span className="font-medium tabular-nums text-foreground">
                        {FORMAT.format(now)}
                    </span>
                    <span>{compare(now)}</span>
                </>
            )}
        </div>
    );
}
