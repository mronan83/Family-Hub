// [NFR-11-c] The spring (WP-132, D-164): it settles exactly on its target, stops when interrupted and
// carries on from where it is, and hands a finger's velocity over. Driven by a fake frame clock at
// 60 frames a second, so no real time passes.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error -- plain ESM helper shared with the brand build script
import { tokenBlock, TOKENS_FILE } from '../scripts/tokens.mjs';
import {
  FOLD,
  project,
  rubberBand,
  SHEET_CLOSE,
  SHEET_OPEN,
  spring,
  springCurve,
  type SpringOptions,
} from './spring';

/** A frame clock: each run() draws one frame 1/60 s after the last. */
function clock() {
  let t = 1000;
  let queue: ((now: number) => void)[] = [];
  return {
    opts: {
      frame: (cb: (now: number) => void) => queue.push(cb),
      cancel: () => {},
      now: () => t,
    },
    run(frames = 1) {
      for (let i = 0; i < frames && queue.length; i++) {
        t += 1000 / 60;
        const due = queue;
        queue = [];
        due.forEach((cb) => cb(t));
      }
    },
    get pending() {
      return queue.length;
    },
  };
}

function trace(options: Omit<SpringOptions, 'onUpdate'>, frames = 600) {
  const c = clock();
  const values: number[] = [];
  let done = 0;
  const run = spring({
    ...options,
    ...c.opts,
    onUpdate: (v) => values.push(v),
    onDone: () => (done += 1),
  });
  c.run(frames);
  return { values, done, run, c };
}

describe('[NFR-11-c] the spring settles', () => {
  it.each([
    ['a sheet opening', SHEET_OPEN],
    ['a sheet closing', SHEET_CLOSE],
    ['a fold', FOLD],
  ])('%s lands exactly on its target, once, within a second', (_name, shape) => {
    const { values, done } = trace({ from: 600, to: 0, ...shape });
    expect(values.at(-1)).toBe(0);
    expect(done).toBe(1);
    expect(values.length).toBeLessThanOrEqual(60);
  });

  it('critically damped (a fold, a sheet closing) never passes its target', () => {
    const { values } = trace({ from: 0, to: 300, ...FOLD });
    expect(Math.max(...values)).toBeLessThanOrEqual(300);
    expect(values).toEqual([...values].sort((a, b) => a - b));
  });

  it('under-damped (a sheet opening, 0.8) passes its target a little and comes back', () => {
    const { values } = trace({ from: 600, to: 0, ...SHEET_OPEN });
    const past = Math.min(...values);
    expect(past).toBeLessThan(0);
    expect(past).toBeGreaterThan(-600 * 0.05);
  });

  it('takes about its response to get most of the way there', () => {
    const { values } = trace({ from: 100, to: 0, ...SHEET_CLOSE });
    // After 0.3 s (18 frames), over 90 % of the way.
    expect(values[17]!).toBeLessThan(10);
  });
});

describe('[NFR-11-c] the spring can be interrupted', () => {
  it('stop() draws nothing more and never calls done', () => {
    const c = clock();
    const values: number[] = [];
    let done = false;
    const run = spring({
      from: 600,
      to: 0,
      ...SHEET_OPEN,
      ...c.opts,
      onUpdate: (v) => values.push(v),
      onDone: () => (done = true),
    });
    c.run(5);
    run.stop();
    const drawn = values.length;
    c.run(100);
    expect(values.length).toBe(drawn);
    expect(done).toBe(false);
    expect(run.value).toBe(values.at(-1));
  });

  it('a new spring from where the last one stopped carries on without a jump', () => {
    const first = trace({ from: 600, to: 0, ...SHEET_OPEN }, 6);
    first.run.stop();
    const at = first.run.value;
    const v = first.run.velocity;
    // Retargeted back to closed mid-flight, handed the velocity it had.
    const second = trace({ from: at, to: 600, velocity: v, ...SHEET_CLOSE });
    const jump = Math.abs(second.values[0]! - at);
    const lastStep = Math.abs(first.values.at(-1)! - first.values.at(-2)!);
    expect(jump).toBeLessThanOrEqual(lastStep * 1.5);
    expect(second.values.at(-1)).toBe(600);
  });
});

describe('[NFR-11-c] the spring carries velocity', () => {
  it('a flick away from the target first carries it further away, then brings it back', () => {
    const { values } = trace({ from: 0, to: 0.0001, velocity: -2000, ...SHEET_CLOSE });
    // Critically damped, the furthest it goes is v / (ωe): 2000 / (2π / 0.3 · e) ≈ 35 px.
    const furthest = 2000 / (((2 * Math.PI) / 0.3) * Math.E);
    expect(Math.min(...values)).toBeLessThan(-furthest * 0.9);
    expect(Math.min(...values)).toBeGreaterThan(-furthest * 1.1);
    expect(values.at(-1)).toBe(0.0001);
  });

  it('a flick toward the target arrives sooner than from rest', () => {
    const rest = trace({ from: 600, to: 0, ...SHEET_CLOSE });
    const flick = trace({ from: 600, to: 0, velocity: -3000, ...SHEET_CLOSE });
    const near = (vs: number[]) => vs.findIndex((x) => x < 60);
    expect(near(flick.values)).toBeLessThan(near(rest.values));
  });

  it('reports its velocity as it moves', () => {
    const { run } = trace({ from: 600, to: 0, ...SHEET_CLOSE }, 3);
    expect(run.velocity).toBeLessThan(0);
  });

  it('a lost frame (a background tab) is taken as one 64 ms step, never a jump past', () => {
    const c = clock();
    const values: number[] = [];
    spring({
      from: 600,
      to: 0,
      ...SHEET_CLOSE,
      ...c.opts,
      now: () => 0,
      onUpdate: (v) => values.push(v),
    });
    c.run(1); // the first frame arrives a whole second "late"
    expect(values[0]).toBeGreaterThan(0);
  });
});

describe('[NFR-11-c] the compositor curves', () => {
  it.each([
    ['--spring-open', '--spring-open-dur', SHEET_OPEN],
    ['--spring-close', '--spring-close-dur', SHEET_CLOSE],
  ])('%s in the tokens is springCurve() of its spring', (curve, dur, shape) => {
    const root = tokenBlock(readFileSync(TOKENS_FILE, 'utf8'), ':root');
    const { easing, ms } = springCurve(shape);
    expect(root[curve]).toBe(easing);
    expect(root[dur]).toBe(`${ms}ms`);
  });

  it('starts at 0, ends at 1, with 41 points; the open curve overshoots a little', () => {
    const open = springCurve(SHEET_OPEN);
    const points = open.easing.slice(7, -1).split(', ').map(Number);
    expect(points).toHaveLength(41);
    expect(points[0]).toBe(0);
    expect(points.at(-1)).toBe(1);
    expect(Math.max(...points)).toBeGreaterThan(1);
    expect(Math.max(...points)).toBeLessThan(1.05);
    const close = springCurve(SHEET_CLOSE).easing.slice(7, -1).split(', ').map(Number);
    expect(Math.max(...close)).toBe(1);
  });
});

describe('[NFR-11-c] flicks and edges', () => {
  it('projects a flick at the scroll rate: 1000 px/s carries about 500 px', () => {
    expect(project(1000)).toBeCloseTo(499, 0);
    expect(project(-1000)).toBeCloseTo(-499, 0);
    expect(project(0)).toBe(0);
  });

  it('a drag past the edge resists more the further it goes and never passes the dimension', () => {
    expect(rubberBand(0, 600)).toBe(0);
    expect(rubberBand(100, 600)).toBeLessThan(100);
    expect(rubberBand(100, 600)).toBeGreaterThan(0);
    expect(rubberBand(10_000, 600)).toBeLessThan(600);
    expect(rubberBand(-100, 600)).toBe(-rubberBand(100, 600));
  });
});
