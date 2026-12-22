import { IProject } from '@/types';

export const GENERAL_INFO = {
    Name: 'Husnain Maroof',
    email: 'husnainmaroof95@gmail.com',

    emailSubject: "Let's collaborate on a project",
    emailBody: 'Hi Husnain, I am reaching out to you because...',

    oldPortfolio: 'https://husnain-maroof-portfolio.vercel.app',
    upworkProfile: 'https://www.upwork.com/freelancers/~01e3f0c7b1d8a5e2f9',
};

export const SOCIAL_LINKS = [
    { name: 'github', url: 'https://github.com/HusnainMaroof' },
    {
        name: 'linkedin',
        url: 'https://www.linkedin.com/in/husnain-maroof-aa80212b5/',
    },
    { name: 'facebook', url: 'https://www.facebook.com' },
    { name: 'Old Version', url: GENERAL_INFO.oldPortfolio },
];

export const MY_STACK = {
    frontend: [
        {
            name: 'HTML',
            icon: '/logo/html5.svg',
        },
        {
            name: 'CSS',
            icon: '/logo/css3.svg',
        },
        {
            name: 'JavaScript',
            icon: '/logo/js.png',
        },
        {
            name: 'TypeScript',
            icon: '/logo/ts.png',
        },
        {
            name: 'React',
            icon: '/logo/react.png',
        },
        {
            name: 'Next.js',
            icon: '/logo/next.png',
        },
        {
            name: 'Redux',
            icon: '/logo/redux.png',
        },
        {
            name: 'Tailwind CSS',
            icon: '/logo/tailwind.png',
        },
        {
            name: 'GSAP',
            icon: '/logo/gsap.png',
        },
        {
            name: 'Framer Motion',
            icon: '/logo/framer-motion.png',
        },
        {
            name: 'Sass',
            icon: '/logo/sass.png',
        },
        {
            name: 'Bootstrap',
            icon: '/logo/bootstrap.svg',
        },
    ],
    backend: [
        {
            name: 'Node.js',
            icon: '/logo/node.png',
        },
        {
            name: 'NestJS',
            icon: '/logo/nest.svg',
        },
        {
            name: 'Express.js',
            icon: '/logo/express.png',
        },
    ],
    database: [
        {
            name: 'MySQL',
            icon: '/logo/mysql.svg',
        },
        {
            name: 'PostgreSQL',
            icon: '/logo/postgreSQL.png',
        },
        {
            name: 'MongoDB',
            icon: '/logo/mongodb.svg',
        },
        {
            name: 'Prisma',
            icon: '/logo/prisma.png',
        },
        {
            name: 'Supabase',
            icon: '/logo/supabase.svg',
        },
    ],
    tools: [
        {
            name: 'Git',
            icon: '/logo/git.png',
        },
        {
            name: 'Docker',
            icon: '/logo/docker.svg',
        },
        {
            name: 'AWS',
            icon: '/logo/aws.png',
        },
    ],
};

/**
 * Add your own projects here. Shape (all fields reused by the carousel, list,
 * case-study page, and the avatar's project lines):
 *
 * {
 *     title: 'My Project',
 *     slug: 'my-project',
 *     metaTitle: 'What it is',     // optional, used in the <title>
 *     liveUrl: 'https://…',          // optional
 *     sourceCode: 'https://…',       // optional
 *     year: 2026,
 *     description: 'HTML allowed',   // shown on the case-study page
 *     role: 'HTML allowed',          // shown on the case-study page
 *     techStack: ['Next.js', '…'],
 *     thumbnail: '/projects/thumbnail/…',
 *     longThumbnail: '/projects/long/…',
 *     images: ['/projects/images/…'], // carousel screenshots
 * }
 */
export const PROJECTS: IProject[] = [
    {
        title: 'Crispies',
        slug: 'crispies',
        metaTitle: 'Halal Burger Brand Website',
        liveUrl: 'https://crispiesuk.com/',
        year: 2026,
        description: `
      Crispies is the official website for Crispies, a 100% halal burger & crispy chicken brand serving London from 10+ takeaway locations. The site pairs a bold, food-first landing experience with the tools customers actually need: flavour discovery, a store locator with live opening hours, and a takeaway-only click & collect ordering flow. <br/> <br/>

      Key Features:<br/>
      <ul>
        <li>Flavour Explorer: interactive "Discover Your Crispy Flavor" section showcasing all Crispies original flavours with heat levels</li>
        <li>Store Locator: 10+ London locations with opening hours, live open/closed status, postcode search and an interactive map</li>
        <li>Click & Collect: cart and takeaway-only pickup ordering backed by a custom REST API</li>
        <li>Social Proof: embedded Instagram & TikTok feed straight from the brand's account</li>
        <li>Partner CTA: "Become A Partner" franchise section for brand expansion</li>
        <li>Fully Responsive: optimized for all device sizes</li>
      </ul><br/>

      Technical Highlights:
      <ul>
        <li>Built with Next.js and Tailwind CSS, animated with GSAP for a bold, scroll-driven landing experience</li>
        <li>Redux slices for cart, locations, ordering and UI state</li>
        <li>Custom REST API powering locations, menu and click & collect orders</li>
        <li>Cloudinary for media delivery; CARTO map tiles with Nominatim geocoding and postcode lookup</li>
        <li>SEO metadata, strict Content-Security-Policy and optimized assets for performance</li>
      </ul>
      `,
        role: `
      Full-Stack Developer <br/>
      Owned the entire project from concept to deployment:
      <ul>
        <li>Design: translated the brand's bold diner identity into a responsive, conversion-focused UI</li>
        <li>Frontend: built every page and component with Next.js, TypeScript and Tailwind CSS</li>
        <li>State: managed cart, locations and ordering flows with Redux</li>
        <li>Backend: implemented the REST API behind locations, menu and orders</li>
        <li>Integrations: store locator map, postcode search, Cloudinary media and Instagram/TikTok feeds</li>
        <li>Deployment: shipped to production behind nginx with CSP hardening and optimized caching</li>
      </ul>
      `,
        techStack: [
            'Next.js',
            'React',
            'TypeScript',
            'Express',
            'Prisma',
            'PostgreSQL (Neon)',
            'Zod',
            'Tailwind CSS',
            'GSAP',
            'Redux',
            'Leaflet / Map',
            'Cloudinary',
            'Resend',
            'Sentry',
            'GitHub Actions',
        ],
        thumbnail: '/projects/images/crispies-1.avif',
        longThumbnail: '/projects/images/crispies-7.avif',
        images: [
            '/projects/images/crispies-1.avif',
            '/projects/images/crispies-2.avif',
            '/projects/images/crispies-3.avif',
            '/projects/images/crispies-4.avif',
            '/projects/images/crispies-5.avif',
            '/projects/images/crispies-6.avif',
            '/projects/images/crispies-7.avif',
        ],
    },
    {
        title: 'Backyard Ultra Live',
        slug: 'backyard-ultra-live',
        metaTitle: 'Live Race Results for a Backyard Ultra',
        liveUrl: 'https://result.margallatrailrunners.com/margalla-backyard-ultra-2026',
        year: 2026,
        description: `
      Backyard Ultra Live is the live timing and results system I built for Margalla Trail Runners' Backyard Ultra in Islamabad. In a backyard ultra every runner starts a 6.7 km loop on the hour, every hour, and anyone who doesn't finish inside the hour is out; the last one standing wins. The 2026 race had 276 runners and ran for 41 laps over 34 hours: Athar Akhtar won with 274.9 km. <br/> <br/>

      The race ran on it from the first bell to the last: the race director marked finishes in race control, the public followed every lap on the live board, and the results page is still live. <br/> <br/>

      Key Features:<br/>
      <ul>
        <li>Live public board: the lap, a countdown to the next bell, runners left and out, the leading runners, and every runner's lap times, updated within about a second</li>
        <li>Three views of the race: This lap (finishers move to the front as they come in), All laps (a card per lap), and Runners (the whole race as a colour-shaded grid, one square per lap)</li>
        <li>Mark finishers: big bib buttons for the runners still out on the loop, a "type a bib, then Enter" box, undo with a 10-second timer, and "Mark out" for many runners at once</li>
        <li>Works with no signal: taps are kept on the phone and send by themselves when the connection comes back, with a red count of what is waiting</li>
        <li>Race control: set up the race, add 276 runners at once (pasted from Excel or Google Sheets, or a CSV), a judge's tab for runners who timed out, fixes, lock the results</li>
        <li>Results: a podium (Last One Standing and the Assist), places shared on equal laps, men and women filters, every lap of every runner, and downloads as a formatted Excel sheet or PDF</li>
        <li>Live video buttons (Instagram, YouTube, Facebook) with a red "Live" dot while the stream is on air, and a TV mode for the screen at the start line</li>
      </ul><br/>

      Technical Highlights:
      <ul>
        <li>A pure race engine: standings worked out from the finish taps alone (no clock, no database), so any order of taps gives the same result; 29 tests, 99% statement coverage, 100 runners over 120 laps in about 5 ms</li>
        <li>A race simulator that invents realistic races (fatigue, retirements, late taps from a gate with no signal) and plays them through the API; a 50-runner race played live gave exactly the engine's result</li>
        <li>NestJS on Fastify with a PIN login (JWT), taps validated with Zod and saved once each, Neon Postgres through Prisma 7</li>
        <li>An offline-first race control: a service worker opens the page with no signal, and queued taps retry until they are saved</li>
        <li>Excel and PDF exports written from scratch, with no export library</li>
        <li>Shipped as hardened Docker containers (read-only, no extra privileges) on a VPS behind nginx; images built and deployed by GitHub Actions</li>
      </ul>
      `,
        role: `
      Full-Stack Developer <br/>
      Designed and built the whole system, from the race rules to deployment:
      <ul>
        <li>Rules: turned the backyard ultra rules (timeouts, the assist, shared places) into a tested race engine</li>
        <li>Frontend: the public board, race control and results pages in Next.js, React and Tailwind CSS, in the medal's gold on black</li>
        <li>Backend: the NestJS API, PIN sign-in, the Neon database and the offline tap queue</li>
        <li>Testing: the race simulator and end-to-end rehearsals before the real race</li>
        <li>Deployment: Docker on a VPS, nginx, CI and deploys with GitHub Actions</li>
      </ul>
      `,
        techStack: [
            'Next.js',
            'React',
            'TypeScript',
            'Tailwind CSS',
            'GSAP',
            'NestJS',
            'Fastify',
            'Prisma',
            'PostgreSQL (Neon)',
            'Zod',
            'JWT',
            'Vitest',
            'Service Worker',
            'Docker',
            'nginx',
            'GitHub Actions',
        ],
        thumbnail: '/projects/images/backyard-ultra-1.avif',
        longThumbnail: '/projects/images/backyard-ultra-8.avif',
        images: [
            '/projects/images/backyard-ultra-1.avif',
            '/projects/images/backyard-ultra-2.avif',
            '/projects/images/backyard-ultra-3.avif',
            '/projects/images/backyard-ultra-4.avif',
            '/projects/images/backyard-ultra-5.avif',
            '/projects/images/backyard-ultra-6.avif',
            '/projects/images/backyard-ultra-7.avif',
            '/projects/images/backyard-ultra-8.avif',
            '/projects/images/backyard-ultra-9.avif',
            '/projects/images/backyard-ultra-10.avif',
        ],
    },
    {
        title: 'Tijartt',
        slug: 'tijartt',
        metaTitle: 'Inventory & Business Records App',
        liveUrl: 'https://www.tijartt.com/',
        year: 2026,
        description: `
      Tijartt is a business record-keeping app for stock-based businesses, built to answer three questions at a glance: what you have, what you owe, and what you earn. Stock, purchases, sales, payments and profit live in one record instead of scattered spreadsheets. <br/> <br/>

      Key Features:<br/>
      <ul>
        <li>Dashboard: revenue overview with charts breaking income down by source</li>
        <li>Stock: inventory levels kept in sync with every purchase and sale</li>
        <li>Purchases & Sales: record transactions against customers and suppliers in a few clicks</li>
        <li>Payments: see what is paid, what is due, and who it is owed to</li>
        <li>Reports: profit and performance reporting across the whole business</li>
        <li>Pricing & Auth: public marketing site with sign up, login and subscription tiers</li>
      </ul><br/>

      Technical Highlights:
      <ul>
        <li>Next.js App Router with server rendering and route caching for fast first loads</li>
        <li>Custom SVG charts built by hand instead of a heavy charting library</li>
        <li>Tailwind CSS utility workflow for a consistent design system</li>
        <li>Cloudinary for media storage and delivery</li>
        <li>Strict security headers (CSP, HSTS, frame denial) served behind nginx on Ubuntu</li>
      </ul>
      `,
        role: `
      Full-Stack Developer <br/>
      Owned the entire project from concept to deployment:
      <ul>
        <li>Design: modelled the data and UI around the have, owe and earn mental model</li>
        <li>Frontend: built the dashboard, charts and every screen with Next.js, TypeScript and Tailwind CSS</li>
        <li>Backend: implemented the records API behind stock, purchases, sales and payments</li>
        <li>Media: integrated Cloudinary for uploads and asset delivery</li>
        <li>Security: configured CSP and security headers, plus SSR and caching strategies</li>
        <li>Deployment: self-hosted behind nginx on Ubuntu with automated builds</li>
      </ul>
      `,
        techStack: [
            'Next.js',
            'React',
            'TypeScript',
            'NestJS',
            'Fastify',
            'Prisma',
            'PostgreSQL',
            'JWT',
            'Tailwind CSS',
            'Framer Motion',
            'Cloudinary',
            'GitHub Actions',
        ],
        thumbnail: '/projects/images/tijartt-1.avif',
        longThumbnail: '/projects/images/tijartt-7.avif',
        images: [
            '/projects/images/tijartt-1.avif',
            '/projects/images/tijartt-2.avif',
            '/projects/images/tijartt-3.avif',
            '/projects/images/tijartt-4.avif',
            '/projects/images/tijartt-5.avif',
            '/projects/images/tijartt-6.avif',
            '/projects/images/tijartt-7.avif',
        ],
    },
    {
        title: 'Warden',
        slug: 'warden',
        metaTitle: 'Sandbox for MCP Servers',
        liveUrl: 'https://warden.blog/',
        year: 2026,
        description: `
      Warden is an open-source security tool that runs MCP servers inside a restricted sandbox instead of giving them access to your filesystem. Servers only get the files, hosts and environment variables you explicitly grant, so a misbehaving or compromised tool can never touch anything else. <br/> <br/>

      Key Features:<br/>
      <ul>
        <li>Sandboxed Execution: MCP servers run under a fail-closed sandbox with an explicit allowlist of files, hosts and env vars</li>
        <li>Web Fetch: uses web fetch to safely gather information from remote URLs inside the sandbox boundary</li>
        <li>Fail-Closed by Default: anything not explicitly granted is denied</li>
        <li>Docker Fallback: sandbox-exec on macOS with Docker as a portable fallback</li>
        <li>Audited & Open Source: CI-verified policy checks with the source available to review</li>
        <li>Drop-In Setup: wraps existing MCP server commands without changing them</li>
      </ul><br/>

      Technical Highlights:
      <ul>
        <li>OS-level sandboxing with macOS sandbox-exec and a Docker fallback for other platforms</li>
        <li>Policy generation from an explicit allowlist of filesystem paths, network hosts and environment variables</li>
        <li>Web fetch for information gathering, restricted to the hosts granted in the policy</li>
        <li>Fail-closed error handling: if a policy cannot be applied, the server does not start</li>
        <li>CI pipeline verifying sandbox policies on every change</li>
      </ul>
      `,
        role: `
      Full-Stack Developer <br/>
      Owned the entire project from concept to deployment:
      <ul>
        <li>Design: defined the threat model and the least-privilege allowlist approach</li>
        <li>Core: built the sandbox wrapper around MCP server processes</li>
        <li>Networking: implemented sandboxed web fetch limited to approved hosts</li>
        <li>Portability: added the Docker fallback alongside macOS sandbox-exec</li>
        <li>Quality: set up CI verification and audited the default policies</li>
        <li>Launch: shipped the marketing site and documentation at warden.blog</li>
      </ul>
      `,
        techStack: ['Sandboxing', 'Web Fetch', 'MCP', 'Docker', 'TypeScript', 'CI/CD'],
        thumbnail: '/projects/images/warden-1.avif',
        longThumbnail: '/projects/images/warden-7.avif',
        images: [
            '/projects/images/warden-1.avif',
            '/projects/images/warden-2.avif',
            '/projects/images/warden-3.avif',
            '/projects/images/warden-4.avif',
            '/projects/images/warden-5.avif',
            '/projects/images/warden-6.avif',
            '/projects/images/warden-7.avif',
        ],
    },
    {
        title: 'Paymit',
        slug: 'paymit',
        metaTitle: 'International Money Transfer Website',
        liveUrl: 'https://paymit-iota.vercel.app/',
        year: 2024,
        description: `
      Paymit is a UK-based international money transfer service for sending money home to Nigeria, Ghana, Gambia, Senegal, Pakistan, India, Bangladesh and more. The website has to earn trust fast: it shows the live exchange rate and exactly what the recipient gets before the user signs up. <br/> <br/>

      Key Features:<br/>
      <ul>
        <li>Live Transfer Calculator: enter the GBP amount and see the converted payout and rate instantly</li>
        <li>Destination Pages: dedicated "Send money to" pages for each corridor, from Nigeria to Bangladesh</li>
        <li>Three-Step Flow: sign up, send remittance, money delivered, explained with an interactive walkthrough</li>
        <li>Mobile Money Payouts: recipients can be paid out to wallets such as MTN Mobile Money</li>
        <li>Trust Signals: average savings versus the market, transfer speed and repeat-customer stats</li>
        <li>Company Pages: About Us, Careers, Promotions and mobile app download</li>
      </ul>
      `,
        role: `
      Frontend Developer <br/>
      <ul>
        <li>Built the marketing site and transfer calculator UI with Next.js, TypeScript and Tailwind CSS</li>
        <li>Created the per-country destination pages from a shared, reusable layout</li>
        <li>Implemented the custom 24-column responsive grid used across the hero and sections</li>
        <li>Built the interactive sign up → send → delivered walkthrough</li>
      </ul>
      `,
        techStack: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS'],
        thumbnail: '/projects/images/paymit-1.avif',
        longThumbnail: '/projects/images/paymit-8.avif',
        images: [
            '/projects/images/paymit-1.avif',
            '/projects/images/paymit-2.avif',
            '/projects/images/paymit-3.avif',
            '/projects/images/paymit-4.avif',
            '/projects/images/paymit-5.avif',
            '/projects/images/paymit-6.avif',
            '/projects/images/paymit-7.avif',
            '/projects/images/paymit-8.avif',
        ],
    },
    {
        title: 'Pulse',
        slug: 'pulse',
        metaTitle: 'AI Tools & Models Discovery Platform',
        liveUrl: 'https://pulse-iota-one-11.vercel.app/',
        year: 2026,
        description: `
      Pulse is an AI technology intelligence platform: one place to discover new AI tools, models, trends and developer signals before they go mainstream. Instead of following dozens of feeds, readers get a single, curated view of what is moving in AI right now. <br/> <br/>

      Key Features:<br/>
      <ul>
        <li>AI Tool Discovery: browse newly launched AI tools and products in one feed</li>
        <li>Model Tracking: follow new and updated AI models as they are released</li>
        <li>Trend Signals: spot emerging topics and developer activity early</li>
        <li>Fast, App-Like Interface: a single-page experience built for quick scanning</li>
      </ul>
      `,
        role: `
      Frontend Developer <br/>
      <ul>
        <li>Built the Pulse interface as a single-page React app with Next.js and TypeScript</li>
        <li>Designed the feed and card layouts for scanning lots of tools and models quickly</li>
        <li>Styled the product with Tailwind CSS and kept it responsive from mobile to desktop</li>
      </ul>
      `,
        techStack: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS'],
        thumbnail: '/projects/images/pulse-1.avif',
        longThumbnail: '/projects/images/pulse-6.avif',
        images: [
            '/projects/images/pulse-1.avif',
            '/projects/images/pulse-2.avif',
            '/projects/images/pulse-3.avif',
            '/projects/images/pulse-4.avif',
            '/projects/images/pulse-5.avif',
            '/projects/images/pulse-6.avif',
        ],
    },
    {
        title: 'Rafin Solutions',
        slug: 'rafin-solutions',
        metaTitle: 'Compliance Consultancy Website',
        liveUrl: 'https://rafinsolutions.com/',
        year: 2026,
        description: `
      Rafin Solutions is the official website for a compliance and fintech consultancy that helps regulated financial businesses (payment firms, remittance companies, EMIs and MSBs) with AML/CFT compliance, KYC/KYB, payment operations, training and outsourced back-office support. <br/> <br/>

      Key Features:<br/>
      <ul>
        <li>Service Pages: dedicated pages for AML/CFT Compliance, KYC and KYB, Transaction Monitoring, Payment Operations, Customer Support, IT Governance and Meta Ads for Fintech</li>
        <li>Value Proposition: a clear Control → Operate → Evidence → Scale story for the firm's offering</li>
        <li>Jurisdiction Coverage: UK FCA/HMRC, EU EBA/AMLA, US FinCEN/OFAC, Canada FINTRAC, Australia AUSTRAC and FATF</li>
        <li>Lead Capture: "Book a Consultation" calls to action and a contact page throughout the site</li>
        <li>Legal Pages: privacy, terms and cookie policies</li>
      </ul>
      `,
        role: `
      Frontend Developer <br/>
      <ul>
        <li>Built the marketing site and every service page with Next.js, TypeScript and Tailwind CSS</li>
        <li>Structured the services navigation so each compliance offering has its own page</li>
        <li>Wrote SEO metadata for a specialist B2B audience</li>
        <li>Added accessibility basics such as a skip-to-content link and a responsive menu</li>
      </ul>
      `,
        techStack: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS'],
        thumbnail: '/projects/images/rafin-solutions-1.avif',
        longThumbnail: '/projects/images/rafin-solutions-6.avif',
        images: [
            '/projects/images/rafin-solutions-1.avif',
            '/projects/images/rafin-solutions-2.avif',
            '/projects/images/rafin-solutions-3.avif',
            '/projects/images/rafin-solutions-4.avif',
            '/projects/images/rafin-solutions-5.avif',
            '/projects/images/rafin-solutions-6.avif',
        ],
    },
    {
        title: 'Exam System',
        slug: 'exam-system',
        metaTitle: 'Online Exam Web App',
        year: 2026,
        description: `
      Exam System is a web application for taking and managing exams online. <br/> <br/>

      Key Features:<br/>
      <ul>
        <li>Clear, simple screens for taking and reviewing exams</li>
        <li>Fully responsive design for all device sizes</li>
      </ul>
      `,
        role: `
      Frontend Developer <br/>
      <ul>
        <li>Built the user interface with reusable components</li>
        <li>Made the layouts responsive and consistent across pages</li>
      </ul>
      `,
        techStack: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS'],
        thumbnail: '/projects/images/exam-system-1.avif',
        longThumbnail: '/projects/images/exam-system-6.avif',
        images: [
            '/projects/images/exam-system-1.avif',
            '/projects/images/exam-system-2.avif',
            '/projects/images/exam-system-3.avif',
            '/projects/images/exam-system-4.avif',
            '/projects/images/exam-system-5.avif',
            '/projects/images/exam-system-6.avif',
        ],
    },
];

export const MY_EXPERIENCE = [
    {
        title: 'Full Stack Developer',
        company: 'Freelance',
        duration: 'Nov 2025 - Present',
        highlights: [
            'Run Crispies (crispiesuk.com), a halal burger and chicken brand with 10+ London branches, as the sole engineer: a system taking 500 to 1,000 orders a day. Designed and built the storefront and staff admin in Next.js and the REST API behind both (Express, Prisma, PostgreSQL).',
            'Cut staff admin API response time from about 2.5 seconds to under 1 second: lighter list payloads, list and count queries in parallel, and dashboard totals cached for 30 seconds and cleared on every order write.',
            'Launched click-and-collect ordering with prices quoted on the server, so a cart total cannot be changed in the browser; customers find their nearest open branch by postcode on a live map, and each branch has its own staff admin with scoped roles.',
            'Kept the API safe in production with validation, rate limits, security headers, structured logs, Sentry and CI deploys on GitHub Actions. Also built the Rafin Solutions marketing site, plus exam, booking, school and React Native apps for private clients.',
        ],
    },
    {
        title: 'Full Stack & Backend Developer',
        company: 'Paymit',
        duration: 'Jan 2025 - Nov 2025',
        highlights: [
            'Cut the core transfer endpoint by over 20% (about 9 seconds to under 7) by fixing misconfigured caching, adding indexes with fewer database calls, and moving payout work to an async SQS queue.',
            "Stopped slow payout providers from blocking a customer's transfer with timeouts on payout calls and payouts in the background queue, and added rate limiting to the API.",
            "Shipped Paymit's React Native app to the App Store and Google Play: rated 4.6 from 411 App Store ratings and 4.8 on Google Play with 1,000+ installs.",
            'Made the customer web app load up to 40% faster: a secure step-by-step send-money flow in React, TypeScript and Tailwind CSS on a shared component library.',
            'Took common payment questions off the support team with an AI chatbot on the Vercel AI SDK, and ran backend functions on AWS Lambda and API Gateway with documents in S3.',
        ],
    },
    {
        title: 'Frontend Engineer',
        company: 'TangoPay',
        duration: 'Dec 2023 - Jan 2025',
        highlights: [
            'Delivered 16 merchant screens and the transaction history page in React, Next.js, TypeScript and Tailwind CSS.',
            'Checked every release before merchants saw it by testing merchant onboarding and the merchant dashboards.',
            'Turned designs into responsive, reusable components connected to REST APIs, and worked on the Ruby on Rails backend.',
        ],
    },
];

export type OpenSourceGroup = 'merged' | 'review' | 'own';

export const OPEN_SOURCE_GROUPS: Record<OpenSourceGroup, string> = {
    merged: 'Merged',
    review: 'In review',
    own: 'Built',
};

/** "landed": closed, but maintainers merged the work themselves. */
export type PullRequestState = 'merged' | 'landed' | 'review';

export type PullRequest = {
    number: number;
    state: PullRequestState;
    href: string;
};

const prs = (
    repo: string,
    state: PullRequestState,
    numbers: number[],
): PullRequest[] =>
    numbers.map((number) => ({
        number,
        state,
        href: `https://github.com/${repo}/pull/${number}`,
    }));

export const OPEN_SOURCE: {
    project: string;
    repo: string;
    href: string;
    status: string;
    summary: string;
    group: OpenSourceGroup;
    /** Every pull request there, linked so anyone can check it. */
    prs?: PullRequest[];
}[] = [
    {
        project: 'TensorPass AI Connect',
        repo: 'tensorpass/aiconnect',
        href: 'https://github.com/tensorpass/aiconnect/pulls?q=is%3Apr+author%3AHusnainMaroof',
        status: '4 merged, 1 in review',
        group: 'merged',
        summary:
            'Fixed a blank page at checkout inside Android apps, released the microphone when the chat closes during dictation, and corrected how file types and OpenAPI parameters are read.',
        prs: [
            ...prs('tensorpass/aiconnect', 'merged', [643, 650, 652, 694]),
            ...prs('tensorpass/aiconnect', 'review', [809]),
        ],
    },
    {
        project: 'DreamShift',
        repo: 'dreamshiftdev/dreamshift',
        href: 'https://github.com/dreamshiftdev/dreamshift/pulls?q=is%3Apr+author%3AHusnainMaroof',
        status: '6 merged, 1 in review',
        group: 'merged',
        summary:
            'Fixed undo losing steps and side chats, to-dos that never started after their blocker was deleted, and agent task actions that skipped their own permission check.',
        prs: [
            ...prs('dreamshiftdev/dreamshift', 'merged', [5950, 5975, 6004, 6269, 6309, 6318]),
            ...prs('dreamshiftdev/dreamshift', 'review', [5999]),
        ],
    },
    {
        project: 'Moyasar React Native SDK',
        repo: 'moyasar/moyasar-react-native',
        href: 'https://github.com/moyasar/moyasar-react-native/pull/49',
        status: 'Merged',
        group: 'merged',
        summary:
            'The pay buttons kept showing the first amount after it changed ($10.00 shown while $15.00 was charged). Fixed it and added the first view tests in the repo.',
        prs: [
            ...prs('moyasar/moyasar-react-native', 'merged', [49]),
        ],
    },
    {
        project: 'Cezar',
        repo: 'open-mercato/cezar',
        href: 'https://github.com/open-mercato/cezar/pull/1952',
        status: '1 merged, 3 landed by maintainers',
        group: 'merged',
        summary:
            'Fixed a crash that took down the workflow Graph tab when several outcomes led to the same node. Fixes for cancelled runs and agent time landed through the maintainers’ own pull requests.',
        prs: [
            ...prs('open-mercato/cezar', 'merged', [1952]),
            ...prs('open-mercato/cezar', 'landed', [1961, 1965, 1989]),
        ],
    },
    {
        project: 'AgentBus',
        repo: 'StaysUp/agentbus',
        href: 'https://github.com/StaysUp/agentbus/pulls?q=is%3Apr+author%3AHusnainMaroof',
        status: '1 landed by maintainers, 3 in review',
        group: 'merged',
        summary:
            'Added prices for every Anthropic model on sale, so the cost cap counts them all. In review: a fix that stops sign-in files leaking into agent sessions.',
        prs: [
            {
                number: 537,
                state: 'landed',
                // The commit on main: the pull request itself only says closed.
                href: 'https://github.com/StaysUp/agentbus/commit/44c2512025e36e3232a2633a14e6ac543bd567e2',
            },
            ...prs('StaysUp/agentbus', 'review', [535, 563, 582]),
        ],
    },
    {
        project: 'rea',
        repo: 'morluto/rea',
        href: 'https://github.com/morluto/rea/pull/9393',
        status: 'Merged',
        group: 'merged',
        summary:
            'Made Windows file paths consistent across the CLI and the MCP server, and added the Windows test to CI.',
        prs: [
            ...prs('morluto/rea', 'merged', [9393]),
        ],
    },
    {
        project: 'Evidence',
        repo: 'evidence-dev/evidence',
        href: 'https://github.com/evidence-dev/evidence/pull/3381',
        status: '2 pull requests in review',
        group: 'review',
        summary:
            'BigQuery date filters now work on TIMESTAMP and DATETIME columns, and a CLI hang on large ClickHouse responses is fixed.',
        prs: [
            ...prs('evidence-dev/evidence', 'review', [3381, 3382]),
        ],
    },
    {
        project: 'Salla theme',
        repo: 'SallaApp/theme-raed-react',
        href: 'https://github.com/SallaApp/theme-raed-react/pull/100',
        status: 'In review',
        group: 'review',
        summary:
            'Cut the chunk every page loads from 160 kB to 8.5 kB gzip by fixing the Vite code-splitting rules.',
        prs: [
            ...prs('SallaApp/theme-raed-react', 'review', [100]),
        ],
    },
    {
        project: 'Zid vitrin CLI',
        repo: 'zidsa/vitrin-cli',
        href: 'https://github.com/zidsa/vitrin-cli/pull/12',
        status: 'In review',
        group: 'review',
        summary:
            'Fixed a regex that hung the CLI at 100% CPU on bad input (exponential backtracking) with a one-line change.',
        prs: [
            ...prs('zidsa/vitrin-cli', 'review', [12]),
        ],
    },
    {
        project: 'Imagine SDK',
        repo: 'Vyro-ai/imagine-sdk-js',
        href: 'https://github.com/Vyro-ai/imagine-sdk-js/pulls?q=is%3Apr+author%3AHusnainMaroof',
        status: '4 pull requests in review',
        group: 'review',
        summary:
            'Fixes for the JavaScript and Python SDKs: the package loads in Next.js 14, and failed responses return a clear error instead of crashing.',
        prs: [
            ...prs('Vyro-ai/imagine-sdk-js', 'review', [10, 11]),
            ...prs('Vyro-ai/imagine-sdk-python', 'review', [12, 13]),
        ],
    },
    {
        project: 'Smurf',
        repo: 'HusnainMaroof/smurf',
        href: 'https://github.com/HusnainMaroof/smurf',
        status: 'Creator',
        group: 'own',
        summary:
            'AI dev team orchestrator: a senior model plans tasks and coding agents do them in parallel, each in its own git worktree; every change is tested and reviewed before it is accepted.',
    },
    {
        project: 'RepoSpine',
        repo: 'HusnainMaroof/RepoSpine',
        href: 'https://github.com/HusnainMaroof/RepoSpine',
        status: 'Co-developer',
        group: 'own',
        summary:
            'Local-first codebase context engine for coding agents, with a CLI, MCP server, VS Code extension and SDK.',
    },
    {
        project: 'Warden',
        repo: 'warden.blog',
        href: 'https://warden.blog',
        status: 'Co-founder',
        group: 'own',
        summary:
            'Open source fail-closed sandbox for MCP servers, limited to allowed files, hosts and environment variables.',
    },
];

/** Merged pull requests across all projects. */
export const MERGED_COUNT = OPEN_SOURCE.reduce(
    (total, item) =>
        total + (item.prs ?? []).filter((pr) => pr.state === 'merged').length,
    0,
);
