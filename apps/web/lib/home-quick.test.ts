import { describe, expect, it } from 'vitest';
import { schoolTodayLine } from './home-quick';

describe('[NFR-17] Home quick-action tile lines (WP-129)', () => {
  it('[NFR-17-d] School today says the day: a school day, a day off by name, the weekend, no year', () => {
    expect(schoolTodayLine({ state: 'school' })).toBe('A school day');
    expect(schoolTodayLine({ state: 'off', name: 'Snow day' })).toBe('No school: Snow day');
    expect(schoolTodayLine({ state: 'weekend' })).toBe('No school: the weekend');
    expect(schoolTodayLine({ state: 'none' })).toBe('No school year today');
  });
});
