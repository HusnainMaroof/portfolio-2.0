import 'server-only';
import { prisma } from '@/lib/server/db';
import { HUMAN_VISIT } from '@/lib/server/automated';

/** Seen within this window = online now (the heartbeat runs every 60s, so
 * one missed beat on a slow network does not drop someone). */
export const ONLINE_WINDOW_MS = 150_000;

export const onlineSince = () => new Date(Date.now() - ONLINE_WINDOW_MS);

export const countOnline = () =>
    prisma.presence.count({ where: { lastSeen: { gte: onlineSince() } } });

/**
 * Distinct people since `since` (all time by default). A person is their
 * network plus their kind of device and browser when the network is known,
 * else their browser cookie. So a private window on the same phone still
 * counts once, but two colleagues on one office network count as two.
 * Automated visits (lib/server/automated.ts) are not people: left out.
 */
export const countUniqueVisitors = async (since = new Date(0)) => {
    const rows = await prisma.$queryRaw<{ count: bigint }[]>`
        SELECT COUNT(DISTINCT COALESCE(
            "ipHash" || ':' || COALESCE("device", '') || ':' || COALESCE("browser", '') || ':' || COALESCE("os", ''),
            "visitorId"
        )) AS count
        FROM "Visit" WHERE "createdAt" >= ${since} AND ${HUMAN_VISIT}`;
    return Number(rows[0]?.count ?? 0);
};

export const ratingSummary = async () => {
    const result = await prisma.rating.aggregate({
        _avg: { stars: true },
        _count: { _all: true },
    });
    return {
        average: result._avg.stars ? Math.round(result._avg.stars * 10) / 10 : 0,
        count: result._count._all,
    };
};
