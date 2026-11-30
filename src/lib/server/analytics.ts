import 'server-only';
import { after, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/db';
import { ADMIN_COOKIE, isValidSession } from '@/lib/server/admin-auth';
import { EVENT_NAMES, type EventName } from '@/lib/analytics-events';

/** Page views more than this far apart start a new visit (session). */
export const SESSION_GAP_MS = 30 * 60 * 1000;

/** No single visit records more actions than this (stops a runaway script). */
const MAX_EVENTS_PER_SESSION = 200;

/**
 * Set on a browser to leave it out of the stats: your own visits. Turned on
 * at admin login and from the dashboard.
 */
export const IGNORE_COOKIE = 'notrack';

/**
 * Not counted: a browser with the ignore cookie, or any browser signed in to
 * /admin (the owner), whatever the dashboard switch says.
 */
export const isIgnored = (req: NextRequest) =>
    req.cookies.get(IGNORE_COOKIE)?.value === '1' ||
    isValidSession(req.cookies.get(ADMIN_COOKIE)?.value);

/** The visitor's current visit, if their last page view was recent. */
export const activeSession = (visitorId: string) =>
    prisma.session.findFirst({
        where: {
            visitorId,
            lastSeenAt: { gte: new Date(Date.now() - SESSION_GAP_MS) },
        },
        orderBy: { lastSeenAt: 'desc' },
        select: { id: true, events: true },
    });

export const isEventName = (value: unknown): value is EventName =>
    typeof value === 'string' && (EVENT_NAMES as readonly string[]).includes(value);

/** Records one action against the visitor's current visit. */
export const recordEvent = async (
    visitorId: string,
    name: EventName,
    label: string | null,
    path: string,
) => {
    const session = await activeSession(visitorId);
    if (session && session.events >= MAX_EVENTS_PER_SESSION) return;

    // Both writes at once: one round trip.
    await Promise.all([
        prisma.event.create({
            data: {
                visitorId,
                sessionId: session?.id ?? null,
                name,
                label: label?.slice(0, 120) || null,
                path: path.slice(0, 300),
            },
        }),
        session
            ? prisma.session.update({
                  where: { id: session.id },
                  data: { events: { increment: 1 }, lastSeenAt: new Date() },
              })
            : Promise.resolve(),
    ]);
};

/** The page a request was sent from (for actions recorded on the server). */
export const pathFromReferer = (req: NextRequest) => {
    try {
        return new URL(req.headers.get('referer') ?? '').pathname || '/';
    } catch {
        return '/';
    }
};

/** Records an action after the response is sent; never fails the request. */
export const recordEventLater = (
    req: NextRequest,
    visitorId: string,
    name: EventName,
    label: string | null,
) => {
    if (isIgnored(req)) return;
    const path = pathFromReferer(req);
    after(() => recordEvent(visitorId, name, label, path).catch(() => {}));
};

// ---------------------------------------------------------------------------
// Email alert: "someone worth following up is on your site right now".

const escapeHtml = (value: string) =>
    value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * Sends the alert for a visit once: when it comes from a company network or
 * through one of your tracking links. Needs RESEND_API_KEY and ALERT_EMAIL;
 * without them it does nothing.
 */
export const maybeSendAlert = async (sessionId: string) => {
    const apiKey = process.env.RESEND_API_KEY;
    const to = process.env.ALERT_EMAIL;
    if (!apiKey || !to) return;

    const session = await prisma.session.findUnique({ where: { id: sessionId } });
    if (!session || session.alertedAt) return;

    const company = session.orgType === 'company' ? session.org : null;
    if (!company && !session.source) return;

    // Claim the alert first, so two requests can't both send it.
    const claimed = await prisma.session.updateMany({
        where: { id: sessionId, alertedAt: null },
        data: { alertedAt: new Date() },
    });
    if (claimed.count === 0) return;

    const who = company ?? `your "${session.source}" link`;
    const where = [session.city, session.country].filter(Boolean).join(', ');
    const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://husnain.cc';
    const lines = [
        company && `Company network: ${company}`,
        session.source && `Tracking link: ${session.source}`,
        where && `Location: ${where}`,
        `Device: ${[session.device, session.browser, session.os].filter(Boolean).join(' · ')}`,
        `First page: ${session.entryPath}`,
        session.referrer && `Came from: ${session.referrer}`,
    ].filter(Boolean) as string[];

    try {
        await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                from: process.env.ALERT_FROM || 'Portfolio <onboarding@resend.dev>',
                to: [to],
                subject: `Visitor from ${who} is on your portfolio`,
                text: `${lines.join('\n')}\n\nSee what they do: ${site}/admin`,
                html: `<p>${lines.map(escapeHtml).join('<br>')}</p><p><a href="${site}/admin">See what they do</a></p>`,
            }),
            signal: AbortSignal.timeout(8000),
        });
    } catch {
        // The visit is recorded either way; the email is a bonus.
    }
};

// ---------------------------------------------------------------------------
// Retention: raw visit data is kept for 13 months, then deleted.

const RETENTION_MS = 395 * 24 * 60 * 60 * 1000;
/** Presence rows only matter for the live count; a day is plenty. */
const PRESENCE_RETENTION_MS = 24 * 60 * 60 * 1000;
/** Raw IP addresses: 30 days. */
const IP_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Deletes page views, visits and actions older than 13 months, IP addresses
 * older than 30 days, and stale presence rows. Run now and then from a
 * tracked page view, so it needs no scheduled job; each run is a few indexed
 * writes.
 */
export const pruneOldData = async () => {
    const cutoff = new Date(Date.now() - RETENTION_MS);
    await prisma.event.deleteMany({ where: { createdAt: { lt: cutoff } } });
    await prisma.visit.deleteMany({ where: { createdAt: { lt: cutoff } } });
    await prisma.session.deleteMany({ where: { lastSeenAt: { lt: cutoff } } });
    await prisma.presence.deleteMany({
        where: { lastSeen: { lt: new Date(Date.now() - PRESENCE_RETENTION_MS) } },
    });
    // Raw IP addresses are only kept for 30 days.
    const ipCutoff = new Date(Date.now() - IP_RETENTION_MS);
    await prisma.visit.updateMany({
        where: { createdAt: { lt: ipCutoff }, ip: { not: null } },
        data: { ip: null },
    });
    await prisma.session.updateMany({
        where: { startedAt: { lt: ipCutoff }, ip: { not: null } },
        data: { ip: null },
    });
};

/** About one page view in 200 also tidies up. */
export const shouldPrune = () => Math.random() < 1 / 200;
