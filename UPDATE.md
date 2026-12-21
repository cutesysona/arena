# ArenaPass 5.1.0 — Nightfall update

## 1. Backup BEFORE you update or change environment variables

- Keep the existing service and exact data directory. arena.sqlite contains accounts, passwords (hashed), creator settings, orders and balance history.
- Use the old owner Overview > Back up accounts if you can sign in. If you cannot, obtain a consistent SQLite backup from the hosting filesystem or persistent-volume backup facility **before** the service restarts. Do not copy a database during a write without a database-consistent backup mechanism.
- The live path is ARENA_DATA_DIR/arena.sqlite (default /data/arena.sqlite). A previous non-live service may instead have used an application-folder file. Check the actual existing path, not just the settings.
- Keep private, encrypted copies outside GitHub. If the disk is not persistent, redeploying can permanently lose records. Freeze new writes and reconcile orders before moving a database. Ask the host for help recovering it if an earlier deployment already erased temporary storage.
- Offline restore to an EMPTY destination only (service stopped): **node restore.cjs /private/backup.sqlite /var/data/arena.sqlite**. The tool refuses to overwrite an existing database. Do not use test or sample data as production accounts.
- Enable ARENA_REQUIRE_EXISTING_DB=1 on an existing service after putting the verified database on durable storage. Do not turn it off just to bypass a missing-file error. The guard detects missing/empty data, but it cannot identify the wrong valid database.

## 2. Upload a complete release, not flattened files

Use Node.js 24 or newer, Git and VS Code on Windows. Extract the entire archive. In the extracted project, run these four commands separately:

    npm ci --ignore-scripts
    node lib/verify-release.js
    npm test
    npm start

Test on the printed local URL. The local DB is not your live DB. Stop with Ctrl+C.

Your GitHub repository: https://github.com/cutesysona/arena

Clone it into a NEW local directory:

    git clone https://github.com/cutesysona/arena.git

Open a terminal in the extracted 5.0 folder, then run:

    powershell -ExecutionPolicy Bypass -File .\Prepare-GitHub.ps1

Enter the full path of the cloned arena folder when asked. The script copies complete files, creates a review branch and stages the update after tests. It stops for tracked secrets or database files. It never pushes or deploys automatically. Review the diff; if you have server customizations not included here, merge them carefully and regenerate the manifest only after testing.

In the cloned repo, run:

    git status
    git commit -m "ArenaPass 5.1 Booking"
    git push -u origin arenapass-v5-1

On GitHub, review the pull request into your attached deployment branch and merge when your data is backed up. Confirm hosting's selected branch and Root Directory. For an in-use repo, leave these settings consistent with the actual layout. If the Dockerfile is at the repository root, build context must include that root.

You must see these paths on the SAME commit:

- Dockerfile, server.js, restore.cjs, games.json
- package.json, package-lock.json, .dockerignore
- lib/paytm.js, lib/verify-release.js, lib/release.json
- public/index.html, public/style.css, public/plus.js, public/media/

The manifest checks the expected file bytes, including the server and UI bundles. A mixed or flattened upload fails the build instead of silently serving inconsistent code. Do not edit files in GitHub individually after this verification.

## 3. Existing Render settings

You do not need to create another project or delete the service. Keep existing persistent database/disk settings. For Docker, keep the root Dockerfile with the correct build context. For Node runtime, Build Command:

    npm ci --ignore-scripts && node lib/verify-release.js

Start Command: npm start. Health check path: /healthz.

| Variable | Value |
|---|---|
| ARENA_LIVE | 1 |
| ARENA_URL | Exact HTTPS website origin without a trailing slash, e.g. https://cutesysona.shop if connected |
| ARENA_DATA_DIR | Current durable mount containing arena.sqlite |
| ARENA_REQUIRE_EXISTING_DB | 1 for existing accounts |
| OWNER_PASSWORD | Private 16+ character password |
| ARENA_SANDBOX | 0 for production |
| PAYTM_MODE | off until gateway verification and merchant approval |

Keep the existing Google, YouTube and Resend settings. A fresh empty site requires the existing-DB guard to be off only for first intentional initialization. The public website must not have a staging access password; remove PILOT_PASSWORD only if you are intentionally opening the production site after testing. Use one running instance. Never switch a sandbox DB into production.

After data and settings are safe, deploy the reviewed commit. Check logs for "ArenaPass 5.1.0 • complete release verified." Open /healthz and /admin. The new default theme resets the previous light preference once. Check v5.1.0 in footer/sign-in screen. Compare member and creator counts and orders with your backup.

## 4. Owner login recovery (no user deletion)

The initial OWNER_PASSWORD only seeds a brand-new DB. Changing it in Environment does not reset an existing stored owner password. The screenshot's Pay.issue is not a function indicates an incompatible Paytm module/server version, not proof that the typed password is wrong. First verify the complete upload.

If still unable to sign in:

1. Back up the existing DB.
2. In hosting Environment, set OWNER_PASSWORD and OWNER_RESET_PASSWORD to a newly generated private password (16–128 characters; don't share).
3. Set OWNER_RESET_ID to a new unique random value of at least 12 characters. Do not reuse a previous reset ID.
4. Save and deploy. Confirm the log "Owner password recovery completed".
5. Open /admin in an incognito window, Owner ID: owner, enter the new password.
6. Remove OWNER_RESET_PASSWORD and OWNER_RESET_ID after confirming login. Keep OWNER_PASSWORD. Save/deploy with the same data directory.

Only the existing owner credential changes. Other accounts, orders, creator roles, and tournament data remain. The same reset ID will never be applied twice in that database. If hosting shell is available instead, stop the running app and run node server.js --reset-owner privately against the correct existing DB. Save the generated password securely.

## 5. Paytm payments

Rotate any exposed merchant key and owner password. Do NOT enter them in GitHub, frontend code, chat or screenshots.

Production (only after Paytm approves your merchant/business use):

- PAYTM_MODE=production
- PAYTM_WEBSITE=DEFAULT, or the exact production website name supplied by Paytm
- PAYTM_MID=your production Merchant ID
- PAYTM_MERCHANT_KEY=your new production Merchant Key
- ARENA_SANDBOX=0
- ARENA_URL=your actual connected HTTPS origin
- Set callback/return URL as your ARENA_URL followed by /paytm-return if required by Paytm.
- Check Owner Overview for the gateway diagnostic. Configured is not proof of an enabled merchant account.

Use a separate member/creator account. In Payments, choose Add funds or the membership/Superchat option on a verified channel. With checkout enabled the support form defaults to Paytm, with an alternative support balance for existing confirmed funds. The owner cannot pay their own channel. Paytm hosts the payment UI, and the server confirms a signed status response and matches MID, order ID, amount and transaction ID before crediting. No manual UPI reference is required. Use payment history to verify pending orders before trying again. If the recipient changes or a paid order requires attention, the owner should reconcile it and arrange any required refund with Paytm. Never invent paid credits. Real payments have not been tested against your merchant account.

Membership and Superchat: ₹100 verified support = ₹70 creator earnings + ₹30 platform share, before separate processor/tax adjustments. This is an internal earnings record, not automatic bank transfer. Withdrawals and automatic payouts remain paused. Support funds are not withdrawable earnings.

Test safely with a separate private service and separate DB, using ARENA_LIVE=1, ARENA_SANDBOX=1, PAYTM_MODE=staging, PAYTM_WEBSITE=WEBSTAGING, staging MID/key, distinct HTTPS ARENA_URL, a private PILOT_PASSWORD (16+ chars), and a separate OWNER_PASSWORD. Start the new test DB with guard 0, then guard 1. Never use live customers or real money in this service.

Paytm docs: https://www.paytmpayments.com/docs/show-payment-page/  
Paytm status: https://www.paytmpayments.com/docs/transaction-status-api/

## 6. Tournament publication and permission

The new booking card is directly beneath the entry price. A player sees Book free slot or Book slot with the total team fee (test), then selects a slot, enters game ID/UID, reviews the order and continues to checkout. Hosts must test using a different player account. Closed or announcement-only events show the reason, a disabled booking button and a read-only slot availability preview. Preview does not reserve, collect any money or grant room access. An announcement does not become a paid event by changing a theme or Paytm key.

To exercise paid bookings, create a NEW future-dated paid event on a separate private sandbox service with staging keys and a distinct database, then sign in as a different player. The full test slot flow is available on that test service. Real-money booking remains disabled for the existing pooled prize model. The booking controls and test checkout do not indicate approval of real-money tournaments.

- Owner: create and publish free or proposed paid event listings immediately.
- Verified creator: create and publish their own rooms, subject to monetization status.
- Regular member: cannot publish tournaments just by adding videos or going live.
- Paid: public listing, visible date/price/rules, booking status clearly not open. No private draft requirement. Legacy drafts remain accessible for Review & publish.
- Owner can manage the match status, revoke creator verification or pause monetization in member controls.
- Paid test event: use isolated staging, where the full test paid booking flow is enabled.
- The current pooled entry-fee prize model must not take real paid registrations without legal classification and processor approval. Public publication does not mean real-money booking. If you receive approval for a recognized e-sports model, a separate approved registration fee and prize policy integration must be implemented before enabling those payments.
- Free matches can take free registrations. Result upload, staff assignment, review and existing record history are retained.
- Previous paid entries, real payment history, followers, profiles and users are not erased by this update. No new money is added just because an account is created.

## 7. Email and platform features

Email verification uses the existing Resend integration and inline ArenaPass logo. Confirm domain SPF/DKIM and DMARC in DNS, verify sender domain in Resend, and check Gmail Show original. The signup form reminds users to check spam. Do not promise zero spam; authenticating your domain and healthy sender reputation improve delivery. The Gmail sender avatar is separate from an inline logo (BIMI is a separate configuration). Existing referral, custom profile photo, history, streak, mobile portrait videos, live chat roles and timeout controls continue to use existing records. Google Ads and YouTube discovery still depend on your approved external accounts, keys and valid links.

## Test results

Full automated suite passed locally, including mocked production Paytm direct membership and Superchat, wrong amount and replay rejection, verified 70% creator share, public paid event listing, persistent accounts and one-time owner recovery. Browser smoke test passed for default dark mode, login, public event publication, payment status, light toggle and 390px mobile layout. No live merchant call, actual payout or deployment was performed.
