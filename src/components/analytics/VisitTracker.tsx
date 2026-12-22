'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import type { EventName } from '@/lib/analytics-events';

/** How often an open, visible tab says "still here". */
const HEARTBEAT_MS = 60_000;

const SOURCE_KEY = 'visit-source';

/**
 * The address the visitor landed on. Tracking starts only once they accept
 * cookies, which may be a few pages later, when its tag is gone from the URL.
 */
const LANDING_SEARCH =
    typeof window === 'undefined' ? '' : window.location.search;

const tagIn = (params: URLSearchParams) =>
    params.get('ref') ?? params.get('utm_source');

/**
 * Tracking-link tag: a link like husnain.cc/?ref=acme tells the dashboard
 * who it was sent to. Read once from the landing URL, kept for the rest of
 * the visit, and removed from the address bar so a copied link stays clean.
 */
const readSource = () => {
    const url = new URL(window.location.href);
    const tag =
        tagIn(url.searchParams) ?? tagIn(new URLSearchParams(LANDING_SEARCH));

    if (tag) {
        const clean = tag.trim().slice(0, 60);
        try {
            sessionStorage.setItem(SOURCE_KEY, clean);
        } catch {
            // Private mode: still sent for this page.
        }
        url.searchParams.delete('ref');
        url.searchParams.delete('utm_source');
        window.history.replaceState(window.history.state, '', url.toString());
        return clean;
    }

    try {
        return sessionStorage.getItem(SOURCE_KEY);
    } catch {
        return null;
    }
};

/** How far down the page the bottom of the screen is, 0-100. */
const scrollPercent = () => {
    const doc = document.documentElement;
    const height = doc.scrollHeight;
    if (height <= 0) return 0;
    return Math.min(100, Math.round(((window.scrollY + window.innerHeight) / height) * 100));
};

/**
 * Which action a click is, if any. A `data-track` attribute names it
 * outright; otherwise links are read by where they go.
 */
const classifyClick = (
    target: EventTarget | null,
    liveHosts: string[],
): { name: EventName; label: string | null } | null => {
    if (!(target instanceof Element)) return null;

    const tagged = target.closest<HTMLElement>('[data-track]');
    if (tagged?.dataset.track) {
        return {
            name: tagged.dataset.track as EventName,
            label: tagged.dataset.trackLabel ?? null,
        };
    }

    const link = target.closest('a');
    const href = link?.getAttribute('href');
    if (!link || !href) return null;

    if (href.startsWith('mailto:')) return { name: 'email', label: null };

    let url: URL;
    try {
        url = new URL(href, window.location.href);
    } catch {
        return null;
    }
    const host = url.hostname.replace(/^www\./, '');

    if (url.origin === window.location.origin) {
        if (url.pathname === '/resume' || url.pathname.endsWith('.pdf')) {
            return { name: 'resume', label: null };
        }
        const project = url.pathname.match(/^\/projects\/([^/]+)/);
        if (project) return { name: 'case_study', label: project[1] };
        return null;
    }

    if (host.endsWith('linkedin.com')) return { name: 'linkedin', label: null };
    if (host === 'github.com') return { name: 'github', label: url.pathname.slice(1) || null };
    if (host.endsWith('upwork.com')) return { name: 'upwork', label: null };
    if (liveHosts.includes(host)) return { name: 'live_site', label: host };
    if (url.protocol.startsWith('http')) return { name: 'outbound', label: host };
    return null;
};

/**
 * Settles once the current page view is recorded. An action clicked right
 * after landing waits for it (up to 3s), so it joins the right visit.
 */
let viewRecorded: Promise<unknown> = Promise.resolve();

const sendEvent = async (name: EventName, label: string | null) => {
    await Promise.race([
        viewRecorded,
        new Promise((resolve) => setTimeout(resolve, 3000)),
    ]);
    fetch('/api/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, label, path: window.location.pathname }),
        // The click may be leaving the page; keepalive lets it finish.
        keepalive: true,
    }).catch(() => {});
};

/**
 * Records each page view, how long it was actually on screen, how far down
 * it was read and the actions taken (email, LinkedIn, resume, case
 * studies...). Keeps the visitor in the live count while the tab is open.
 * Renders nothing. The admin page itself is never tracked.
 */
export default function VisitTracker({ liveHosts }: { liveHosts: string[] }) {
    const pathname = usePathname();
    const firstView = useRef(true);
    const hostsRef = useRef(liveHosts);

    // Actions: one listener for the whole visit.
    useEffect(() => {
        const onClick = (event: MouseEvent) => {
            if (window.location.pathname.startsWith('/admin')) return;
            const action = classifyClick(event.target, hostsRef.current);
            if (action) void sendEvent(action.name, action.label);
        };
        // Capture phase: runs even when a link stops the click itself.
        document.addEventListener('click', onClick, true);
        return () => document.removeEventListener('click', onClick, true);
    }, []);

    useEffect(() => {
        if (pathname.startsWith('/admin')) return;

        let visitId: string | null = null;
        let active = true;
        // The outside referrer only belongs to the first page of the visit.
        const referrer = firstView.current ? document.referrer : '';
        firstView.current = false;

        // Time on screen: counted only while the tab is visible.
        let engagedMs = 0;
        let visibleSince = document.visibilityState === 'visible' ? Date.now() : 0;
        let maxScroll = scrollPercent();

        const takeEngaged = () => {
            if (visibleSince) {
                const now = Date.now();
                engagedMs += now - visibleSince;
                visibleSince = now;
            }
            const delta = engagedMs;
            engagedMs = 0;
            return delta;
        };

        viewRecorded = fetch('/api/track', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ path: pathname, referrer, source: readSource() }),
            keepalive: true,
        })
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (active && typeof data?.visitId === 'string') {
                    visitId = data.visitId;
                }
            })
            .catch(() => {});

        const beat = (leaving = false) => {
            // Until the view is recorded, keep counting rather than lose time.
            const engagedDeltaMs = visitId ? takeEngaged() : 0;
            const body = JSON.stringify({
                visitId,
                path: pathname,
                engagedDeltaMs,
                scrollPct: maxScroll,
            });
            // A closing tab can't wait for fetch; a beacon still gets out.
            if (leaving && navigator.sendBeacon) {
                navigator.sendBeacon('/api/heartbeat', body);
                return;
            }
            fetch('/api/heartbeat', { method: 'POST', body, keepalive: true }).catch(
                () => {},
            );
        };

        let frame = 0;
        const onScroll = () => {
            if (frame) return;
            frame = requestAnimationFrame(() => {
                frame = 0;
                maxScroll = Math.max(maxScroll, scrollPercent());
            });
        };

        const timer = window.setInterval(() => {
            if (document.visibilityState === 'visible') beat();
        }, HEARTBEAT_MS);
        const onVisibility = () => {
            if (document.visibilityState === 'hidden') {
                // Bank the visible stretch first: if the view isn't recorded
                // yet, it is sent with the next beat instead of being lost.
                if (visibleSince) engagedMs += Date.now() - visibleSince;
                visibleSince = 0;
                beat(true);
            } else {
                visibleSince = Date.now();
            }
        };
        document.addEventListener('visibilitychange', onVisibility);
        window.addEventListener('scroll', onScroll, { passive: true });

        return () => {
            active = false;
            window.clearInterval(timer);
            if (frame) cancelAnimationFrame(frame);
            document.removeEventListener('visibilitychange', onVisibility);
            window.removeEventListener('scroll', onScroll);
            // Leaving this page: record its final time and scroll.
            if (visitId) beat(true);
        };
    }, [pathname]);

    return null;
}
