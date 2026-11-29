'use client';

import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
} from 'react';
import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { useLenis } from 'lenis/react';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PILL_BASE, PILL_IDLE } from '@/lib/pill';
import {
    Onee,
    type AnimationName,
    type AvatarHandle,
} from '@/Onee_avatar/onee.index';
import { EASE, SPRING_UI } from '@/lib/motion';
import { afterPreloader, afterPreloaderStage } from '@/lib/preloader';
import { scrollToSection } from '@/lib/scroll';
import {
    AVATAR_GREETINGS,
    AVATAR_GREETINGS_TOUCH,
    AVATAR_HOME_ANIMATION,
    AVATAR_SELF_MESSAGES,
    PREFERRED_SIDES,
    createMessageBags,
    drawMessage,
    findAvatarTrigger,
    messageFor,
    resolveReaction,
    triggerKey,
    type AvatarTrigger,
    type MessageBag,
} from '@/lib/avatar-interactions';
import {
    AVATAR_EDGE as EDGE,
    boxFromRect,
    clipToViewport,
    collectObstacles,
    placeAvatar,
    placeOverlay,
    type Box,
    type Choice,
    type Plan,
    type Point,
    type Size,
} from '@/lib/avatar-placement';

gsap.registerPlugin(SplitText);

const MESSAGE_W = 230;
const PANEL_W = 240;
/**
 * Overlays are pinned to a fixed pixel width, which can outgrow a 320px
 * viewport. This cap is applied to both the measured style and the planning
 * estimate so the reserved space matches what is actually rendered.
 */
const overlayWidth = (preferred: number) =>
    Math.min(preferred, Math.max(200, window.innerWidth - 32));
/** Planning estimate for the first line; the real box is measured after render. */
const messageEstimate = (): Size => ({
    width: overlayWidth(MESSAGE_W),
    height: 72,
});

const PANEL_ID = 'avatar-assistant-panel';
const AVATAR_DESKTOP = 112;
/**
 * Phones get a smaller Onee: 84px covered a large share of a short viewport
 * and crowded the fixed bottom nav, so the mobile avatar steps down to 64px.
 * Overlay widths below follow the same reasoning.
 */
const AVATAR_MOBILE = 64;
const MOBILE_BREAKPOINT = 768;
const REACH_PX = 260;
/** Hover intent: the line appears only after the pointer has settled on a target. */
const DWELL_MS = 120;
/** How long the pointer must rest on a target before Onee travels to it. */
const HOVER_INTENT_MS = 220;
/** Minimum rest after a hop lands before Onee may leave for another target. */
const HOP_REST_MS = 700;
/** Scrolling must pause this long before Onee re-aligns with its target. */
const SCROLL_SETTLE_MS = 180;
const TYPING_MS = 220;
const CHAR_STAGGER = 0.01;
/** Minimum gap before the same target can speak again. */
const MESSAGE_COOLDOWN_MS = 1500;
/**
 * Movement is a critically damped spring stepped every frame. Retargeting
 * mid-flight keeps the current velocity, so the avatar never snaps, stalls,
 * or restarts. Higher stiffness tracks tighter (used while following scroll).
 */
type Motion = 'travel' | 'follow' | 'instant';
const TRAVEL_STIFFNESS = 4;
const FOLLOW_STIFFNESS = 6;
/** Close enough to the destination to count as landed (px and px/s). */
const SETTLE_PX = 0.15;
const SETTLE_SPEED = 2;
/** Beat of stillness after landing before a message appears. */
const ARRIVE_GAP_MS = 60;
/** Greeting: this long after the preloader lifts, so it never talks to a covered page. */
const GREETING_DELAY_MS = 1600;
const FADE_S = 0.3;
const PANEL_S = 0.2;
const OPEN_ANIMATION: AnimationName = 'happy';
/**
 * A line stays up long enough to read, then steps down on its own. Before,
 * a line stayed until another target was hovered, so a bubble could sit over
 * the page for as long as the visitor kept reading.
 */
const readingMs = (text: string) =>
    Math.min(Math.max(2600 + text.length * 45, 3800), 8500);
/** Hovering Onee itself again within this window keeps the current line. */
const SELF_COOLDOWN_MS = 2500;
/** No input for this long and Onee dozes off; any input wakes it. */
const IDLE_MS = 45000;
const DEEP_SLEEP_MS = 9000;
const WAKE_MS = 1400;

/** Quick-action targets must be real section IDs. Actions whose target is missing are omitted. */
const QUICK_ACTIONS: readonly { label: string; targetId: string }[] = [
    { label: 'Show my projects', targetId: 'my-projects' },
    // No reviews section exists yet; this option appears automatically once one is added.
    { label: 'Show client reviews', targetId: 'client-reviews' },
    { label: 'Tell me about my experience', targetId: 'my-experience' },
    { label: 'Show my skills', targetId: 'my-stack' },
    { label: "Let's get in touch", targetId: 'contact' },
];

interface QuickAction {
    label: string;
    /** Section to scroll to. */
    targetId?: string;
    /** Real route to open instead of scrolling. */
    href?: string;
}

interface View {
    animation: AnimationName;
    label: string | null;
}

interface Layout {
    /** Rectangles the overlays must avoid: the target and nearby content. */
    avoid: Box[];
    choice: Choice | null;
}

const clamp = (value: number, min: number, max: number) =>
    Math.min(Math.max(value, min), Math.max(min, max));

const avatarSize = () =>
    window.innerWidth < MOBILE_BREAKPOINT ? AVATAR_MOBILE : AVATAR_DESKTOP;

const viewportSize = (): Size => ({
    width: window.innerWidth,
    height: window.innerHeight,
});

/** Height reserved for a bottom nav bar. None since the sidebar was removed. */
const NAV_BAR_HEIGHT = 0;
const NAV_BAR_BREAKPOINT = 1024;

/** Home is the bottom-right corner of the viewport, clear of the centred navbar. */
/** Space reserved on the right edge, e.g. the vertical sticky email. */
const rightGutter = () => {
    const el = document.querySelector('[data-avatar-dock-gutter]');
    const rect = el?.getBoundingClientRect();

    return rect && rect.width > 0
        ? Math.max(EDGE, window.innerWidth - rect.left + 8)
        : EDGE;
};

const homeFor = (size: number): Point => ({
    x: window.innerWidth - size - rightGutter(),
    y:
        window.innerHeight -
        size -
        EDGE -
        (window.innerWidth < NAV_BAR_BREAKPOINT ? NAV_BAR_HEIGHT : 0),
});

/** Highest the docked avatar may go: below the hanging coffee card when it is on screen. */
const dockTop = () => {
    const card = document.querySelector('[data-avatar-dock-keepout]');
    const bottom = card ? card.getBoundingClientRect().bottom : 0;

    return Math.max(EDGE, bottom + EDGE);
};

/**
 * Plans where the avatar should sit for one target. Uses the target's visible
 * box, the measured neighbours, and the overlay's real size, and returns null
 * when the target is entirely outside the viewport.
 */
const planFor = (
    element: HTMLElement,
    root: HTMLElement,
    trigger: AvatarTrigger,
    overlay: Size,
    previous: Choice | null,
): Plan | null => {
    const viewport = viewportSize();
    const target = clipToViewport(
        boxFromRect(element.getBoundingClientRect()),
        viewport,
    );

    if (!target) return null;

    const size = avatarSize();
    // Scored placement is still used for the list of boxes the message must
    // avoid, but Onee itself stays docked on the right edge: it only glides
    // vertically to line up with the target, so it never swings left/right
    // across the page or lands on top of content.
    const scored = placeAvatar({
        target,
        avatarSize: size,
        overlay,
        viewport,
        obstacles: collectObstacles(element, root, viewport),
        preferred: PREFERRED_SIDES[trigger.kind],
        previous,
    });
    const home = homeFor(size);
    const centre = (target.top + target.bottom) / 2 - size / 2;

    return {
        ...scored,
        point: { x: home.x, y: clamp(centre, dockTop(), home.y) },
        side: 'right',
        along: 0.5,
    };
};

const AvatarInteractions = () => {
    const rootRef = useRef<HTMLDivElement>(null);
    const avatarBoxRef = useRef<HTMLButtonElement>(null);
    const avatarRef = useRef<AvatarHandle>(null);
    const messageRef = useRef<HTMLDivElement>(null);
    const textRef = useRef<HTMLParagraphElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const lenis = useLenis();
    const router = useRouter();

    // Logic state lives in refs so pointer and scroll handling never re-renders.
    // activeRef is the last target the avatar moved to; it stays set after the
    // pointer leaves, so the avatar keeps its destination until an explicit reset.
    const activeRef = useRef<{
        element: HTMLElement;
        key: string;
        trigger: AvatarTrigger;
    } | null>(null);
    const homeRef = useRef<Point>({ x: 0, y: 0 });
    const destRef = useRef<Point>({ x: 0, y: 0 });
    const layoutRef = useRef<Layout>({ avoid: [], choice: null });
    const reducedRef = useRef(false);
    const panelOpenRef = useRef(false);
    const restingRef = useRef<AnimationName>(AVATAR_HOME_ANIMATION);
    /** Caption the avatar should restore once it stops talking about itself. */
    const restingLabelRef = useRef<string | null>(null);
    /** When the current hop lands (`performance.now()`); 0 means standing still. */
    const landingAtRef = useRef(0);
    /** Live spring state: rendered position, velocity (px/s), and stiffness. */
    const posRef = useRef<Point>({ x: 0, y: 0 });
    const velRef = useRef<Point>({ x: 0, y: 0 });
    const stiffnessRef = useRef(TRAVEL_STIFFNESS);
    const springFrameRef = useRef(0);
    const selfHoverRef = useRef(false);
    const visitsRef = useRef(new Map<string, number>());
    const lastMessageAtRef = useRef(new Map<string, number>());
    // Shuffle bags per message pool. Kept in a ref so they survive re-renders.
    const messageBagsRef = useRef<Map<string, MessageBag>>(createMessageBags());
    // Hover-message state. Independent of the panel; only the visibility gate reads panelOpenRef.
    const tokenRef = useRef(0);
    const splitRef = useRef<SplitText | null>(null);
    const messageTimerRef = useRef<number | null>(null);
    const dismissTimerRef = useRef<number | null>(null);
    const lastSelfLineAtRef = useRef(-Infinity);
    const messageActiveRef = useRef(false);

    const [reduced, setReduced] = useState(false);
    const [panelOpen, setPanelOpen] = useState(false);
    const [actions, setActions] = useState<QuickAction[]>([]);
    const [typing, setTyping] = useState(false);
    const [view, setView] = useState<View>({
        animation: AVATAR_HOME_ANIMATION,
        label: null,
    });

    /**
     * Keeps the message and the panel beside the avatar, inside the viewport.
     * Each overlay is measured after its content changes and placed to avoid
     * the active target and its neighbours.
     */
    const placeOverlays = useCallback(() => {
        const dest = destRef.current;
        const size = avatarSize();
        const viewport = viewportSize();
        const { avoid } = layoutRef.current;
        const place = (box: HTMLElement | null, width: number) => {
            if (!box) return;

            const placed = placeOverlay(
                dest,
                size,
                { width, height: box.offsetHeight },
                viewport,
                avoid,
            );

            box.style.width = `${placed.width}px`;
            box.style.left = `${placed.left}px`;
            box.style.top = `${placed.top}px`;
            // Grow out of the corner that faces Onee, like a speech bubble.
            // Positions are relative to the avatar's own box (0..size).
            const midX = placed.left + placed.width / 2;
            const midY = placed.top + box.offsetHeight / 2;
            box.style.transformOrigin = `${midX < size / 2 ? 'right' : 'left'} ${midY < size / 2 ? 'bottom' : 'top'}`;
        };

        place(messageRef.current, overlayWidth(MESSAGE_W));
        place(panelRef.current, overlayWidth(PANEL_W));
    }, []);

    /**
     * The root is anchored to the screen's bottom-right corner (CSS right-0
     * bottom-0) and offset from there. Anchored at the top-left instead, the
     * dock depended on window.innerHeight, which changes every time a phone's
     * address bar slides in or out while scrolling, so Onee jumped up and down.
     * From the bottom corner the docked offset is constant and it stays put.
     */
    const applyPosition = useCallback(() => {
        const root = rootRef.current;
        if (!root) return;

        const size = avatarSize();
        const { x, y } = posRef.current;
        const dx = x - (window.innerWidth - size);
        const dy = y - (window.innerHeight - size);
        root.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    }, []);

    /** Steps the spring once per frame until the avatar has settled. */
    const stepSpring = useCallback(() => {
        let last = performance.now();

        const tick = (now: number) => {
            // Clamp dt so a background tab or long frame can't fling the avatar.
            const dt = Math.min((now - last) / 1000, 0.05);
            last = now;

            const w = stiffnessRef.current;
            const decay = Math.exp(-w * dt);
            const pos = posRef.current;
            const vel = velRef.current;
            const dest = destRef.current;
            let settled = true;

            // Exact critically damped solution per axis: stable at any frame rate.
            (['x', 'y'] as const).forEach((axis) => {
                const offset = pos[axis] - dest[axis];
                const term = vel[axis] + w * offset;
                const nextOffset = (offset + term * dt) * decay;

                vel[axis] = (vel[axis] - w * term * dt) * decay;
                pos[axis] = dest[axis] + nextOffset;

                if (
                    Math.abs(nextOffset) > SETTLE_PX ||
                    Math.abs(vel[axis]) > SETTLE_SPEED
                ) {
                    settled = false;
                }
            });

            if (settled) {
                posRef.current = { ...dest };
                velRef.current = { x: 0, y: 0 };
                applyPosition();
                springFrameRef.current = 0;
                landingAtRef.current = Math.min(landingAtRef.current, now);
                placeOverlays();
                return;
            }

            applyPosition();
            springFrameRef.current = requestAnimationFrame(tick);
        };

        if (!springFrameRef.current) {
            springFrameRef.current = requestAnimationFrame(tick);
        }
    }, [applyPosition, placeOverlays]);

    /**
     * Moves the single avatar toward a new point. The spring retargets from
     * its live position and velocity, so new destinations never snap or queue.
     */
    const moveTo = useCallback(
        (dest: Point, motion: Motion) => {
            if (!rootRef.current) return;

            destRef.current = dest;

            if (motion === 'instant' || reducedRef.current) {
                if (springFrameRef.current) {
                    cancelAnimationFrame(springFrameRef.current);
                    springFrameRef.current = 0;
                }
                posRef.current = { ...dest };
                velRef.current = { x: 0, y: 0 };
                landingAtRef.current = performance.now();
                applyPosition();
                placeOverlays();
                return;
            }

            const now = performance.now();

            if (motion === 'travel') {
                stiffnessRef.current = TRAVEL_STIFFNESS;
                // ~3 time constants: ~80% of the way there, close enough for the
                // message to start while the last bit of the glide finishes.
                landingAtRef.current = now + (3 / TRAVEL_STIFFNESS) * 1000;
            } else if (landingAtRef.current <= now) {
                // Following only tightens the spring when no hop is in flight,
                // so a scroll mid-hop doesn't jerk the glide faster.
                stiffnessRef.current = FOLLOW_STIFFNESS;
            }

            placeOverlays();
            stepSpring();
        },
        [applyPosition, placeOverlays, stepSpring],
    );

    /** Fades the hover message in or out. Hidden whenever the panel is open. */
    const showMessage = useCallback((visible: boolean) => {
        const box = messageRef.current;

        if (!box) return;

        const shown =
            visible && messageActiveRef.current && !panelOpenRef.current;
        const instant = reducedRef.current;

        // In: grows from Onee's corner and settles. Out: quicker, easing in.
        gsap.to(box, {
            opacity: shown ? 1 : 0,
            scale: shown ? 1 : 0.92,
            y: shown ? 0 : 6,
            duration: instant ? 0 : shown ? FADE_S : FADE_S * 0.6,
            ease: shown ? EASE.enter : EASE.exit,
            overwrite: true,
        });
    }, []);

    /** Replaces the message text and resets any previous character reveal. */
    const setMessageText = useCallback(
        (text: string) => {
            const el = textRef.current;

            if (!el) return;

            if (splitRef.current) {
                gsap.killTweensOf(splitRef.current.chars);
                splitRef.current.revert();
                splitRef.current = null;
            }

            el.textContent = text;
            el.style.opacity = '0';
            placeOverlays();
        },
        [placeOverlays],
    );

    /** Character-by-character reveal, reusing the SplitText technique from HoverText. */
    const revealMessage = useCallback(() => {
        const el = textRef.current;

        if (!el) return;

        el.style.opacity = '1';

        // Words stay unbroken; characters reveal inside them.
        const split = SplitText.create(el, {
            type: 'words,chars',
            wordsClass: 'avatar-word',
            charsClass: 'avatar-char',
        });

        split.words.forEach((word) => {
            const wordEl = word as HTMLElement;

            wordEl.style.display = 'inline-block';
            wordEl.style.whiteSpace = 'nowrap';
        });
        split.chars.forEach((char) => {
            (char as HTMLElement).style.display = 'inline-block';
        });

        splitRef.current = split;
        gsap.fromTo(
            split.chars,
            { opacity: 0 },
            {
                opacity: 1,
                duration: reducedRef.current ? 0 : 0.12,
                stagger: reducedRef.current ? 0 : CHAR_STAGGER,
                ease: 'none',
                overwrite: true,
            },
        );
    }, []);

    const clearMessageTimer = useCallback(() => {
        if (messageTimerRef.current !== null) {
            window.clearTimeout(messageTimerRef.current);
            messageTimerRef.current = null;
        }
        if (dismissTimerRef.current !== null) {
            window.clearTimeout(dismissTimerRef.current);
            dismissTimerRef.current = null;
        }
    }, []);

    /**
     * The line has been read: hide it and let Onee relax back to idle. The
     * target is released too, so hovering it again later gets a fresh line
     * instead of silence.
     */
    const settleDown = useCallback(
        (token: number) => {
            if (token !== tokenRef.current || panelOpenRef.current) return;

            messageActiveRef.current = false;
            activeRef.current = null;
            restingRef.current = AVATAR_HOME_ANIMATION;
            restingLabelRef.current = null;
            setTyping(false);
            showMessage(false);
            if (!selfHoverRef.current) {
                setView({ animation: AVATAR_HOME_ANIMATION, label: null });
            }
        },
        [showMessage],
    );

    /**
     * Shows `text` and reveals it. Only called from a dwell timer, so the
     * message appears once the pointer has settled and is never stale.
     */
    const showText = useCallback(
        (text: string, token: number) => {
            // A pending reveal from another trigger must not fire under this line.
            clearMessageTimer();
            messageActiveRef.current = true;
            setMessageText(text);
            setTyping(true);
            showMessage(true);
            messageTimerRef.current = window.setTimeout(
                () => {
                    messageTimerRef.current = null;
                    // A newer activation has already replaced this message.
                    // Its own flow owns the bubble now; just never leave the
                    // typing dots behind (they used to stay on, stuck).
                    if (token !== tokenRef.current) {
                        if (!messageActiveRef.current) setTyping(false);
                        return;
                    }
                    setTyping(false);
                    revealMessage();
                    dismissTimerRef.current = window.setTimeout(() => {
                        dismissTimerRef.current = null;
                        settleDown(token);
                    }, readingMs(text));
                },
                reducedRef.current ? 0 : TYPING_MS,
            );
        },
        [
            clearMessageTimer,
            revealMessage,
            setMessageText,
            settleDown,
            showMessage,
        ],
    );

    /**
     * Hides the previous line at once, then picks the next line for this target
     * after the dwell delay. Moving through neighbours never shows a line, and
     * a line never appears before the avatar has finished its hop.
     */
    const scheduleMessage = useCallback(
        (trigger: AvatarTrigger, visit: number, token: number) => {
            clearMessageTimer();
            messageActiveRef.current = false;
            setTyping(false);
            showMessage(false);

            // Wait out the pointer settling *and* the avatar landing, so the
            // bubble never pops in while the avatar is still travelling.
            const wait = reducedRef.current
                ? 0
                : Math.max(
                      DWELL_MS,
                      landingAtRef.current + ARRIVE_GAP_MS - performance.now(),
                  );

            messageTimerRef.current = window.setTimeout(
                () => {
                    messageTimerRef.current = null;
                    if (token !== tokenRef.current) return;

                    const key = triggerKey(trigger);
                    const now = performance.now();
                    const cooledDown =
                        now - (lastMessageAtRef.current.get(key) ?? -Infinity) >=
                        MESSAGE_COOLDOWN_MS;

                    if (!cooledDown) return;

                    const text = messageFor(
                        trigger,
                        visit,
                        messageBagsRef.current,
                    );

                    if (!text) return;

                    lastMessageAtRef.current.set(key, now);
                    showText(text, token);
                },
                wait,
            );
        },
        [clearMessageTimer, showMessage, showText],
    );

    /** One line from Onee itself, guarded by the same reveal token as the rest. */
    const speak = useCallback(
        (text: string) => {
            const token = ++tokenRef.current;

            showText(text, token);

            return token;
        },
        [showText],
    );

    /**
     * Hovering Onee itself: a fresh line every time (shuffle bag, no repeats
     * until the pool cycled) and a livelier pose while the pointer stays.
     */
    const onSelfHover = useCallback(() => {
        if (selfHoverRef.current || panelOpenRef.current) return;

        selfHoverRef.current = true;
        setView({ animation: 'playful', label: null });

        // Sliding in and out of Onee quickly used to swap the line every time.
        const now = performance.now();
        if (now - lastSelfLineAtRef.current < SELF_COOLDOWN_MS) return;
        lastSelfLineAtRef.current = now;

        const line = drawMessage(
            messageBagsRef.current,
            'onee:self',
            AVATAR_SELF_MESSAGES,
        );

        if (!line) return;

        speak(line);
    }, [speak]);

    /** Leaves Onee back to whatever it was doing before the hover. */
    const onSelfLeave = useCallback(() => {
        selfHoverRef.current = false;

        if (panelOpenRef.current) return;

        setView({
            animation: restingRef.current,
            label: restingLabelRef.current,
        });
    }, []);

    /** Opens or closes the quick-action panel. Never moves the avatar. */
    const setPanel = useCallback(
        (open: boolean) => {
            const panel = panelRef.current;

            if (!panel || panelOpenRef.current === open) return;

            panelOpenRef.current = open;
            setPanelOpen(open);
            gsap.killTweensOf(panel);

            const instant = reducedRef.current;

            if (open) {
                // The active project, if any, gives the assistant a real case study to open.
                const slug = activeRef.current?.trigger.slug;
                const caseStudy: QuickAction[] = slug
                    ? [{ label: 'Open case study', href: `/projects/${slug}` }]
                    : [];

                setActions([
                    ...caseStudy,
                    ...QUICK_ACTIONS.filter((action) =>
                        document.getElementById(action.targetId),
                    ),
                ]);
                setView((prev) => ({ ...prev, animation: OPEN_ANIMATION }));
                gsap.set(panel, { visibility: 'visible' });
                gsap.fromTo(
                    panel,
                    { opacity: 0, y: 6, scale: 0.98 },
                    {
                        opacity: 1,
                        y: 0,
                        scale: 1,
                        duration: instant ? 0 : PANEL_S,
                        ease: 'power2.out',
                    },
                );
                // The message and panel share the same spot, so the message yields.
                showMessage(false);
            } else {
                setView((prev) => ({ ...prev, animation: restingRef.current }));
                gsap.to(panel, {
                    opacity: 0,
                    y: 6,
                    scale: 0.98,
                    duration: instant ? 0 : PANEL_S,
                    ease: 'power2.in',
                    onComplete: () => {
                        gsap.set(panel, { visibility: 'hidden' });
                    },
                });
                // Hover messages resume on their own once the panel closes.
                showMessage(true);
            }
        },
        [showMessage],
    );

    /** Switches the same avatar to a new registered target. Hover within a target is a no-op. */
    const activate = useCallback(
        (element: HTMLElement, trigger: AvatarTrigger) => {
            const root = rootRef.current;

            if (!root || activeRef.current?.element === element) return;

            const key = triggerKey(trigger);
            const visit = visitsRef.current.get(key) ?? 0;
            const plan = planFor(
                element,
                root,
                trigger,
                messageEstimate(),
                layoutRef.current.choice,
            );

            if (!plan) return;

            visitsRef.current.set(key, visit + 1);

            const reaction = resolveReaction(trigger, visit);

            activeRef.current = { element, key, trigger };
            restingRef.current = reaction.animation;
            restingLabelRef.current = reaction.label;
            layoutRef.current = {
                avoid: plan.avoid,
                choice: { side: plan.side, along: plan.along },
            };

            const token = ++tokenRef.current;

            setView((prev) => ({
                // The panel keeps its own animation, and so does a hover on Onee itself.
                animation:
                    panelOpenRef.current || selfHoverRef.current
                        ? prev.animation
                        : reaction.animation,
                label: selfHoverRef.current ? null : reaction.label,
            }));
            // Onee stays docked at the bottom corner. It reacts to the hovered
            // target with its animation, caption and message, never by moving.
            placeOverlays();
            scheduleMessage(trigger, visit, token);
        },
        [placeOverlays, scheduleMessage],
    );

    /** Explicit reset only (Escape). Leaving a target never calls this. */
    const reset = useCallback(() => {
        if (!activeRef.current) return;

        activeRef.current = null;
        tokenRef.current++;
        clearMessageTimer();
        messageActiveRef.current = false;
        restingRef.current = AVATAR_HOME_ANIMATION;
        restingLabelRef.current = null;
        layoutRef.current = { avoid: [], choice: null };
        setTyping(false);
        showMessage(false);
        setView({ animation: AVATAR_HOME_ANIMATION, label: null });
        moveTo(homeRef.current, 'travel');
    }, [clearMessageTimer, moveTo, showMessage]);

    /** Re-plans the active target after scroll, resize, or layout changes. Holds position if the target is off-screen. */
    const follow = useCallback(() => {
        const active = activeRef.current;
        const root = rootRef.current;

        if (!active || !root) return;

        // Always plan with the fixed estimate. A live overlay height would move the
        // avatar every time a line appears, hides, or changes length.
        const plan = planFor(
            active.element,
            root,
            active.trigger,
            messageEstimate(),
            layoutRef.current.choice,
        );

        if (plan) {
            layoutRef.current = {
                avoid: plan.avoid,
                choice: { side: plan.side, along: plan.along },
            };

            // The avatar never leaves its dock, so only re-measure the overlays.
            placeOverlays();
        } else {
            // Target scrolled out of view: head home instead of clinging to the edge.
            reset();
        }
    }, [placeOverlays, reset]);

    const runAction = (action: QuickAction) => {
        setPanel(false);

        if (action.href) {
            router.push(action.href);
            return;
        }

        // Same landing as the top nav: the section's top edge, so the
        // projects stack opens exactly on its pinned screen.
        if (action.targetId) scrollToSection(lenis, action.targetId);
    };

    /** Tactile press: a quick linear squeeze, then a spring back. */
    const pressAvatar = (down: boolean) => {
        const button = avatarBoxRef.current;
        if (!button || reducedRef.current) return;

        gsap.to(button, {
            scale: down ? 0.9 : 1,
            duration: down ? 0.09 : SPRING_UI.duration,
            ease: down ? 'none' : SPRING_UI.ease,
            overwrite: 'auto',
        });
    };

    /**
     * Safety net: the typing dots are a ~0.2s beat before the text appears.
     * If they are still up well after that (a timer lost to a background tab
     * or a reload), finish the job: reveal the line, or take the bubble down.
     */
    useEffect(() => {
        if (!typing) return;
        const watchdog = window.setTimeout(() => {
            setTyping(false);
            const text = textRef.current?.textContent ?? '';
            if (messageActiveRef.current && text && !panelOpenRef.current) {
                revealMessage();
                const token = tokenRef.current;
                if (dismissTimerRef.current !== null) {
                    window.clearTimeout(dismissTimerRef.current);
                }
                dismissTimerRef.current = window.setTimeout(() => {
                    dismissTimerRef.current = null;
                    settleDown(token);
                }, readingMs(text));
            } else {
                messageActiveRef.current = false;
                showMessage(false);
            }
        }, TYPING_MS + 1200);
        return () => window.clearTimeout(watchdog);
    }, [typing, revealMessage, settleDown, showMessage]);

    // Overlay layout is recalculated whenever their contents change.
    useLayoutEffect(() => {
        placeOverlays();
    }, [view, typing, actions, placeOverlays]);

    /**
     * One cute line shortly after a reload, so Onee greets the visitor before
     * anything is hovered. It steps down on its own, or sooner if the visitor
     * starts interacting with the avatar.
     */
    useEffect(() => {
        let greetTimer: number | null = null;

        const stopWaiting = afterPreloader(() => {
            greetTimer = window.setTimeout(() => {
                // Skip when the visitor is already busy with the avatar.
                if (
                    activeRef.current ||
                    panelOpenRef.current ||
                    messageActiveRef.current
                ) {
                    return;
                }

                // Phones: no automatic greeting. A bubble the visitor didn't
                // ask for sat over the hero text on a narrow screen; tapping
                // Onee still gets a line.
                if (window.innerWidth < MOBILE_BREAKPOINT) return;

                // Tablets have no hover: their lines say "tap".
                const pool = window.matchMedia('(hover: none)').matches
                    ? AVATAR_GREETINGS_TOUCH
                    : AVATAR_GREETINGS;
                const line = pool[Math.floor(Math.random() * pool.length)];

                // Steps down on its own after a reading delay (see showText).
                if (line) speak(line);
            }, GREETING_DELAY_MS);
        });

        return () => {
            stopWaiting();
            if (greetTimer !== null) window.clearTimeout(greetTimer);
        };
    }, [speak]);

    /**
     * Entrance: Onee is hidden while the preloader covers the page, then
     * springs up from its corner once the page is revealed (a quick spring
     * with ~1% overshoot: felt, not seen). Opacity gets its own plain ease, as
     * an overshooting curve would push it past 1.
     */
    useEffect(() => {
        const button = avatarBoxRef.current;
        if (!button) return;

        let tweens: gsap.core.Tween[] = [];
        // Starts as the curtain lifts; the bottom-right corner (the last
        // strip) clears about a second in, so Onee pops up right as it does.
        const stop = afterPreloaderStage('reveal', () => {
            if (reducedRef.current) {
                gsap.set(button, { autoAlpha: 1 });
                return;
            }
            tweens = [
                gsap.fromTo(
                    button,
                    { scale: 0.35, y: 26 },
                    {
                        scale: 1,
                        y: 0,
                        duration: SPRING_UI.duration * 1.6,
                        ease: SPRING_UI.ease,
                        delay: 1,
                    },
                ),
                gsap.fromTo(
                    button,
                    { autoAlpha: 0 },
                    {
                        autoAlpha: 1,
                        duration: 0.35,
                        ease: 'power2.out',
                        delay: 1,
                    },
                ),
            ];
        });

        return () => {
            stop();
            tweens.forEach((tween) => tween.kill());
        };
    }, []);

    /**
     * Idle: after a long stretch with no input Onee gets drowsy, then falls
     * asleep. Any pointer, key, touch or scroll wakes it, and it returns to
     * whatever it was doing.
     */
    useEffect(() => {
        let idleTimer: number | null = null;
        let deepTimer: number | null = null;
        let wakeTimer: number | null = null;
        let asleep = false;
        let lastArm = 0;

        const clear = () => {
            if (idleTimer !== null) window.clearTimeout(idleTimer);
            if (deepTimer !== null) window.clearTimeout(deepTimer);
            idleTimer = deepTimer = null;
        };

        const doze = () => {
            if (
                panelOpenRef.current ||
                selfHoverRef.current ||
                messageActiveRef.current
            ) {
                arm(true);
                return;
            }
            asleep = true;
            setView({ animation: 'drowsy', label: null });
            deepTimer = window.setTimeout(
                () => setView({ animation: 'sleeping', label: null }),
                DEEP_SLEEP_MS,
            );
        };

        const arm = (force = false) => {
            const now = performance.now();
            // pointermove fires constantly; re-arming once a second is plenty.
            if (!force && now - lastArm < 1000) return;
            lastArm = now;
            clear();
            idleTimer = window.setTimeout(doze, IDLE_MS);
        };

        const onActivity = () => {
            if (asleep) {
                asleep = false;
                clear();
                setView({ animation: 'waking', label: null });
                if (wakeTimer !== null) window.clearTimeout(wakeTimer);
                wakeTimer = window.setTimeout(() => {
                    wakeTimer = null;
                    if (panelOpenRef.current) return;
                    setView({
                        animation: restingRef.current,
                        label: restingLabelRef.current,
                    });
                }, WAKE_MS);
                arm(true);
                return;
            }
            arm();
        };

        const events = [
            'pointermove',
            'pointerdown',
            'keydown',
            'wheel',
            'touchstart',
            'scroll',
        ] as const;
        events.forEach((name) =>
            window.addEventListener(name, onActivity, { passive: true }),
        );
        arm(true);

        return () => {
            clear();
            if (wakeTimer !== null) window.clearTimeout(wakeTimer);
            events.forEach((name) =>
                window.removeEventListener(name, onActivity),
            );
        };
    }, []);

    useEffect(() => {
        const root = rootRef.current;

        if (!root) return;

        const reduceQuery = window.matchMedia(
            '(prefers-reduced-motion: reduce)',
        );
        const syncReduced = () => {
            reducedRef.current = reduceQuery.matches;
            setReduced(reduceQuery.matches);
        };

        syncReduced();
        reduceQuery.addEventListener('change', syncReduced);

        const applySize = () => {
            const size = avatarSize();

            root.style.width = `${size}px`;
            root.style.height = `${size}px`;

            if (avatarBoxRef.current) {
                avatarBoxRef.current.style.width = `${size}px`;
                avatarBoxRef.current.style.height = `${size}px`;
            }
        };

        applySize();
        homeRef.current = homeFor(avatarSize());
        moveTo(homeRef.current, 'instant');

        // Mouse drives the gaze and hover activation. Touch and pen get tap activation below.
        // Hover intent: Onee only hops once the pointer rests on a target,
        // so sweeping the mouse across the page doesn't drag it around.
        let hoverTimer: number | null = null;
        let hoverElement: HTMLElement | null = null;
        const onPointerOver = (event: PointerEvent) => {
            if (event.pointerType !== 'mouse') return;

            const found = findAvatarTrigger(event.target);
            const element = found?.element ?? null;

            if (element === hoverElement) return;

            hoverElement = element;
            if (hoverTimer !== null) window.clearTimeout(hoverTimer);
            hoverTimer = null;

            if (!found) return;

            // Wait for hover intent, and never start a hop until the previous
            // one has landed and rested. Only the latest target is kept.
            const tryActivate = () => {
                hoverTimer = null;
                if (hoverElement !== found.element) return;

                const wait =
                    landingAtRef.current + HOP_REST_MS - performance.now();

                if (wait > 0) {
                    hoverTimer = window.setTimeout(tryActivate, wait);
                    return;
                }

                activate(found.element, found.trigger);
            };

            hoverTimer = window.setTimeout(tryActivate, HOVER_INTENT_MS);
        };

        const onPointerMove = (event: PointerEvent) => {
            if (event.pointerType !== 'mouse' || reducedRef.current) return;

            const size = avatarSize();
            const cx = posRef.current.x + size / 2;
            const cy = posRef.current.y + size / 2;

            avatarRef.current?.look(
                clamp((event.clientX - cx) / REACH_PX, -1, 1),
                clamp((event.clientY - cy) / REACH_PX, -1, 1),
            );
        };

        const onPointerDown = (event: PointerEvent) => {
            // Clicking outside the panel closes it; clicks inside (including actions) are left alone.
            const inside =
                event.target instanceof Node && root.contains(event.target);

            if (panelOpenRef.current && !inside) setPanel(false);

            if (event.pointerType === 'mouse') return;

            // Phones: a tap is how visitors use the page (swiping the
            // screenshots, opening a link), not a request for commentary.
            // Reacting to it put a bubble over the very thing being tapped.
            // On phones Onee talks only when tapped itself.
            if (window.innerWidth < MOBILE_BREAKPOINT) return;

            const found = findAvatarTrigger(event.target);

            if (found) activate(found.element, found.trigger);
        };

        const onFocusIn = (event: FocusEvent) => {
            // A tap on a button or link also focuses it. On phones only
            // keyboard focus counts, for the same reason as taps above.
            if (
                window.innerWidth < MOBILE_BREAKPOINT &&
                !(event.target instanceof Element &&
                    event.target.matches(':focus-visible'))
            ) {
                return;
            }

            const found = findAvatarTrigger(event.target);

            if (found) activate(found.element, found.trigger);
        };

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return;

            if (panelOpenRef.current) setPanel(false);
            else reset();
        };

        // Resize and layout shifts funnel through one frame-throttled re-plan.
        // Scroll waits until it settles, so Onee doesn't chase every frame.
        let frame = 0;
        let scrollTimer: number | null = null;
        const onScroll = () => {
            if (scrollTimer !== null) window.clearTimeout(scrollTimer);
            scrollTimer = window.setTimeout(() => {
                scrollTimer = null;
                scheduleFollow();
            }, SCROLL_SETTLE_MS);
        };
        const scheduleFollow = () => {
            if (frame) return;

            frame = requestAnimationFrame(() => {
                frame = 0;
                follow();
            });
        };

        const onResize = () => {
            applySize();

            // Always keep it in the bottom corner for the new viewport size.
            homeRef.current = homeFor(avatarSize());
            moveTo(homeRef.current, 'instant');

            if (activeRef.current) {
                scheduleFollow();
            } else {
                layoutRef.current = { avoid: [], choice: null };
            }
        };

        const layoutObserver =
            typeof ResizeObserver === 'undefined'
                ? null
                : new ResizeObserver(scheduleFollow);

        layoutObserver?.observe(document.body);

        document.addEventListener('pointerover', onPointerOver);
        document.addEventListener('pointermove', onPointerMove, {
            passive: true,
        });
        document.addEventListener('pointerdown', onPointerDown);
        document.addEventListener('focusin', onFocusIn);
        document.addEventListener('keydown', onKeyDown);
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onResize);

        return () => {
            reduceQuery.removeEventListener('change', syncReduced);
            document.removeEventListener('pointerover', onPointerOver);
            document.removeEventListener('pointermove', onPointerMove);
            document.removeEventListener('pointerdown', onPointerDown);
            document.removeEventListener('focusin', onFocusIn);
            document.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('scroll', onScroll);
            if (scrollTimer !== null) window.clearTimeout(scrollTimer);
            window.removeEventListener('resize', onResize);
            layoutObserver?.disconnect();

            if (frame) cancelAnimationFrame(frame);
            if (hoverTimer !== null) window.clearTimeout(hoverTimer);
            clearMessageTimer();
            if (springFrameRef.current) {
                cancelAnimationFrame(springFrameRef.current);
                springFrameRef.current = 0;
            }

            tokenRef.current++;
            if (splitRef.current) {
                gsap.killTweensOf(splitRef.current.chars);
                splitRef.current.revert();
                splitRef.current = null;
            }
            gsap.killTweensOf(
                [root, messageRef.current, panelRef.current].filter(Boolean),
            );
            // The pending reveal was just cancelled: take the bubble down too,
            // or it froze on screen showing only the typing dots.
            messageActiveRef.current = false;
            setTyping(false);
            if (messageRef.current) gsap.set(messageRef.current, { opacity: 0 });
        };
    }, [activate, clearMessageTimer, follow, moveTo, reset, setPanel]);

    const togglePanel = () => setPanel(!panelOpenRef.current);

    const dotClass =
        'size-1.5 rounded-full bg-primary/80 animate-pulse motion-reduce:animate-none';

    return (
        <div
            ref={rootRef}
            className="pointer-events-none fixed bottom-0 right-0 z-[60]"
            style={{
                width: AVATAR_DESKTOP,
                height: AVATAR_DESKTOP,
                willChange: 'transform',
            }}
        >
            <button
                ref={avatarBoxRef}
                type="button"
                aria-label="Open portfolio assistant"
                aria-expanded={panelOpen}
                aria-controls={PANEL_ID}
                onClick={togglePanel}
                onPointerEnter={(event) => {
                    if (event.pointerType === 'mouse') onSelfHover();
                }}
                onPointerLeave={() => {
                    pressAvatar(false);
                    onSelfLeave();
                }}
                onPointerDown={() => pressAvatar(true)}
                onPointerUp={() => pressAvatar(false)}
                onPointerCancel={() => pressAvatar(false)}
                // Hidden until the entrance runs once the preloader lifts.
                className="pointer-events-auto invisible absolute inset-0 origin-bottom rounded-full opacity-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
                <Onee
                    ref={avatarRef}
                    className="onee-avatar"
                    animation={view.animation}
                    playing={!reduced}
                    size="100%"
                />
            </button>

            {/* Hover text: plain compact box, no container shape. Never interactive. */}
            <div
                ref={messageRef}
                data-avatar-message=""
                className="pointer-events-none absolute left-0 top-0 rounded-2xl border border-primary/20 bg-background-light/90 px-4 py-3 font-roboto-flex text-[13.5px] leading-relaxed text-foreground opacity-0 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.6)] backdrop-blur-md"
                style={{ maxWidth: 'calc(100vw - 2rem)' }}
            >
                {view.label && (
                    <p className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-primary">
                        {view.label}
                    </p>
                )}

                <div className="relative min-h-[1.25em]">
                    <p ref={textRef} className="opacity-0" />
                    <span
                        className={`absolute inset-0 items-center justify-center gap-1 ${typing ? 'flex' : 'hidden'}`}
                    >
                        <span className={dotClass} />
                        <span className={`${dotClass} [animation-delay:150ms]`} />
                        <span className={`${dotClass} [animation-delay:300ms]`} />
                    </span>
                </div>
            </div>

            <div
                ref={panelRef}
                id={PANEL_ID}
                role="dialog"
                aria-label="Portfolio assistant"
                className="pointer-events-auto invisible absolute left-0 top-0 rounded-2xl border border-primary/20 bg-background-light/95 p-4 font-roboto-flex text-foreground opacity-0 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.6)] backdrop-blur-md"
                style={{ maxWidth: 'calc(100vw - 2rem)' }}
            >
                <div className="mb-3 flex items-start justify-between gap-3">
                    <p className="text-sm leading-snug">
                        Hey! What would you like to explore?
                    </p>
                    <button
                        type="button"
                        aria-label="Close"
                        onClick={() => setPanel(false)}
                        className="-mr-1 -mt-1 inline-flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                        <X size={14} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                </div>

                <ul className="flex flex-col gap-1.5">
                    {actions.map((action) => (
                        <li key={action.label}>
                            <button
                                type="button"
                                onClick={() => runAction(action)}
                                className={cn(PILL_BASE, PILL_IDLE, 'h-10 w-full justify-start px-3.5 text-left hover:bg-primary hover:text-primary-foreground')}
                            >
                                {action.label}
                            </button>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
};

export default AvatarInteractions;
