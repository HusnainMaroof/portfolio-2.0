import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import { ArrowRight, Building2, ChevronDown, MousePointerClick, Star, Tag, TrendingDown, TrendingUp } from 'lucide-react';
import { EVENT_LABELS, type EventName } from '@/lib/analytics-events';
import { adminConfigured, isAdmin } from '@/lib/server/admin-auth';
import { dbConfigured, prisma } from '@/lib/server/db';
import {
    countUniqueVisitors,
    onlineSince,
    ratingSummary,
} from '@/lib/server/stats';
import { approveNote, deleteNote, hideNote, logout, setIgnoreMe } from './actions';
import { isNoteColor, NOTE_COLORS } from '@/lib/notes';
import { LinkBuilder, ModerateButton, SectionNav, SignOutButton, Toolbar } from './DashboardControls';
import LoginForm from './LoginForm';
import { RANGES, type RangeValue } from './ranges';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
    title: 'Visitors',
    robots: { index: false, follow: false },
};

const TIME_ZONE = 'Asia/Karachi';
const DAY = 24 * 60 * 60 * 1000;

const RANGE_START: Record<RangeValue, () => Date> = {
    '24h': () => new Date(Date.now() - DAY),
    '7d': () => new Date(Date.now() - 7 * DAY),
    '30d': () => new Date(Date.now() - 30 * DAY),
    all: () => new Date(0),
};

const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });

const countryLabel = (code: string | null) => {
    if (!code || !/^[A-Z]{2}$/.test(code)) return 'Unknown';
    const flag = String.fromCodePoint(
        ...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65),
    );
    let name = code;
    try {
        name = regionNames.of(code) ?? code;
    } catch {
        // Keep the code.
    }
    return `${flag} ${name}`;
};

const place = (country: string | null, city: string | null) =>
    `${countryLabel(country)}${city ? `, ${city}` : ''}`;

const ago = (date: Date) => {
    const seconds = Math.max(0, Math.round((Date.now() - date.getTime()) / 1000));
    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.round(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 48) return `${hours}h ago`;
    return `${Math.round(hours / 24)}d ago`;
};

const fullTime = (date: Date) =>
    date.toLocaleString('en-GB', {
        timeZone: TIME_ZONE,
        dateStyle: 'medium',
        timeStyle: 'short',
    });

const duration = (ms: number) => {
    if (ms <= 0) return '—';
    const seconds = Math.round(ms / 1000);
    if (seconds < 60) return `${seconds}s`;
    return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
};

const host = (url: string | null) => {
    if (!url) return 'Direct';
    try {
        return new URL(url).host.replace(/^www\./, '');
    } catch {
        return url;
    }
};

const eventLabel = (name: string) =>
    name in EVENT_LABELS ? EVENT_LABELS[name as EventName] : name;

const percent = (part: number, whole: number) =>
    whole > 0 ? `${Math.round((part / whole) * 100)}%` : '—';

// ---------------------------------------------------------------------------

const Shell = ({ children }: { children: ReactNode }) => (
    <section className="page-container min-h-svh pb-24 pt-24 sm:pt-28">{children}</section>
);

const LiveDot = () => (
    <span className="relative flex size-2" aria-hidden>
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:animate-none" />
        <span className="relative inline-flex size-2 rounded-full bg-primary" />
    </span>
);

const Panel = ({
    title,
    children,
    className,
}: {
    title: string;
    children: ReactNode;
    className?: string;
}) => (
    <div
        className={`rounded-2xl border border-border/60 bg-background-light/70 p-4 sm:p-5 ${className ?? ''}`}
    >
        <h2 className="mb-4 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
            {title}
        </h2>
        {children}
    </div>
);

/** A ranked list with a bar per row. */
const Ranked = ({ rows }: { rows: { label: string; count: number }[] }) => {
    const max = Math.max(1, ...rows.map((row) => row.count));
    if (!rows.length || rows.every((row) => row.count === 0)) {
        return <p className="text-sm text-muted-foreground">Nothing yet.</p>;
    }
    return (
        <ul className="space-y-3">
            {rows.map((row) => (
                <li key={row.label} className="text-sm">
                    <div className="mb-1 flex justify-between gap-4">
                        <span className="truncate text-foreground">{row.label}</span>
                        <span className="tabular-nums text-muted-foreground">{row.count}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-foreground/[0.06]">
                        <div
                            className="h-full rounded-full bg-primary"
                            style={{ width: `${(row.count / max) * 100}%` }}
                        />
                    </div>
                </li>
            ))}
        </ul>
    );
};

/** "From Microsoft Corporation" for companies; ISPs and cloud stay muted. */
const OrgNote = ({ org, type }: { org: string | null; type: string | null }) => {
    if (!org) return null;
    if (type === 'company') {
        return (
            <span className="mt-0.5 flex items-center gap-1 text-xs font-medium text-primary">
                <Building2 size={12} aria-hidden />
                <span className="truncate">From {org}</span>
            </span>
        );
    }
    return (
        <span className="mt-0.5 block truncate text-xs text-muted-foreground">
            via {org}
            {type === 'hosting' && ' (cloud/VPN)'}
        </span>
    );
};

const SourceBadge = ({ source }: { source: string }) => (
    <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
        <Tag size={11} aria-hidden />
        {source}
    </span>
);

// ---------------------------------------------------------------------------

const SetupNeeded = ({ missing }: { missing: string[] }) => (
    <Shell>
        <div className="mx-auto mt-10 max-w-lg rounded-3xl border border-border/60 bg-background-light/70 p-7 sm:p-8">
            <h1 className="font-anton text-4xl">Almost there</h1>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                The visitor dashboard needs these values in <code>.env</code>{' '}
                (and in Vercel&apos;s environment variables):
            </p>
            <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-foreground">
                {missing.map((name) => (
                    <li key={name}>
                        <code>{name}</code>
                    </li>
                ))}
            </ul>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                Then create the tables once with <code>pnpm db:push</code> and
                restart the dev server.
            </p>
        </div>
    </Shell>
);

/** Where a visitor came from, as a name: "LinkedIn" for the site, app and short links. */
const sourceName = (url: string | null) => {
    const h = host(url).toLowerCase();
    if (h === 'direct') return 'Direct';
    if (/linkedin|lnkd\.in/.test(h)) return 'LinkedIn';
    if (/(^|\.)google\.|googlequicksearchbox/.test(h)) return 'Google';
    if (/(^|\.)bing\.com/.test(h)) return 'Bing';
    if (/duckduckgo/.test(h)) return 'DuckDuckGo';
    if (/github\.com/.test(h)) return 'GitHub';
    if (/facebook|fb\.com|com\.facebook/.test(h)) return 'Facebook';
    if (/instagram/.test(h)) return 'Instagram';
    if (/^t\.co$|(^|\.)x\.com|twitter/.test(h)) return 'X (Twitter)';
    if (/reddit/.test(h)) return 'Reddit';
    if (/upwork/.test(h)) return 'Upwork';
    if (/whatsapp/.test(h)) return 'WhatsApp';
    if (/chatgpt|openai/.test(h)) return 'ChatGPT';
    return h;
};

/** "+12%" against the previous period of the same length. */
const Delta = ({ now, before }: { now: number; before: number | null }) => {
    if (before === null) return null;
    if (before === 0) {
        return now > 0 ? <span className="text-xs font-medium text-primary">new</span> : null;
    }
    const change = Math.round(((now - before) / before) * 100);
    if (change === 0) return <span className="text-xs text-muted-foreground">same</span>;
    const up = change > 0;
    return (
        <span
            className={`inline-flex items-center gap-0.5 text-xs font-medium ${up ? 'text-primary' : 'text-red-500'}`}
            title="Compared with the period before"
        >
            {up ? <TrendingUp size={12} aria-hidden /> : <TrendingDown size={12} aria-hidden />}
            {up ? '+' : ''}
            {change}%
        </span>
    );
};

const Stat = ({
    label,
    value,
    hint,
    delta,
    live,
}: {
    label: string;
    value: ReactNode;
    hint?: ReactNode;
    delta?: ReactNode;
    live?: boolean;
}) => (
    <div className="rounded-2xl border border-border/60 bg-background-light/70 p-4 sm:p-5">
        <p className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-muted-foreground sm:text-[11px]">
            {live && <LiveDot />}
            {label}
        </p>
        <p className="mt-2 flex flex-wrap items-baseline gap-x-2 text-2xl font-semibold tabular-nums text-foreground sm:text-3xl">
            {value}
            {delta}
        </p>
        {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
);

const SectionTitle = ({ id, title, hint }: { id: string; title: string; hint?: string }) => (
    <div id={id} className="mb-3 mt-10 scroll-mt-32 sm:mb-4 sm:mt-14">
        <h2 className="font-anton text-2xl leading-none text-foreground sm:text-3xl">{title}</h2>
        {hint && <p className="mt-1.5 text-sm text-muted-foreground">{hint}</p>}
    </div>
);

type Bucket = { key: number; views: number; visitors: number };

/** Visitors (solid) and page views (faint) per day, or per hour for 24h. */
const TrafficChart = ({
    buckets,
    label,
}: {
    buckets: (Bucket & { title: string; axis: string })[];
    label: string;
}) => {
    const max = Math.max(1, ...buckets.map((b) => b.views));
    const ticks = [0, Math.floor(buckets.length / 2), buckets.length - 1];
    return (
        <div>
            <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                    <span className="size-2.5 rounded-sm bg-primary" aria-hidden /> Visitors
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <span className="size-2.5 rounded-sm bg-primary/25" aria-hidden /> Page views
                </span>
                <span className="ml-auto">{label}</span>
            </div>
            <div className="flex h-40 items-end gap-[3px] sm:h-48" role="img" aria-label={`Visitors and page views, ${label}`}>
                {buckets.map((b) => (
                    <div
                        key={b.key}
                        className="group relative flex h-full min-w-0 flex-1 items-end"
                        title={`${b.title}: ${b.visitors} visitor${b.visitors === 1 ? '' : 's'}, ${b.views} page view${b.views === 1 ? '' : 's'}`}
                    >
                        <div
                            className="absolute inset-x-0 bottom-0 rounded-t-[3px] bg-primary/20 transition-colors group-hover:bg-primary/30"
                            style={{ height: `${(b.views / max) * 100}%` }}
                        />
                        <div
                            className="relative w-full rounded-t-[3px] bg-primary transition-opacity group-hover:opacity-85"
                            style={{ height: `${(b.visitors / max) * 100}%` }}
                        />
                    </div>
                ))}
            </div>
            <div className="mt-2 flex justify-between text-[11px] text-muted-foreground">
                {ticks.map((i, n) => (
                    <span key={n}>{buckets[i]?.axis}</span>
                ))}
            </div>
        </div>
    );
};

const HOUR = 60 * 60 * 1000;
/** Pakistan time is UTC+5 all year (no daylight saving). */
const PK_OFFSET_MS = 5 * HOUR;

const Dashboard = async (range: RangeValue) => {
    const since = RANGE_START[range]();
    const inRange = { createdAt: { gte: since } };
    const rangeLabel = RANGES.find((option) => option.value === range)!.label;

    // The period before, same length, for the comparisons ("+12%").
    const span = Date.now() - since.getTime();
    const prevSince = range === 'all' ? null : new Date(since.getTime() - span);
    const inPrev = prevSince ? { createdAt: { gte: prevSince, lt: since } } : null;

    // Chart buckets: hours for 24h, days for 7/30 days, weeks for all time.
    const bucketMs = range === '24h' ? HOUR : range === 'all' ? 7 * DAY : DAY;

    const [
        online,
        rangeVisits,
        totalVisits,
        uniqueVisitors,
        recent,
        pages,
        countries,
        referrers,
        sources,
        devices,
        rating,
        ratingGroups,
        companies,
        orgTypes,
        pendingNotes,
        recentNotes,
        sessionCount,
        bouncedCount,
        sessionAverages,
        eventGroups,
        journeys,
        ignored,
        chartRows,
        firstVisit,
        prevVisits,
        prevUniques,
        prevSessions,
        prevEvents,
    ] = await Promise.all([
        prisma.presence.findMany({
            where: { lastSeen: { gte: onlineSince() } },
            orderBy: { lastSeen: 'desc' },
            take: 50,
        }),
        prisma.visit.count({ where: inRange }),
        prisma.visit.count(),
        countUniqueVisitors(since),
        prisma.visit.findMany({
            where: inRange,
            orderBy: { createdAt: 'desc' },
            take: 100,
        }),
        prisma.visit.groupBy({
            by: ['path'],
            _count: { _all: true },
            where: inRange,
            orderBy: { _count: { path: 'desc' } },
            take: 8,
        }),
        prisma.visit.groupBy({
            by: ['country'],
            _count: { _all: true },
            where: inRange,
            orderBy: { _count: { country: 'desc' } },
            take: 8,
        }),
        prisma.visit.groupBy({
            by: ['referrer'],
            _count: { _all: true },
            where: inRange,
            orderBy: { _count: { referrer: 'desc' } },
            take: 40,
        }),
        prisma.visit.groupBy({
            by: ['source'],
            _count: { _all: true },
            _max: { createdAt: true },
            where: { ...inRange, source: { not: null } },
            orderBy: { _count: { source: 'desc' } },
            take: 12,
        }),
        prisma.visit.groupBy({
            by: ['device'],
            _count: { _all: true },
            where: inRange,
            orderBy: { _count: { device: 'desc' } },
        }),
        ratingSummary(),
        prisma.rating.groupBy({ by: ['stars'], _count: { _all: true } }),
        // Companies whose network visits came from (ISPs and cloud left out).
        prisma.visit.groupBy({
            by: ['org'],
            _count: { _all: true },
            _sum: { durationMs: true },
            _max: { createdAt: true },
            where: { ...inRange, orgType: 'company', org: { not: null } },
            orderBy: { _count: { org: 'desc' } },
            take: 15,
        }),
        prisma.visit.groupBy({
            by: ['orgType'],
            _count: { _all: true },
            where: { ...inRange, orgType: { not: null } },
        }),
        prisma.note.findMany({
            where: { status: 'pending' },
            orderBy: { createdAt: 'desc' },
            take: 50,
        }),
        prisma.note.findMany({
            where: { status: { in: ['approved', 'hidden'] } },
            orderBy: { createdAt: 'desc' },
            take: 24,
        }),
        prisma.session.count({ where: { startedAt: { gte: since } } }),
        // A bounce: one page, nothing clicked.
        prisma.session.count({
            where: { startedAt: { gte: since }, pageviews: 1, events: 0 },
        }),
        prisma.session.aggregate({
            _avg: { pageviews: true, engagedMs: true },
            where: { startedAt: { gte: since } },
        }),
        prisma.event.groupBy({
            by: ['name'],
            _count: { _all: true },
            where: inRange,
            orderBy: { _count: { name: 'desc' } },
        }),
        prisma.session.findMany({
            where: { startedAt: { gte: since } },
            orderBy: { lastSeenAt: 'desc' },
            take: 12,
        }),
        cookies().then((jar) => jar.get('notrack')?.value === '1'),
        // Page views and people per bucket, bucketed in Pakistan time.
        prisma.$queryRaw<{ bucket: bigint; views: bigint; visitors: bigint }[]>`
            SELECT FLOOR((EXTRACT(EPOCH FROM "createdAt") * 1000 + ${PK_OFFSET_MS}) / ${bucketMs})::bigint AS bucket,
                   COUNT(*) AS views,
                   COUNT(DISTINCT COALESCE(
                       "ipHash" || ':' || COALESCE("device", '') || ':' || COALESCE("browser", '') || ':' || COALESCE("os", ''),
                       "visitorId"
                   )) AS visitors
            FROM "Visit" WHERE "createdAt" >= ${since}
            GROUP BY 1 ORDER BY 1`,
        range === 'all'
            ? prisma.visit.findFirst({ orderBy: { createdAt: 'asc' }, select: { createdAt: true } })
            : Promise.resolve(null),
        inPrev ? prisma.visit.count({ where: inPrev }) : Promise.resolve(null),
        prevSince
            ? prisma.$queryRaw<{ count: bigint }[]>`
                SELECT COUNT(DISTINCT COALESCE(
                    "ipHash" || ':' || COALESCE("device", '') || ':' || COALESCE("browser", '') || ':' || COALESCE("os", ''),
                    "visitorId"
                )) AS count
                FROM "Visit" WHERE "createdAt" >= ${prevSince} AND "createdAt" < ${since}`.then((rows) =>
                  Number(rows[0]?.count ?? 0),
              )
            : Promise.resolve(null),
        prevSince
            ? prisma.session.count({ where: { startedAt: { gte: prevSince, lt: since } } })
            : Promise.resolve(null),
        inPrev ? prisma.event.count({ where: inPrev }) : Promise.resolve(null),
    ]);

    // ---- Chart: every bucket in the range, empty ones included ----
    const byBucket = new Map(chartRows.map((row) => [Number(row.bucket), row]));
    const startMs = range === 'all' && firstVisit ? firstVisit.createdAt.getTime() : since.getTime();
    const firstKey = Math.floor((startMs + PK_OFFSET_MS) / bucketMs);
    const lastKey = Math.floor((Date.now() + PK_OFFSET_MS) / bucketMs);
    const fmt = (key: number, options: Intl.DateTimeFormatOptions) =>
        new Date(key * bucketMs).toLocaleString('en-GB', { timeZone: 'UTC', ...options });
    const buckets = [];
    for (let key = Math.max(firstKey, lastKey - 120); key <= lastKey; key++) {
        const row = byBucket.get(key);
        buckets.push({
            key,
            views: Number(row?.views ?? 0),
            visitors: Number(row?.visitors ?? 0),
            title:
                range === '24h'
                    ? fmt(key, { weekday: 'short', hour: '2-digit', minute: '2-digit' })
                    : range === 'all'
                      ? `Week of ${fmt(key, { day: 'numeric', month: 'short' })}`
                      : fmt(key, { weekday: 'short', day: 'numeric', month: 'short' }),
            axis:
                range === '24h'
                    ? fmt(key, { hour: '2-digit', minute: '2-digit' })
                    : fmt(key, { day: 'numeric', month: 'short' }),
        });
    }

    // ---- Sources: referrers grouped by name (LinkedIn app + site = LinkedIn) ----
    const sourceCounts = new Map<string, number>();
    for (const row of referrers) {
        const name = sourceName(row.referrer);
        sourceCounts.set(name, (sourceCounts.get(name) ?? 0) + row._count._all);
    }
    const cameFrom = [...sourceCounts.entries()]
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 8);

    // ---- Journeys: each visit's pages and actions, in order ----
    const journeyIds = journeys.map((session) => session.id);
    const [journeyVisits, journeyEvents] = journeyIds.length
        ? await Promise.all([
              prisma.visit.findMany({
                  where: { sessionId: { in: journeyIds } },
                  orderBy: { createdAt: 'asc' },
                  select: { sessionId: true, path: true, durationMs: true, scrollPct: true, createdAt: true },
              }),
              prisma.event.findMany({
                  where: { sessionId: { in: journeyIds } },
                  orderBy: { createdAt: 'asc' },
                  select: { sessionId: true, name: true, label: true, createdAt: true },
              }),
          ])
        : [[], []];
    type Step =
        | { kind: 'page'; at: Date; path: string; durationMs: number; scrollPct: number }
        | { kind: 'event'; at: Date; name: string; label: string | null };
    const stepsBySession = new Map<string, Step[]>();
    const addStep = (sessionId: string | null, step: Step) => {
        if (!sessionId) return;
        const steps = stepsBySession.get(sessionId) ?? [];
        steps.push(step);
        stepsBySession.set(sessionId, steps);
    };
    for (const visit of journeyVisits) {
        addStep(visit.sessionId, { kind: 'page', at: visit.createdAt, path: visit.path, durationMs: visit.durationMs, scrollPct: visit.scrollPct });
    }
    for (const event of journeyEvents) {
        addStep(event.sessionId, { kind: 'event', at: event.createdAt, name: event.name, label: event.label });
    }
    for (const steps of stepsBySession.values()) {
        steps.sort((a, b) => a.at.getTime() - b.at.getTime());
    }

    const orgCount = (type: string) =>
        orgTypes.find((row) => row.orgType === type)?._count._all ?? 0;
    // Pages each company looked at, from the visits on screen.
    const companyPages = new Map<string, Set<string>>();
    for (const visit of recent) {
        if (visit.orgType !== 'company' || !visit.org) continue;
        const set = companyPages.get(visit.org) ?? new Set<string>();
        set.add(visit.path);
        companyPages.set(visit.org, set);
    }

    // Where each live visitor is, from their latest visit.
    const latestByVisitor = new Map<string, (typeof recent)[number]>();
    for (const visit of recent) {
        if (!latestByVisitor.has(visit.visitorId)) latestByVisitor.set(visit.visitorId, visit);
    }

    const actionsTotal = eventGroups.reduce((sum, row) => sum + row._count._all, 0);
    const periodWord = rangeLabel.toLowerCase();

    const SECTIONS = [
        { id: 'overview', label: 'Overview' },
        { id: 'activity', label: 'Activity' },
        { id: 'audience', label: 'Audience' },
        { id: 'companies', label: 'Companies' },
        { id: 'notes', label: 'Notes', badge: pendingNotes.length },
    ];

    return (
        <Shell>
            <header className="mb-5 flex flex-wrap items-end justify-between gap-4 sm:mb-6">
                <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                        Private dashboard
                    </p>
                    <h1 className="mt-2 font-anton text-4xl leading-none sm:text-5xl">Visitors</h1>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2">
                    <form action={setIgnoreMe}>
                        <input type="hidden" name="ignore" value={ignored ? '0' : '1'} />
                        <ModerateButton
                            label={ignored ? 'Your visits: not counted' : 'Your visits: counted · stop'}
                            tone={ignored ? 'neutral' : 'primary'}
                        />
                    </form>
                    <form action={logout}>
                        <SignOutButton />
                    </form>
                </div>
            </header>

            <Toolbar range={range} generatedAt={Date.now()} />

            {/* A jump to each section. Sticks just below the site nav; the
                strip above it stops the page showing through around the nav. */}
            <div className="sticky top-[72px] z-30 -mx-4 mt-4 border-b border-border/50 bg-background/90 px-4 py-2 backdrop-blur-md before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-[72px] before:bg-background/90 before:backdrop-blur-md sm:-mx-6 sm:px-6">
                <SectionNav sections={SECTIONS} />
            </div>

            {/* ------------------------------------------------ Overview */}
            <SectionTitle id="overview" title="Overview" hint={`${rangeLabel}, compared with the ${periodWord === 'all time' ? 'start' : 'period before'}.`} />

            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <Stat
                    label="Visitors"
                    value={uniqueVisitors}
                    delta={<Delta now={uniqueVisitors} before={prevUniques} />}
                    hint="unique people"
                />
                <Stat
                    label="Visits"
                    value={sessionCount}
                    delta={<Delta now={sessionCount} before={prevSessions} />}
                    hint={sessionCount ? `${(sessionAverages._avg.pageviews ?? 0).toFixed(1)} pages per visit` : 'no visits yet'}
                />
                <Stat
                    label="Page views"
                    value={rangeVisits}
                    delta={<Delta now={rangeVisits} before={prevVisits} />}
                    hint={`${totalVisits} all time`}
                />
                <Stat
                    label="Actions"
                    value={actionsTotal}
                    delta={<Delta now={actionsTotal} before={prevEvents} />}
                    hint="emails, LinkedIn, resume…"
                />
            </div>

            <div className="mt-3 grid gap-3 sm:mt-4 sm:gap-4 lg:grid-cols-4">
                <Panel title="Traffic" className="lg:col-span-2">
                    <TrafficChart buckets={buckets} label={range === '24h' ? 'per hour' : range === 'all' ? 'per week' : 'per day'} />
                </Panel>
                <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:col-span-2">
                    <Stat label="Online now" value={online.length} live hint={online.length ? 'see Activity' : 'nobody right now'} />
                    <Stat label="Time on screen" value={duration(sessionAverages._avg.engagedMs ?? 0)} hint="average per visit" />
                    <Stat label="Bounce rate" value={percent(bouncedCount, sessionCount)} hint="one page, nothing clicked" />
                    <Stat
                        label="Rating"
                        value={
                            rating.count ? (
                                <span className="inline-flex items-center gap-1.5">
                                    {rating.average.toFixed(1)}
                                    <Star size={20} className="fill-primary text-primary" aria-hidden />
                                </span>
                            ) : (
                                '—'
                            )
                        }
                        hint={`${rating.count} rating${rating.count === 1 ? '' : 's'}, all time`}
                    />
                </div>
            </div>

            {/* ------------------------------------------------ Activity */}
            <SectionTitle id="activity" title="Activity" hint="Who is here, and what each visit did, in order." />

            <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-3">
                <div className="grid grid-cols-1 gap-3 sm:gap-4">
                    <Panel title="On the site right now">
                        {online.length ? (
                            <ul className="space-y-3 text-sm">
                                {online.map((person) => {
                                    const last = latestByVisitor.get(person.visitorId);
                                    return (
                                        <li key={person.visitorId} className="flex items-start justify-between gap-4">
                                            <span className="min-w-0">
                                                <span className="block truncate text-foreground">
                                                    {place(last?.country ?? null, last?.city ?? null)}
                                                </span>
                                                <span className="block truncate text-xs text-muted-foreground">
                                                    {person.path} · {last?.device ?? '—'}
                                                </span>
                                                <OrgNote org={last?.org ?? null} type={last?.orgType ?? null} />
                                                {last?.source && (
                                                    <span className="mt-1 block">
                                                        <SourceBadge source={last.source} />
                                                    </span>
                                                )}
                                            </span>
                                            <span className="shrink-0 text-xs text-muted-foreground">{ago(person.lastSeen)}</span>
                                        </li>
                                    );
                                })}
                            </ul>
                        ) : (
                            <p className="text-sm text-muted-foreground">Nobody right now.</p>
                        )}
                    </Panel>
                    <Panel title="What visitors did">
                        <Ranked rows={eventGroups.map((row) => ({ label: eventLabel(row.name), count: row._count._all }))} />
                    </Panel>
                </div>

                <Panel title={`Visitor journeys · latest ${journeys.length}`} className="lg:col-span-2">
                    {journeys.length ? (
                        <ul className="divide-y divide-border/50">
                            {journeys.map((session) => {
                                const steps = stepsBySession.get(session.id) ?? [];
                                const acted = steps.some((step) => step.kind === 'event');
                                return (
                                    <li key={session.id} className="py-4 text-sm first:pt-0 last:pb-0">
                                        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                                            <span className="flex min-w-0 items-center gap-2 font-medium text-foreground">
                                                {acted && <span className="size-1.5 shrink-0 rounded-full bg-primary" title="Took an action" aria-hidden />}
                                                {place(session.country, session.city)}
                                            </span>
                                            <span className="shrink-0 text-xs text-muted-foreground" title={fullTime(session.startedAt)}>
                                                {ago(session.lastSeenAt)} · {duration(session.engagedMs)} on screen
                                            </span>
                                        </div>
                                        <OrgNote org={session.org} type={session.orgType} />
                                        <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                                            {[session.device, session.browser].filter(Boolean).join(' · ')}
                                            {' · from '}
                                            {sourceName(session.referrer)}
                                            {session.source && <SourceBadge source={session.source} />}
                                        </p>
                                        <ol className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs">
                                            {steps.map((step, i) => (
                                                <li key={i} className="flex items-center gap-1.5">
                                                    {i > 0 && <ArrowRight size={11} className="text-muted-foreground/60" aria-hidden />}
                                                    {step.kind === 'page' ? (
                                                        <span className="rounded-md bg-foreground/[0.05] px-2 py-1 text-foreground">
                                                            {step.path}
                                                            <span className="text-muted-foreground">
                                                                {step.durationMs > 0 && ` · ${duration(step.durationMs)}`}
                                                                {step.scrollPct > 0 && ` · ${step.scrollPct}%`}
                                                            </span>
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-1 font-medium text-primary">
                                                            <MousePointerClick size={11} aria-hidden />
                                                            {eventLabel(step.name)}
                                                            {step.label && <span className="font-normal opacity-80">· {step.label}</span>}
                                                        </span>
                                                    )}
                                                </li>
                                            ))}
                                        </ol>
                                    </li>
                                );
                            })}
                        </ul>
                    ) : (
                        <p className="text-sm text-muted-foreground">
                            No visits in this range yet. Each visit shows here as its pages and clicks, in order.
                        </p>
                    )}
                </Panel>
            </div>

            {/* ------------------------------------------------ Audience */}
            <SectionTitle id="audience" title="Audience" hint="Where people come from and what they read." />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
                <Panel title="Came from">
                    <Ranked rows={cameFrom} />
                </Panel>
                <Panel title="Top pages">
                    <Ranked rows={pages.map((row) => ({ label: row.path, count: row._count._all }))} />
                </Panel>
                <Panel title="Countries">
                    <Ranked rows={countries.map((row) => ({ label: countryLabel(row.country), count: row._count._all }))} />
                </Panel>
                <Panel title="Devices">
                    <Ranked rows={devices.map((row) => ({ label: row.device ?? 'Unknown', count: row._count._all }))} />
                </Panel>
            </div>

            <details className="group mt-3 rounded-2xl border border-border/60 bg-background-light/70 sm:mt-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 text-[11px] uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-foreground sm:p-5 [&::-webkit-details-marker]:hidden">
                    Every page view · {periodWord} ({recent.length}
                    {recent.length === 100 ? '+' : ''})
                    <ChevronDown size={16} className="transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <div className="px-4 pb-4 sm:px-5 sm:pb-5">
                    {recent.length ? (
                        <>
                            {/* Phones: one card per visit (a wide table only scrolled sideways). */}
                            <ul className="divide-y divide-border/50 md:hidden">
                                {recent.map((visit) => (
                                    <li key={visit.id} className="py-3 text-sm first:pt-0">
                                        <div className="flex items-baseline justify-between gap-3">
                                            <span className="truncate font-medium text-foreground">{visit.path}</span>
                                            <span className="shrink-0 text-xs text-muted-foreground" title={fullTime(visit.createdAt)}>
                                                {ago(visit.createdAt)}
                                            </span>
                                        </div>
                                        <p className="mt-0.5 text-muted-foreground">{place(visit.country, visit.city)}</p>
                                        <OrgNote org={visit.org} type={visit.orgType} />
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            {[visit.device, visit.browser, visit.os].filter(Boolean).join(' · ')}
                                            {' · from '}
                                            {sourceName(visit.referrer)}
                                            {' · '}
                                            {duration(visit.durationMs)}
                                            {visit.scrollPct > 0 && ` · read ${visit.scrollPct}%`}
                                        </p>
                                        {visit.source && (
                                            <span className="mt-1.5 block">
                                                <SourceBadge source={visit.source} />
                                            </span>
                                        )}
                                    </li>
                                ))}
                            </ul>

                            <div className="hidden md:block">
                                <table className="w-full text-left text-sm">
                                    <thead className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                                        <tr>
                                            <th className="pb-3 font-normal">When</th>
                                            <th className="pb-3 font-normal">Page</th>
                                            <th className="pb-3 font-normal">Where</th>
                                            <th className="pb-3 font-normal">Device</th>
                                            <th className="pb-3 font-normal">From</th>
                                            <th className="pb-3 text-right font-normal">Time</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border/50">
                                        {recent.map((visit) => (
                                            <tr key={visit.id} className="transition-colors hover:bg-foreground/[0.03]">
                                                <td className="py-2.5 pr-4 text-muted-foreground" title={fullTime(visit.createdAt)}>
                                                    {ago(visit.createdAt)}
                                                </td>
                                                <td className="py-2.5 pr-4 text-foreground">{visit.path}</td>
                                                <td className="py-2.5 pr-4">
                                                    {place(visit.country, visit.city)}
                                                    <OrgNote org={visit.org} type={visit.orgType} />
                                                </td>
                                                <td className="py-2.5 pr-4 text-muted-foreground">
                                                    {[visit.device, visit.browser, visit.os].filter(Boolean).join(' · ')}
                                                </td>
                                                <td className="py-2.5 pr-4 text-muted-foreground">
                                                    <span className="flex flex-wrap items-center gap-1.5">
                                                        {sourceName(visit.referrer)}
                                                        {visit.source && <SourceBadge source={visit.source} />}
                                                    </span>
                                                </td>
                                                <td className="py-2.5 text-right tabular-nums text-muted-foreground">
                                                    {duration(visit.durationMs)}
                                                    {visit.scrollPct > 0 && (
                                                        <span className="block text-xs">read {visit.scrollPct}%</span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    ) : (
                        <p className="text-sm text-muted-foreground">No visits in this range.</p>
                    )}
                </div>
            </details>

            {/* ------------------------------------------------ Companies */}
            <SectionTitle id="companies" title="Companies & links" hint="Office networks that visited, and who opened your tracking links." />

            <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-5">
                <Panel title="Companies" className="lg:col-span-3">
                    {companies.length ? (
                        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {companies.map((row) => {
                                const visited = [...(companyPages.get(row.org ?? '') ?? [])];
                                return (
                                    <li key={row.org} className="flex items-start gap-3 rounded-xl bg-foreground/[0.03] p-3">
                                        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                                            <Building2 size={17} aria-hidden />
                                        </span>
                                        <span className="min-w-0 text-sm">
                                            <span className="block truncate font-medium text-foreground">{row.org}</span>
                                            <span className="block text-xs text-muted-foreground">
                                                {row._count._all} view{row._count._all === 1 ? '' : 's'}
                                                {' · '}
                                                {duration(row._sum.durationMs ?? 0)}
                                                {row._max.createdAt && ` · ${ago(row._max.createdAt)}`}
                                            </span>
                                            {visited.length > 0 && (
                                                <span className="mt-0.5 block truncate text-xs text-muted-foreground">{visited.join(', ')}</span>
                                            )}
                                        </span>
                                    </li>
                                );
                            })}
                        </ul>
                    ) : (
                        <p className="text-sm text-muted-foreground">
                            No company networks yet. Visits from offices show up here by name.
                        </p>
                    )}
                    {(orgCount('isp') > 0 || orgCount('hosting') > 0) && (
                        <p className="mt-3 text-xs text-muted-foreground">
                            Not listed: {orgCount('isp')} view{orgCount('isp') === 1 ? '' : 's'} from home or mobile internet
                            {orgCount('hosting') > 0 && `, ${orgCount('hosting')} from cloud or VPN networks`}.
                        </p>
                    )}
                </Panel>

                <Panel title="Tracking links" className="lg:col-span-2">
                    <LinkBuilder />
                    {sources.length > 0 && (
                        <ul className="mt-5 divide-y divide-border/50 border-t border-border/50 text-sm">
                            {sources.map((row) => (
                                <li key={row.source} className="flex items-center justify-between gap-3 py-2.5">
                                    <SourceBadge source={row.source ?? ''} />
                                    <span className="text-xs text-muted-foreground">
                                        {row._count._all} view{row._count._all === 1 ? '' : 's'}
                                        {row._max.createdAt && ` · last ${ago(row._max.createdAt)}`}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </Panel>
            </div>

            {/* ------------------------------------------------ Notes */}
            <SectionTitle
                id="notes"
                title="Notes"
                hint={pendingNotes.length ? `${pendingNotes.length} waiting for your approval.` : 'Nothing waiting. New notes show here before they go on the wall.'}
            />

            {pendingNotes.length > 0 && <NoteGrid notes={pendingNotes} />}

            <div className="mt-3 grid gap-3 sm:mt-4 sm:gap-4 lg:grid-cols-3">
                <Panel title="Ratings · all time">
                    <Ranked
                        rows={[5, 4, 3, 2, 1].map((stars) => ({
                            label: '★'.repeat(stars),
                            count: ratingGroups.find((group) => group.stars === stars)?._count._all ?? 0,
                        }))}
                    />
                </Panel>
                <details className="group rounded-2xl border border-border/60 bg-background-light/70 lg:col-span-2">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 text-[11px] uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-foreground sm:p-5 [&::-webkit-details-marker]:hidden">
                        Published and hidden notes ({recentNotes.length})
                        <ChevronDown size={16} className="transition-transform group-open:rotate-180" aria-hidden />
                    </summary>
                    <div className="px-4 pb-4 sm:px-5 sm:pb-5">
                        {recentNotes.length ? (
                            <NoteGrid notes={recentNotes} columns="md:grid-cols-2" />
                        ) : (
                            <p className="text-sm text-muted-foreground">None yet.</p>
                        )}
                    </div>
                </details>
            </div>
        </Shell>
    );
};

type NoteRow = Awaited<ReturnType<typeof prisma.note.findMany>>[number];

/** Note cards with approve / hide / delete. */
const NoteGrid = ({ notes, columns = 'md:grid-cols-2 lg:grid-cols-3' }: { notes: NoteRow[]; columns?: string }) => (
    <ul className={`grid grid-cols-1 gap-3 ${columns}`}>
        {notes.map((note) => (
            <li
                key={note.id}
                className={`flex flex-col gap-3 rounded-xl border p-4 text-sm ${note.status === 'pending' ? 'border-primary/40 bg-primary/[0.04]' : 'border-border/60 bg-foreground/[0.02]'}`}
            >
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span
                        aria-hidden
                        className="size-3 rounded-full border border-black/10"
                        style={{ backgroundColor: isNoteColor(note.color) ? NOTE_COLORS[note.color].paper : undefined }}
                    />
                    <span className="font-medium text-foreground">{note.name || 'Anonymous'}</span>
                    <span>· {ago(note.createdAt)}</span>
                    <span
                        className={`ml-auto rounded-full px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] ${note.status === 'approved' ? 'bg-primary/10 text-primary' : note.status === 'hidden' ? 'bg-foreground/[0.06]' : 'bg-amber-500/15 text-amber-600'}`}
                    >
                        {note.status === 'pending' ? 'waiting' : note.status}
                    </span>
                </div>
                {note.flag && <p className="text-xs font-medium text-amber-600">⚠ Held back: {note.flag}</p>}
                <p className="whitespace-pre-line break-words text-foreground">{note.message}</p>
                <div className="mt-auto flex flex-wrap gap-2">
                    {note.status !== 'approved' && (
                        <form action={approveNote}>
                            <input type="hidden" name="id" value={note.id} />
                            <ModerateButton label="Approve" tone="primary" />
                        </form>
                    )}
                    {note.status !== 'hidden' && (
                        <form action={hideNote}>
                            <input type="hidden" name="id" value={note.id} />
                            <ModerateButton label="Hide" />
                        </form>
                    )}
                    <form action={deleteNote}>
                        <input type="hidden" name="id" value={note.id} />
                        <ModerateButton label="Delete" tone="danger" />
                    </form>
                </div>
            </li>
        ))}
    </ul>
);

export default async function AdminPage({
    searchParams,
}: {
    searchParams: Promise<{ range?: string }>;
}) {
    const missing = [
        !dbConfigured() && 'DATABASE_URL',
        !dbConfigured() && 'DIRECT_URL',
        !adminConfigured() && 'ADMIN_PASSWORD',
        !adminConfigured() && 'ADMIN_SECRET (at least 32 characters)',
    ].filter(Boolean) as string[];

    if (missing.length) return <SetupNeeded missing={missing} />;

    if (!(await isAdmin())) return <LoginForm />;

    const { range: rawRange } = await searchParams;
    const range: RangeValue = RANGES.some((option) => option.value === rawRange)
        ? (rawRange as RangeValue)
        : '7d';

    try {
        // Neon's free tier sleeps when idle; the first queries after a pause
        // can fail while it wakes. One retry covers that.
        return await Dashboard(range).catch(() => Dashboard(range));
    } catch (error) {
        console.error('[admin] dashboard query failed:', error);
        return (
            <Shell>
                <p className="mx-auto max-w-lg text-sm text-muted-foreground">
                    Could not read the database. If this is a new database, create
                    the tables once with <code>pnpm db:push</code>.
                </p>
            </Shell>
        );
    }
}
