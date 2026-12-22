'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useConsent } from '@/components/analytics/useConsent';
import { clearTrackerCookies, saveConsent } from '@/lib/consent';

/** Switches all visitor tracking off or on for this browser. */
export default function OptOutButton({ initialOptOut }: { initialOptOut: boolean }) {
    const consent = useConsent();
    const [blocked, setBlocked] = useState(initialOptOut);
    const optOut = blocked || consent !== 'yes';
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);

    const toggle = async () => {
        setBusy(true);
        setFailed(false);
        try {
            const res = await fetch('/api/optout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ optOut: !optOut }),
            });
            const data = res.ok ? await res.json() : null;
            if (!data?.ok) {
                setFailed(true);
                return;
            }
            setBlocked(data.optOut);
            saveConsent(data.optOut ? 'no' : 'yes');
            if (data.optOut) {
                // Google Analytics and Hotjar can't be stopped once loaded:
                // remove their cookies and start the page without them.
                clearTrackerCookies();
                window.location.reload();
            }
        } catch {
            setFailed(true);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="rounded-2xl border border-border/60 bg-background-light/70 p-5 sm:p-6">
            <p className="text-sm text-foreground" aria-live="polite">
                {optOut
                    ? 'Tracking is off for this browser. Your visits are not recorded.'
                    : 'Tracking is on for this browser.'}
            </p>
            <button
                type="button"
                onClick={toggle}
                disabled={busy}
                className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-foreground px-4 text-sm font-medium text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-wait disabled:opacity-60"
            >
                {busy && <Loader2 size={14} className="animate-spin" aria-hidden />}
                {optOut ? 'Turn tracking on' : 'Stop tracking me'}
            </button>
            {failed && (
                <p className="mt-3 text-xs text-red-500">That did not work. Please try again.</p>
            )}
        </div>
    );
}
