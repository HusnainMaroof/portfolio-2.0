'use client';

import { useActionState, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type { UiMode } from '@/lib/ui-mode';
import { cn } from '@/lib/utils';
import { setDefaultUi, type UiSettingState } from './actions';

const INITIAL: UiSettingState = { status: 'idle', message: null };

const OPTIONS: { value: UiMode; title: string; line: string }[] = [
    {
        value: 'simple',
        title: 'New UI',
        line: 'One simple page: profile, projects, experience.',
    },
    {
        value: 'classic',
        title: 'Old UI',
        line: 'The animated site with the particle portrait and Onee.',
    },
];

/** Picks the UI new visitors see first. */
export default function DefaultUiForm({ current }: { current: UiMode }) {
    const [state, action, pending] = useActionState(setDefaultUi, INITIAL);
    const [picked, setPicked] = useState(current);

    // React resets the form after every action. A failed save should keep the
    // card that was picked, so Save can simply be pressed again.
    const selected = state.status === 'error' ? picked : current;

    return (
        <form action={action}>
            <fieldset>
                <legend className="sr-only">Default UI</legend>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-3">
                    {OPTIONS.map((option) => (
                        <label key={option.value} className="relative block">
                            <input
                                type="radio"
                                name="ui"
                                value={option.value}
                                defaultChecked={option.value === selected}
                                onChange={() => setPicked(option.value)}
                                className="peer sr-only"
                            />
                            <span className="block h-full rounded-xl border border-border bg-foreground/[0.02] p-4 transition-colors hover:border-foreground/30 peer-checked:border-primary peer-checked:bg-primary/[0.06] peer-focus-visible:ring-2 peer-focus-visible:ring-primary">
                                <span className="flex min-h-6 items-center justify-between gap-2">
                                    <span className="text-sm font-semibold text-foreground">
                                        {option.title}
                                    </span>
                                    {option.value === current && (
                                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                                            Live now
                                        </span>
                                    )}
                                </span>
                                <span className="mt-1 block text-sm text-muted-foreground">
                                    {option.line}
                                </span>
                            </span>
                        </label>
                    ))}
                </div>
            </fieldset>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                <button
                    type="submit"
                    disabled={pending}
                    className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-wait disabled:opacity-60"
                >
                    {pending && (
                        <Loader2
                            size={14}
                            className="animate-spin"
                            aria-hidden
                        />
                    )}
                    Save
                </button>
                <p
                    aria-live="polite"
                    className={cn(
                        'min-w-0 flex-1 text-sm',
                        state.status === 'error'
                            ? 'text-red-500'
                            : 'text-muted-foreground',
                    )}
                >
                    {state.message}
                </p>
            </div>
        </form>
    );
}
