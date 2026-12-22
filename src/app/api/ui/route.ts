import { NextResponse } from 'next/server';
import { isUiMode, UI_COOKIE } from '@/lib/ui-mode';

const ONE_YEAR = 60 * 60 * 24 * 365;

/** Remembers the UI a visitor picked and sends them home. A plain form posts here. */
export async function POST(req: Request) {
    let ui: unknown;
    try {
        ui = (await req.formData()).get('ui');
    } catch {
        ui = null;
    }

    if (!isUiMode(ui)) {
        return NextResponse.json({ error: 'Unknown UI.' }, { status: 400 });
    }

    // 303: the browser follows with a GET.
    const res = NextResponse.redirect(new URL('/', req.url), 303);
    res.cookies.set(UI_COOKIE, ui, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: ONE_YEAR,
    });
    return res;
}
