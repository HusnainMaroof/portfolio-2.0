import { NextResponse, type NextRequest } from 'next/server';
import { isEventName, isIgnored, recordEvent } from '@/lib/server/analytics';
import { dbConfigured } from '@/lib/server/db';
import { isBot, readVisitorId } from '@/lib/server/visitor';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Records an action (clicked email, opened LinkedIn, opened the resume...).
 * Body: { name, label?, path }. Only visitors with a tracked page view (and
 * so a visitor cookie) are counted.
 */
export async function POST(req: NextRequest) {
    if (!dbConfigured()) return new NextResponse(null, { status: 503 });
    if (isIgnored(req) || isBot(req.headers.get('user-agent') ?? '')) {
        return new NextResponse(null, { status: 204 });
    }

    const visitorId = readVisitorId(req);
    if (!visitorId) return new NextResponse(null, { status: 204 });

    let body: { name?: unknown; label?: unknown; path?: unknown } = {};
    try {
        body = await req.json();
    } catch {
        return new NextResponse(null, { status: 400 });
    }

    if (!isEventName(body.name)) return new NextResponse(null, { status: 400 });
    const path =
        typeof body.path === 'string' && body.path.startsWith('/') ? body.path : '/';
    if (path.startsWith('/admin')) return new NextResponse(null, { status: 204 });
    const label = typeof body.label === 'string' ? body.label : null;

    try {
        await recordEvent(visitorId, body.name, label, path);
        return new NextResponse(null, { status: 204 });
    } catch {
        return new NextResponse(null, { status: 500 });
    }
}
