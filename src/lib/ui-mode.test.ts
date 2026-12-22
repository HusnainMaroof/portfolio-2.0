import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { FALLBACK_UI, isUiMode, pickUi } from './ui-mode.ts';

describe('isUiMode', () => {
    it('accepts the two UIs', () => {
        assert.equal(isUiMode('simple'), true);
        assert.equal(isUiMode('classic'), true);
    });

    it('rejects anything else', () => {
        for (const value of ['', 'Simple', 'old', null, undefined, 1, {}]) {
            assert.equal(isUiMode(value), false);
        }
    });
});

describe('pickUi', () => {
    it("lets the visitor's choice win over the default", () => {
        assert.equal(pickUi('classic', 'simple'), 'classic');
        assert.equal(pickUi('simple', 'classic'), 'simple');
    });

    it('ignores a bad choice', () => {
        assert.equal(pickUi('nope', 'classic'), 'classic');
    });

    it('uses the default when there is no choice', () => {
        assert.equal(pickUi(undefined, 'classic'), 'classic');
        assert.equal(pickUi(null, 'simple'), 'simple');
    });

    it('falls back when neither is valid', () => {
        assert.equal(pickUi(null, null), FALLBACK_UI);
        assert.equal(pickUi('nope', 'nope'), FALLBACK_UI);
    });
});
