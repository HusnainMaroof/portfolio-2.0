import 'server-only';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/db';
import { onlineSince } from '@/lib/server/stats';
import { BOT_SESSION, HUMAN_VISIT } from '@/lib/server/automated';

/*
 * The dashboard's reads, each built to need ONE database round trip.
 *
 * From far away (local development in Pakistan talking to Neon in Ohio) a
 * round trip is ~275ms, and many queries at once each opened their own
 * connection: slow, and sometimes "can't reach database". Postgres builds
 * the whole answer here instead (counts, chart, lists and each visit's steps
 * as JSON), so a tab costs one trip wherever the server runs.
 */

/** One person, counted once: their network + device when known, else their cookie. */
export const PERSON_SQL = Prisma.sql`COALESCE(
    "ipHash" || ':' || COALESCE("device", '') || ':' || COALESCE("browser", '') || ':' || COALESCE("os", ''),
    "visitorId"
)`;

/** Actions that mean someone reached out. */
export const CONTACT_EVENTS = ['email', 'linkedin', 'upwork'];

/** Timestamps come back from JSON without a zone; they are stored in UTC. */
const utc = (value: string) => new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(value) ? value : `${value}Z`);

export type Step =
    | { kind: 'page'; at: Date; path: string; durationMs: number; scrollPct: number }
    | { kind: 'event'; at: Date; name: string; label: string | null };

export interface Visit {
    id: string;
    org: string | null;
    orgType: string | null;
    city: string | null;
    country: string | null;
    source: string | null;
    device: string | null;
    browser: string | null;
    referrer: string | null;
    ip: string | null;
    engagedMs: number;
    pageviews: number;
    startedAt: Date;
    lastSeenAt: Date;
    steps: Step[];
}

interface RawVisit extends Omit<Visit, 'startedAt' | 'lastSeenAt' | 'steps'> {
    startedAt: string;
    lastSeenAt: string;
    pages: { at: string; path: string; durationMs: number; scrollPct: number }[];
    acts: { at: string; name: string; label: string | null }[];
}

const toVisit = (raw: RawVisit): Visit => ({
    ...raw,
    startedAt: utc(raw.startedAt),
    lastSeenAt: utc(raw.lastSeenAt),
    steps: [
        ...raw.pages.map((p) => ({ kind: 'page' as const, ...p, at: utc(p.at) })),
        ...raw.acts.map((a) => ({ kind: 'event' as const, ...a, at: utc(a.at) })),
    ].sort((a, b) => a.at.getTime() - b.at.getTime()),
});

/** A JSON array of visits (sessions) with their pages and clicks, newest first. */
const visitsJson = (where: Prisma.Sql, limit: number) => Prisma.sql`(
    SELECT COALESCE(json_agg(t ORDER BY t."lastSeenAt" DESC), '[]'::json) FROM (
        SELECT s."id", s."org", s."orgType", s."city", s."country", s."source", s."device",
               s."browser", s."referrer", s."ip", s."engagedMs", s."pageviews",
               s."startedAt", s."lastSeenAt",
               (SELECT COALESCE(json_agg(json_build_object(
                    'at', v."createdAt", 'path', v."path",
                    'durationMs', v."durationMs", 'scrollPct', v."scrollPct"
                ) ORDER BY v."createdAt"), '[]'::json)
                FROM "Visit" v WHERE v."sessionId" = s."id") AS pages,
               (SELECT COALESCE(json_agg(json_build_object(
                    'at', e."createdAt", 'name', e."name", 'label', e."label"
                ) ORDER BY e."createdAt"), '[]'::json)
                FROM "Event" e WHERE e."sessionId" = s."id") AS acts
        FROM "Session" s
        WHERE ${where}
        ORDER BY s."lastSeenAt" DESC
        LIMIT ${limit}
    ) t
)`;

// ---------------------------------------------------------------- Overview

export interface OverviewData {
    people: number;
    prevPeople: number;
    views: number;
    prevViews: number;
    companies: number;
    avgTime: number;
    prevAvgTime: number;
    totalTime: number;
    linkVisits: number;
    contacts: number;
    prevContacts: number;
    online: number;
    pendingNotes: number;
    /** Automated visits left out of the numbers. */
    automated: number;
    firstVisit: Date | null;
    chart: { bucket: number; views: number; visitors: number }[];
    sources: { referrer: string | null; n: number }[];
    highlights: Visit[];
}

export const loadOverview = async ({
    since,
    from,
    bucketMs,
    offsetMs,
}: {
    /** Start of the range. */
    since: Date;
    /** Start of the period before it (same as `since` when there is none). */
    from: Date;
    bucketMs: number;
    offsetMs: number;
}): Promise<OverviewData> => {
    const [row] = await prisma.$queryRaw<
        {
            visits: { people: number; views: number; prev_people: number; prev_views: number; companies: number };
            sessions: { avg_ms: number | null; total_ms: number | null; prev_avg_ms: number | null; link_visits: number };
            events: { contacts: number; prev_contacts: number };
            online: bigint;
            pending: bigint;
            first_visit: Date | null;
            chart: { bucket: number; views: number; visitors: number }[];
            sources: { referrer: string | null; n: number }[];
            highlights: RawVisit[];
            automated: number;
        }[]
    >`
        SELECT
            (SELECT row_to_json(x) FROM (
                SELECT COUNT(DISTINCT ${PERSON_SQL}) FILTER (WHERE "createdAt" >= ${since}) AS people,
                       COUNT(*) FILTER (WHERE "createdAt" >= ${since}) AS views,
                       COUNT(DISTINCT ${PERSON_SQL}) FILTER (WHERE "createdAt" < ${since}) AS prev_people,
                       COUNT(*) FILTER (WHERE "createdAt" < ${since}) AS prev_views,
                       COUNT(DISTINCT "org") FILTER (WHERE "createdAt" >= ${since} AND "orgType" = 'company') AS companies
                FROM "Visit" WHERE "createdAt" >= ${from} AND ${HUMAN_VISIT}
            ) x) AS visits,
            (SELECT row_to_json(x) FROM (
                SELECT (AVG("engagedMs") FILTER (WHERE "startedAt" >= ${since} AND "engagedMs" > 0))::float AS avg_ms,
                       (SUM("engagedMs") FILTER (WHERE "startedAt" >= ${since}))::float AS total_ms,
                       (AVG("engagedMs") FILTER (WHERE "startedAt" < ${since} AND "engagedMs" > 0))::float AS prev_avg_ms,
                       COUNT(*) FILTER (WHERE "startedAt" >= ${since} AND "source" IS NOT NULL) AS link_visits
                FROM "Session" WHERE "startedAt" >= ${from} AND NOT ${BOT_SESSION()}
            ) x) AS sessions,
            (SELECT row_to_json(x) FROM (
                SELECT COUNT(*) FILTER (WHERE "createdAt" >= ${since}) AS contacts,
                       COUNT(*) FILTER (WHERE "createdAt" < ${since}) AS prev_contacts
                FROM "Event"
                WHERE "createdAt" >= ${from} AND "name" IN (${Prisma.join(CONTACT_EVENTS)})
            ) x) AS events,
            (SELECT COUNT(*) FROM "Presence" WHERE "lastSeen" >= ${onlineSince()}) AS online,
            (SELECT COUNT(*) FROM "Note" WHERE "status" = 'pending') AS pending,
            (SELECT MIN("createdAt") FROM "Visit") AS first_visit,
            (SELECT COALESCE(json_agg(c ORDER BY c.bucket), '[]'::json) FROM (
                SELECT FLOOR((EXTRACT(EPOCH FROM "createdAt") * 1000 + ${offsetMs}) / ${bucketMs})::bigint AS bucket,
                       COUNT(*) AS views,
                       COUNT(DISTINCT ${PERSON_SQL}) AS visitors
                FROM "Visit" WHERE "createdAt" >= ${since} AND ${HUMAN_VISIT}
                GROUP BY 1
            ) c) AS chart,
            (SELECT COALESCE(json_agg(r), '[]'::json) FROM (
                SELECT "referrer", COUNT(*) AS n FROM "Visit"
                WHERE "createdAt" >= ${since} AND ${HUMAN_VISIT}
                GROUP BY "referrer" ORDER BY n DESC LIMIT 40
            ) r) AS sources,
            (SELECT COUNT(*) FROM "Session" WHERE "startedAt" >= ${since} AND ${BOT_SESSION()})::int AS automated,
            ${visitsJson(
                Prisma.sql`s."startedAt" >= ${since} AND NOT ${BOT_SESSION('s')} AND (s."orgType" = 'company' OR s."source" IS NOT NULL OR s."events" > 0)`,
                4,
            )} AS highlights`;

    const num = (value: number | bigint | null | undefined) => Number(value ?? 0);
    return {
        people: num(row.visits?.people),
        prevPeople: num(row.visits?.prev_people),
        views: num(row.visits?.views),
        prevViews: num(row.visits?.prev_views),
        companies: num(row.visits?.companies),
        avgTime: num(row.sessions?.avg_ms),
        prevAvgTime: num(row.sessions?.prev_avg_ms),
        totalTime: num(row.sessions?.total_ms),
        linkVisits: num(row.sessions?.link_visits),
        contacts: num(row.events?.contacts),
        prevContacts: num(row.events?.prev_contacts),
        online: num(row.online),
        automated: num(row.automated),
        pendingNotes: num(row.pending),
        firstVisit: row.first_visit,
        chart: row.chart.map((c) => ({ bucket: num(c.bucket), views: num(c.views), visitors: num(c.visitors) })),
        sources: row.sources.map((s) => ({ referrer: s.referrer, n: num(s.n) })),
        highlights: row.highlights.map(toVisit),
    };
};

// ---------------------------------------------------------------- People

export type WhoFilter = 'all' | 'companies' | 'links' | 'contacted' | 'automated';

export const loadPeople = async ({ since, who, limit }: { since: Date; who: WhoFilter; limit: number }) => {
    const filter =
        who === 'automated'
            ? Prisma.sql`AND ${BOT_SESSION('s')}`
            : Prisma.sql`AND NOT ${BOT_SESSION('s')} ${
                  who === 'companies'
                      ? Prisma.sql`AND s."orgType" = 'company'`
                      : who === 'links'
                        ? Prisma.sql`AND s."source" IS NOT NULL`
                        : who === 'contacted'
                          ? Prisma.sql`AND s."events" > 0`
                          : Prisma.empty
              }`;

    const [row] = await prisma.$queryRaw<{ visits: RawVisit[]; online: { path: string }[]; automated: number }[]>`
        SELECT
            (SELECT COUNT(*) FROM "Session" s WHERE s."startedAt" >= ${since} AND ${BOT_SESSION('s')})::int AS automated,
            ${visitsJson(Prisma.sql`s."startedAt" >= ${since} ${filter}`, limit)} AS visits,
            (SELECT COALESCE(json_agg(p), '[]'::json) FROM (
                SELECT "path" FROM "Presence"
                WHERE "lastSeen" >= ${onlineSince()}
                ORDER BY "lastSeen" DESC LIMIT 20
            ) p) AS online`;

    return { visits: row.visits.map(toVisit), online: row.online, automated: Number(row.automated) };
};

// ---------------------------------------------------------------- Traffic

const ranked = (column: string, since: Date, limit: number) => Prisma.sql`(
    SELECT COALESCE(json_agg(r), '[]'::json) FROM (
        SELECT ${Prisma.raw(`"${column}"`)} AS label, COUNT(*) AS n FROM "Visit"
        WHERE "createdAt" >= ${since} AND ${HUMAN_VISIT}
        GROUP BY 1 ORDER BY n DESC LIMIT ${limit}
    ) r
)`;

export interface PageView {
    id: string;
    path: string;
    country: string | null;
    city: string | null;
    device: string | null;
    referrer: string | null;
    org: string | null;
    ip: string | null;
    durationMs: number;
    scrollPct: number;
    createdAt: Date;
}

type Ranked = { label: string | null; n: number }[];

export const loadTraffic = async (since: Date) => {
    const [row] = await prisma.$queryRaw<
        { referrers: Ranked; pages: Ranked; countries: Ranked; devices: Ranked; recent: (Omit<PageView, 'createdAt'> & { createdAt: string })[] }[]
    >`
        SELECT
            ${ranked('referrer', since, 40)} AS referrers,
            ${ranked('path', since, 8)} AS pages,
            ${ranked('country', since, 8)} AS countries,
            ${ranked('device', since, 6)} AS devices,
            (SELECT COALESCE(json_agg(v ORDER BY v."createdAt" DESC), '[]'::json) FROM (
                SELECT "id", "path", "country", "city", "device", "referrer", "org", "ip",
                       "durationMs", "scrollPct", "createdAt"
                FROM "Visit" WHERE "createdAt" >= ${since} AND ${HUMAN_VISIT}
                ORDER BY "createdAt" DESC LIMIT 100
            ) v) AS recent`;
    const fix = (rows: Ranked) => rows.map((r) => ({ label: r.label, n: Number(r.n) }));
    return {
        referrers: fix(row.referrers),
        pages: fix(row.pages),
        countries: fix(row.countries),
        devices: fix(row.devices),
        recent: row.recent.map((v) => ({ ...v, createdAt: utc(v.createdAt) })),
    };
};

// ---------------------------------------------------------------- Links & companies

export const loadLinks = async (since: Date) => {
    const [row] = await prisma.$queryRaw<
        {
            sources: { source: string; opened: number; pages: number; clicks: number; last: string }[];
            companies: { org: string; views: number; time_ms: number; last: string; pages: string[] }[];
            isp: number;
            hosting: number;
        }[]
    >`
        SELECT
            (SELECT COALESCE(json_agg(s ORDER BY s.last DESC), '[]'::json) FROM (
                SELECT "source", COUNT(*) AS opened, SUM("pageviews") AS pages,
                       SUM("events") AS clicks, MAX("lastSeenAt") AS last
                FROM "Session" WHERE "startedAt" >= ${since} AND "source" IS NOT NULL
                GROUP BY "source"
            ) s) AS sources,
            (SELECT COALESCE(json_agg(c ORDER BY c.last DESC), '[]'::json) FROM (
                SELECT "org", COUNT(*) AS views, SUM("durationMs") AS time_ms,
                       MAX("createdAt") AS last, array_agg(DISTINCT "path") AS pages
                FROM "Visit"
                WHERE "createdAt" >= ${since} AND "orgType" = 'company' AND "org" IS NOT NULL
                GROUP BY "org" ORDER BY MAX("createdAt") DESC LIMIT 30
            ) c) AS companies,
            (SELECT COUNT(*) FROM "Visit" WHERE "createdAt" >= ${since} AND "orgType" = 'isp')::int AS isp,
            (SELECT COUNT(*) FROM "Visit" WHERE "createdAt" >= ${since} AND "orgType" = 'hosting')::int AS hosting`;
    return {
        sources: row.sources.map((s) => ({
            source: s.source,
            opened: Number(s.opened),
            pages: Number(s.pages ?? 0),
            clicks: Number(s.clicks ?? 0),
            last: utc(s.last),
        })),
        companies: row.companies.map((c) => ({
            org: c.org,
            views: Number(c.views),
            timeMs: Number(c.time_ms ?? 0),
            last: utc(c.last),
            pages: c.pages,
        })),
        isp: Number(row.isp),
        hosting: Number(row.hosting),
    };
};

// ---------------------------------------------------------------- Notes

export interface NoteRow {
    id: string;
    name: string | null;
    message: string;
    color: string;
    status: string;
    flag: string | null;
    createdAt: Date;
}

export const loadNotes = async () => {
    const notesJson = (where: Prisma.Sql, limit: number) => Prisma.sql`(
        SELECT COALESCE(json_agg(n ORDER BY n."createdAt" DESC), '[]'::json) FROM (
            SELECT "id", "name", "message", "color", "status", "flag", "createdAt" FROM "Note"
            WHERE ${where} ORDER BY "createdAt" DESC LIMIT ${limit}
        ) n
    )`;
    const [row] = await prisma.$queryRaw<
        {
            pending: (Omit<NoteRow, 'createdAt'> & { createdAt: string })[];
            published: (Omit<NoteRow, 'createdAt'> & { createdAt: string })[];
            average: number | null;
            count: number;
            stars: { stars: number; n: number }[];
        }[]
    >`
        SELECT
            ${notesJson(Prisma.sql`"status" = 'pending'`, 50)} AS pending,
            ${notesJson(Prisma.sql`"status" IN ('approved', 'hidden')`, 48)} AS published,
            (SELECT AVG("stars")::float FROM "Rating") AS average,
            (SELECT COUNT(*) FROM "Rating")::int AS count,
            (SELECT COALESCE(json_agg(r), '[]'::json) FROM (
                SELECT "stars", COUNT(*) AS n FROM "Rating" GROUP BY "stars"
            ) r) AS stars`;
    const notes = (rows: typeof row.pending) => rows.map((n) => ({ ...n, createdAt: utc(n.createdAt) }));
    return {
        pending: notes(row.pending),
        published: notes(row.published),
        rating: {
            average: row.average ? Math.round(row.average * 10) / 10 : 0,
            count: Number(row.count),
        },
        stars: row.stars.map((s) => ({ stars: Number(s.stars), n: Number(s.n) })),
    };
};
