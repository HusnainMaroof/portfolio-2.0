'use client';

import type { FormEvent } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeftRight } from 'lucide-react';
import { canReveal, revealFrom } from '@/lib/reveal';
import type { UiMode } from '@/lib/ui-mode';
import { waitUntil } from '@/lib/wait-until';

/** Browsers give up on a view transition after 4 seconds. */
const MAX_WAIT_MS = 3500;

/**
 * Switches between the two UIs. On the home page the other UI opens like the
 * theme switch, as a circle growing out of the button. Everywhere else, and
 * without JavaScript, it is a plain form that reloads the page.
 */
export default function UiSwitch({
    to,
    className,
}: {
    to: UiMode;
    className?: string;
}) {
    const router = useRouter();
    const onHome = usePathname() === '/';

    const swap = async () => {
        const root = document.documentElement;
        const body = new FormData();
        body.set('ui', to);
        // app/template.tsx skips its page wipe meanwhile.
        root.dataset.uiSwitching = '';
        try {
            // The answer is a redirect home, which this page doesn't need.
            await fetch('/api/ui', { method: 'POST', body, redirect: 'manual' });
            window.scrollTo(0, 0);
            router.refresh();
            await waitUntil(() => root.dataset.ui === to, MAX_WAIT_MS);
        } catch (error) {
            window.location.assign('/');
            throw error;
        } finally {
            delete root.dataset.uiSwitching;
        }
    };

    const submit = (event: FormEvent<HTMLFormElement>) => {
        if (!onHome || !canReveal()) return;
        event.preventDefault();
        revealFrom(event.currentTarget, swap);
    };

    return (
        <form
            method="post"
            action="/api/ui"
            onSubmit={submit}
            className={className}
        >
            <input type="hidden" name="ui" value={to} />
            <button
                type="submit"
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-foreground/15 bg-background px-4 text-sm font-medium text-foreground transition-colors hover:border-foreground/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
                <ArrowLeftRight size={14} aria-hidden />
                {to === 'classic' ? 'See old UI' : 'See new UI'}
            </button>
        </form>
    );
}
