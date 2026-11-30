import { NextResponse, type NextRequest } from 'next/server';
import { IGNORE_COOKIE } from '@/lib/server/analytics';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Turns this site's own visitor tracking off (or back on) for this browser.
 * Body: { optOut: boolean }. Same cookie the owner's "ignore my visits"
 * switch uses.
 */
export async function POST(req: NextRequest) {
    let body: { optOut?: unknown } = {};
    try {
        body = await req.json();
    } catch {
        return NextResponse.json({ ok: false }, { status: 400 });
    }

    const optOut = body.optOut === true;
    const res = NextResponse.json({ ok: true, optOut });
    if (optOut) {
        res.cookies.set(IGNORE_COOKIE, '1', {
            httpOnly: true,
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
            path: '/',
            maxAge: 60 * 60 * 24 * 365 * 2,
        });
    } else {
        res.cookies.delete(IGNORE_COOKIE);
    }
    return res;
}
