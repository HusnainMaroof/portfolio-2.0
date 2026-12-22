'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import { CONTACT_NEEDS } from '@/content/simple';
import { GENERAL_INFO } from '@/lib/data';
import { cn } from '@/lib/utils';
import { FOCUS } from './box';

const COPIED_MS = 2000;
const { email } = GENERAL_INFO;

/** Pick what you need, and the email to Husnain is started for you. */
export default function ContactLetter() {
    const [picked, setPicked] = useState(0);
    const [copied, setCopied] = useState(false);
    const timer = useRef(0);

    useEffect(() => () => window.clearTimeout(timer.current), []);

    const { subject, need } = CONTACT_NEEDS[picked];
    const body = `Hi Husnain,\r\n\r\nI need ${need}.\r\n\r\n`;
    const href = `mailto:${email}?subject=${encodeURIComponent(
        subject,
    )}&body=${encodeURIComponent(body)}`;

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(email);
        } catch {
            // Not allowed here; the address is on the page to select.
            return;
        }
        setCopied(true);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopied(false), COPIED_MS);
    };

    return (
        <div className="grid gap-10 md:gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] xl:items-center xl:gap-12">
            <div>
                <h2
                    id="contact-title"
                    className="font-name text-6xl font-normal italic leading-none sm:text-7xl"
                >
                    Let&apos;s talk
                </h2>
                <p className="mt-5 max-w-md text-lg leading-relaxed text-muted-foreground">
                    Have a project in mind? Tell me what you need and I will
                    reply.
                </p>

                <fieldset className="mt-8">
                    <legend className="text-sm font-medium">I need</legend>
                    <div className="mt-3 flex flex-wrap gap-2">
                        {CONTACT_NEEDS.map(({ label }, index) => (
                            <button
                                key={label}
                                type="button"
                                aria-pressed={index === picked}
                                onClick={() => setPicked(index)}
                                className={cn(
                                    'min-h-11 rounded-full border px-4 text-sm font-medium transition-colors',
                                    FOCUS,
                                    index === picked
                                        ? 'border-primary bg-primary/15 text-primary'
                                        : 'border-foreground/15 hover:border-foreground/30 hover:bg-foreground/[0.06]',
                                )}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                </fieldset>
            </div>

            <div className="rounded-2xl border border-foreground/10 bg-background shadow-lg shadow-black/20">
                <dl className="divide-y divide-foreground/10 border-b border-foreground/10 text-sm">
                    <div className="flex min-h-12 items-center gap-3 pl-5 pr-2">
                        <dt className="shrink-0 text-muted-foreground sm:w-14">
                            To
                        </dt>
                        <dd className="flex min-w-0 flex-1 items-center justify-between gap-1">
                            <span className="min-w-0 select-all break-all max-sm:text-[0.8125rem]">
                                {email}
                            </span>
                            <button
                                type="button"
                                onClick={copy}
                                aria-label="Copy the email address"
                                className={cn(
                                    'grid size-11 shrink-0 place-items-center rounded-xl text-muted-foreground transition-colors hover:text-foreground',
                                    FOCUS,
                                )}
                            >
                                {copied ? (
                                    <Check
                                        aria-hidden
                                        className="size-4 text-primary"
                                    />
                                ) : (
                                    <Copy aria-hidden className="size-4" />
                                )}
                            </button>
                        </dd>
                    </div>
                    <div className="flex min-h-12 items-center gap-3 px-5">
                        <dt className="w-14 shrink-0 text-muted-foreground">
                            Subject
                        </dt>
                        <dd className="font-medium">{subject}</dd>
                    </div>
                </dl>
                <div className="p-5">
                    <div className="min-h-24 text-[0.9375rem] leading-relaxed">
                        <p>Hi Husnain,</p>
                        <p className="mt-2">
                            I need {/* A new key restarts the animation. */}
                            <span
                                key={picked}
                                className="inline-block font-medium text-primary motion-safe:[animation:intro-rise_350ms_cubic-bezier(0.23,1,0.32,1)]"
                            >
                                {need}
                            </span>
                            .
                        </p>
                    </div>
                    <a
                        href={href}
                        className={cn(
                            'mt-4 flex min-h-12 items-center justify-center gap-2 rounded-full bg-foreground px-5 text-[0.9375rem] font-medium text-background transition-colors hover:bg-foreground/85',
                            FOCUS,
                        )}
                    >
                        Finish it in your email app
                        <ArrowUpRight aria-hidden className="size-4" />
                    </a>
                </div>
            </div>
            <span role="status" className="sr-only">
                {copied ? 'Email address copied' : ''}
            </span>
        </div>
    );
}
