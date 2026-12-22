'use client';

import Link from 'next/link';
import { useConsent } from '@/components/analytics/useConsent';
import { clearTrackerCookies, saveConsent } from '@/lib/consent';

const BUTTON =
    'inline-flex min-h-11 flex-1 items-center justify-center rounded-full px-5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

/** Asks once whether the visit may be tracked. The answer lasts a year. */
export default function CookiePopup() {
    if (useConsent() !== null) return null;

    return (
        // Clear of the simple UI's toolbar, until there is room beside it.
        <section
            aria-label="Cookies"
            className="fixed inset-x-3 bottom-[max(5.75rem,calc(env(safe-area-inset-bottom)+4.75rem))] z-[65] rounded-2xl border border-foreground/10 bg-background p-5 text-foreground shadow-xl shadow-black/25 sm:left-auto sm:right-4 sm:w-[340px] xl:bottom-4 print:hidden"
        >
            <h2 className="text-base font-semibold">Can I use cookies?</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                They show me which pages people visit and what they click.{' '}
                <Link
                    href="/privacy"
                    className="rounded-sm text-foreground underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                    Read more
                </Link>
            </p>
            <div className="mt-4 flex gap-2">
                <button
                    type="button"
                    onClick={() => {
                        // Left from visits before this popup existed.
                        clearTrackerCookies();
                        saveConsent('no');
                    }}
                    className={`${BUTTON} border border-foreground/15 hover:border-foreground/30 hover:bg-foreground/[0.05]`}
                >
                    Decline
                </button>
                <button
                    type="button"
                    onClick={() => saveConsent('yes')}
                    className={`${BUTTON} bg-foreground text-background hover:bg-foreground/85`}
                >
                    Accept
                </button>
            </div>
        </section>
    );
}
