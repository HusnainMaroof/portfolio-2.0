import 'server-only';
import { revalidateTag, unstable_cache } from 'next/cache';
import { cookies } from 'next/headers';
import { cache } from 'react';
import {
    DEFAULT_UI_KEY,
    FALLBACK_UI,
    isUiMode,
    pickUi,
    UI_COOKIE,
    type UiMode,
} from '@/lib/ui-mode';
import { dbConfigured, prisma } from './db';

export const UI_SETTING_TAG = 'ui-setting';

/** A sleeping database must not hold up the page for longer than this. */
const READ_TIMEOUT_MS = 2500;

const isMissingTable = (error: unknown) =>
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'P2021';

/**
 * The stored default, cached until it is saved again. Only "the table does
 * not exist yet" counts as an answer; other errors throw, so a passing
 * failure is never cached.
 */
const readDefault = unstable_cache(
    async (): Promise<string | null> => {
        try {
            const row = await prisma.siteSetting.findUnique({
                where: { key: DEFAULT_UI_KEY },
            });
            return row?.value ?? null;
        } catch (error) {
            if (isMissingTable(error)) return null;
            throw error;
        }
    },
    ['default-ui'],
    { tags: [UI_SETTING_TAG], revalidate: false },
);

/** The UI a new visitor sees. Never throws. */
export async function getDefaultUi(): Promise<UiMode> {
    if (!dbConfigured()) return FALLBACK_UI;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), READ_TIMEOUT_MS);
    });

    try {
        return pickUi(null, await Promise.race([readDefault(), timeout]));
    } catch {
        return FALLBACK_UI;
    } finally {
        clearTimeout(timer);
    }
}

/**
 * The UI for this request. A visitor with their own choice costs no database
 * call. Cached per request, so the layout and the page always agree.
 */
export const getUiMode = cache(async (): Promise<UiMode> => {
    const choice = (await cookies()).get(UI_COOKIE)?.value;
    return isUiMode(choice) ? choice : getDefaultUi();
});

export async function saveDefaultUi(ui: UiMode): Promise<void> {
    await prisma.siteSetting.upsert({
        where: { key: DEFAULT_UI_KEY },
        create: { key: DEFAULT_UI_KEY, value: ui },
        update: { value: ui },
    });
    revalidateTag(UI_SETTING_TAG);
}
