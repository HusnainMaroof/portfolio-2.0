import type { Metadata } from 'next';
import { Anton, Fraunces, Instrument_Serif } from 'next/font/google';
import localFont from 'next/font/local';
import 'lenis/dist/lenis.css';
import './globals.css';
import SmoothScroll from '@/components/SmoothScroll';
import SocialsLink from '@/components/SocialsLink';
import VisitTracker from '@/components/analytics/VisitTracker';
import HideOnAdmin from '@/components/HideOnAdmin';
import ParticleBackground from '@/components/ParticleBackground';
// import Navbar from '@/components/Navbar';
import AvatarInteractions from '@/components/AvatarInteractions';
import Preloader from '../components/Preloader';
import StickyEmail from './_components/StickyEmail';
import Script from 'next/script';
import { THEME_BOOT_SCRIPT, ThemeProvider } from '@/components/ThemeProvider';
import Footer from '@/components/Footer';
import SiteNav from '@/components/SiteNav';
import { BotIdClient } from 'botid/client';
import { PROJECTS } from '@/lib/data';
import { PRELOADER_BOOT_SCRIPT } from '@/lib/preloader';
import { LITE_BOOT_SCRIPT } from '@/lib/device';
import PerfMode from '@/components/PerfMode';

/** Hosts of live projects: a click on one counts as "opened a live project". */
const LIVE_HOSTS = PROJECTS.flatMap((project) => {
    try {
        return project.liveUrl ? [new URL(project.liveUrl).hostname.replace(/^www\./, '')] : [];
    } catch {
        return [];
    }
});

/** Requests Vercel BotID checks, so bots don't count as visitors. */
const BOT_PROTECTED = [{ path: '/api/track', method: 'POST' as const }];

const SITE_DESCRIPTION =
    'Husnain Maroof is a full-stack developer in Islamabad, Pakistan, building fast, reliable web and mobile products with Next.js, React, TypeScript, Tailwind CSS and Node.js: e-commerce, SaaS dashboards, marketing sites and developer tools. Available for remote projects.';
const SHARE_DESCRIPTION =
    'Full-stack developer building fast, reliable web and mobile products with Next.js, React, TypeScript and Node.js. Available for remote projects.';

export const metadata: Metadata = {
    metadataBase: new URL('https://husnain.cc'),
    title: {
        default: 'Husnain Maroof — Full-Stack Developer (Next.js, React)',
        template: '%s — Husnain Maroof',
    },
    description: SITE_DESCRIPTION,
    applicationName: 'Husnain Maroof Portfolio',
    authors: [{ name: 'Husnain Maroof', url: 'https://husnain.cc' }],
    creator: 'Husnain Maroof',
    publisher: 'Husnain Maroof',
    category: 'technology',
    keywords: [
        'Husnain Maroof',
        'full-stack developer',
        'full stack developer Islamabad',
        'Next.js developer',
        'Next.js developer Pakistan',
        'React developer',
        'TypeScript developer',
        'web and mobile app developer',
        'web application developer',
        'SaaS developer for hire',
        'freelance web developer Pakistan',
        'Node.js developer',
        'Tailwind CSS developer',
    ],
    alternates: {
        canonical: '/',
    },
    // Preview images come from app/opengraph-image.tsx and app/twitter-image.tsx.
    openGraph: {
        type: 'profile',
        url: '/',
        siteName: 'Husnain Maroof Portfolio',
        title: 'Husnain Maroof — Full-Stack Developer (Next.js, React)',
        description: SHARE_DESCRIPTION,
        locale: 'en_US',
        firstName: 'Husnain',
        lastName: 'Maroof',
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Husnain Maroof — Full-Stack Developer (Next.js, React)',
        description: SHARE_DESCRIPTION,
    },
    robots: {
        index: true,
        follow: true,
        googleBot: {
            index: true,
            follow: true,
            'max-image-preview': 'large',
            'max-snippet': -1,
        },
    },
    formatDetection: { telephone: false },
    verification: {
        google: 'Z9TNcDorxGrRvGmB1xHhg7v_VRvjqeO7YL-kvLlKlPM',
    },
};
const fraunces = Fraunces({
    subsets: ['latin'],
    style: ['normal', 'italic'],
    variable: '--font-fraunces',
    display: 'swap',
});
// Self-hosted by Next, preloaded, with fallback metrics matched so text
// doesn't jump when they arrive. They used to be found only once the CSS had
// loaded.
const anton = Anton({
    subsets: ['latin'],
    weight: '400',
    variable: '--font-anton-face',
    display: 'swap',
});
// Local file: Google's Roboto Flex (all its axes) makes a file name too long
// for Windows in the dev server.
const robotoFlex = localFont({
    src: '../fonts/RobotoFlex-Variable.ttf',
    weight: '100 1000',
    variable: '--font-roboto-flex-face',
    display: 'swap',
});
const instrumentSerif = Instrument_Serif({
    subsets: ['latin'],
    weight: '400',
    style: ['normal', 'italic'],
    variable: '--font-display',
    display: 'swap',
});

/*
 * Entity identity for search engines and AI answer engines. Every field is
 * taken from real, visible site content (lib/data.ts, footer, About) so the
 * schema never claims anything the page does not say.
 */
const PERSON_JSON_LD = {
    '@context': 'https://schema.org',
    '@graph': [
        {
            '@type': 'Person',
            '@id': 'https://husnain.cc/#husnain-maroof',
            name: 'Husnain Maroof',
            jobTitle: 'Full-Stack Developer',
            description: SHARE_DESCRIPTION,
            url: 'https://husnain.cc/',
            image: 'https://husnain.cc/hero/portrait-og.png',
            email: 'mailto:husnainmaroof95@gmail.com',
            address: {
                '@type': 'PostalAddress',
                addressLocality: 'Islamabad',
                addressCountry: 'PK',
            },
            sameAs: [
                'https://github.com/HusnainMaroof',
                'https://www.linkedin.com/in/husnain-maroof-aa80212b5/',
                'https://www.upwork.com/freelancers/~01e3f0c7b1d8a5e2f9',
            ],
            knowsAbout: [
                'Next.js',
                'React',
                'TypeScript',
                'Tailwind CSS',
                'Node.js',
                'NestJS',
                'Express.js',
                'PostgreSQL',
                'MySQL',
                'MongoDB',
                'Prisma',
                'Supabase',
                'GSAP',
                'Framer Motion',
                'Web application development',
                'Mobile app development',
                'SaaS development',
            ],
        },
        {
            '@type': 'WebSite',
            '@id': 'https://husnain.cc/#website',
            url: 'https://husnain.cc/',
            name: 'Husnain Maroof Portfolio',
            inLanguage: 'en',
            publisher: { '@id': 'https://husnain.cc/#husnain-maroof' },
        },
        {
            '@type': 'ProfilePage',
            '@id': 'https://husnain.cc/#webpage',
            url: 'https://husnain.cc/',
            name: 'Husnain Maroof — Full-Stack Developer (Next.js, React)',
            inLanguage: 'en',
            isPartOf: { '@id': 'https://husnain.cc/#website' },
            mainEntity: { '@id': 'https://husnain.cc/#husnain-maroof' },
        },
    ],
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        // suppressHydrationWarning: the theme boot script below sets
        // data-theme on <html> before React hydrates.
        <html
            lang="en"
            className={`${fraunces.variable} ${instrumentSerif.variable} ${anton.variable} ${robotoFlex.variable}`}
            suppressHydrationWarning
        >
            <head>
                {/* Applies a saved light theme before the first paint. */}
                <script
                    dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }}
                />
                {/* Short intro for a visitor who already saw it this session. */}
                <script
                    dangerouslySetInnerHTML={{ __html: PRELOADER_BOOT_SCRIPT }}
                />
                {/* Low-end device: lighter effects from the first paint. */}
                <script dangerouslySetInnerHTML={{ __html: LITE_BOOT_SCRIPT }} />
                <BotIdClient protect={BOT_PROTECTED} />
            </head>
            {/* Google Analytics after the page and its own scripts
                (lazyOnload), so it never competes with the first load. GA4
                records page changes in the app on its own. */}
            <Script
                src="https://www.googletagmanager.com/gtag/js?id=G-MHLY1LNGY5"
                strategy="lazyOnload"
            />
            <Script id="google-analytics" strategy="lazyOnload">
                {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','G-MHLY1LNGY5');`}
            </Script>
            {/* lazyOnload: after the page and its own scripts, so the
                recorder never competes with the first load. */}
            <Script id="hotjar" strategy="lazyOnload">
                {`(function(h,o,t,j,a,r){
                h.hj=h.hj||function(){(h.hj.q=h.hj.q||[]).push(arguments)};
                h._hjSettings={hjid:6380611,hjsv:6};
                a=o.getElementsByTagName('head')[0];
                r=o.createElement('script');r.async=1;
                r.src=t+h._hjSettings.hjid+j+h._hjSettings.hjsv;
                a.appendChild(r);
            })(window,document,'https://static.hotjar.com/c/hotjar-','.js?sv=');`}
            </Script>
            <body className="antialiased">
                <ThemeProvider>
                    <SmoothScroll>
                        <SiteNav />
                        <main>{children}</main>
                        <Footer />

                        <VisitTracker liveHosts={LIVE_HOSTS} />
                        <PerfMode />
                        <HideOnAdmin>
                            <SocialsLink />
                            <AvatarInteractions />
                        </HideOnAdmin>
                        <Preloader />
                        <ParticleBackground />
                        <StickyEmail />
                    </SmoothScroll>

                    <script
                        type="application/ld+json"
                        dangerouslySetInnerHTML={{
                            __html: JSON.stringify(PERSON_JSON_LD).replace(
                                /</g,
                                '\\u003c',
                            ),
                        }}
                    />
                </ThemeProvider>
            </body>
        </html>
    );
}
