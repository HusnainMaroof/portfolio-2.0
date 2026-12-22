import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseConsent, trackerCookies } from './consent.ts';

test('no choice made yet', () => {
    assert.equal(parseConsent(''), null);
    assert.equal(parseConsent('ui=simple; myconsent=yes'), null);
    assert.equal(parseConsent('consent=maybe'), null);
});

test('reads the choice among other cookies', () => {
    assert.equal(parseConsent('consent=yes'), 'yes');
    assert.equal(parseConsent('ui=simple; consent=no; vid=1'), 'no');
});

test('finds only the analytics cookies', () => {
    assert.deepEqual(
        trackerCookies('_ga=1; ui=simple; _ga_MHLY=2; _hjSession_1=3; consent=yes'),
        ['_ga', '_ga_MHLY', '_hjSession_1'],
    );
    assert.deepEqual(trackerCookies(''), []);
});
