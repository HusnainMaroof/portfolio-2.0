import Link from 'next/link';
import { HERO } from '@/content/hero';
import { GENERAL_INFO } from '@/lib/data';
import { cn } from '@/lib/utils';
import { BOX, FOCUS } from './box';
import ContactLetter from './ContactLetter';

const LINK = `inline-flex min-h-11 items-center rounded-sm transition-colors hover:text-foreground ${FOCUS}`;

const PROFILES = [
    ...HERO.socials,
    { label: 'Upwork', href: GENERAL_INFO.upworkProfile },
];

/** The end of the page: one clear way to get in touch. */
export default function SimpleContact() {
    return (
        <footer id="contact" aria-labelledby="contact-title">
            <div className={cn(BOX, 'isolate p-6 sm:p-10')}>
                <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_1px_1px,hsl(var(--foreground)/0.22)_1px,transparent_0)] bg-[length:22px_22px] [mask-image:radial-gradient(70%_90%_at_0%_0%,#000,transparent_75%)]"
                />
                <ContactLetter />
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-x-10 text-sm text-muted-foreground">
                <div className="flex flex-wrap items-center gap-x-5">
                    <span>© {new Date().getFullYear()} Husnain Maroof</span>
                    <Link href="/privacy" className={LINK}>
                        Privacy
                    </Link>
                </div>
                <ul className="flex flex-wrap gap-x-5">
                    {PROFILES.map(({ label, href }) => (
                        <li key={label}>
                            <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={LINK}
                            >
                                {label}
                            </a>
                        </li>
                    ))}
                </ul>
            </div>
        </footer>
    );
}
