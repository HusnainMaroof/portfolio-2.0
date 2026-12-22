import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import { GENERAL_INFO } from '@/lib/data';
import OptOutButton from './OptOutButton';

export const metadata: Metadata = {
    title: 'Privacy',
    description:
        'What this portfolio records about visits, why, how long it is kept, and how to turn it off.',
    alternates: { canonical: '/privacy' },
};

// Reads the opt-out cookie, so the button shows the right state.
export const dynamic = 'force-dynamic';

const UPDATED = '22 December 2026';

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
    <section className="border-t border-border/50 py-8 md:py-10">
        <h2 className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{title}</h2>
        <div className="mt-4 space-y-3 text-base leading-relaxed text-foreground/90 [&_li]:pl-1 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
            {children}
        </div>
    </section>
);

export default async function PrivacyPage() {
    const optedOut = (await cookies()).get('notrack')?.value === '1';

    return (
        <section className="page-container min-h-[100svh] pb-24 pt-36 md:pt-44">
            <div className="max-w-[720px]">
                <h1 className="font-name text-[clamp(3.5rem,9vw,8rem)] font-normal leading-[0.9] tracking-[-0.025em] text-foreground">
                    <em className="italic">Privacy</em>
                </h1>
                <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
                    This is a personal portfolio. It counts visits so I can see
                    what people read and whether my links reach the right
                    people. It only does so if you accept cookies. It never asks
                    for your name or email, and nothing is sold or shared for
                    advertising.
                </p>
                <p className="mt-3 text-xs uppercase tracking-[0.16em] text-muted-foreground">
                    Last updated {UPDATED}
                </p>

                <div className="mt-12">
                    <Section title="What is recorded">
                        <p>Nothing about your visit is recorded until you press Accept. After that:</p>
                        <ul>
                            <li>The pages you open, how long each was on screen and how far you scrolled.</li>
                            <li>Links you click on the site, such as email, LinkedIn, GitHub, the resume or a project.</li>
                            <li>The site that sent you here, or the tag of a link I shared with you (for example <code>?ref=</code>).</li>
                            <li>Your country and city, your device type, browser and operating system.</li>
                            <li>
                                The organisation that owns the network you browse from (for example a company
                                or an internet provider), looked up once through ipinfo.io.
                            </li>
                            <li>A note you pin on the wall or a star rating, if you choose to leave one.</li>
                        </ul>
                    </Section>

                    <Section title="Your IP address">
                        <p>
                            Your public IP address is recorded with each visit, to see which network a
                            visit came from and to spot abuse. Only I can see it, and it is deleted
                            automatically after 30 days.
                        </p>
                        <p>
                            A one-way keyed code made from it is kept for 13 months, so the same
                            person is not counted twice. That code cannot be turned back into your address.
                        </p>
                    </Section>

                    <Section title="Cookies">
                        <ul>
                            <li><code>consent</code>: remembers whether you accepted or declined. Kept for a year.</li>
                            <li><code>vid</code>: a random ID that tells a returning browser apart from a new one. Set once you accept, or if you leave a note or a rating. Kept for a year.</li>
                            <li><code>vsrc</code>: set only if you arrived through a tagged link, so a later visit keeps that tag. Kept for 90 days.</li>
                            <li><code>notrack</code>: set if you turn tracking off below. Kept for two years.</li>
                            <li><code>ui</code>: remembers which version of the site you picked, old or new. Kept for a year.</li>
                        </ul>
                        <p>
                            If you accept, the site also uses Google Analytics and Hotjar, which set their own
                            cookies under their own policies. Vercel BotID, which checks that a visit comes from
                            a real browser and not a bot, runs either way.
                        </p>
                    </Section>

                    <Section title="How long it is kept">
                        <p>
                            IP addresses are deleted after 30 days, and visit records after 13 months. Notes
                            stay on the wall until removed, and you can ask me to remove yours at any time.
                        </p>
                    </Section>

                    <Section title="Turn it off">
                        <p>
                            This switch stops all visit tracking in this browser: this site&apos;s own, Google
                            Analytics and Hotjar. You can change your mind at any time.
                        </p>
                        <OptOutButton initialOptOut={optedOut} />
                    </Section>

                    <Section title="Questions or removal">
                        <p>
                            Email{' '}
                            <a
                                href={`mailto:${GENERAL_INFO.email}`}
                                className="text-primary underline-offset-4 hover:underline"
                            >
                                {GENERAL_INFO.email}
                            </a>{' '}
                            to ask what is held about your visits or to have it deleted.
                        </p>
                    </Section>
                </div>
            </div>
        </section>
    );
}
