// PostgreSQL state store for the existing ArenaPass single-state architecture.
// All successful writes are committed before the API acknowledges them.
const { Client } = require('pg');
const scopes = new Set(['sandbox', 'production', 'development']);
function safeError(operation, error) {
  const code = typeof error?.code === 'string' && /^[A-Z0-9_]{2,30}$/.test(error.code) ? ' (' + error.code + ')' : '';
  return new Error('PostgreSQL ' + operation + ' failed' + code + '. Check database availability, credentials and permissions. No SQLite fallback.');
}
async function open(connectionString, scope, onFault = () => {}) {
  if (!connectionString || !/^postgres(?:ql)?:\/\//.test(connectionString)) throw Error('ARENA_STORAGE=postgres needs a valid DATABASE_URL');
  if (!scopes.has(scope)) throw Error('Invalid database scope');
  let client;
  try {
    client = new Client({ connectionString, connectionTimeoutMillis: 10000, query_timeout: 15000, statement_timeout: 12000, application_name: 'ArenaPass' });
    client.on('error', e => onFault(safeError('connection', e)));
    await client.connect();
    await client.query(`CREATE TABLE IF NOT EXISTS arenapass_state (
      scope text PRIMARY KEY, revision bigint NOT NULL DEFAULT 1,
      data jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now()
    )`);
  } catch (error) {
    if (client) await client.end().catch(() => {});
    throw safeError('startup', error);
  }
  let revision, loaded = false;
  return {
    async read() {
      let result;
      try { result = await client.query('SELECT revision, data FROM arenapass_state WHERE scope=$1', [scope]); }
      catch (error) { throw safeError('read', error); }
      revision = result.rows[0]?.revision;
      loaded = true;
      return result.rows.length ? { data: JSON.stringify(result.rows[0].data) } : undefined;
    },
    async write(data) {
      if (!loaded) throw Error('Read database before writing');
      let result;
      try {
        result = revision === undefined
          ? await client.query('INSERT INTO arenapass_state(scope,data) VALUES($1,$2::jsonb) ON CONFLICT DO NOTHING RETURNING revision', [scope,data])
          : await client.query('UPDATE arenapass_state SET data=$2::jsonb, revision=revision+1, updated_at=now() WHERE scope=$1 AND revision=$3 RETURNING revision', [scope,data,revision]);
      } catch (error) { throw safeError('write', error); }
      if (result.rowCount !== 1) throw Error('PostgreSQL state changed in another process. Stopping rather than overwriting saved accounts.');
      revision = result.rows[0].revision;
    },
    close: () => client.end(),
  };
}
module.exports = { open };
