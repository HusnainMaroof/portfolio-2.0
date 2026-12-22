type ViewTransition = {
    ready: Promise<void>;
    finished: Promise<void>;
    updateCallbackDone: Promise<void>;
};
type DocumentWithTransitions = Document & {
    startViewTransition?: (
        update: () => void | Promise<void>,
    ) => ViewTransition;
};

const REVEAL_MS = 760;
const REVEAL_EASE = 'cubic-bezier(0.65, 0, 0.35, 1)';

/** False without the View Transitions API, or when reduced motion is preferred. */
export const canReveal = () =>
    Boolean((document as DocumentWithTransitions).startViewTransition) &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Runs `update` and reveals the result as a circle growing out of `origin`
 * until it covers the screen. The browser shows a picture of the old page
 * until `update` is finished; if it rejects, the change shows at once.
 * Check `canReveal` first.
 */
export function revealFrom(
    origin: Element,
    update: () => void | Promise<void>,
) {
    const rect = origin.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    // Far enough to cover the farthest corner of the screen.
    const radius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
    );

    const transition = (
        document as Required<DocumentWithTransitions>
    ).startViewTransition(update);

    transition.ready
        .then(() => {
            document.documentElement.animate(
                {
                    clipPath: [
                        `circle(0px at ${x}px ${y}px)`,
                        `circle(${radius}px at ${x}px ${y}px)`,
                    ],
                },
                {
                    duration: REVEAL_MS,
                    easing: REVEAL_EASE,
                    pseudoElement: '::view-transition-new(root)',
                },
            );
        })
        // A skipped transition (e.g. the tab went to the background) still
        // applied the change; nothing to animate.
        .catch(() => {});
    transition.updateCallbackDone.catch(() => {});
    transition.finished.catch(() => {});
}
