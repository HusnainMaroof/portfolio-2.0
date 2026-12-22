'use client';

import { usePathname } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import RevealLink from '@/components/RevealLink';
import ThemeToggle from '@/components/ThemeToggle';

/**
 * The simple UI has no site nav, so pages without the toolbar (the resume,
 * privacy) get a way home and the theme switch here. The home and project
 * pages have the toolbar, and /admin needs neither.
 */
export default function SimpleHomeLink() {
    const pathname = usePathname();

    if (
        pathname === '/' ||
        pathname.startsWith('/projects/') ||
        pathname.startsWith('/admin')
    ) {
        return null;
    }

    return (
        <>
            <RevealLink
                href="/"
                className="fixed left-4 top-4 z-50 inline-flex min-h-11 items-center gap-2 rounded-2xl border border-foreground/10 bg-background px-4 text-sm font-medium text-foreground transition-colors hover:border-foreground/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary print:hidden"
            >
                <ArrowLeft size={16} aria-hidden />
                Home
            </RevealLink>
            <ThemeToggle
                size={44}
                className="fixed right-4 top-4 z-50 rounded-2xl border border-foreground/10 bg-background hover:border-foreground/25 print:hidden"
            />
        </>
    );
}
