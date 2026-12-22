import Image from 'next/image';
import { MY_STACK } from '@/lib/data';
import { cn } from '@/lib/utils';

/** Logos drawn in white: flipped on the light theme, where they would vanish. */
const WHITE_LOGOS = new Set(['Prisma', 'Docker', 'AWS']);

/** The tools Husnain works with, one row per group. */
export default function SimpleStack() {
    return (
        <section id="stack" aria-labelledby="stack-title">
            <div className="mb-5 flex items-baseline justify-between">
                <h2
                    id="stack-title"
                    className="font-name text-3xl font-normal italic"
                >
                    Stack
                </h2>
            </div>

            <div className="space-y-6 sm:space-y-5">
                {Object.entries(MY_STACK).map(([group, tools]) => (
                    <div
                        key={group}
                        className="flex flex-col gap-2.5 sm:flex-row sm:gap-4"
                    >
                        <h3 className="w-24 shrink-0 text-sm capitalize text-muted-foreground sm:pt-0.5">
                            {group}
                        </h3>
                        <ul className="flex flex-wrap gap-2">
                            {tools.map((tool) => (
                                <li
                                    key={tool.name}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-foreground/[0.07] px-2.5 py-1 text-xs font-medium"
                                >
                                    <Image
                                        src={tool.icon}
                                        alt=""
                                        width={16}
                                        height={16}
                                        className={cn(
                                            'size-4 object-contain',
                                            // Dark teal artwork: lifted on the dark theme.
                                            tool.name === 'MySQL' &&
                                                'brightness-200 [[data-theme=light]_&]:brightness-100',
                                            WHITE_LOGOS.has(tool.name) &&
                                                '[[data-theme=light]_&]:hue-rotate-180 [[data-theme=light]_&]:invert',
                                        )}
                                    />
                                    {tool.name}
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
        </section>
    );
}
