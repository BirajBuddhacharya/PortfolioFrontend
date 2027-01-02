import assert from 'node:assert/strict';
import { describe, it } from 'vitest';
import {
  isInternalPrefetchableHref,
  shouldPrefetchForConnection,
} from '../../src/lib/prefetch.ts';

describe('shouldPrefetchForConnection', () => {
  it('allows prefetch when connection info is unavailable (Safari/Firefox)', () => {
    assert.equal(shouldPrefetchForConnection(undefined), true);
    assert.equal(shouldPrefetchForConnection(null), true);
    assert.equal(shouldPrefetchForConnection({}), true);
  });

  it('skips prefetch when saveData is enabled', () => {
    assert.equal(shouldPrefetchForConnection({ saveData: true, effectiveType: '4g' }), false);
  });

  it('skips prefetch on slow-2g and 2g connections', () => {
    assert.equal(shouldPrefetchForConnection({ effectiveType: 'slow-2g' }), false);
    assert.equal(shouldPrefetchForConnection({ effectiveType: '2g' }), false);
  });

  it('allows prefetch on 3g and 4g connections when saveData is off', () => {
    assert.equal(shouldPrefetchForConnection({ saveData: false, effectiveType: '3g' }), true);
    assert.equal(shouldPrefetchForConnection({ saveData: false, effectiveType: '4g' }), true);
  });
});

describe('isInternalPrefetchableHref', () => {
  it('allows internal routes different from the current pathname', () => {
    assert.equal(isInternalPrefetchableHref('/projects', '/'), true);
    assert.equal(isInternalPrefetchableHref('/blog/my-post', '/blog'), true);
    assert.equal(isInternalPrefetchableHref('/projects/rag?tab=arch', '/'), true);
  });

  it('rejects external, protocol, hash, and same-page links', () => {
    assert.equal(isInternalPrefetchableHref('https://example.com', '/'), false);
    assert.equal(isInternalPrefetchableHref('http://example.com', '/'), false);
    assert.equal(isInternalPrefetchableHref('mailto:a@b.com', '/'), false);
    assert.equal(isInternalPrefetchableHref('tel:+123456', '/'), false);
    assert.equal(isInternalPrefetchableHref('#section', '/'), false);
    assert.equal(isInternalPrefetchableHref('/about', '/about'), false);
    assert.equal(isInternalPrefetchableHref('/about#bio', '/about'), false);
    assert.equal(isInternalPrefetchableHref('/about?ref=nav', '/about'), false);
  });
});
