'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { isUiMode } from '@/lib/ui-mode';
import {
    ADMIN_COOKIE,
    createSessionValue,
    passwordMatches,
    sessionCookieOptions,
} from '@/lib/server/admin-auth';

/** Wrong guesses wait a moment, so the form can't be hammered quickly. */
const FAILED_DELAY_MS = 900;

export interface LoginState {
    error: string | null;
    /** Bumps on every failure, so the form can replay its shake. */
    attempt: number;
}

export async function login(
    previous: LoginState,
    formData: FormData,
): Promise<LoginState> {
    const attempt = String(formData.get('password') ?? '');

    if (!attempt) {
        return { error: 'Enter your password.', attempt: previous.attempt + 1 };
    }

    if (!passwordMatches(attempt)) {
        await new Promise((resolve) => setTimeout(resolve, FAILED_DELAY_MS));
        return {
            error: 'That password is not right.',
            attempt: previous.attempt + 1,
        };
    }

    const jar = await cookies();
    jar.set(ADMIN_COOKIE, createSessionValue(), sessionCookieOptions);
    // Signing in on a browser means it's yours: leave it out of the stats.
    jar.set(IGNORE_COOKIE, '1', IGNORE_COOKIE_OPTIONS);
    redirect('/admin');
}

export async function logout() {
    (await cookies()).delete(ADMIN_COOKIE);
    redirect('/admin');
}

const IGNORE_COOKIE = 'notrack';
const IGNORE_COOKIE_OPTIONS = {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 365 * 2,
};

/** Note moderation. Server actions are public endpoints: each re-checks the session. */
const moderate = async (formData: FormData, status: 'approved' | 'hidden' | 'delete') => {
    const { isAdmin } = await import('@/lib/server/admin-auth');
    if (!(await isAdmin())) return;

    const id = String(formData.get('id') ?? '');
    if (!id) return;

    const { prisma } = await import('@/lib/server/db');
    if (status === 'delete') {
        await prisma.note.deleteMany({ where: { id } });
    } else {
        await prisma.note.updateMany({ where: { id }, data: { status } });
    }

    const { revalidatePath } = await import('next/cache');
    revalidatePath('/admin');
};

export async function approveNote(formData: FormData) {
    await moderate(formData, 'approved');
}

export async function hideNote(formData: FormData) {
    await moderate(formData, 'hidden');
}

export async function deleteNote(formData: FormData) {
    await moderate(formData, 'delete');
}

export interface UiSettingState {
    status: 'idle' | 'saved' | 'error';
    message: string | null;
}

/** Sets the UI new visitors see. Public endpoint like the rest: checks the session first. */
export async function setDefaultUi(
    previous: UiSettingState,
    formData: FormData,
): Promise<UiSettingState> {
    const { isAdmin } = await import('@/lib/server/admin-auth');
    if (!(await isAdmin())) {
        return { status: 'error', message: 'Your session has ended. Sign in again.' };
    }

    const ui = formData.get('ui');
    if (!isUiMode(ui)) return { status: 'error', message: 'Pick one of the two UIs.' };

    try {
        const { saveDefaultUi } = await import('@/lib/server/ui-mode');
        await saveDefaultUi(ui);
    } catch (error) {
        console.error('[admin] saving the default UI failed:', error);
        return {
            status: 'error',
            message:
                'Could not save. If the SiteSetting table does not exist yet, create it once with pnpm db:push.',
        };
    }

    const { revalidatePath } = await import('next/cache');
    revalidatePath('/', 'layout');
    return {
        status: 'saved',
        message: `Saved. New visitors now see the ${ui === 'simple' ? 'new' : 'old'} UI.`,
    };
}
