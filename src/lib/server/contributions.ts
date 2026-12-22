import 'server-only';
import { parseContributions, type Contributions } from '@/lib/contributions';

const CONTRIBUTIONS_URL =
    'https://github.com/users/HusnainMaroof/contributions';

/** The GitHub calendar, refreshed every 6 hours. Null when it cannot be read. */
export async function getContributions(): Promise<Contributions | null> {
    try {
        const response = await fetch(CONTRIBUTIONS_URL, {
            next: { revalidate: 21600 },
            signal: AbortSignal.timeout(4000),
        });
        if (!response.ok) return null;
        return parseContributions(await response.text());
    } catch {
        return null;
    }
}
