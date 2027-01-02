import assert from 'node:assert/strict';
import { describe, it } from 'vitest';
import {
  ACTIVE_THRESHOLD_RATIO,
  getHeadingThresholdScrollTop,
  pickActiveHeadingSlug,
} from '../../src/lib/scrollSpy.ts';

describe('getHeadingThresholdScrollTop', () => {
  it('places a heading at the exact active threshold so scroll spy selects it', () => {
    const viewportHeight = 900;
    const scrollHeight = 3000;
    const headingDocTop = 1400;
    const currentScrollY = 200;
    const rectTop = headingDocTop - currentScrollY;

    const target = getHeadingThresholdScrollTop(
      rectTop,
      currentScrollY,
      viewportHeight,
      scrollHeight,
    );
    const resultingRectTop = headingDocTop - target;
    assert.ok(resultingRectTop <= viewportHeight * ACTIVE_THRESHOLD_RATIO);
    assert.ok(resultingRectTop >= viewportHeight * ACTIVE_THRESHOLD_RATIO - 2);

    const active = pickActiveHeadingSlug(
      [
        { slug: 'prev', top: resultingRectTop - 400 },
        { slug: 'chosen', top: resultingRectTop },
        { slug: 'next', top: resultingRectTop + 400 },
      ],
      { viewportTop: 0, viewportHeight, scrollTop: target, scrollHeight },
    );
    assert.equal(active, 'chosen');
  });

  it('clamps to 0 near the top and maxScroll near the bottom', () => {
    assert.equal(getHeadingThresholdScrollTop(200, 0, 900, 3000), 0);
    assert.equal(getHeadingThresholdScrollTop(2800, 0, 900, 3000), 2100);
  });
});
