import { describe, expect, it } from 'vitest';

import { formatLeagueDemaciaRunePageName } from './runePageName';

describe('formatLeagueDemaciaRunePageName', () => {
  it('uses the League Demacia prefix and champion name', () => {
    expect(formatLeagueDemaciaRunePageName('涤魂圣枪')).toBe('League Demacia: 涤魂圣枪');
  });

  it('falls back to OP.GG when champion name is missing', () => {
    expect(formatLeagueDemaciaRunePageName()).toBe('League Demacia: OP.GG');
    expect(formatLeagueDemaciaRunePageName('   ')).toBe('League Demacia: OP.GG');
  });
});
