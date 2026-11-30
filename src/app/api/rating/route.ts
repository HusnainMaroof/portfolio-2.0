import { recordEventLater } from '@/lib/server/analytics';
import { NextResponse, type NextRequest } from 'next/server';
import { clientIp } from '@/lib/server/company';
import { dbConfigured, prisma } from '@/lib/server/db';
import { ratingSummary } from '@/lib/server/stats';
import {
    getOrCreateVisitorId,
    hashIp,
    isBot,
    parseUserAgent,
    readVisitorId,
    setVisitorCookie,
} from '@/lib/server/visitor';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Who is rating, beyond their browser cookie: the keyed hash of their IP
 * plus their kind of device and browser (the same rule that counts unique
 * visitors). A private window or a second browser on the same device finds
 * the rating already given. Null when the IP is unknown (local development).
 */
const personKey = (req: NextRequest) => {
    const ipHash = hashIp(clientIp(req));
    if (!ipHash) return null;
    const agent = parseUserAgent(req.headers.get('user-agent') ?? '');
    return `${ipHash}:${agent.device}:${agent.browser}:${agent.os}`;
};

/** This person's rating, by browser cookie or by person key. */
const findMine = (visitorId: string | null, person: string | null) => {
    const or = [
        ...(visitorId ? [{ visitorId }] : []),
        ...(person ? [{ person }] : []),
    ];
    return or.length
        ? prisma.rating.findFirst({ where: { OR: or }, orderBy: { updatedAt: 'desc' } })
        : Promise.resolve(null);
};

/** Average rating, number of ratings, and this visitor's own stars. */
export async function GET(req: NextRequest) {
    if (!dbConfigured()) return NextResponse.json({ ok: false }, { status: 503 });

    try {
        const [summary, mine] = await Promise.all([
            ratingSummary(),
            findMine(readVisitorId(req), personKey(req)),
        ]);
        return NextResponse.json(
            { ok: true, ...summary, mine: mine?.stars ?? 0 },
            { headers: { 'Cache-Control': 'no-store' } },
        );
    } catch {
        return NextResponse.json({ ok: false }, { status: 500 });
    }
}

/**
 * Rate the portfolio 1-5. One rating per person: rating again (even from a
 * private window or another browser) changes their stars, never adds a
 * second rating.
 */
export async function POST(req: NextRequest) {
    if (!dbConfigured()) return NextResponse.json({ ok: false }, { status: 503 });
    if (isBot(req.headers.get('user-agent') ?? '')) {
        return NextResponse.json({ ok: false }, { status: 403 });
    }

    let stars = 0;
    try {
        stars = Number((await req.json())?.stars);
    } catch {
        return NextResponse.json({ ok: false }, { status: 400 });
    }
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
        return NextResponse.json({ ok: false }, { status: 400 });
    }

    const visitor = getOrCreateVisitorId(req);
    const person = personKey(req);

    try {
        const existing = await findMine(visitor.isNew ? null : visitor.id, person);
        if (existing) {
            await prisma.rating.update({
                where: { visitorId: existing.visitorId },
                data: { stars, person: person ?? existing.person },
            });
        } else {
            await prisma.rating.create({ data: { visitorId: visitor.id, person, stars } });
        }
        recordEventLater(req, visitor.id, 'rating', `${stars} stars`);
        const res = NextResponse.json({
            ok: true,
            ...(await ratingSummary()),
            mine: stars,
        });
        if (visitor.isNew) setVisitorCookie(res, visitor.id);
        return res;
    } catch {
        return NextResponse.json({ ok: false }, { status: 500 });
    }
}
