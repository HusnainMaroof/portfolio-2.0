/** A grid of small dots that fades out from the top, behind the left column. */
export default function TopDots() {
    return (
        <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-56 bg-[radial-gradient(circle_at_1px_1px,hsl(var(--foreground)/0.36)_1px,transparent_0)] bg-[length:22px_22px] [mask-image:radial-gradient(60%_70%_at_50%_0px,#000_20%,transparent_70%)] lg:h-96"
        />
    );
}
