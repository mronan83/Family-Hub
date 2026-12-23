// [NFR-12-w][WP-144] The database test files (scripts/db-tests/) run one at a time. Each makes a
// database of its own on one Postgres server and applies every migration to it, and a role and its
// settings belong to the server, not to a database: two files at once ran migration 20261011060000's
// `alter role service_role set statement_timeout` together, and one answered "tuple concurrently
// updated" (#255, on main after WP-138). `node --test` runs files at once unless told otherwise.
//
//   node --test scripts/db-tests-serial.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

/** Every line of a workflow or package.json that runs the database test files. */
function runs() {
  const files = [
    'package.json',
    ...readdirSync(join(ROOT, '.github/workflows'))
      .filter((f) => /\.ya?ml$/.test(f))
      .map((f) => `.github/workflows/${f}`),
  ];
  return files.flatMap((file) =>
    read(file)
      .split('\n')
      .filter((line) => /node\b.*--test\b.*scripts\/db-tests\//.test(line))
      .map((line) => ({ file, line: line.trim() })),
  );
}

test('[NFR-12-w] every run of the database test files is one file at a time', () => {
  const found = runs();
  assert.ok(
    found.some((r) => r.file === '.github/workflows/ci.yml'),
    'ci.yml runs scripts/db-tests/',
  );
  for (const { file, line } of found) {
    assert.match(
      line,
      /--test-concurrency=1\b/,
      `${file} runs the database test files at once (${line}): each applies the migrations, whose role changes are the server's, so two at once collide`,
    );
  }
});
