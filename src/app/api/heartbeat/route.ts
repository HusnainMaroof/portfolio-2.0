import { NextResponse, type NextRequest } from 'next/server';
import { isIgnored } from '@/lib/server/analytics';
import { dbConfigured, prisma } from '@/lib/server/db';
import { readVisitorId } from '@/lib/server/visitor';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** A page view's on-screen time can't plausibly pass this; caps a forgotten tab. */
const MAX_DURATION_MS = 60 * 60 * 1000;
/** One beat covers at most ~60s of screen time; anything bigger is not real. */
const MAX_DELTA_MS = 90_000;

const clampInt = (value: unknown, min: number, max: number) =>
    typeof value === 'number' && Number.isFinite(value)
        ? Math.min(max, Math.max(min, Math.round(value)))
        : 0;

/**
 * "Still here": keeps the visitor in the live count and adds the time the
 * page was on screen since the last beat. Body: { visitId, path,
 * engagedDeltaMs, scrollPct }. Also accepts navigator.sendBeacon (text/plain
 * body) when the tab is hidden or closed.
 */
export async function POST(req: NextRequest) {
    if (!dbConfigured()) return new NextResponse(null, { status: 503 });
    if (isIgnored(req)) return new NextResponse(null, { status: 204 });

    const visitorId = readVisitorId(req);
    if (!visitorId) return new NextResponse(null, { status: 204 });

    let body: {
        visitId?: unknown;
        path?: unknown;
        engagedDeltaMs?: unknown;
        scrollPct?: unknown;
    } = {};
    try {
        body = JSON.parse(await req.text());
    } catch {
        return new NextResponse(null, { status: 400 });
    }

    const visitId = typeof body.visitId === 'string' ? body.visitId : null;
    const path =
        typeof body.path === 'string' && body.path.startsWith('/')
            ? body.path.slice(0, 300)
            : '/';
    const delta = clampInt(body.engagedDeltaMs, 0, MAX_DELTA_MS);
    const scrollPct = clampInt(body.scrollPct, 0, 100);

    try {
        // One round trip: presence, and (in a single statement) the page
        // view's time and scroll plus its visit's total time.
        await Promise.all([
            prisma.presence.upsert({
                where: { visitorId },
                create: { visitorId, path },
                update: { path, lastSeen: new Date() },
            }),
            visitId
                ? // Only the visitor's own view can be updated; a view's
                  // time is capped, so a forgotten tab can't grow forever.
                  prisma.$executeRaw`
                    WITH v AS (
                        SELECT "id", "sessionId",
                               LEAST(${delta}, GREATEST(0, ${MAX_DURATION_MS} - "durationMs")) AS added
                        FROM "Visit" WHERE "id" = ${visitId} AND "visitorId" = ${visitorId}
                    ), updated AS (
                        UPDATE "Visit" SET
                            "durationMs" = "Visit"."durationMs" + v.added,
                            "scrollPct" = GREATEST("Visit"."scrollPct", ${scrollPct})
                        FROM v WHERE "Visit"."id" = v."id"
                        RETURNING v."sessionId", v.added
                    )
                    UPDATE "Session" SET
                        "engagedMs" = "Session"."engagedMs" + updated.added,
                        "lastSeenAt" = NOW() AT TIME ZONE 'UTC'
                    FROM updated WHERE "Session"."id" = updated."sessionId"`
                : Promise.resolve(),
        ]);
        return new NextResponse(null, { status: 204 });
    } catch {
        return new NextResponse(null, { status: 500 });
    }
}
