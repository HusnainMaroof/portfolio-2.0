import { after, NextResponse, type NextRequest } from 'next/server';
import { randomUUID } from 'node:crypto';
import { checkBotId } from 'botid/server';
import {
    activeSession,
    isIgnored,
    maybeSendAlert,
    pruneOldData,
    shouldPrune,
} from '@/lib/server/analytics';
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

/** Remembers which tracking link brought a visitor, for 90 days. */
const SOURCE_COOKIE = 'vsrc';
const SOURCE_COOKIE_MAX_AGE = 60 * 60 * 24 * 90;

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
    const cleanSource = (value: unknown) =>
        clip(value, 60)
            ?.toLowerCase()
            .replace(/[^a-z0-9._-]+/g, '-')
            .replace(/^-+|-+$/g, '') || null;
    const linkSource = cleanSource(body.source);
    // A visitor who came through a tracking link keeps its tag when they
    // come back later on their own (a recruiter returning next week).
    const source = linkSource ?? cleanSource(req.cookies.get(SOURCE_COOKIE)?.value);

    const visitor = getOrCreateVisitorId(req);
    const ip = clientIp(req);
    const ipHash = hashIp(ip);
    const agent = parseUserAgent(userAgent);
    const location = readLocation(req);

    try {
        // Two round trips to the database per page view, not six: first the
        // two lookups together, then every write together.
        //
        // "Same person" = same browser cookie, or the same network AND the
        // same kind of browser (a private window or cleared cookies on one
        // device). Matching the network alone merged different people
        // sharing one office or mobile network into one.
        const [recent, current] = await Promise.all([
            prisma.visit.findFirst({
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
            }),
            // The visit (session) this page view belongs to, if one is
            // still going (last seen under 30 minutes ago).
            activeSession(visitor.id),
        ]);

        const newSession = !current;
        // Our own id, so the visit and its page view can be written at once.
        const sessionId = current?.id ?? randomUUID();
        const visitId = recent?.id ?? randomUUID();

        await Promise.all([
            newSession
                ? prisma.session.create({
                      data: {
                          id: sessionId,
                          visitorId: visitor.id,
                          ip,
                          entryPath: path,
                          referrer,
                          source,
                          ...location,
                          ...agent,
                      },
                  })
                : prisma.session.update({
                      where: { id: sessionId },
                      data: {
                          lastSeenAt: new Date(),
                          ...(recent ? {} : { pageviews: { increment: 1 } }),
                          // A tracking link opened mid-visit still tags it.
                          ...(source ? { source } : {}),
                      },
                  }),
            recent
                ? // A reload of a recent view: link it if it has no visit yet.
                  recent.sessionId
                    ? Promise.resolve()
                    : prisma.visit.update({ where: { id: recent.id }, data: { sessionId } })
                : prisma.visit.create({
                      data: {
                          id: visitId,
                          visitorId: visitor.id,
                          ipHash,
                          ip,
                          path,
                          referrer,
                          source,
                          sessionId,
                          ...location,
                          ...agent,
                      },
                  }),
            prisma.presence.upsert({
                where: { visitorId: visitor.id },
                create: { visitorId: visitor.id, path },
                update: { path, lastSeen: new Date() },
            }),
        ]);
        const visit = { id: visitId };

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

        // Now and then, delete data past its 13 months (after the response).
        if (shouldPrune()) after(() => pruneOldData().catch(() => {}));

        const res = NextResponse.json({ ok: true, visitId: visit.id });
        if (visitor.isNew) setVisitorCookie(res, visitor.id);
        if (linkSource) {
            res.cookies.set(SOURCE_COOKIE, linkSource, {
                httpOnly: true,
                sameSite: 'lax',
                secure: process.env.NODE_ENV === 'production',
                path: '/',
                maxAge: SOURCE_COOKIE_MAX_AGE,
            });
        }
        return res;
    } catch {
        return NextResponse.json({ ok: false }, { status: 500 });
    }
}
