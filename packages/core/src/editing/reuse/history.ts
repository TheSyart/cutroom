import type { DatabaseSync } from 'node:sqlite'
export function recordOutcome(
  db: DatabaseSync,
  owner: string,
  version: string,
  used: boolean,
) {
  db.prepare(
    'INSERT INTO usage VALUES(?,?,?) ON CONFLICT(owner,version) DO UPDATE SET used=excluded.used',
  ).run(owner, version, Number(used))
}
