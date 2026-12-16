// [NFR-11][D-164] The app's one spring (WP-132): Apple's two parameters, damping (1 = no overshoot)
// and response (about the seconds it takes to arrive). No motion library. It always starts from the
// value on screen, so a sheet grabbed mid-flight or a fold tapped again carries on from where it is,
// with its velocity. The board runs the same spring as a CSS linear() curve on the compositor.

export interface SpringShape {
  /** 1 settles with no overshoot; under 1 overshoots a little. */
  damping: number;
  /** Seconds, roughly, to reach the target. */
  response: number;
}

/** The sheet's spring (D-164): a little overshoot as it opens. */
export const SHEET_OPEN: SpringShape = { damping: 0.8, response: 0.3 };
/** The sheet closing, and a fold: critically damped. */
export const SHEET_CLOSE: SpringShape = { damping: 1, response: 0.3 };
export const FOLD: SpringShape = { damping: 1, response: 0.35 };

/** Close enough to rest: within 0.4 px of the target and moving under 4 px a second. */
const REST = { x: 0.4, v: 4 };

/** Advances an offset from the target (x) and its velocity (v, per second) by dt seconds. */
export function step(x: number, v: number, dt: number, { damping, response }: SpringShape) {
  const k = ((2 * Math.PI) / response) ** 2;
  const c = (4 * Math.PI * damping) / response;
  for (let i = 0; i < 8; i++) {
    v += ((-k * x - c * v) * dt) / 8;
    x += (v * dt) / 8;
  }
  return { x, v };
}

export interface SpringRun {
  /** Stops where it is: nothing more is drawn. */
  stop(): void;
  readonly value: number;
  readonly velocity: number;
}

export interface SpringOptions extends Partial<SpringShape> {
  from: number;
  to: number;
  /** Units a second, e.g. a finger's release velocity in px/s. */
  velocity?: number;
  onUpdate: (value: number, velocity: number) => void;
  onDone?: () => void;
  /** The frame scheduler; tests pass their own. */
  frame?: (cb: (now: number) => void) => number;
  cancel?: (id: number) => void;
  now?: () => number;
}

/** Runs a spring from `from` to `to`, one update a frame, and lands exactly on `to`. */
export function spring({
  from,
  to,
  velocity = 0,
  damping = 1,
  response = 0.35,
  onUpdate,
  onDone,
  frame = (cb) => requestAnimationFrame(cb),
  cancel = (id) => cancelAnimationFrame(id),
  now = () => performance.now(),
}: SpringOptions): SpringRun {
  let x = from - to;
  let v = velocity;
  let last = now();
  let stopped = false;
  let id = 0;
  const tick = (t: number) => {
    if (stopped) return;
    // A long gap (a background tab) is taken as one 64 ms frame, so the spring never jumps.
    ({ x, v } = step(x, v, Math.min(0.064, Math.max(0, t - last) / 1000), { damping, response }));
    last = t;
    if (Math.abs(x) < REST.x && Math.abs(v) < REST.v) {
      x = 0;
      v = 0;
      onUpdate(to, 0);
      onDone?.();
      return;
    }
    onUpdate(to + x, v);
    id = frame(tick);
  };
  id = frame(tick);
  return {
    stop() {
      stopped = true;
      cancel(id);
    },
    get value() {
      return to + x;
    },
    get velocity() {
      return v;
    },
  };
}

/**
 * The spring from rest as a CSS `linear()` easing and its settle time, for transitions the
 * compositor runs (the board, D-164). `points` + 1 samples from 0 to 1.
 */
export function springCurve({ damping, response }: SpringShape, points = 40) {
  const dt = 1 / 600;
  let x = -1;
  let v = 0;
  let settle = 0;
  for (let t = dt; t < 10; t += dt) {
    ({ x, v } = step(x, v, dt, { damping, response }));
    if (Math.abs(x) < 0.001 && Math.abs(v) < 0.01) {
      settle = t;
      break;
    }
  }
  x = -1;
  v = 0;
  let t = 0;
  const out: string[] = [];
  for (let i = 0; i <= points; i++) {
    const at = (settle * i) / points;
    while (t < at - 1e-9) {
      ({ x, v } = step(x, v, dt, { damping, response }));
      t += dt;
    }
    out.push(i === points ? '1' : String(+(1 + x).toFixed(3)));
  }
  return { easing: `linear(${out.join(', ')})`, ms: Math.round(settle * 1000) };
}

/** How far a flick would carry at UIScrollView's deceleration rate (0.998 a millisecond). */
export function project(velocity: number, rate = 0.998) {
  return ((velocity / 1000) * rate) / (1 - rate);
}

/** A drag past its end resists, ever more, and never passes `dimension`. */
export function rubberBand(offset: number, dimension: number, c = 0.55) {
  return (offset * dimension * c) / (dimension + c * Math.abs(offset));
}
