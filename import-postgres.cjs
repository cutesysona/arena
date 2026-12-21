// One-time import of an owner-downloaded SQLite backup; never overwrites a row.
const fs = require('node:fs');
const { DatabaseSync } = require('node:sqlite');
const { open } = require('./lib/postgres-store');
async function main() {
  const [filename, scope] = process.argv.slice(2);
  if (!filename || !['sandbox','production'].includes(scope)) throw Error('Usage: node --env-file=.env.import import-postgres.cjs backup.sqlite sandbox|production');
  if (!fs.existsSync(filename)) throw Error('Backup file not found');
  const db = new DatabaseSync(filename, {readOnly:true});
  let state;
  try {
    if (db.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok') throw Error('SQLite backup integrity check failed');
    state = JSON.parse(db.prepare('SELECT data FROM arena WHERE id=1').get().data);
    if (!Array.isArray(state.users) || !state.users.some(u => u.role === 'owner') || state.users.some(u => u.sample)) throw Error('Backup must contain real account records and an owner, without demo fixtures');
    if (!!state.sandbox !== (scope === 'sandbox')) throw Error('Backup environment mismatch. Never mix test and production accounts or balances.');
  } finally { db.close(); }
  const store = await open(process.env.DATABASE_URL, scope);
  try {
    if (await store.read()) throw Error('Destination already contains accounts. Import refused. No data overwritten.');
    await store.write(JSON.stringify(state));
    console.log('Import complete: ' + state.users.length + ' accounts in ' + scope + '. Enable startup guard before deploying.');
  } finally { await store.close(); }
}
main().catch(e => { console.error(e.message); process.exitCode=1; });
