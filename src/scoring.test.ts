import { describe, expect, it } from 'vitest';
import { scoreFor } from './scoring';

describe('scoreFor', () => {
  it('sans joker : points si juste, 0 si faux', () => {
    expect(scoreFor(2, true, false, false)).toBe(2);
    expect(scoreFor(2, false, false, false)).toBe(0);
  });
  it('faux + joker', () => {
    expect(scoreFor(2, false, true, true)).toBe(2);
    expect(scoreFor(2, false, true, false)).toBe(0);
  });
  it('juste + joker', () => {
    expect(scoreFor(2, true, true, true)).toBe(6);
    expect(scoreFor(2, true, true, false)).toBe(0);
  });
});
