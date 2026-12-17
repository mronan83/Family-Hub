import type { OccurrenceStatus } from '@familywise/rules-engine';
import { describe, expect, it } from 'vitest';
import { circleFor, circleLook, dayProgress, menuFor } from './day-row';

// [NFR-13][D-165] A Today row on the redesign (WP-133): its circle, its ⋯ and the day's count.

const TODAY = '2026-12-16';
const row = (
  status: OccurrenceStatus,
  o: Partial<{
    kind: 'chore' | 'task';
    dueDate: string;
    memberId: string | null;
    assignees: string[];
  }> = {},
) => ({
  status,
  kind: o.kind ?? ('chore' as const),
  dueDate: o.dueDate ?? TODAY,
  memberId: o.memberId ?? null,
  assignees: o.assignees ?? ['maya'],
});

describe('[NFR-13-e] a row’s circle by its state', () => {
  it('marks an open item done for its one person', () => {
    expect(circleFor(row('scheduled'), TODAY)).toBe('done');
    expect(circleFor(row('scheduled', { memberId: 'leo', assignees: [] }), TODAY)).toBe('done');
    expect(circleLook(row('scheduled'), TODAY)).toBe('open');
  });

  it('asks who did it for a shared item, and never in My tasks', () => {
    expect(circleFor(row('scheduled', { assignees: ['alex', 'maya'] }), TODAY)).toBe('who');
    expect(circleFor(row('scheduled', { assignees: [] }), TODAY)).toBe('who');
    expect(circleFor(row('scheduled', { assignees: ['alex', 'maya'] }), TODAY, 'alex')).toBe(
      'done',
    );
  });

  it('unchecks a done item and puts a skipped one back, in one tap', () => {
    expect(circleFor(row('completed'), TODAY)).toBe('uncheck');
    expect(circleFor(row('approved'), TODAY)).toBe('uncheck');
    expect(circleLook(row('approved'), TODAY)).toBe('done');
    expect(circleFor(row('skipped'), TODAY)).toBe('unskip');
    expect(circleLook(row('skipped'), TODAY)).toBe('skipped');
  });

  it('sends one waiting for a parent to Waiting for you', () => {
    expect(circleFor(row('pending_approval'), TODAY)).toBe('waiting');
    expect(circleLook(row('pending_approval'), TODAY)).toBe('waiting');
  });

  it('is off for a chore whose day hasn’t come, but not for a task', () => {
    expect(circleFor(row('scheduled', { dueDate: '2026-12-17' }), TODAY)).toBe('off');
    expect(circleLook(row('scheduled', { dueDate: '2026-12-17' }), TODAY)).toBe('off');
    expect(circleFor(row('scheduled', { kind: 'task', dueDate: '2026-12-17' }), TODAY)).toBe(
      'done',
    );
  });

  it('looks missed for a missed chore and an overdue task, and still marks them done', () => {
    expect(circleLook(row('missed', { dueDate: '2026-12-15' }), TODAY)).toBe('missed');
    expect(circleLook(row('scheduled', { kind: 'task', dueDate: '2026-12-14' }), TODAY)).toBe(
      'missed',
    );
    expect(circleFor(row('missed', { dueDate: '2026-12-15' }), TODAY)).toBe('done');
    // Sent back: open again.
    expect(circleFor(row('rejected'), TODAY)).toBe('done');
  });
});

describe('[NFR-13-g] what a row’s ⋯ holds', () => {
  it('Skip on an open item, Uncheck on a done one, Put back on a skipped one', () => {
    expect(menuFor(row('scheduled'), TODAY, false)).toEqual(['skip']);
    expect(menuFor(row('completed'), TODAY, false)).toEqual(['uncheck']);
    expect(menuFor(row('skipped'), TODAY, false)).toEqual(['unskip']);
    // A chore whose day hasn't come can still be skipped ahead.
    expect(menuFor(row('scheduled', { dueDate: '2026-12-20' }), TODAY, false)).toEqual(['skip']);
  });

  it('Done on time… first where it applies (WP-117)', () => {
    expect(menuFor(row('missed', { dueDate: '2026-12-15' }), TODAY, true)).toEqual([
      'ontime',
      'skip',
    ]);
    expect(menuFor(row('completed'), TODAY, true)).toEqual(['ontime', 'uncheck']);
  });

  it('nothing for a row waiting for a parent: Approve and Send back are only in Waiting for you', () => {
    expect(menuFor(row('pending_approval'), TODAY, false)).toEqual([]);
  });
});

describe('[NFR-13-j] the day’s count for its title and ring', () => {
  it('counts done, approved and skipped of everything on the day', () => {
    const items = (
      ['completed', 'approved', 'skipped', 'scheduled', 'pending_approval'] as const
    ).map((status, i) => ({ id: `i${i}`, title: `Item ${i}`, status }));
    expect(dayProgress(items)).toEqual({ done: 3, total: 5, words: '3 of 5 done' });
    expect(dayProgress([])).toEqual({ done: 0, total: 0, words: '0 of 0 done' });
  });
});
