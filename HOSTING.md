# Storage and hosting notes

Use README.md for the existing Render service. This release uses PostgreSQL when ARENA_STORAGE=postgres and DATABASE_URL is configured. It refuses to silently fall back to SQLite when PostgreSQL fails.

For a small beta, run one application instance. A separate, persistent database is essential on Render; an ordinary local SQLite file on an ephemeral free instance is not persistent. Ensure the PostgreSQL service itself remains provisioned and backed up.

## New installations only
render.yaml provides a starter PostgreSQL-connected sandbox service configuration; supply an existing PostgreSQL internal URL and your own HTTPS origin. Do not apply a new Blueprint to migrate an existing service. compose.yaml provides a private, persistent SQLite Docker sandbox for a new self-hosted instance.

## One-time migration of surviving SQLite backup to PostgreSQL
Stop writes to the old service and download the owner backup. Keep it private. Use Node.js 24+, npm ci, and a private local .env.import file containing DATABASE_URL for your empty PostgreSQL database. Make sure the backup environment matches your intended scope. For example:
```
node --env-file=.env.import import-postgres.cjs backup.sqlite sandbox
```
The import refuses a nonempty destination or a mismatched scope; don't bypass it. If the target contains accounts, leave them intact and consult a database migration specialist. The tool does not merge databases. Next configure the web service with the same URL/scope and require an existing DB. Test login and compare account counts. Only after validation resume traffic. Never commit the backup or connection URL. Old data already lost from an ephemeral disk cannot be reconstructed by this upgrade.
