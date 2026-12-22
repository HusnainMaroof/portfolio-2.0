import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BOX } from './box';
import MapClock from './MapClock';

const MAPS_URL =
    'https://www.google.com/maps/search/?api=1&query=Islamabad%2C+Pakistan';

/**
 * Islamabad is laid out as a tilted grid: letters run from the Margalla Hills
 * down to the south-east, numbers grow towards the south-west. Drawn here, so
 * no map service gets to see the visitors. In the tilted drawing, x grows to
 * the north-east and y to the south-east; y = 0 is Jinnah Avenue, between the
 * F and G sectors.
 */
const TILT = -32.8;
const SIZE = 64;
const HALF = SIZE / 2;
/** The drawing reaches past the box on every side. */
const EDGE = 420;

const ROWS = [
    { letter: 'E', y: -96, from: 7, to: 13 },
    { letter: 'F', y: -32, from: 5, to: 13 },
    { letter: 'G', y: 32, from: 5, to: 13 },
    { letter: 'H', y: 96, from: 8, to: 13 },
    { letter: 'I', y: 160, from: 8, to: 13 },
];
/** Fatima Jinnah Park fills this whole sector. */
const PARK = 'F-9';
/** The mosque's name takes this sector's place. */
const UNNAMED = new Set([PARK, 'E-8']);

/** Side streets, so that neighbouring sectors don't look the same. */
const STREETS = [
    'M-24 -9H-9M-24 -17H-5M9 -24V-9M17 -24V-5M-17 24V5M-9 24V9M24 9H9M24 17H5',
    'M-17 -24V-6M-9 -24V-9M24 -9H9M24 -17H6M-24 9H-9M-24 17H-6M9 24V9M17 24V6',
    'M-24 -13H-9M-13 -24V-13M24 -13H9M13 -24V-13M-24 13H-9M-13 24V13M24 13H9M13 24V13',
];

const SECTORS = ROWS.flatMap(({ letter, y, from, to }, row) =>
    Array.from({ length: to - from + 1 }, (_, i) => ({
        name: `${letter}-${from + i}`,
        x: (8 - from - i) * SIZE,
        y,
        streets: STREETS[(row * 2 + from + i) % STREETS.length],
    })),
);

/** Text that stays level inside the tilted drawing. */
const LEVEL = `rotate(${-TILT})`;

/** Where Husnain is, on a map of the city. Opens the real map. */
export default function MapBox({ className }: { className?: string }) {
    return (
        <section
            aria-label="Location"
            className={cn(BOX, 'group min-h-52', className)}
        >
            <svg
                viewBox="-165 -168 330 356"
                preserveAspectRatio="xMidYMid slice"
                aria-hidden
                className="absolute inset-x-0 top-0 h-full w-full transition-transform max-sm:-top-7 duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none"
            >
                <g transform={`rotate(${TILT}) translate(-30 0)`}>
                    {/* Margalla Hills: a forest edge and height lines. */}
                    <path
                        d={`M-420 -${EDGE}H${EDGE}V-128q-30 -8 -60 -3t-60 2t-60 -4t-60 3t-60 -4t-60 2t-60 -3t-60 3t-60 -2t-60 3t-60 -2t-60 2t-60 0z`}
                        className="fill-primary/[0.13]"
                    />
                    <g className="fill-none stroke-primary/20" strokeWidth="1">
                        {[0, 11, 22, 33, 44, 55, 66, 77].map((up, i) => (
                            <path
                                key={up}
                                d={`M-420 ${-143 - up} q30 ${
                                    -10 - i
                                } 60 -2 t60 -3 t60 3 t60 -5 t60 3 t60 -2 t60 4 t60 -4 t60 2 t60 -2 t60 3 t60 0 t60 0 t60 0`}
                            />
                        ))}
                    </g>

                    {/* Rawal Lake, in its own park. */}
                    <path
                        d="M150 128h170v190h-150q-30 -90 -20 -190z"
                        className="fill-primary/[0.13]"
                    />
                    <path
                        d="M176 150q22 -22 44 -8q40 2 34 34q10 34 -30 32q-20 22 -36 -6q-26 -22 -12 -52z"
                        className="fill-sky-500/40"
                    />

                    {SECTORS.map(({ name, x, y, streets }) => (
                        <g key={name} transform={`translate(${x} ${y})`}>
                            {name === PARK ? (
                                <>
                                    <rect
                                        x={-HALF + 3}
                                        y={-HALF + 3}
                                        width={SIZE - 6}
                                        height={SIZE - 6}
                                        rx="5"
                                        className="fill-primary/30"
                                    />
                                    <path
                                        d="M-29 -10q18 -12 30 4t28 2M-12 29q-4 -20 10 -26t8 -32"
                                        className="fill-none stroke-background/60"
                                        strokeWidth="1.3"
                                    />
                                    <ellipse
                                        cx="17"
                                        cy="19"
                                        rx="6"
                                        ry="4"
                                        className="fill-sky-500/50"
                                    />
                                </>
                            ) : (
                                <>
                                    <rect
                                        x={-HALF + 3}
                                        y={-HALF + 3}
                                        width={SIZE - 6}
                                        height={SIZE - 6}
                                        rx="4"
                                        className="fill-foreground/[0.07]"
                                    />
                                    <path
                                        d={streets}
                                        className="fill-none stroke-foreground/[0.17]"
                                        strokeWidth="1"
                                    />
                                    <path
                                        d="M-29 0H29M0 -29V29"
                                        className="stroke-foreground/20"
                                        strokeWidth="1.5"
                                    />
                                    {/* Every sector has its market in the middle. */}
                                    <rect
                                        x="-7"
                                        y="-7"
                                        width="14"
                                        height="14"
                                        rx="2.5"
                                        className="fill-foreground/[0.14]"
                                    />
                                </>
                            )}
                        </g>
                    ))}

                    {/* Main roads: Jinnah Avenue, then Srinagar Highway. */}
                    <g className="stroke-foreground/25" strokeLinecap="round">
                        <path d="M-34 0H224" strokeWidth="3" />
                        <path d={`M-${EDGE} 64H${EDGE}`} strokeWidth="5" />
                        <path d={`M96 -128V64V${EDGE}`} strokeWidth="3" />
                        <path d={`M-96 -128V${EDGE}`} strokeWidth="2.5" />
                    </g>
                    <path
                        d={`M-${EDGE} 64H${EDGE}`}
                        className="stroke-background"
                        strokeWidth="1"
                    />

                    <g
                        textAnchor="middle"
                        dominantBaseline="central"
                        strokeWidth="3"
                        strokeLinejoin="round"
                        className="fill-muted-foreground stroke-[color-mix(in_oklab,hsl(var(--foreground))_10%,hsl(var(--background)))] text-[9px] font-medium [paint-order:stroke]"
                    >
                        {SECTORS.filter(({ name }) => !UNNAMED.has(name)).map(
                            ({ name, x, y }) => (
                                <text
                                    key={name}
                                    transform={`translate(${x} ${y}) ${LEVEL}`}
                                >
                                    {name}
                                </text>
                            ),
                        )}
                    </g>

                    <g
                        textAnchor="middle"
                        dominantBaseline="central"
                        className="fill-primary text-[10px] font-semibold"
                    >
                        <text transform={`translate(-64 -32) ${LEVEL}`}>
                            F-9 Park
                        </text>
                        <text
                            transform="translate(14 -160)"
                            className="tracking-[0.12em]"
                        >
                            Margalla Hills
                        </text>
                    </g>

                    {/* Faisal Mosque: the tent-shaped hall and its four minarets. */}
                    <g transform={`translate(34 -100) ${LEVEL}`}>
                        <path d="M-7 5L0 -5L7 5z" className="fill-foreground" />
                        <path
                            d="M-9 5V-7M9 5V-7M-5.5 5V-4M5.5 5V-4"
                            className="stroke-foreground"
                            strokeWidth="1"
                        />
                        <text
                            y="15"
                            textAnchor="middle"
                            className="fill-foreground text-[9.5px] font-medium"
                        >
                            Faisal Mosque
                        </text>
                    </g>
                </g>

                {/* The city centre, not an address. */}
                <circle
                    r="17"
                    className="origin-center fill-primary/30 [transform-box:fill-box] motion-safe:animate-ping motion-safe:[animation-duration:2.6s]"
                />
                <circle r="13" className="fill-primary/25" />
                <circle r="7.5" className="fill-background" />
                <circle r="5" className="fill-primary" />
            </svg>

            <div className="absolute inset-0 flex flex-col items-start justify-end bg-[linear-gradient(to_top,hsl(var(--background))_10%,hsl(var(--background)/0.8)_24%,transparent_40%)] p-3 sm:p-4">
                {/* Its ::after covers the box. */}
                <a
                    href={MAPS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[0.9375rem] font-semibold after:absolute after:inset-0 after:rounded-3xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-primary"
                >
                    Islamabad
                    <span className="max-sm:sr-only">, Pakistan</span>
                    <span className="sr-only">
                        , opens Google Maps in a new tab
                    </span>
                </a>
                <MapClock />
            </div>

            <span
                aria-hidden
                className="pointer-events-none absolute right-3 top-3 grid size-8 place-items-center rounded-full border border-foreground/15 bg-background/80 text-muted-foreground transition-colors group-hover:border-foreground/30 group-hover:text-foreground"
            >
                <ArrowUpRight className="size-3.5" />
            </span>
        </section>
    );
}
