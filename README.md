# ArenaPass 6.0 — Public site and AdSense

Read RELEASE60.md before deploying for AdSense settings, checks and limitations.

A complete Node.js 24+ web application with player, creator, staff and owner dashboards.
Dark mode is the default; each visitor can choose light mode from the header.

## What changed
See VOICE_HELP.md for Hindi recordings, microphone permissions, search and the optional online assistant.

- No Paytm checkout, API credentials, callback verification, or manual UPI reference.
- Players request a whole rupee amount of simulated test credits and optionally a note.
- Owners review requests from Owner dashboard → Review requests or Finance.
- Approval credits the test wallet once; rejection credits nothing. The request, decision and ledger persist.
- Approved test credits can be used for test bookings, memberships and Superchats.
- Test credits are not real money and cannot be withdrawn. Real payments and payouts are disabled.
- Old gateway records are retained privately in the database, not converted to test credits.
- Free tournaments, creator permissions, notifications, room release, email verification and other existing features remain.
- Existing public announcement-only paid events stay closed; create a new paid test tournament for booking.

## Update your existing Render service (recommended)

**Before changing anything:** open your current /admin dashboard and download the private account backup. If you already use PostgreSQL, also make a database backup. Keep backups private. Do not delete the current database or service.

1. Extract the entire ZIP into a new folder and open it in VS Code. Install Node.js 24+ and Git.
2. In the VS Code terminal run:
   ```
   npm ci --ignore-scripts
   node lib/verify-release.js
   npm test
   ```
   The verification command must say ArenaPass 6.0.0 complete release verified.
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
6. Confirm logs show release 6.0.0 and `Account storage: PostgreSQL · sandbox · existing accounts loaded`. Login with existing user credentials. You may have to sign in again but should not need to register. If the database is missing, stop and check the URL/scope rather than starting from scratch.

## Test the complete flow
1. Player: visit /app, sign in, Payments → Request test funds, enter 200 and optionally a note, submit.
2. Owner: visit /admin, sign in with Owner ID `owner`, select Review requests or Finance, check the pending request, Approve (or Reject).
3. Player: click Refresh status or wait for the refresh. Approved request adds ₹200 in **test credits** and displays Approved. Rejected adds nothing.
4. Owner or eligible verified creator: create a new paid test tournament. Keep it Open. The player selects Book slot, selects an available slot, enters game details and confirms using test credits.
5. Confirm the test balance decreases by the entry fee and booking shows in My tournaments. Cancellation restores credits under existing cancellation rules.
6. Reload pages and restart the server; account, request and balance stay saved. The theme toggle saves the user's preference.

No step involves a real bank or UPI transfer. Do not use the approval button to acknowledge offline real-money deposits. For future real payments, use an approved gateway and suitable legal/compliance review, separate from this beta.

## Local testing on Windows (new disposable database)
Open an extracted copy separate from any real database.
```powershell
npm ci --ignore-scripts
$env:ARENA_MANUAL_TEST="1"
npm start
```
Read the addresses and first owner credentials printed in the terminal; open /app and /admin. SQLite is stored locally in the project folder and is suitable for local tests. Keep the database file and use the same folder for local restarts.

## Owner login recovery (existing database)
OWNER_PASSWORD initializes the owner password only when a new database is created. Changing the variable alone does not reset a stored password. To intentionally reset it, keep your normal OWNER_PASSWORD configured and temporarily set OWNER_RESET_ID to a new unique string of at least 12 characters and OWNER_RESET_PASSWORD to a new private password of at least 16 characters. Deploy, log in, then remove both reset variables and redeploy. Never share these values. Changing the initial password does not delete users.

## Existing data / migrations
If your existing version is already connected to PostgreSQL, **no import is needed**. For migrating an old compatible SQLite owner backup only, use the included import-postgres.cjs against an empty database of the matching scope. The script rejects overwriting an existing database and rejects scope mismatches. See HOSTING.md. Previously erased ephemeral data cannot be recovered without a surviving backup.

Routes: /app (users), /creator (creators), /staff (staff), /admin (owner), /healthz (health).

## Tournament prizes in 5.8
1. The host marks the tournament Completed. Open Past tournaments to view the match.
2. For a paid test match, each slot holder has 30 minutes to send the final in-game position, kills and screenshot. For teams the captain submits one team result. Enter 1 for first place. The slot number is separate.
3. The host or owner submits the match summary and screenshot within 24 hours. New manual test debits are checked on the server. For older entries check any outstanding receipts. Resolve open reports and conflicting #1 claims first.
4. The owner, assigned match reviewer or creator hosting this match selects Verify results & credit prizes. Review can finish early when all eligible slots submitted. Otherwise wait 30 minutes. The existing 24-hour host timeout still applies.
5. Check Payments for the booking account's test credit history and Past tournaments for its award. Paid prizes use booked players times entry fee. 63.65% is split by verified kills, with the remainder of the 70% player pool going to first place. With zero total kills the winner gets the player pool. Fractional paise are rounded down per share. Test credits cannot be withdrawn. Already settled matches are not replayed.
6. In a qualifying full free match the host selects the winning slot and uploads evidence. Verify winner awards 50 coins in Rewards. Reviewers cannot credit the same match twice.

## Forgot password
Set RESEND_API_KEY and STREAK_FROM to your private Resend sending key and verified sender. Use a fresh key if previously shared. On Sign in select Forgot password, enter a player or creator account email and request a code. Use the newest 8-digit code within 10 minutes. Enter a new password of 12–128 characters twice. Sign in again after reset. Owner and staff credentials stay outside public recovery.
Each code allows five attempts. Wait one minute before resending. Up to five requests are allowed per email per hour. Codes are held in memory on a single server and expire if it restarts. No database migration required. A generic request response does not confirm delivery. Check the Resend logs and spam folder for delivery issues.
