export interface CaseStudyItem {
    /** The part before the colon, when the item starts with a short name. */
    name?: string;
    text: string;
}

export interface CaseStudyText {
    paragraphs: string[];
    lists: { title: string; items: CaseStudyItem[] }[];
}

/** Longer than this, the part before a colon is a sentence, not a name. */
const MAX_NAME = 48;

const clean = (html: string) =>
    html
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

function toItem(html: string): CaseStudyItem {
    const text = clean(html);
    const colon = text.indexOf(': ');
    if (colon < 1 || colon > MAX_NAME) return { text };
    const rest = text.slice(colon + 2);
    return {
        name: text.slice(0, colon),
        text: rest[0].toUpperCase() + rest.slice(1),
    };
}

/**
 * Splits a project's `description` or `role` from data.ts into parts a page
 * can lay out: paragraphs divided by <br/>, and lists under a "Title:" line.
 */
export function parseCaseStudy(html: string): CaseStudyText {
    const paragraphs: string[] = [];
    const lists: CaseStudyText['lists'] = [];

    // Odd parts are the insides of the lists.
    html.split(/<ul>([\s\S]*?)<\/ul>/).forEach((part, index) => {
        if (index % 2 === 0) {
            paragraphs.push(
                ...part
                    .split(/<br\s*\/?>/)
                    .map(clean)
                    .filter(Boolean),
            );
            return;
        }
        const last = paragraphs.at(-1);
        const title = last?.endsWith(':') ? last.slice(0, -1) : '';
        if (title) paragraphs.pop();
        const items = [...part.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(
            ([, item]) => toItem(item),
        );
        lists.push({ title, items });
    });

    return { paragraphs, lists };
}
