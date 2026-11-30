import { NextResponse, type NextRequest } from 'next/server';
import { isIgnored } from '@/lib/server/analytics';
import { dbConfigured, prisma } from '@/lib/server/db';
import { readVisitorId } from '@/lib/server/visitor';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** A page view's on-screen time can't plausibly pass this; caps a forgotten tab. */
const MAX_DURATION_MS = 60 * 60 * 1000;
/** One beat covers at most ~20s of screen time; anything bigger is not real. */
const MAX_DELTA_MS = 45_000;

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
        await prisma.presence.upsert({
            where: { visitorId },
            create: { visitorId, path },
            update: { path, lastSeen: new Date() },
        });

        if (visitId) {
            // Only the visitor's own view can be updated.
            const visit = await prisma.visit.findFirst({
                where: { id: visitId, visitorId },
                select: { durationMs: true, scrollPct: true, sessionId: true },
            });
            if (visit) {
                const added = Math.min(delta, MAX_DURATION_MS - visit.durationMs);
                await prisma.visit.update({
                    where: { id: visitId },
                    data: {
                        durationMs: { increment: Math.max(0, added) },
                        scrollPct: Math.max(visit.scrollPct, scrollPct),
                    },
                });
                if (visit.sessionId) {
                    await prisma.session.update({
                        where: { id: visit.sessionId },
                        data: {
                            engagedMs: { increment: Math.max(0, added) },
                            lastSeenAt: new Date(),
                        },
                    });
                }
            }
        }
        return new NextResponse(null, { status: 204 });
    } catch {
        return new NextResponse(null, { status: 500 });
    }
}
