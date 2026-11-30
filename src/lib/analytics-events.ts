/**
 * Actions the tracker records, with the words the dashboard shows for each.
 * Shared by the browser (which sends them) and the server (which accepts
 * only these).
 */
export const EVENT_LABELS = {
    email: 'Clicked email',
    linkedin: 'Opened LinkedIn',
    github: 'Opened GitHub',
    upwork: 'Opened Upwork',
    resume: 'Opened resume',
    case_study: 'Opened a case study',
    live_site: 'Opened a live project',
    outbound: 'Opened another link',
    note: 'Left a note',
    rating: 'Rated the site',
} as const;

export type EventName = keyof typeof EVENT_LABELS;

export const EVENT_NAMES = Object.keys(EVENT_LABELS) as EventName[];
