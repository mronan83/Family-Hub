import { describe, expect, it } from 'vitest';
import { familyOpen, inviteLine, shortPlace } from './words';

// [ACC-08][ACC-03][BRD-04] Family options' words and the sheet its address opens (WP-137).
describe('Family options', () => {
  it('[ACC-08] the sheet the address opens: a search opens the place’s, else ?open=', () => {
    expect(familyOpen({ place: 'Springfield' })).toBe('place');
    expect(familyOpen({ place: 'Springfield', open: 'week' })).toBe('place');
    for (const s of ['week', 'place', 'stop', 'invite', 'invite-more', 'invite-cancel'] as const)
      expect(familyOpen({ open: s })).toBe(s);
    expect(familyOpen({ open: 'check-offs' })).toBeNull();
    expect(familyOpen({})).toBeNull();
  });

  it('[ACC-03] an invite’s ⋯ says who sent it, when, and when it runs out', () => {
    expect(inviteLine({ expires: 'Sat, Oct 17', sent: 'Sat, Oct 10', by: 'Alex' })).toBe(
      'Invited by Alex on Sat, Oct 10. Runs out Sat, Oct 17.',
    );
    expect(inviteLine({ expires: 'Sat, Oct 17', sent: 'Sat, Oct 10', by: null })).toBe(
      'Invited on Sat, Oct 10. Runs out Sat, Oct 17.',
    );
    expect(inviteLine({ expires: 'Sat, Oct 17' })).toBe('Runs out Sat, Oct 17.');
  });

  it('[BRD-04] a place on its row, without its country', () => {
    expect(shortPlace('Springfield, Illinois, United States')).toBe('Springfield, Illinois');
    expect(shortPlace('Berlin, Germany')).toBe('Berlin, Germany');
    expect(shortPlace('Lyon')).toBe('Lyon');
  });
});
