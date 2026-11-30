import 'server-only';
import { Prisma } from '@prisma/client';

/**
 * Automated (or never really seen) visits: under one second on screen,
 * judged once the visit is 2 minutes old. A real person always sends some
 * time on screen by then (every minute while reading, and again when the tab
 * is hidden or closed).
 *
 * Crawlers and link scanners run a real Chrome, so they pass the bot checks,
 * but they look exactly like this: one page each, 0s, "Direct", often from
 * Tencent / Huawei / AWS or a carrier backbone, several within a minute. A
 * tab opened in the background and closed unseen lands here too, and isn't
 * a real view either. These visits are left out of every number and hidden
 * from People unless asked for.
 */
export const BOT_SESSION = (alias = '') => {
    const c = (name: string) => Prisma.raw(alias ? `${alias}."${name}"` : `"${name}"`);
    return Prisma.sql`(${c('engagedMs')} < 1000
        AND ${c('lastSeenAt')} < (NOW() AT TIME ZONE 'UTC') - INTERVAL '2 minutes')`;
};

/** Page views that belong to a real (not automated) visit. */
export const HUMAN_VISIT = Prisma.sql`("sessionId" IS NULL OR "sessionId" NOT IN (
    SELECT "id" FROM "Session" WHERE ${BOT_SESSION()}
))`;
