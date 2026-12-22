/** The two looks of the site: the one-page "simple" UI and the original "classic" one. */
export type UiMode = 'simple' | 'classic';

/** Cookie holding the UI a visitor picked themselves. */
export const UI_COOKIE = 'ui';

/** SiteSetting key holding the default set in /admin. */
export const DEFAULT_UI_KEY = 'default_ui';

/** Used when nobody chose anything, or the database can't be read. */
export const FALLBACK_UI: UiMode = 'simple';

export const isUiMode = (value: unknown): value is UiMode =>
    value === 'simple' || value === 'classic';

/** The visitor's own choice, else the site default, else the fallback. */
export const pickUi = (choice: unknown, siteDefault: unknown): UiMode => {
    if (isUiMode(choice)) return choice;
    if (isUiMode(siteDefault)) return siteDefault;
    return FALLBACK_UI;
};
