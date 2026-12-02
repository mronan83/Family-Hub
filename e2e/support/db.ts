import { execFileSync } from 'node:child_process';

// The test database as the e2e runner reaches it (SUPABASE_DB_URL, D-85): plain SQL, and an `rpc` like
// supabase-js's that calls a public function as the service role would (WP-40's job runs this way on
// the runner, against a mocked push service, since previews hold no job secret).

/**
 * [NFR-12][WP-128] How long one of a spec's SQL calls may take: the slowest measured on the test database,
 * a spec household's set-up in one query (16 s in run 293), with 3× headroom and more. Without it a
 * stalled database froze the worker, whose timers (a poll's, a hook's) could not fire (WP-128, #201).
 */
export const SQL_TIMEOUT_MS = 60_000;

export function sql(db: string, query: string): string {
  return execFileSync('psql', [db, '-X', '-A', '-t', '-q', '-v', 'ON_ERROR_STOP=1', '-c', query], {
    encoding: 'utf8',
    timeout: SQL_TIMEOUT_MS,
  }).trim();
}

/**
 * [NFR-12][WP-128] How many other transactions are writing to these tables now (a RowExclusiveLock held):
 * a put-back waits for 0, so it never writes beside a save the preview is still running after the
 * test gave up on it (WP-128, #215: a deadlock on reward_goal, 17 s after the click). Tables are
 * `public.<name>`.
 */
export function writersOn(db: string, tables: readonly string[]): number {
  const list = tables.map((t) => `'public.${t.replace(/[^a-z_]/g, '')}'::regclass`).join(', ');
  return Number(
    sql(
      db,
      `select count(distinct l.pid) from pg_locks l
        where l.relation in (${list}) and l.mode = 'RowExclusiveLock' and l.pid <> pg_backend_pid()`,
    ),
  );
}

const literal = (v: unknown): string =>
  v === null || v === undefined
    ? 'null'
    : typeof v === 'number' || typeof v === 'boolean'
      ? String(v)
      : typeof v === 'string'
        ? `'${v.replace(/'/g, "''")}'`
        : `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;

/** `rpc(name, args)` as the service role: `{data, error}`, like supabase-js. */
export function serviceRpc(db: string) {
  return {
    rpc: async (name: string, args: Record<string, unknown>) => {
      const call = `public.${name}(${Object.entries(args)
        .map(([k, v]) => `${k} => ${literal(v)}`)
        .join(', ')})`;
      try {
        // The claims first, in the same session; the function's answer is the last line.
        const out = sql(
          db,
          `select set_config('request.jwt.claims', '{"role":"service_role"}', false); select to_jsonb(${call})`,
        );
        return { data: JSON.parse(out.split('\n').at(-1)!), error: null };
      } catch (e) {
        return { data: null, error: { message: String(e) } };
      }
    },
  };
}
