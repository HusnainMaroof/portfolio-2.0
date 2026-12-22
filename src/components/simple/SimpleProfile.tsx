import Image from 'next/image';
import { FileText, Mail } from 'lucide-react';
import RevealLink from '@/components/RevealLink';
import UiSwitch from '@/components/UiSwitch';
import { HERO } from '@/content/hero';
import { SIMPLE_INTRO } from '@/content/simple';
import { GENERAL_INFO } from '@/lib/data';
import { FOCUS } from './box';

const ACTION = `inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors ${FOCUS}`;

const PROFILES = [
    ...HERO.socials,
    { label: 'Upwork', href: GENERAL_INFO.upworkProfile },
];

/** Who Husnain is and how to reach him. */
export default function SimpleProfile() {
    return (
        <header>
            <div className="flex items-start justify-between gap-3">
                <div className="relative size-20 overflow-hidden rounded-full bg-primary">
                    <Image
                        src="/hero/hero_portrate.png"
                        alt="Portrait of Husnain Maroof"
                        fill
                        sizes="80px"
                        priority
                        className="origin-top scale-110 object-cover object-top"
                    />
                </div>
                <UiSwitch to="classic" />
            </div>

            <h1 className="intro-rise mt-4 text-[1.625rem] font-semibold leading-tight tracking-tight">
                Husnain Maroof
            </h1>
            <p className="text-sm text-muted-foreground">
                Full-stack developer
            </p>

            <p className="mt-4 text-[0.9375rem] leading-relaxed text-muted-foreground">
                {SIMPLE_INTRO.map((part, index) =>
                    part.bold ? (
                        <strong
                            key={index}
                            className="font-semibold text-foreground"
                        >
                            {part.text}
                        </strong>
                    ) : (
                        <span key={index}>{part.text}</span>
                    ),
                )}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
                <a
                    href={`mailto:${GENERAL_INFO.email}`}
                    className={`${ACTION} bg-foreground text-background hover:bg-foreground/85`}
                >
                    <Mail aria-hidden className="size-4" />
                    Email me
                </a>
                <RevealLink
                    href="/resume"
                    className={`${ACTION} border border-foreground/15 hover:border-foreground/30 hover:bg-foreground/[0.05]`}
                >
                    <FileText aria-hidden className="size-4" />
                    Resume
                </RevealLink>
            </div>

            <ul className="mt-3 flex flex-wrap gap-x-5 text-sm text-muted-foreground">
                {PROFILES.map((profile) => (
                    <li key={profile.label}>
                        <a
                            href={profile.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex min-h-11 items-center rounded-sm transition-colors hover:text-foreground lg:min-h-8 ${FOCUS}`}
                        >
                            {profile.label}
                        </a>
                    </li>
                ))}
            </ul>
        </header>
    );
}
