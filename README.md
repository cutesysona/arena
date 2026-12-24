Read CREATOR-START.md first for the current free creator release. It supersedes earlier tournament, reward and live stream instructions.

For this AdSense release follow ADSENSE-DEPLOY.md first. Earlier partial file lists do not include the ad changes.

Read SEARCH-UPDATE.md first for the current search and logo update.

# ArenaPass 6.1 · Free launch

Start with ADSENSE-DEPLOY.md for the community pages update. See FREE_LAUNCH.md for the base release. This release disables all paid services, including manual test funding. Previous launch instructions are historical.

## Update your existing Render service (recommended)

**Before changing anything:** open your current /admin dashboard and download the private account backup. If you already use PostgreSQL, also make a database backup. Keep backups private. Do not delete the current database or service.

1. Extract the entire ZIP into a new folder and open it in VS Code. Install Node.js 24+ and Git.
2. In the VS Code terminal run:
   ```
   npm ci --ignore-scripts
   node lib/verify-release.js
   npm test
   ```
   The verification command must say ArenaPass 6.1.0 complete release verified.
3. Update your existing cutesysona/arena GitHub repository with the **whole folder structure**, not a selection of JavaScript files. Use the root with Dockerfile, package.json, package-lock.json, server.js, games.json, restore.cjs, import-postgres.cjs, lib/ and public/. Include .dockerignore and .gitattributes. Do not upload .env, node_modules, account backups, or any *.sqlite files. See START_HERE.txt and Prepare-GitHub.ps1 for a safer branch-based upload.
4. In Render open your existing web service → Environment. Keep the same working PostgreSQL database URL and scope. Add/update these variables (do not paste literal placeholders):

| Key | Value |
| --- | --- |
| ARENA_LIVE | 1 |
| ARENA_SANDBOX | 1 |
| ARENA_PUBLIC_TEST | 1 |
| ARENA_STORAGE | postgres |
| DATABASE_URL | your **existing** PostgreSQL internal connection URL (secret) |
| ARENA_REQUIRE_EXISTING_DB | 1, if your existing sandbox database already contains your accounts |
| ARENA_TEST_FIXTURES | 0 |
| ARENA_URL | https://arena-2q6f.onrender.com (or your configured canonical HTTPS origin; no trailing slash) |
| OWNER_PASSWORD | keep your securely configured password, minimum 16 characters |
| NODE_VERSION | 24.x (for native Node runtime; Dockerfile already uses Node 24) |

Keep any existing Google, Resend, YouTube and other nonpayment settings. Remove unused PAYTM_MID, PAYTM_MERCHANT_KEY, PAYTM_WEBSITE, PAYTM_MODE (or leave PAYTM_MODE=off; it has no effect). Rotate any secret that was shared in screenshots or chats. For public testing the extra browser HTTP sign-in prompt is disabled; normal ArenaPass registration/login and owner-only authorization stay enabled. For a private sandbox set ARENA_PUBLIC_TEST=0 and a private PILOT_PASSWORD of at least 16 characters.

**Do not switch ARENA_SANDBOX from 0 to 1 on a database that holds your production accounts and expect them to appear.** Environments are isolated intentionally. Existing 5.4 sandbox accounts are preserved when the same PostgreSQL URL and sandbox scope are used. For a brand-new database only, use ARENA_REQUIRE_EXISTING_DB=0 on the initial boot; once verified, set it to 1. Never turn off the guard simply to make a missing existing database start.

5. Save environment changes and deploy the latest commit from the configured branch. For the Docker runtime keep the provided Dockerfile. For native Node use build command `npm ci --omit=dev --ignore-scripts && node lib/verify-release.js` and start command `npm start`.
6. Confirm logs show release 6.1.0 and `Account storage: PostgreSQL · sandbox · existing accounts loaded`. Login with existing user credentials. You may have to sign in again but should not need to register. If the database is missing, stop and check the URL/scope rather than starting from scratch.

## Owner login recovery (existing database)
OWNER_PASSWORD initializes the owner password only when a new database is created. Changing the variable alone does not reset a stored password. To intentionally reset it, keep your normal OWNER_PASSWORD configured and temporarily set OWNER_RESET_ID to a new unique string of at least 12 characters and OWNER_RESET_PASSWORD to a new private password of at least 16 characters. Deploy, log in, then remove both reset variables and redeploy. Never share these values. Changing the initial password does not delete users.

## Existing data / migrations
If your existing version is already connected to PostgreSQL, **no import is needed**. For migrating an old compatible SQLite owner backup only, use the included import-postgres.cjs against an empty database of the matching scope. The script rejects overwriting an existing database and rejects scope mismatches. See HOSTING.md. Previously erased ephemeral data cannot be recovered without a surviving backup.

Routes: /app (users), /creator (creators), /staff (staff), /admin (owner), /healthz (health).

## Forgot password
Set RESEND_API_KEY and STREAK_FROM to your private Resend sending key and verified sender. Use a fresh key if previously shared. On Sign in select Forgot password, enter a player or creator account email and request a code. Use the newest 8-digit code within 10 minutes. Enter a new password of 12–128 characters twice. Sign in again after reset. Owner and staff credentials stay outside public recovery.
Each code allows five attempts. Wait one minute before resending. Up to five requests are allowed per email per hour. Codes are held in memory on a single server and expire if it restarts. No database migration required. A generic request response does not confirm delivery. Check the Resend logs and spam folder for delivery issues.
