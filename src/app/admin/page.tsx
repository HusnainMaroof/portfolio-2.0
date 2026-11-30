import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import { ArrowRight, Building2, ChevronDown, Mail, StickyNote, Star, Tag, TrendingDown, TrendingUp, User } from 'lucide-react';
import { Prisma } from '@prisma/client';
import { EVENT_LABELS, type EventName } from '@/lib/analytics-events';
import { adminConfigured, isAdmin } from '@/lib/server/admin-auth';
import { dbConfigured, prisma } from '@/lib/server/db';
import {
    onlineSince,
    ratingSummary,
} from '@/lib/server/stats';
import { approveNote, deleteNote, hideNote, logout, setIgnoreMe } from './actions';
import { isNoteColor, NOTE_COLORS } from '@/lib/notes';
import {
    CountMeSwitch,
    LinkBuilder,
    ModerateButton,
    SignOutButton,
    TabNav,
    Toolbar,
    type TabValue,
} from './DashboardControls';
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

/** Bigger totals: "3h 12m" instead of "192m 4s". */
const longDuration = (ms: number) => {
    const minutes = Math.round(ms / 60000);
    if (minutes < 60) return duration(ms);
    const hours = Math.floor(minutes / 60);
    return `${hours}h ${minutes % 60}m`;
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
    // Nothing to compare with (no data in the period before): say nothing.
    if (before === null || before === 0) return null;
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

type Bucket = { key: number; views: number; visitors: number };

/** People (solid) and page views (faint) per day, or per hour for 24h. */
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
                    <span className="size-2.5 rounded-sm bg-primary" aria-hidden /> People
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <span className="size-2.5 rounded-sm bg-primary/25" aria-hidden /> Page views
                </span>
                <span className="ml-auto">{label}</span>
            </div>
            <div className="flex h-40 items-end gap-[3px] sm:h-48" role="img" aria-label={`People and page views, ${label}`}>
                {buckets.map((b) => (
                    <div
                        key={b.key}
                        className="group relative flex h-full min-w-0 flex-1 items-end"
                        title={`${b.title}: ${b.visitors} ${b.visitors === 1 ? 'person' : 'people'}, ${b.views} page view${b.views === 1 ? '' : 's'}`}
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

/** Actions that mean someone reached out. */
const CONTACT_EVENTS = ['email', 'linkedin', 'upwork'];

/** One person, counted once: their network + device when known, else their cookie. */
const PERSON_SQL = Prisma.sql`COALESCE(
    "ipHash" || ':' || COALESCE("device", '') || ':' || COALESCE("browser", '') || ':' || COALESCE("os", ''),
    "visitorId"
)`;

/** "/projects/crispies" → "Crispies case study". */
const pageName = (path: string) => {
    if (path === '/') return 'Home';
    const project = path.match(/^\/projects\/([^/?#]+)/);
    if (project) {
        const slug = project[1].replace(/-/g, ' ');
        return `${slug.charAt(0).toUpperCase()}${slug.slice(1)} case study`;
    }
    const name = path.replace(/^\//, '').replace(/[-/]/g, ' ');
    return name ? `${name.charAt(0).toUpperCase()}${name.slice(1)}` : path;
};

type SessionRow = Awaited<ReturnType<typeof prisma.session.findMany>>[number];
type Step =
    | { kind: 'page'; at: Date; path: string; durationMs: number; scrollPct: number }
    | { kind: 'event'; at: Date; name: string; label: string | null };

/** Each visit's pages and clicks, in order. */
const loadSteps = async (sessionIds: string[]) => {
    const steps = new Map<string, Step[]>();
    if (!sessionIds.length) return steps;
    const [visits, events] = await Promise.all([
        prisma.visit.findMany({
            where: { sessionId: { in: sessionIds } },
            orderBy: { createdAt: 'asc' },
            select: { sessionId: true, path: true, durationMs: true, scrollPct: true, createdAt: true },
        }),
        prisma.event.findMany({
            where: { sessionId: { in: sessionIds } },
            orderBy: { createdAt: 'asc' },
            select: { sessionId: true, name: true, label: true, createdAt: true },
        }),
    ]);
    const add = (id: string | null, step: Step) => {
        if (!id) return;
        const list = steps.get(id) ?? [];
        list.push(step);
        steps.set(id, list);
    };
    for (const v of visits) {
        add(v.sessionId, { kind: 'page', at: v.createdAt, path: v.path, durationMs: v.durationMs, scrollPct: v.scrollPct });
    }
    for (const e of events) add(e.sessionId, { kind: 'event', at: e.createdAt, name: e.name, label: e.label });
    for (const list of steps.values()) list.sort((a, b) => a.at.getTime() - b.at.getTime());
    return steps;
};

/** An IP address, linking to its public details (owner, location) on ipinfo.io. */
const IpLink = ({ ip }: { ip: string }) => (
    <a
        href={`https://ipinfo.io/${encodeURIComponent(ip)}`}
        target="_blank"
        rel="noopener noreferrer"
        title="Look up this IP"
        className="rounded bg-foreground/[0.06] px-1.5 py-0.5 font-mono text-[11px] text-foreground transition-colors hover:bg-primary/10 hover:text-primary"
    >
        {ip}
    </a>
);

/** How many steps a card shows before "+ N more". */
const STEP_LIMIT = 6;

/**
 * One visit, told as a short story: who (company, tracked link or place),
 * how they arrived, then each page and click in order.
 */
const PersonCard = ({ session, steps, compact }: { session: SessionRow; steps: Step[]; compact?: boolean }) => {
    const company = session.orgType === 'company' ? session.org : null;
    const where = [session.city, regionLabel(session.country)].filter(Boolean).join(', ') || 'Unknown location';
    const contacted = steps.some((s) => s.kind === 'event' && CONTACT_EVENTS.includes(s.name));
    const shown = compact ? [] : steps.slice(0, STEP_LIMIT);
    const hidden = compact ? 0 : steps.length - shown.length;
    const pages = steps.filter((s) => s.kind === 'page').length || session.pageviews;

    return (
        <li className="rounded-2xl border border-border/60 bg-background-light/70 p-4 sm:p-5">
            <div className="flex items-start gap-3">
                <span
                    className={`grid size-10 shrink-0 place-items-center rounded-xl ${company ? 'bg-primary/10 text-primary' : session.source ? 'bg-amber-500/15 text-amber-600' : 'bg-foreground/[0.06] text-muted-foreground'}`}
                    aria-hidden
                >
                    {company ? <Building2 size={18} /> : session.source ? <Tag size={18} /> : <User size={18} />}
                </span>
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                        <p className="min-w-0 truncate font-medium text-foreground">
                            {company ?? (session.source ? `Opened your “${session.source}” link` : `Visitor from ${where}`)}
                        </p>
                        <p className="shrink-0 text-right text-xs text-muted-foreground" title={fullTime(session.startedAt)}>
                            {session.engagedMs > 0 && (
                                <span className="font-medium tabular-nums text-foreground">
                                    {duration(session.engagedMs)} on site ·{' '}
                                </span>
                            )}
                            {ago(session.lastSeenAt)}
                        </p>
                    </div>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                        {company || session.source ? `${where} · ` : ''}
                        {[session.device, session.browser].filter(Boolean).join(', ') || 'Unknown device'}
                        {' · came from '}
                        {sourceName(session.referrer)}
                    </p>
                    {/* The network they browsed from (internet provider, or a
                        cloud / VPN) and their IP. Companies are the title. */}
                    {((session.org && !company) || session.ip) && (
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                            {session.org && !company && (
                                <span className="min-w-0 truncate">
                                    via {session.org}
                                    {session.orgType === 'hosting' && ' (cloud or VPN)'}
                                </span>
                            )}
                            {session.ip && <IpLink ip={session.ip} />}
                        </p>
                    )}
                    <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                        <span className="rounded-full bg-foreground/[0.06] px-2 py-0.5 text-muted-foreground">
                            {pages} page{pages === 1 ? '' : 's'}
                        </span>
                        {session.source && company && <SourceBadge source={session.source} />}
                        {contacted && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 font-medium text-primary-foreground">
                                <Mail size={11} aria-hidden /> Got in touch
                            </span>
                        )}
                    </div>
                </div>
            </div>

            {shown.length > 0 && (
                <ol className="mt-4 space-y-2 border-l border-border/70 pl-4 sm:ml-5">
                    {shown.map((step, i) => (
                        <li key={i} className="relative text-sm">
                            <span
                                aria-hidden
                                className={`absolute -left-[21px] top-1.5 size-2.5 rounded-full border-2 border-background ${step.kind === 'event' ? 'bg-primary' : 'bg-foreground/30'}`}
                            />
                            {step.kind === 'page' ? (
                                <p className="flex flex-wrap items-baseline gap-x-2">
                                    <span className="text-foreground">Read {pageName(step.path)}</span>
                                    <span className="text-xs text-muted-foreground">
                                        {[
                                            step.durationMs > 0 && duration(step.durationMs),
                                            step.scrollPct > 0 && `${step.scrollPct}% of the page`,
                                        ]
                                            .filter(Boolean)
                                            .join(' · ')}
                                    </span>
                                </p>
                            ) : (
                                <p className="flex flex-wrap items-baseline gap-x-2 font-medium text-primary">
                                    {eventLabel(step.name)}
                                    {step.label && <span className="text-xs font-normal text-muted-foreground">{step.label}</span>}
                                </p>
                            )}
                        </li>
                    ))}
                    {hidden > 0 && (
                        <li className="text-xs text-muted-foreground">+ {hidden} more step{hidden === 1 ? '' : 's'}</li>
                    )}
                </ol>
            )}
        </li>
    );
};

const regionLabel = (code: string | null) => {
    if (!code || !/^[A-Z]{2}$/.test(code)) return null;
    try {
        return regionNames.of(code) ?? code;
    } catch {
        return code;
    }
};

const EmptyState = ({ title, children }: { title: string; children?: ReactNode }) => (
    <div className="rounded-2xl border border-dashed border-border/70 p-8 text-center">
        <p className="font-medium text-foreground">{title}</p>
        {children && <p className="mx-auto mt-1.5 max-w-md text-sm text-muted-foreground">{children}</p>}
    </div>
);

const tabHref = (range: RangeValue, tab: TabValue, extra?: Record<string, string>) =>
    `/admin?${new URLSearchParams({ range, tab, ...extra })}`;

// ===========================================================================

const DashboardFrame = async ({
    range,
    tab,
    children,
}: {
    range: RangeValue;
    tab: TabValue;
    children: ReactNode;
}) => {
    const [pendingCount, ignored] = await Promise.all([
        prisma.note.count({ where: { status: 'pending' } }),
        cookies().then((jar) => jar.get('notrack')?.value === '1'),
    ]);

    const TABS: { value: TabValue; label: string; badge?: number }[] = [
        { value: 'overview', label: 'Overview' },
        { value: 'people', label: 'People' },
        { value: 'traffic', label: 'Traffic' },
        { value: 'links', label: 'Links' },
        { value: 'notes', label: 'Notes', badge: pendingCount },
    ];

    return (
        <Shell>
            <header className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Private dashboard</p>
                    <h1 className="mt-2 font-anton text-4xl leading-none sm:text-5xl">Visitors</h1>
                </div>
                <div className="flex items-center gap-2">
                    <form action={setIgnoreMe}>
                        <input type="hidden" name="ignore" value={ignored ? '0' : '1'} />
                        <CountMeSwitch counting={!ignored} />
                    </form>
                    <form action={logout}>
                        <SignOutButton />
                    </form>
                </div>
            </header>

            {/* Tabs stick just below the site nav while you scroll. */}
            <div className="sticky top-[72px] z-30 -mx-4 mt-6 border-b border-border/60 bg-background/90 px-4 backdrop-blur-md sm:-mx-6 sm:px-6">
                <TabNav tabs={TABS} current={tab} />
            </div>

            {tab !== 'notes' && (
                <div className="mt-5">
                    <Toolbar range={range} generatedAt={Date.now()} />
                </div>
            )}

            <div className="mt-6">{children}</div>
        </Shell>
    );
};

// ---------------------------------------------------------------- Overview

const OverviewTab = async ({ range }: { range: RangeValue }) => {
    const since = RANGE_START[range]();
    const span = Date.now() - since.getTime();
    const prevSince = range === 'all' ? null : new Date(since.getTime() - span);
    const bucketMs = range === '24h' ? HOUR : range === 'all' ? 7 * DAY : DAY;

    // The headline numbers for this period and the one before, in one query
    // per table (three) instead of eleven separate ones.
    const from = prevSince ?? since;

    const [
        visitRows,
        sessionRows,
        eventRows,
        online,
        pendingNotes,
        chartRows,
        firstVisit,
        sources,
        highlights,
    ] = await Promise.all([
        prisma.$queryRaw<{ people: bigint; views: bigint; prev_people: bigint; prev_views: bigint; companies: bigint }[]>`
            SELECT COUNT(DISTINCT ${PERSON_SQL}) FILTER (WHERE "createdAt" >= ${since}) AS people,
                   COUNT(*) FILTER (WHERE "createdAt" >= ${since}) AS views,
                   COUNT(DISTINCT ${PERSON_SQL}) FILTER (WHERE "createdAt" < ${since}) AS prev_people,
                   COUNT(*) FILTER (WHERE "createdAt" < ${since}) AS prev_views,
                   COUNT(DISTINCT "org") FILTER (WHERE "createdAt" >= ${since} AND "orgType" = 'company') AS companies
            FROM "Visit" WHERE "createdAt" >= ${from}`,
        prisma.$queryRaw<{ avg_ms: number | null; total_ms: bigint | null; prev_avg_ms: number | null; link_visits: bigint }[]>`
            SELECT (AVG("engagedMs") FILTER (WHERE "startedAt" >= ${since} AND "engagedMs" > 0))::float AS avg_ms,
                   SUM("engagedMs") FILTER (WHERE "startedAt" >= ${since}) AS total_ms,
                   (AVG("engagedMs") FILTER (WHERE "startedAt" < ${since} AND "engagedMs" > 0))::float AS prev_avg_ms,
                   COUNT(*) FILTER (WHERE "startedAt" >= ${since} AND "source" IS NOT NULL) AS link_visits
            FROM "Session" WHERE "startedAt" >= ${from}`,
        prisma.$queryRaw<{ contacts: bigint; prev_contacts: bigint }[]>`
            SELECT COUNT(*) FILTER (WHERE "createdAt" >= ${since}) AS contacts,
                   COUNT(*) FILTER (WHERE "createdAt" < ${since}) AS prev_contacts
            FROM "Event" WHERE "createdAt" >= ${from} AND "name" IN (${Prisma.join(CONTACT_EVENTS)})`,
        prisma.presence.count({ where: { lastSeen: { gte: onlineSince() } } }),
        prisma.note.count({ where: { status: 'pending' } }),
        prisma.$queryRaw<{ bucket: bigint; views: bigint; visitors: bigint }[]>`
            SELECT FLOOR((EXTRACT(EPOCH FROM "createdAt") * 1000 + ${PK_OFFSET_MS}) / ${bucketMs})::bigint AS bucket,
                   COUNT(*) AS views,
                   COUNT(DISTINCT ${PERSON_SQL}) AS visitors
            FROM "Visit" WHERE "createdAt" >= ${since}
            GROUP BY 1 ORDER BY 1`,
        range === 'all'
            ? prisma.visit.findFirst({ orderBy: { createdAt: 'asc' }, select: { createdAt: true } })
            : Promise.resolve(null),
        prisma.visit.groupBy({
            by: ['referrer'],
            _count: { _all: true },
            where: { createdAt: { gte: since } },
            orderBy: { _count: { referrer: 'desc' } },
            take: 40,
        }),
        prisma.session.findMany({
            where: {
                startedAt: { gte: since },
                OR: [{ orgType: 'company' }, { source: { not: null } }, { events: { gt: 0 } }],
            },
            orderBy: { lastSeenAt: 'desc' },
            take: 4,
        }),
    ]);

    // Chart: every bucket in the range, empty ones included.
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
            axis: range === '24h' ? fmt(key, { hour: '2-digit', minute: '2-digit' }) : fmt(key, { day: 'numeric', month: 'short' }),
        });
    }

    const counts = new Map<string, number>();
    for (const row of sources) {
        const name = sourceName(row.referrer);
        counts.set(name, (counts.get(name) ?? 0) + row._count._all);
    }
    const cameFrom = [...counts.entries()]
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

    const steps = await loadSteps(highlights.map((s) => s.id));
    const when =
        range === '24h' ? 'In the last 24 hours' : range === '7d' ? 'In the last 7 days' : range === '30d' ? 'In the last 30 days' : 'Since tracking began';
    const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
    const num = (value: bigint | number | null | undefined) => Number(value ?? 0);
    const before = (value: number) => (prevSince ? value : null);
    const v = visitRows[0];
    const se = sessionRows[0];
    const ev = eventRows[0];
    const people = num(v?.people);
    const prevPeople = before(num(v?.prev_people));
    const views = num(v?.views);
    const prevViews = before(num(v?.prev_views));
    const companyTotal = num(v?.companies);
    const avgTime = num(se?.avg_ms);
    const prevAvgTime = before(num(se?.prev_avg_ms));
    const totalTime = num(se?.total_ms);
    const linkPeople = num(se?.link_visits);
    const contacts = num(ev?.contacts);
    const prevContacts = before(num(ev?.prev_contacts));

    return (
        <div className="space-y-6">
            {/* The headline, in words. */}
            <p className="max-w-3xl text-xl leading-snug text-foreground sm:text-2xl">
                {when}, <strong className="font-semibold">{plural(people, 'person', 'people')}</strong> visited your
                portfolio
                {companyTotal > 0 && (
                    <>
                        , {plural(companyTotal, 'company', 'companies')} among them
                    </>
                )}
                {avgTime > 0 && (
                    <>
                        , and stayed <strong className="font-semibold">{duration(avgTime)}</strong> on average
                    </>
                )}
                .{' '}
                {contacts > 0 ? (
                    <>
                        <strong className="font-semibold text-primary">{plural(contacts, 'click', 'clicks')}</strong> to get in touch.
                    </>
                ) : (
                    <span className="text-muted-foreground">Nobody has clicked to get in touch yet.</span>
                )}
            </p>

            {/* Things that want your attention, only when there are any. */}
            {(pendingNotes > 0 || online > 0) && (
                <div className="flex flex-wrap gap-2">
                    {pendingNotes > 0 && (
                        <a
                            href={tabHref(range, 'notes')}
                            className="inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-sm font-medium text-amber-700 transition-colors hover:bg-amber-500/15 dark:text-amber-400"
                        >
                            <StickyNote size={15} aria-hidden />
                            {plural(pendingNotes, 'note', 'notes')} waiting for approval
                            <ArrowRight size={14} aria-hidden />
                        </a>
                    )}
                    {online > 0 && (
                        <a
                            href={tabHref(range, 'people')}
                            className="inline-flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 px-3.5 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/15"
                        >
                            <LiveDot />
                            {plural(online, 'person is', 'people are')} on the site right now
                            <ArrowRight size={14} aria-hidden />
                        </a>
                    )}
                </div>
            )}

            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <Stat label="People" value={people} delta={<Delta now={people} before={prevPeople} />} hint="different visitors" />
                <Stat label="Page views" value={views} delta={<Delta now={views} before={prevViews} />} hint="pages opened" />
                <Stat
                    label="Time on site"
                    value={avgTime ? duration(avgTime) : '—'}
                    delta={<Delta now={avgTime} before={prevAvgTime} />}
                    hint={totalTime ? `average per visit · ${longDuration(totalTime)} in total` : 'average per visit'}
                />
                <Stat
                    label="Got in touch"
                    value={contacts}
                    delta={<Delta now={contacts} before={prevContacts} />}
                    hint="email, LinkedIn or Upwork"
                />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-3">
                <Panel title="Visitors over time" className="lg:col-span-2">
                    <TrafficChart buckets={buckets} label={range === '24h' ? 'per hour' : range === 'all' ? 'per week' : 'per day'} />
                </Panel>
                <Panel title="Where they came from">
                    <Ranked rows={cameFrom} />
                    {linkPeople > 0 && (
                        <p className="mt-4 text-xs text-muted-foreground">
                            {plural(linkPeople, 'visit', 'visits')} through your tracked links.
                        </p>
                    )}
                </Panel>
            </div>

            <section>
                <div className="mb-3 flex items-baseline justify-between gap-4">
                    <h2 className="text-lg font-semibold text-foreground">Worth a look</h2>
                    <a href={tabHref(range, 'people')} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                        All people <ArrowRight size={14} aria-hidden />
                    </a>
                </div>
                {highlights.length ? (
                    <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        {highlights.map((session) => (
                            <PersonCard key={session.id} session={session} steps={steps.get(session.id) ?? []} compact />
                        ))}
                    </ul>
                ) : (
                    <EmptyState title="No standout visits yet">
                        Visits from company networks, through your tracked links, or where someone clicked to get in
                        touch show up here.
                    </EmptyState>
                )}
            </section>
        </div>
    );
};

// ---------------------------------------------------------------- People

type WhoFilter = 'all' | 'companies' | 'links' | 'contacted';

const WHO_FILTERS: { value: WhoFilter; label: string }[] = [
    { value: 'all', label: 'Everyone' },
    { value: 'companies', label: 'Companies' },
    { value: 'links', label: 'Tracked links' },
    { value: 'contacted', label: 'Took action' },
];

const PeopleTab = async ({ range, who }: { range: RangeValue; who: WhoFilter }) => {
    const since = RANGE_START[range]();
    const filter =
        who === 'companies'
            ? { orgType: 'company' }
            : who === 'links'
              ? { source: { not: null } }
              : who === 'contacted'
                ? { events: { gt: 0 } }
                : {};

    const [sessions, online] = await Promise.all([
        prisma.session.findMany({
            where: { startedAt: { gte: since }, ...filter },
            orderBy: { lastSeenAt: 'desc' },
            take: 30,
        }),
        prisma.presence.findMany({
            where: { lastSeen: { gte: onlineSince() } },
            orderBy: { lastSeen: 'desc' },
            take: 20,
        }),
    ]);
    const steps = await loadSteps(sessions.map((s) => s.id));

    return (
        <div className="space-y-6">
            {online.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-primary/30 bg-primary/[0.06] px-4 py-3 text-sm">
                    <span className="inline-flex items-center gap-2 font-medium text-primary">
                        <LiveDot /> {online.length} on the site now
                    </span>
                    <span className="text-muted-foreground">
                        reading {[...new Set(online.map((p) => pageName(p.path)))].join(', ')}
                    </span>
                </div>
            )}

            <div className="flex flex-wrap gap-2" role="group" aria-label="Show">
                {WHO_FILTERS.map((option) => (
                    <a
                        key={option.value}
                        href={tabHref(range, 'people', { who: option.value })}
                        aria-current={who === option.value ? 'true' : undefined}
                        className={`inline-flex h-9 items-center rounded-full px-4 text-sm transition-colors ${who === option.value ? 'bg-foreground text-background' : 'bg-foreground/[0.05] text-muted-foreground hover:text-foreground'}`}
                    >
                        {option.label}
                    </a>
                ))}
            </div>

            {sessions.length ? (
                <ul className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                    {sessions.map((session) => (
                        <PersonCard key={session.id} session={session} steps={steps.get(session.id) ?? []} />
                    ))}
                </ul>
            ) : (
                <EmptyState title="Nobody here yet">
                    {who === 'all'
                        ? 'No visits in this time range.'
                        : 'No visits match this filter in this time range. Try a longer range.'}
                </EmptyState>
            )}
            {sessions.length === 30 && (
                <p className="text-center text-xs text-muted-foreground">Showing the latest 30 visits.</p>
            )}
        </div>
    );
};

// ---------------------------------------------------------------- Traffic

const TrafficTab = async ({ range }: { range: RangeValue }) => {
    const since = RANGE_START[range]();
    const inRange = { createdAt: { gte: since } };
    const [referrers, pages, countries, devices, recent] = await Promise.all([
        prisma.visit.groupBy({ by: ['referrer'], _count: { _all: true }, where: inRange, orderBy: { _count: { referrer: 'desc' } }, take: 40 }),
        prisma.visit.groupBy({ by: ['path'], _count: { _all: true }, where: inRange, orderBy: { _count: { path: 'desc' } }, take: 8 }),
        prisma.visit.groupBy({ by: ['country'], _count: { _all: true }, where: inRange, orderBy: { _count: { country: 'desc' } }, take: 8 }),
        prisma.visit.groupBy({ by: ['device'], _count: { _all: true }, where: inRange, orderBy: { _count: { device: 'desc' } } }),
        prisma.visit.findMany({ where: inRange, orderBy: { createdAt: 'desc' }, take: 100 }),
    ]);

    const counts = new Map<string, number>();
    for (const row of referrers) {
        const name = sourceName(row.referrer);
        counts.set(name, (counts.get(name) ?? 0) + row._count._all);
    }
    const cameFrom = [...counts.entries()]
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 8);

    return (
        <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Counted in page views.</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
                <Panel title="Came from">
                    <Ranked rows={cameFrom} />
                </Panel>
                <Panel title="Most read pages">
                    <Ranked rows={pages.map((row) => ({ label: pageName(row.path), count: row._count._all }))} />
                </Panel>
                <Panel title="Countries">
                    <Ranked rows={countries.map((row) => ({ label: countryLabel(row.country), count: row._count._all }))} />
                </Panel>
                <Panel title="Devices">
                    <Ranked rows={devices.map((row) => ({ label: row.device ?? 'Unknown', count: row._count._all }))} />
                </Panel>
            </div>

            <details className="group rounded-2xl border border-border/60 bg-background-light/70">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 text-sm font-medium text-foreground transition-colors hover:text-primary sm:p-5 [&::-webkit-details-marker]:hidden">
                    Every page view ({recent.length}
                    {recent.length === 100 ? '+' : ''})
                    <ChevronDown size={16} className="text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <div className="px-4 pb-4 sm:px-5 sm:pb-5">
                    {recent.length ? (
                        <ul className="divide-y divide-border/50">
                            {recent.map((visit) => (
                                <li key={visit.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2.5 text-sm">
                                    <span className="min-w-0 text-foreground">
                                        {pageName(visit.path)}
                                        <span className="ml-2 text-xs text-muted-foreground">
                                            {place(visit.country, visit.city)} · {visit.device ?? '—'} · from {sourceName(visit.referrer)}
                                            {visit.org && ` · ${visit.org}`}
                                            {visit.ip && ` · ${visit.ip}`}
                                        </span>
                                    </span>
                                    <span className="shrink-0 text-xs tabular-nums text-muted-foreground" title={fullTime(visit.createdAt)}>
                                        {duration(visit.durationMs)}
                                        {visit.scrollPct > 0 && ` · ${visit.scrollPct}%`} · {ago(visit.createdAt)}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-sm text-muted-foreground">No page views in this range.</p>
                    )}
                </div>
            </details>
        </div>
    );
};

// ---------------------------------------------------------------- Links & companies

const LinksTab = async ({ range }: { range: RangeValue }) => {
    const since = RANGE_START[range]();
    const inRange = { createdAt: { gte: since } };
    const [sources, companies, orgTypes, companyVisits] = await Promise.all([
        prisma.session.groupBy({
            by: ['source'],
            _count: { _all: true },
            _sum: { pageviews: true, events: true },
            _max: { lastSeenAt: true },
            where: { startedAt: { gte: since }, source: { not: null } },
            orderBy: { _max: { lastSeenAt: 'desc' } },
        }),
        prisma.visit.groupBy({
            by: ['org'],
            _count: { _all: true },
            _sum: { durationMs: true },
            _max: { createdAt: true },
            where: { ...inRange, orgType: 'company', org: { not: null } },
            orderBy: { _max: { createdAt: 'desc' } },
            take: 30,
        }),
        prisma.visit.groupBy({ by: ['orgType'], _count: { _all: true }, where: { ...inRange, orgType: { not: null } } }),
        prisma.visit.findMany({
            where: { ...inRange, orgType: 'company', org: { not: null } },
            select: { org: true, path: true },
            take: 300,
        }),
    ]);
    const pagesByOrg = new Map<string, Set<string>>();
    for (const v of companyVisits) {
        const set = pagesByOrg.get(v.org!) ?? new Set<string>();
        set.add(pageName(v.path));
        pagesByOrg.set(v.org!, set);
    }
    const orgCount = (type: string) => orgTypes.find((row) => row.orgType === type)?._count._all ?? 0;

    return (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
            <div className="space-y-4 lg:col-span-2">
                <Panel title="Share a tracked link">
                    <p className="mb-4 text-sm text-muted-foreground">
                        Sending your portfolio to someone? Make a link just for them. When they open it, you see it
                        here and under People, even if they come back later on their own.
                    </p>
                    <LinkBuilder />
                </Panel>
                <Panel title="Your tracked links">
                    {sources.length ? (
                        <ul className="divide-y divide-border/50">
                            {sources.map((row) => (
                                <li key={row.source} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                                    <SourceBadge source={row.source ?? ''} />
                                    <span className="text-right text-xs text-muted-foreground">
                                        opened {row._count._all}×{' · '}
                                        {row._sum.pageviews ?? 0} pages
                                        {(row._sum.events ?? 0) > 0 && ` · ${row._sum.events} clicks`}
                                        {row._max.lastSeenAt && <span className="block">last {ago(row._max.lastSeenAt)}</span>}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-sm text-muted-foreground">None opened in this time range.</p>
                    )}
                </Panel>
            </div>

            <Panel title="Companies that visited" className="lg:col-span-3">
                <p className="-mt-2 mb-4 text-sm text-muted-foreground">
                    Named from the office network a visit came from. Home and mobile internet is left out.
                </p>
                {companies.length ? (
                    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {companies.map((row) => (
                            <li key={row.org} className="flex items-start gap-3 rounded-xl bg-foreground/[0.03] p-3">
                                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                                    <Building2 size={17} aria-hidden />
                                </span>
                                <span className="min-w-0 text-sm">
                                    <span className="block truncate font-medium text-foreground">{row.org}</span>
                                    <span className="block text-xs text-muted-foreground">
                                        {row._count._all} page{row._count._all === 1 ? '' : 's'}
                                        {(row._sum.durationMs ?? 0) > 0 && ` · ${duration(row._sum.durationMs ?? 0)}`}
                                        {row._max.createdAt && ` · ${ago(row._max.createdAt)}`}
                                    </span>
                                    <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                                        {[...(pagesByOrg.get(row.org ?? '') ?? [])].join(', ')}
                                    </span>
                                </span>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <EmptyState title="No company networks yet">Visits from offices show up here by name.</EmptyState>
                )}
                {(orgCount('isp') > 0 || orgCount('hosting') > 0) && (
                    <p className="mt-4 text-xs text-muted-foreground">
                        Not listed: {orgCount('isp')} page views from home or mobile internet
                        {orgCount('hosting') > 0 && `, ${orgCount('hosting')} from cloud or VPN networks`}.
                    </p>
                )}
            </Panel>
        </div>
    );
};

// ---------------------------------------------------------------- Notes

const NotesTab = async () => {
    const [pending, published, rating, ratingGroups] = await Promise.all([
        prisma.note.findMany({ where: { status: 'pending' }, orderBy: { createdAt: 'desc' }, take: 50 }),
        prisma.note.findMany({ where: { status: { in: ['approved', 'hidden'] } }, orderBy: { createdAt: 'desc' }, take: 48 }),
        ratingSummary(),
        prisma.rating.groupBy({ by: ['stars'], _count: { _all: true } }),
    ]);

    return (
        <div className="space-y-8">
            <section>
                <h2 className="mb-1 text-lg font-semibold text-foreground">Waiting for you</h2>
                <p className="mb-4 text-sm text-muted-foreground">
                    New notes stay off the wall until you approve them.
                </p>
                {pending.length ? (
                    <NoteGrid notes={pending} />
                ) : (
                    <EmptyState title="All caught up">No notes waiting for approval.</EmptyState>
                )}
            </section>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <section className="lg:col-span-2">
                    <h2 className="mb-4 text-lg font-semibold text-foreground">
                        On the wall and hidden <span className="text-muted-foreground">({published.length})</span>
                    </h2>
                    {published.length ? (
                        <NoteGrid notes={published} columns="md:grid-cols-2" />
                    ) : (
                        <p className="text-sm text-muted-foreground">None yet.</p>
                    )}
                </section>
                <Panel title="Star ratings" className="self-start">
                    <p className="mb-4 flex items-center gap-2 text-3xl font-semibold tabular-nums text-foreground">
                        {rating.count ? rating.average.toFixed(1) : '—'}
                        <Star size={22} className="fill-primary text-primary" aria-hidden />
                        <span className="text-sm font-normal text-muted-foreground">
                            from {rating.count} rating{rating.count === 1 ? '' : 's'}
                        </span>
                    </p>
                    <Ranked
                        rows={[5, 4, 3, 2, 1].map((stars) => ({
                            label: '★'.repeat(stars),
                            count: ratingGroups.find((group) => group.stars === stars)?._count._all ?? 0,
                        }))}
                    />
                </Panel>
            </div>
        </div>
    );
};

type NoteRow = Awaited<ReturnType<typeof prisma.note.findMany>>[number];

/** Note cards with approve / hide / delete. */
const NoteGrid = ({ notes, columns = 'md:grid-cols-2 lg:grid-cols-3' }: { notes: NoteRow[]; columns?: string }) => (
    <ul className={`grid grid-cols-1 gap-3 ${columns}`}>
        {notes.map((note) => (
            <li
                key={note.id}
                className={`flex flex-col gap-3 rounded-xl border p-4 text-sm ${note.status === 'pending' ? 'border-amber-500/40 bg-amber-500/[0.05]' : 'border-border/60 bg-foreground/[0.02]'}`}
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
                        {note.status === 'pending' ? 'waiting' : note.status === 'approved' ? 'on the wall' : 'hidden'}
                    </span>
                </div>
                {note.flag && <p className="text-xs font-medium text-amber-600">⚠ Held back: {note.flag}</p>}
                <p className="whitespace-pre-line break-words text-foreground">{note.message}</p>
                <div className="mt-auto flex flex-wrap gap-2">
                    {note.status !== 'approved' && (
                        <form action={approveNote}>
                            <input type="hidden" name="id" value={note.id} />
                            <ModerateButton label="Put on the wall" tone="primary" />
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

const TAB_VALUES: TabValue[] = ['overview', 'people', 'traffic', 'links', 'notes'];

export default async function AdminPage({
    searchParams,
}: {
    searchParams: Promise<{ range?: string; tab?: string; who?: string }>;
}) {
    const missing = [
        !dbConfigured() && 'DATABASE_URL',
        !dbConfigured() && 'DIRECT_URL',
        !adminConfigured() && 'ADMIN_PASSWORD',
        !adminConfigured() && 'ADMIN_SECRET (at least 32 characters)',
    ].filter(Boolean) as string[];

    if (missing.length) return <SetupNeeded missing={missing} />;

    if (!(await isAdmin())) return <LoginForm />;

    const params = await searchParams;
    const range: RangeValue = RANGES.some((option) => option.value === params.range)
        ? (params.range as RangeValue)
        : '7d';
    const tab: TabValue = TAB_VALUES.includes(params.tab as TabValue) ? (params.tab as TabValue) : 'overview';
    const who: WhoFilter = WHO_FILTERS.some((f) => f.value === params.who) ? (params.who as WhoFilter) : 'all';

    // Every query runs here (tabs are called as functions, not rendered
    // later), so a failure can be caught. Neon's free tier sleeps when idle;
    // the first queries after a pause can fail while it wakes: one retry.
    const render = async () => {
        const body =
            tab === 'people'
                ? await PeopleTab({ range, who })
                : tab === 'traffic'
                  ? await TrafficTab({ range })
                  : tab === 'links'
                    ? await LinksTab({ range })
                    : tab === 'notes'
                      ? await NotesTab()
                      : await OverviewTab({ range });
        return DashboardFrame({ range, tab, children: body });
    };

    try {
        return await render().catch(() => render());
    } catch (error) {
        console.error('[admin] dashboard query failed:', error);
        return (
            <Shell>
                <p className="mx-auto max-w-lg text-sm text-muted-foreground">
                    Could not read the database. If this is a new database, create the tables once with{' '}
                    <code>pnpm db:push</code>.
                </p>
            </Shell>
        );
    }
}
