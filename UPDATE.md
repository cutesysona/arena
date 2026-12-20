# ArenaPass 4.9 · Update safely

## Protect existing accounts first

1. Restrict access to any exposed source or recordings. Change the owner password in Profile on the running site. Changing OWNER_PASSWORD alone only affects fresh installs. Replace exposed Paytm, Google OAuth, YouTube and Resend credentials in their provider dashboards. Store replacements privately. Do not put keys in source, screenshots or GitHub.
2. Before saving environment changes, restarting, pushing to a linked branch or adding a disk, locate the current database. A Render service running without ARENA_LIVE=1 uses the application folder's arena.sqlite. Live mode uses ARENA_DATA_DIR/arena.sqlite or /data/arena.sqlite by default. Confirm the actual existing path. A source copy in GitHub can be out of date or contain sensitive data.
3. If storage is temporary, do not restart. If shell access exists, in the running project's root use this command after confirming the correct source path. Replace the first argument after the script with the existing database path. Privately transfer the resulting file off the server before restarting. If no shell or export is available, contact hosting support before changing anything. Installing this update cannot retrieve an already erased file.

```bash
node -e "const db=new (require('node:sqlite').DatabaseSync)(process.argv[1],{readOnly:true});db.exec(\"VACUUM INTO '/tmp/arena-safe.sqlite'\");db.close()" ./arena.sqlite
```

4. Check the backup on a private machine in a new empty directory. With Node 24 run the following from the extracted folder. Confirm the count. This recovery command refuses to overwrite existing files and excludes sandbox and fixture databases. Keep exports encrypted and outside Git. Freeze account changes and reconcile recent orders before final cutover.

```powershell
mkdir ../private-restore
node restore.cjs ../arena-safe.sqlite ../private-restore/arena.sqlite
```

5. For a single Node service use a persistent disk. Keep the same existing mount if already persistent. For migration place the verified database privately on the volume while the app is stopped, for example with node restore.cjs /private/arena-safe.sqlite /var/data/arena.sqlite if the destination is empty. Do not use a public route to transfer it. Do not merge old, test and current balances. Keep off-site backups too.
6. In GitHub Settings restrict the repo. Remove tracked databases from source and clean prior history using https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository . Check what was exposed and respond to affected users as appropriate. Removing a tracked file alone leaves previous commits accessible.

## VS Code and Render

Extract the folder. Compare your latest branch, copy the contents next to package.json, preserve unrelated edits, .git and local secrets. Run these in the clone on Node 24. Check the tracked files before publishing. If a database or secret appears stop and resolve that first.

```powershell
git switch -c arena49
npm ci
npm test
git ls-files | Select-String 'sqlite|^\.env$|\.pem$'
git add public lib server.js restore.cjs games.json package.json package-lock.json test*.cjs .gitignore .dockerignore Dockerfile UPDATE.md README.md START_HERE.txt
git diff --cached --stat
git commit -m "Add isolated Paytm testing, backup controls and creator permissions"
git push -u origin arena49
```

Review changes before merging. A connected branch may auto-deploy. Render build command is npm ci --ignore-scripts and start command is npm start. Use one instance. Keep existing email settings. Set the following in Render Environment after securing the backup. Use your actual origin and existing disk path. Add a unique OWNER_PASSWORD of at least 16 characters separately.

```ini
NODE_VERSION=24.x
ARENA_LIVE=1
ARENA_URL=https://arena-2q6f.onrender.com
ARENA_DATA_DIR=/var/data
ARENA_REQUIRE_EXISTING_DB=1
ARENA_SANDBOX=0
PAYTM_MODE=off
```

For a deliberately empty new service only, start with ARENA_REQUIRE_EXISTING_DB=0 and enable the guard after verifying the new database. The guard checks for an initialized database and owner. It cannot detect the wrong valid database. Verify /healthz then re-login at /admin and compare counts, a known creator, orders and balances. Use Back up accounts in Overview before every future update. Seven daily copies on the same volume are additional recovery points. If startup fails check the mount and logs before doing anything else. Do not disable the guard to bypass a missing database.

## Paytm test server

Create a separate private Render service with its own HTTPS URL and storage. Use the settings above with the test origin, new test owner password, first-run guard off, ARENA_SANDBOX=1, PAYTM_MODE=staging, PAYTM_WEBSITE=WEBSTAGING and a separate PILOT_PASSWORD of 16+ characters. Set PAYTM_MID and PAYTM_MERCHANT_KEY from Test API Details in Render only. Leave ARENA_TEST_FIXTURES unset. This uses a sandbox subdirectory. Open /admin with browser username preview and the pilot password, then log in as owner. Never use real customer records here.

Owner or approved creator → New tournament → Paid → enter fee → Publish test tournament. Sign up with a separate test player at /app. Choose the room, register the team and continue to Paytm. No real funds. If another player takes the slot during checkout, review the order. Test failed, pending, successful and repeated checks. Production keeps paid prize events as private drafts pending gaming classification and processor approval. No live paid tournament booking, automated payout or automatic refund is enabled.

## Production support only

Confirm the merchant is approved for this platform and support balance use. Use Production API Details. Set PAYTM_MODE=production, PAYTM_WEBSITE=DEFAULT unless assigned another website, PAYTM_MID and a fresh production PAYTM_MERCHANT_KEY. Do not enable sandbox. Keep the HTTPS return path /paytm-return reachable. See https://www.paytmpayments.com/docs/show-payment-page/ . Save and deploy after storage checks. Owner Overview only checks configuration. A successful transaction and matching merchant record are the real check.

Use a member or creator login → Payments → Add funds → Continue to Paytm. The server checks signed order status on return or manual verification. Check a pending order before retrying. Reconcile orders manually if a user leaves. These funds support ArenaPass memberships and Superchat only. Cash withdrawal is paused. To stop new transactions set PAYTM_MODE=off after reconciling outstanding orders.

Owner → Members → Demonetize pauses new support and paid hosting while preserving balances and verification. Restore monetization reverses the pause. Unverify removes creator access and streams. Check open rooms as owner and finish or cancel them. Reapproval requires another application.
