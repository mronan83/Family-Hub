import { describe, expect, it } from 'vitest';
import {
  adjustBack,
  adjustmentMessage,
  balanceText,
  type LedgerEntry,
  ledgerDay,
  ledgerLine,
  ledgerParts,
  parseAdjustment,
  pointsWord,
  signed,
} from './points';

const MEMBER = '0f110000-0000-4000-8000-000000000001';
const REQUEST = '0fad0000-0000-4000-8000-000000000001';

function form(fields: Record<string, string>): FormData {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
}

const ok = {
  memberId: MEMBER,
  requestId: REQUEST,
  direction: 'add',
  points: '10',
  reason: 'Helped a neighbour',
};

describe('the adjustment form', () => {
  it('[PTS-01] adds points with a reason, trimmed', () => {
    expect(parseAdjustment(form({ ...ok, reason: '  Helped a neighbour ' }))).toEqual({
      ok: true,
      value: { memberId: MEMBER, amount: 10, reason: 'Helped a neighbour', requestId: REQUEST },
    });
  });

  it('[PTS-01] takes points away as a negative amount', () => {
    const parsed = parseAdjustment(form({ ...ok, direction: 'take', points: '5' }));
    expect(parsed.ok && parsed.value.amount).toBe(-5);
  });

  it('[PTS-01] needs a whole number of points from 1 to 10000', () => {
    for (const points of ['0', '10001', '2.5', '-3', 'ten', '']) {
      expect(parseAdjustment(form({ ...ok, points }))).toEqual({
        ok: false,
        message: 'Enter a whole number of points from 1 to 10000.',
      });
    }
    expect(parseAdjustment(form({ ...ok, points: '10000' })).ok).toBe(true);
  });

  it('[PTS-01] needs a reason of up to 200 characters', () => {
    expect(parseAdjustment(form({ ...ok, reason: '   ' })).ok).toBe(false);
    expect(parseAdjustment(form({ ...ok, reason: 'x'.repeat(201) })).ok).toBe(false);
    expect(parseAdjustment(form({ ...ok, reason: 'x'.repeat(200) })).ok).toBe(true);
  });

  it('[PTS-01] needs add or take away, the member and a request id', () => {
    expect(parseAdjustment(form({ ...ok, direction: 'double' })).ok).toBe(false);
    expect(parseAdjustment(form({ ...ok, memberId: 'maya' })).ok).toBe(false);
    expect(parseAdjustment(form({ ...ok, requestId: '' })).ok).toBe(false);
  });

  it('[PTS-01][PTS-07] says plainly what the database refused', () => {
    expect(adjustmentMessage({ code: '22023', hint: 'not_earning' }, 'Pat')).toBe(
      'Pat doesn’t earn rewards. Turn on Earns rewards above to give them points.',
    );
    expect(adjustmentMessage({ code: '22023', hint: 'member_archived' }, 'Zed')).toMatch(
      /archived/,
    );
    expect(adjustmentMessage({ code: '22023', hint: 'request_reused' }, 'Maya')).toMatch(/Reload/);
    expect(adjustmentMessage({ code: '42501', hint: 'not_allowed' }, 'Maya')).toBe(
      'Only an admin of this household can change points.',
    );
    expect(adjustmentMessage({ code: 'XX000' }, 'Maya')).toMatch(/weren’t changed/);
  });
});

describe('points in words', () => {
  it('[PTS-02] counts points', () => {
    expect(pointsWord(1)).toBe('1 point');
    expect(pointsWord(35)).toBe('35 points');
    expect(signed(5)).toBe('+5');
    expect(signed(-5)).toBe('−5');
  });

  it('[PTS-02] shows a parent a balance plainly, below zero with a minus sign', () => {
    expect(balanceText(35)).toBe('35 points');
    expect(balanceText(0)).toBe('0 points');
    expect(balanceText(-20)).toBe('−20 points');
    expect(balanceText(-1)).toBe('−1 point');
  });

  const entry = (e: Partial<LedgerEntry>): LedgerEntry => ({
    id: 'e1',
    type: 'earn',
    amount: 5,
    at: '2026-10-09T13:00:00Z',
    label: 'Make bed',
    by: null,
    ...e,
  });
  const names = (id: string) => (id === 'u1' ? 'Alex' : 'someone');

  it('[PTS-01] describes each entry for a parent', () => {
    expect(ledgerLine(entry({}), names)).toBe('Make bed');
    expect(ledgerLine(entry({ type: 'reversal', amount: -5 }), names)).toBe('Reversed Make bed');
    expect(ledgerLine(entry({ type: 'reversal', amount: -5, label: null }), names)).toBe(
      'Reversed a private item',
    );
    expect(ledgerLine(entry({ label: null }), names)).toBe('A private item');
    expect(
      ledgerLine(
        entry({ type: 'adjustment', amount: 10, label: 'Helped a neighbour', by: 'u1' }),
        names,
      ),
    ).toBe('Helped a neighbour · by Alex');
  });

  it("[PTS-01] dates each entry by the household's day", () => {
    // 01:30 UTC on the 10th is still the 9th in Chicago.
    expect(ledgerDay('2026-10-10T01:30:00Z', 'America/Chicago', '2026-10-09')).toBe('Today');
    expect(ledgerDay('2026-10-08T15:00:00Z', 'America/Chicago', '2026-10-09')).toBe('Yesterday');
    expect(ledgerDay('2026-10-05T15:00:00Z', 'America/Chicago', '2026-10-09')).toBe('Mon, Oct 5');
  });
});

describe('Change points comes back where it was changed (WP-136)', () => {
  const MAYA = 'f1000000-0000-4000-8000-000000000001';
  it('[PTS-12-f] from Rewards or the register, there, opening that child’s points', () => {
    expect(adjustBack('/admin/rewards', MAYA, 5)).toBe(`/admin/rewards?adjusted=5&who=${MAYA}`);
    expect(adjustBack('/admin/rewards/points', MAYA, -3)).toBe(
      `/admin/rewards/points?adjusted=-3&who=${MAYA}`,
    );
  });

  it('[PTS-12-f] from anywhere else, or a made-up address, to the member’s page', () => {
    expect(adjustBack('', MAYA, 5)).toBeNull();
    expect(adjustBack('/admin/members/x', MAYA, 5)).toBeNull();
    expect(adjustBack('https://example.com/admin/rewards', MAYA, 5)).toBeNull();
    expect(adjustBack('/admin/rewards?x=1', MAYA, 5)).toBeNull();
  });
});

describe('[PTS-01-c] a child’s Lately, as the redesign draws it', () => {
  const admin = (id: string) => (id === 'u1' ? 'Alex' : 'Sam');
  const e = (o: Partial<LedgerEntry>): LedgerEntry => ({
    id: 'e',
    type: 'earn',
    amount: 5,
    at: '2026-10-15T14:00:00Z',
    label: 'Make bed',
    by: null,
    ...o,
  });
  it('[PTS-01-c] what it was for, its type, and who gave it', () => {
    expect(ledgerParts(e({}), admin)).toEqual({ title: 'Make bed', kind: 'Earned', by: null });
    expect(
      ledgerParts(e({ type: 'spend', amount: -60, label: 'Movie night', by: 'u1' }), admin),
    ).toEqual({
      title: 'Movie night',
      kind: 'Spent',
      by: 'approved by Alex',
    });
    expect(
      ledgerParts(
        e({ type: 'adjustment', amount: 10, label: 'Helped with the groceries', by: 'u1' }),
        admin,
      ),
    ).toEqual({ title: 'Helped with the groceries', kind: 'By hand', by: 'by Alex' });
    expect(
      ledgerParts(e({ type: 'bonus', amount: 20, label: '7 good days in a row' }), admin),
    ).toEqual({
      title: '7 good days in a row',
      kind: 'Bonus',
      by: 'paid automatically',
    });
    expect(
      ledgerParts(e({ type: 'refund', amount: 30, label: 'Pick the dinner', by: 'u2' }), admin).by,
    ).toBe('cancelled by Sam');
    expect(ledgerParts(e({ type: 'penalty', amount: 10, label: 'Rude' }), admin).kind).toBe(
      'Penalty taken back',
    );
    // An item the reader may not see stays private (D-34).
    expect(ledgerParts(e({ label: null }), admin).title).toBe('A private item');
  });
});
