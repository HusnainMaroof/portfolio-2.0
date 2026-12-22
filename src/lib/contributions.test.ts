import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseContributions } from './contributions.ts';

const heading = (text: string) =>
    `<h2 tabindex="-1" class="f4 text-normal mb-2">${text}</h2>`;
const DAY =
    '<td tabindex="0" data-date="2025-12-21" id="day-0-0" data-level="2" role="gridcell"></td>';

describe('parseContributions', () => {
    it('reads a total with commas and newlines', () => {
        const html =
            heading(
                '\n      1,234,567\n      contributions\n        in the last year\n',
            ) + DAY;
        assert.equal(parseContributions(html)?.total, 1234567);
    });

    it('reads a single contribution', () => {
        const html = heading('1 contribution\n in the last year') + DAY;
        assert.equal(parseContributions(html)?.total, 1);
    });

    it('accepts date and level in either order', () => {
        const html =
            heading('5 contributions in the last year') +
            DAY +
            '<td data-level="4" class="x"\n data-date="2025-12-22"></td>';
        assert.deepEqual(parseContributions(html)?.days, [
            { date: '2025-12-21', level: 2 },
            { date: '2025-12-22', level: 4 },
        ]);
    });

    it('sorts the days by date', () => {
        const html =
            heading('5 contributions in the last year') +
            '<td data-date="2026-01-04" data-level="1"></td>' +
            '<td data-date="2025-12-28" data-level="0"></td>' +
            DAY;
        assert.deepEqual(
            parseContributions(html)?.days.map((day) => day.date),
            ['2025-12-21', '2025-12-28', '2026-01-04'],
        );
    });

    it('ignores invalid levels', () => {
        const html =
            heading('5 contributions in the last year') +
            DAY +
            '<td data-date="2025-12-22" data-level="5"></td>' +
            '<td data-date="2025-12-23" data-level="12"></td>' +
            '<td data-date="2025-12-24" data-level="x"></td>';
        assert.equal(parseContributions(html)?.days.length, 1);
    });

    it('returns null on junk', () => {
        assert.equal(parseContributions(''), null);
        assert.equal(
            parseContributions('<html><h2>Not Found</h2></html>'),
            null,
        );
        assert.equal(parseContributions(DAY), null);
        assert.equal(
            parseContributions(heading('5 contributions in the last year')),
            null,
        );
    });
});
