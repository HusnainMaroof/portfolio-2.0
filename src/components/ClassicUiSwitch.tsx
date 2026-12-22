'use client';

import { usePathname } from 'next/navigation';
import UiSwitch from '@/components/UiSwitch';

/**
 * "See new UI" on the classic home page. Phones and tablets get the same
 * button in the footer, where it does not cover the hero.
 */
export default function ClassicUiSwitch() {
    if (usePathname() !== '/') return null;

    return (
        <UiSwitch
            to="simple"
            className="fixed left-6 top-4 z-[51] hidden md:block"
        />
    );
}
