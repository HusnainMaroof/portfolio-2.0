'use client';

import { useSyncExternalStore } from 'react';
import { readConsent, subscribeConsent } from '@/lib/consent';

/** The visitor's choice, null when none was made, undefined on the server. */
export const useConsent = () =>
    useSyncExternalStore(subscribeConsent, readConsent, () => undefined);
