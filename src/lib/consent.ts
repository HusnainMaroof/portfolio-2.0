/** Whether a visitor lets their visit be tracked: this site's stats, Google Analytics, Hotjar. */
export type Consent = 'yes' | 'no';

export const CONSENT_COOKIE = 'consent';
const ONE_YEAR = 60 * 60 * 24 * 365;

/** The choice in a cookie string, or null when none was made yet. */
export const parseConsent = (cookies: string): Consent | null => {
    const value = cookies.match(/(?:^|;\s*)consent=([^;]*)/)?.[1];
    return value === 'yes' || value === 'no' ? value : null;
};

/** Names of the cookies Google Analytics and Hotjar leave behind. */
export const trackerCookies = (cookies: string) =>
    cookies
        .split(';')
        .map((pair) => pair.split('=')[0].trim())
        .filter((name) => /^(_ga|_gid|_gat|_hj)/.test(name));

const listeners = new Set<() => void>();

export const subscribeConsent = (listener: () => void) => {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
};

export const readConsent = () => parseConsent(document.cookie);

export const saveConsent = (consent: Consent) => {
    const secure = window.location.protocol === 'https:' ? '; secure' : '';
    document.cookie = `${CONSENT_COOKIE}=${consent}; path=/; max-age=${ONE_YEAR}; samesite=lax${secure}`;
    listeners.forEach((listener) => listener());
};

/** Removes the Google Analytics and Hotjar cookies, on this host and its parent domains. */
export const clearTrackerCookies = () => {
    const parts = window.location.hostname.split('.');
    const domains = parts.map((_, i) => `; domain=.${parts.slice(i).join('.')}`);
    for (const name of trackerCookies(document.cookie)) {
        for (const domain of ['', ...domains]) {
            document.cookie = `${name}=; path=/; max-age=0${domain}`;
        }
    }
};
