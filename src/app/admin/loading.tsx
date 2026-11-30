/**
 * Shown while the dashboard loads (right after signing in, or on a first
 * visit while Neon wakes up): the Overview's own shape, shimmering, so the
 * page never sits blank and nothing jumps when it arrives.
 */
const Block = ({ className }: { className: string }) => (
    <div
        className={`animate-pulse rounded-2xl bg-foreground/[0.06] motion-reduce:animate-none ${className}`}
    />
);

export default function Loading() {
    return (
        <section
            className="page-container min-h-svh pb-24 pt-24 sm:pt-28"
            aria-busy="true"
            aria-label="Loading the visitor dashboard"
        >
            <div className="flex items-center justify-between gap-4">
                <div className="space-y-3">
                    <Block className="h-3 w-32 rounded-full" />
                    <Block className="h-10 w-44 sm:h-12" />
                </div>
                <Block className="h-10 w-24 sm:w-56" />
            </div>
            {/* Tabs */}
            <div className="mt-6 flex gap-5 border-b border-border/60 pb-3">
                {Array.from({ length: 5 }, (_, i) => (
                    <Block key={i} className="h-4 w-16 rounded-full" />
                ))}
            </div>
            <Block className="mt-5 h-11 w-72 max-w-full" />
            {/* Summary sentence */}
            <Block className="mt-6 h-7 w-full max-w-2xl rounded-full" />
            <Block className="mt-3 h-7 w-2/3 max-w-xl rounded-full" />
            <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                {Array.from({ length: 4 }, (_, i) => (
                    <Block key={i} className="h-[104px] sm:h-[118px]" />
                ))}
            </div>
            <div className="mt-6 grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-3">
                <Block className="h-64 lg:col-span-2" />
                <Block className="h-64" />
            </div>
        </section>
    );
}
