import assert from 'node:assert/strict';
import test from 'node:test';
import { parseCaseStudy } from './case-study.ts';

test('splits paragraphs and titled lists', () => {
    const result = parseCaseStudy(`
      First part. <br/> <br/>
      Second part. <br/><br/>
      Key Features:<br/>
      <ul><li>Stock: levels kept in sync</li><li>Works offline</li></ul><br/>
      Technical Highlights:
      <ul><li>Built by hand</li></ul>
    `);
    assert.deepEqual(result, {
        paragraphs: ['First part.', 'Second part.'],
        lists: [
            {
                title: 'Key Features',
                items: [
                    { name: 'Stock', text: 'Levels kept in sync' },
                    { text: 'Works offline' },
                ],
            },
            {
                title: 'Technical Highlights',
                items: [{ text: 'Built by hand' }],
            },
        ],
    });
});

test('keeps a role title apart from the line above its list', () => {
    const result = parseCaseStudy(`
      Full-Stack Developer <br/>
      Owned the entire project:
      <ul><li>Design: the look</li></ul>
    `);
    assert.deepEqual(result.paragraphs, ['Full-Stack Developer']);
    assert.equal(result.lists[0].title, 'Owned the entire project');
});

test('does not take a long sentence before a colon for a name', () => {
    const text =
        'This sentence is much too long to be the name of anything at all: really';
    const [list] = parseCaseStudy(`<ul><li>${text}</li></ul>`).lists;
    assert.deepEqual(list, { title: '', items: [{ text }] });
});
