/** Texts for the simple UI. Facts match src/lib/data.ts. */

export interface SimpleTextPart {
    text: string;
    bold?: boolean;
}

export interface ProjectPicture {
    src: string;
    /**
     * `cutout`: devices with no background. `photo`: fills the tile.
     * `screen`: a plain screenshot, shown as a window.
     */
    kind: 'cutout' | 'photo' | 'screen';
}

export interface ProjectFact {
    /** A number or one or two words. */
    value: string;
    label: string;
}

export interface SimpleProjectText {
    line: string;
    /** What makes it worth a look, in three short facts. */
    facts: readonly ProjectFact[];
    /** The main picture (the one the classic UI leads with), devices if any. */
    picture: ProjectPicture;
    /**
     * Screens shown after the main picture: files in public/projects/shots, all
     * 1600x1000 with the screenshot's own edges drawn out to fill the shape.
     */
    shots: readonly string[];
}

export const SIMPLE_INTRO: readonly SimpleTextPart[] = [
    {
        text: 'I build web and mobile products, from first line of code to something ',
    },
    { text: 'real users depend on', bold: true },
    { text: '.' },
];

/** Keyed by project slug. */
export const SIMPLE_PROJECTS: Record<string, SimpleProjectText> = {
    crispies: {
        line: 'The website, ordering system and staff admin of a halal burger brand in London.',
        facts: [
            { value: '500–1,000', label: 'orders a day' },
            { value: '10+', label: 'London branches' },
            {
                value: 'Under 1s',
                label: 'staff admin response, down from 2.5s',
            },
        ],
        shots: [
            'crispies-4',
            'crispies-3',
            'crispies-5',
            'crispies-7',
            'crispies-6',
            'crispies-2',
        ],
        picture: {
            src: '/projects/cutouts/crispies.webp',
            kind: 'cutout',
        },
    },
    'backyard-ultra-live': {
        line: 'The live timing and results system of a non-stop running race in Islamabad.',
        facts: [
            { value: '276 runners', label: 'followed live, lap by lap' },
            { value: '34 hours', label: 'of racing without a break' },
            {
                value: 'Works offline',
                label: 'and syncs when the signal returns',
            },
        ],
        shots: [
            'backyard-ultra-1',
            'backyard-ultra-2',
            'backyard-ultra-8',
            'backyard-ultra-3',
            'backyard-ultra-4',
            'backyard-ultra-5',
            'backyard-ultra-6',
            'backyard-ultra-7',
            'backyard-ultra-9',
            'backyard-ultra-10',
        ],
        picture: {
            src: '/projects/images/backyard-ultra-1.avif',
            kind: 'screen',
        },
    },
    tijartt: {
        line: 'An app that shows a business what it has, what it owes and what it earns.',
        facts: [
            { value: 'Stock', label: 'updates with every purchase and sale' },
            {
                value: 'Payments',
                label: 'what is paid, what is due and to whom',
            },
            { value: 'Profit', label: 'reports for the whole business' },
        ],
        shots: [
            'tijartt-2',
            'tijartt-3',
            'tijartt-4',
            'tijartt-5',
            'tijartt-6',
            'tijartt-7',
        ],
        picture: {
            src: '/projects/images/tijartt-1.avif',
            kind: 'photo',
        },
    },
    warden: {
        line: 'An open-source sandbox for MCP servers, so AI tools reach only what you allow.',
        facts: [
            {
                value: 'Your rules',
                label: 'pick the files and sites a tool can use',
            },
            {
                value: 'Safe by default',
                label: 'a tool without valid rules never starts',
            },
            {
                value: 'No rewrites',
                label: 'works with the setup you already have',
            },
        ],
        shots: ['warden-2', 'warden-3', 'warden-4', 'warden-5', 'warden-6'],
        picture: {
            src: '/projects/cutouts/warden.webp',
            kind: 'cutout',
        },
    },
    paymit: {
        line: 'A UK money transfer website that shows the exact payout before you sign up.',
        facts: [
            { value: 'Live rate', label: 'for any amount you type in' },
            { value: 'Country pages', label: 'from Nigeria to Bangladesh' },
            { value: '3 steps', label: 'sign up, send, delivered' },
        ],
        shots: [
            'paymit-2',
            'paymit-3',
            'paymit-4',
            'paymit-7',
            'paymit-6',
            'paymit-8',
        ],
        picture: {
            src: '/projects/cutouts/paymit.webp',
            kind: 'cutout',
        },
    },
    pulse: {
        line: 'One feed for new AI tools, models and trends, before they go mainstream.',
        facts: [
            { value: 'AI tools', label: 'new launches in one place' },
            { value: 'AI models', label: 'followed as they launch and update' },
            { value: 'Trends', label: 'spotted early' },
        ],
        shots: ['pulse-4', 'pulse-3', 'pulse-2', 'pulse-6', 'pulse-5'],
        picture: {
            src: '/projects/cutouts/pulse.webp',
            kind: 'cutout',
        },
    },
    'rafin-solutions': {
        line: 'The website of a consultancy that helps payment companies follow the rules.',
        facts: [
            { value: '7 services', label: 'each with its own page' },
            { value: '5 markets', label: 'UK, EU, US, Canada and Australia' },
            { value: 'Consultations', label: 'can be booked from any page' },
        ],
        shots: [
            'rafin-solutions-2',
            'rafin-solutions-4',
            'rafin-solutions-3',
            'rafin-solutions-5',
            'rafin-solutions-6',
        ],
        picture: {
            src: '/projects/cutouts/rafin-solutions.webp',
            kind: 'cutout',
        },
    },
    'exam-system': {
        line: 'A web app for taking, managing and reviewing exams.',
        facts: [
            { value: '3 roles', label: 'admin, professor and student' },
            {
                value: 'Exam reviews',
                label: 'checked before they are published',
            },
            { value: 'Any device', label: 'phone, tablet or desktop' },
        ],
        shots: [
            'exam-system-4',
            'exam-system-2',
            'exam-system-3',
            'exam-system-5',
            'exam-system-6',
        ],
        picture: {
            src: '/projects/cutouts/exam-system.webp',
            kind: 'cutout',
        },
    },
};

/** Keyed by company. */
export const SIMPLE_EXPERIENCE: Record<string, string> = {
    Freelance:
        'I run Crispies as the only engineer: storefront, staff admin and the API behind both. I also build apps and sites for private clients.',
    Paymit: 'Cut the main transfer endpoint from about 9 seconds to under 7, and shipped the React Native app to the App Store and Google Play.',
    TangoPay:
        'Delivered 16 merchant screens and the transaction history page, and tested every release before merchants saw it.',
};

export interface SimpleVideo {
    src: string;
    poster?: string;
    /** What the video shows, for screen readers. */
    label: string;
}

/**
 * The tall box on the home page. To use a video: put a portrait MP4 in
 * public/videos and set this to
 * `{ src: '/videos/intro.mp4', label: 'Husnain introduces himself' }`.
 */
export const SIMPLE_VIDEO = null as SimpleVideo | null;

/** Shown in that box while there is no video. */
export const VIDEO_REEL: readonly string[] = [
    '/projects/images/pulse-4.avif',
    '/projects/images/tijartt-3.avif',
    '/projects/images/crispies-3.avif',
    '/projects/images/backyard-ultra-10.avif',
    '/projects/images/rafin-solutions-2.avif',
    '/projects/images/warden-3.avif',
    '/projects/images/paymit-4.avif',
];

/** What visitors can pick under "Let's talk"; it starts their email. */
export const CONTACT_NEEDS: readonly {
    label: string;
    subject: string;
    need: string;
}[] = [
    { label: 'A website', subject: 'A new website', need: 'a website' },
    { label: 'A mobile app', subject: 'A mobile app', need: 'a mobile app' },
    {
        label: 'An online store',
        subject: 'An online store',
        need: 'an online store',
    },
    { label: 'A dashboard', subject: 'A dashboard', need: 'a dashboard' },
    {
        label: 'A developer',
        subject: 'A developer for my team',
        need: 'a developer for my team',
    },
];
