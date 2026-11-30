import { after, NextResponse, type NextRequest } from 'next/server';
import { checkBotId } from 'botid/server';
import { activeSession, isIgnored, maybeSendAlert } from '@/lib/server/analytics';
import { clientIp, lookupOrg } from '@/lib/server/company';
import { dbConfigured, prisma } from '@/lib/server/db';
import {
    getOrCreateVisitorId,
    hashIp,
    isBot,
    parseUserAgent,
    readLocation,
    setVisitorCookie,
} from '@/lib/server/visitor';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * The same person opening the same page again within this window (a reload,
 * a back-and-forth, a second tab) updates their existing view instead of
 * counting a new one.
 */
const DEDUPE_MS = 30 * 60 * 1000;

const clip = (value: unknown, max: number) =>
    typeof value === 'string' && value.length > 0 ? value.slice(0, max) : null;

/** Records one page view. Body: { path, referrer? }. Returns { visitId }. */
export async function POST(req: NextRequest) {
    if (!dbConfigured()) return NextResponse.json({ ok: false }, { status: 503 });

    // Your own browser (set at admin login, or from the dashboard).
    if (isIgnored(req)) return NextResponse.json({ ok: false }, { status: 202 });

    const userAgent = req.headers.get('user-agent') ?? '';
    if (isBot(userAgent)) return NextResponse.json({ ok: false }, { status: 202 });

    // Vercel BotID: catches headless browsers that pose as a normal Chrome.
    // If the check itself fails, count the visit rather than lose it.
    try {
        const verdict = await checkBotId();
        if (verdict.isBot) return NextResponse.json({ ok: false }, { status: 202 });
    } catch {
        // Not deployed on Vercel, or the check is unavailable.
    }

    let body: { path?: unknown; referrer?: unknown; source?: unknown } = {};
    try {
        body = await req.json();
    } catch {
        return NextResponse.json({ ok: false }, { status: 400 });
    }

    const path = clip(body.path, 300);
    if (!path || !path.startsWith('/') || path.startsWith('/admin')) {
        return NextResponse.json({ ok: false }, { status: 400 });
    }

    // Only keep where the visitor came from when it is another site.
    let referrer = clip(body.referrer, 500);
    try {
        if (referrer && new URL(referrer).host === req.nextUrl.host) referrer = null;
    } catch {
        referrer = null;
    }

    // Tracking-link tag: letters, numbers, dashes, dots, underscores only.
    const source =
        clip(body.source, 60)
            ?.toLowerCase()
            .replace(/[^a-z0-9._-]+/g, '-')
            .replace(/^-+|-+$/g, '') || null;

    const visitor = getOrCreateVisitorId(req);
    const ip = clientIp(req);
    const ipHash = hashIp(ip);
    const agent = parseUserAgent(userAgent);
    const location = readLocation(req);

    try {
        // "Same person" = same browser cookie, or the same network AND the
        // same kind of browser (a private window or cleared cookies on one
        // device). Matching the network alone merged different people
        // sharing one office or mobile network into one.
        const recent = await prisma.visit.findFirst({
            where: {
                path,
                createdAt: { gte: new Date(Date.now() - DEDUPE_MS) },
                OR: [
                    { visitorId: visitor.id },
                    ...(ipHash ? [{ ipHash, ...agent }] : []),
                ],
            },
            orderBy: { createdAt: 'desc' },
            select: { id: true, sessionId: true },
        });

        // The visit this page view belongs to: continue the current one, or
        // start a new one after 30 minutes away.
        let session = await activeSession(visitor.id);
        let newSession = false;
        if (!session) {
            session = await prisma.session.create({
                data: {
                    visitorId: visitor.id,
                    entryPath: path,
                    referrer,
                    source,
                    ...location,
                    ...agent,
                },
                select: { id: true, events: true },
            });
            newSession = true;
        } else {
            await prisma.session.update({
                where: { id: session.id },
                data: {
                    lastSeenAt: new Date(),
                    ...(recent ? {} : { pageviews: { increment: 1 } }),
                    // A tracking link opened mid-visit still tags it.
                    ...(source ? { source } : {}),
                },
            });
        }
        const sessionId = session.id;

        const visit =
            recent ??
            (await prisma.visit.create({
                data: {
                    visitorId: visitor.id,
                    ipHash,
                    path,
                    referrer,
                    source,
                    sessionId,
                    ...location,
                    ...agent,
                },
                select: { id: true, sessionId: true },
            }));

        // Which company's network this came from. Runs after the response
        // is sent, so the visitor never waits on the lookup.
        if (!recent) {
            after(async () => {
                try {
                    if (!ip) return;
                    // Same visitor in the last 30 minutes: same network.
                    const earlier = await prisma.visit.findFirst({
                        where: {
                            visitorId: visitor.id,
                            org: { not: null },
                            createdAt: { gte: new Date(Date.now() - 30 * 60 * 1000) },
                        },
                        select: { org: true, orgType: true },
                    });
                    const org = earlier?.org
                        ? { name: earlier.org, type: earlier.orgType }
                        : await lookupOrg(ip);
                    if (org) {
                        await prisma.visit.update({
                            where: { id: visit.id },
                            data: { org: org.name, orgType: org.type },
                        });
                        if (newSession) {
                            await prisma.session.update({
                                where: { id: sessionId },
                                data: { org: org.name, orgType: org.type },
                            });
                        }
                    }
                } catch {
                    // The visit is already recorded; the company is a bonus.
                } finally {
                    // A company visitor or a tracking link: email the owner.
                    await maybeSendAlert(sessionId).catch(() => {});
                }
            });
        }

        await prisma.presence.upsert({
            where: { visitorId: visitor.id },
            create: { visitorId: visitor.id, path },
            update: { path, lastSeen: new Date() },
        });

        const res = NextResponse.json({ ok: true, visitId: visit.id });
        if (visitor.isNew) setVisitorCookie(res, visitor.id);
        return res;
    } catch {
        return NextResponse.json({ ok: false }, { status: 500 });
    }
}
