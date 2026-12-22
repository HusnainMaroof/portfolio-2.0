export interface ContributionDay {
    date: string;
    level: 0 | 1 | 2 | 3 | 4;
}

export interface Contributions {
    total: number;
    days: ContributionDay[];
}

/**
 * Reads the public contribution calendar GitHub serves at
 * github.com/users/<name>/contributions. Null when the page has no total or
 * no days, so a change in GitHub's markup hides the graph instead of
 * showing a wrong one.
 */
export function parseContributions(html: string): Contributions | null {
    let total: number | null = null;
    for (const [, heading] of html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/g)) {
        const match = heading.match(/(\d[\d,]*)\s+contributions?\b/);
        if (match) {
            total = Number(match[1].replaceAll(',', ''));
            break;
        }
    }
    if (total === null) return null;

    const days: ContributionDay[] = [];
    for (const [tag] of html.matchAll(/<td\b[^>]*>/g)) {
        const date = tag.match(/\sdata-date="(\d{4}-\d{2}-\d{2})"/)?.[1];
        const level = tag.match(/\sdata-level="([0-4])"/)?.[1];
        if (date && level) {
            days.push({
                date,
                level: Number(level) as ContributionDay['level'],
            });
        }
    }
    if (days.length === 0) return null;

    days.sort((a, b) => a.date.localeCompare(b.date));
    return { total, days };
}
