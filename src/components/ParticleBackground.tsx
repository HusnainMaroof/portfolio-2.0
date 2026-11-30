'use client';
import type { CSSProperties } from 'react';

const COUNT = 100;

/**
 * Same numbers on the server and in the browser (no hydration mismatch):
 * integer maths only (mulberry32), so every engine agrees to the last digit.
 */
const seeded = (seed: number) => {
    let t = (seed + 0x6d2b79f5) | 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const DOTS = Array.from({ length: COUNT }, (_, i) => {
    const r = (k: number) => seeded(i * 7 + k);
    const size = `${(r(1) * 3 + 1).toFixed(2)}px`;
    const duration = r(5) * 10 + 10;
    return {
        width: size,
        height: size,
        left: `${(r(2) * 100).toFixed(2)}%`,
        top: `${(r(3) * 100).toFixed(2)}%`,
        '--o': r(4).toFixed(2),
        animationDuration: `${duration.toFixed(1)}s`,
        // Each dot starts part-way through its fall, so they don't move in step.
        animationDelay: `-${(r(6) * duration).toFixed(1)}s`,
    };
});

/**
 * Slow-falling dots behind the page. Each dot is a CSS animation of
 * transform and opacity only, which the browser runs on the GPU: no
 * JavaScript per frame (it used to be 100 GSAP tweens on the main thread).
 * Phones show half the dots; low-end devices (lite mode) and reduced motion
 * get none (see globals.css, .particle-field).
 */
const ParticleBackground = () => {
    // The theme's text colour from CSS: right from the first paint in both
    // themes (reading the theme in React flashed white dots on a light page).
    const color = 'hsl(var(--foreground))';

    return (
        <div aria-hidden className="particle-field pointer-events-none fixed inset-0 z-0 overflow-hidden">
            {DOTS.map((dot, i) => (
                <div
                    key={i}
                    className="particle-dot absolute rounded-full"
                    style={{ ...dot, backgroundColor: color } as CSSProperties}
                />
            ))}
        </div>
    );
};

export default ParticleBackground;
