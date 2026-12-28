import { describe, expect, it } from 'vitest';
import { choresColumns } from './chores-columns';

describe('Chores’ columns', () => {
  it('[BRD-07-g][D-174] up to four people are side by side, the goals under them', () => {
    expect(choresColumns(4, true)).toEqual({
      spans: [3, 3, 3, 3],
      '--goals': '1 / -1',
      '--rows': 'minmax(0, 1fr) auto',
    });
    expect(choresColumns(3, false).spans).toEqual([4, 4, 4]);
    // One person has half, the goals the other half.
    expect(choresColumns(1, true)).toMatchObject({ spans: [6], '--goals': 'span 6' });
  });

  it('[BRD-07-g][D-174] more take a second row, the goals the room left at its end', () => {
    expect(choresColumns(5, true)).toMatchObject({ spans: Array(5).fill(4), '--goals': 'span 4' });
    expect(choresColumns(6, true)).toMatchObject({ spans: Array(6).fill(3), '--goals': 'span 6' });
    expect(choresColumns(7, true)).toMatchObject({ spans: Array(7).fill(3), '--goals': 'span 3' });
    expect(choresColumns(8, true)['--goals']).toBe('1 / -1');
  });

  it('[BRD-07-g][D-174] with no goals a short second row shares its width: every row is full', () => {
    for (let n = 2; n <= 12; n++) {
      const { spans } = choresColumns(n, false);
      expect(spans).toHaveLength(n);
      expect(spans.reduce((a, b) => a + b, 0) % 12, `${n} people`).toBe(0);
    }
  });
});
