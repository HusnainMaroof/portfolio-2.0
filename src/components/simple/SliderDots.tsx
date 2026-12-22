import { cn } from '@/lib/utils';
import { FOCUS } from './box';
import type { Slider } from './useSlider';

interface Props {
    slider: Slider;
    /** What each slide shows, for the button names. */
    names: readonly string[];
    className?: string;
}

/** One dot per slide; the current one is longer. A click goes there. */
export default function SliderDots({ slider, names, className }: Props) {
    return (
        <ul className={cn('flex items-center', className)}>
            {names.map((name, index) => {
                const current = index === slider.current;
                return (
                    <li key={name}>
                        <button
                            type="button"
                            aria-label={`Show ${name}`}
                            aria-current={current || undefined}
                            onClick={() => slider.go(index)}
                            // Larger than the dot, so it is easy to hit.
                            className={cn(
                                'group grid h-11 place-items-center rounded-full px-2 sm:h-9',
                                FOCUS,
                            )}
                        >
                            <span
                                className={cn(
                                    'block h-2 rounded-full transition-[width,background-color] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none',
                                    current
                                        ? 'w-6 bg-primary'
                                        : 'w-2 bg-foreground/25 group-hover:bg-foreground/60',
                                )}
                            />
                        </button>
                    </li>
                );
            })}
        </ul>
    );
}
