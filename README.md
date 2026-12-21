> **Current deployment and recovery instructions: [UPDATE.md](UPDATE.md).** Use the 5.4 release manifest, the review-branch script, and the PostgreSQL migration instructions. For Render PostgreSQL, set ARENA_STORAGE=postgres and DATABASE_URL. The optional SQLite mode needs persistent disk storage. New paid event listings are public; production tournament-entry fee collection is not enabled.

# ArenaPass 5.4.0 · Nightfall

Read UPDATE.md before deploying. Paytm is optional and off by default.

## Run on Windows

Extract the ZIP first. In VS Code choose File → Open Folder and select ArenaPass54. Open Terminal → New Terminal. Node.js 24 or later is required.

```powershell
node --version
Get-Item package.json
npm ci
npm test
npm start
```

Keep this terminal open. If port 3000 is busy, use the address the program prints. Use Ctrl+C to stop. A second server in the same folder will be blocked. For local use you can also double-click Start-Windows.cmd. No private API keys are included.

| Route | Access |
| --- | --- |
| /app | Sign up or sign in. Open Profile to edit your name, bio, avatar or contact number. |
| /admin | Sign in as owner with the first-run password printed privately in the local terminal or your existing password. |
| /creator | Apply from Creator studio with the required channel evidence. The owner reviews this under Verification. Only approved creators and the owner can host matches. |
| /staff | The owner creates accounts under Staff. Open this route in another browser profile. |

Test separate roles in separate browser profiles so the sign-in cookie does not switch users. A fresh database starts with just the owner. An existing database keeps its accounts and records.

## What to test

1. Open Rewards → Invite friends. Copy the link or use WhatsApp. A friend opening the link in a signed-out browser sees the optional referral field filled automatically. They can also enter your code manually. Older full account ID links still work. Use a hosted URL when inviting people outside your computer. The first signup awards 50 coins immediately, subsequent referrals require 20 active check-in days. Maximum 10 rewards in a rolling 30 days.
2. Click the flame beside your name. Check in from Rewards once per IST calendar day. After seven consecutive days, missing today's check-in triggers an in-app reminder from 6 pm IST until midnight. Email requires consent, verified email, Resend and an awake server. Enable it at signup or in Rewards. The separate loyalty badge keeps its original grace period.
3. Live streams → Go live accepts a public embeddable YouTube link. Select Portrait for vertical broadcasts. Stop live removes the listing and chat on ArenaPass. Stop the actual source broadcast separately in YouTube Studio. Any normal signed-in player can list a live stream.
4. As host, select ••• alongside a viewer's message. Assign or remove a moderator. Hosts appear in gold, moderators in blue, active members in green and other names in black. A moderator can hide, restore or time out a viewer for 1 minute, 5 minutes, 1 hour or 24 hours. Use Manage to revisit hidden viewers. Changes apply to this ArenaPass channel. The host and owner control pins and followers-only mode.
5. Use Home → Share video for community posts. Follow a channel to prioritise its videos. The owner publishes official links under /admin → Arena videos. Channel & links manages the channel ID and WhatsApp links. History lists up to 100 videos opened here within 30 days. A Seen label indicates an open, not playback completion.
6. Open YouTube → Shorts. Swipe the strip below the player, use the arrow buttons, mouse wheel outside the iframe or keyboard arrows. YouTube controls gestures inside its iframe. Short-duration searches can include horizontal videos. Shared clips can be marked Shorts explicitly. Microphone search depends on browser support and permission.
7. Promotions accepts one video per request. The owner approves or rejects placement under Promotions. No charge or receipt confirmation is made. A sponsored card appears on Home and playback starts on Watch. The ₹500 plan targets 5,000 distinct signed-in ArenaPass opens over four days. The tracker shows unique reach and opens. Campaigns behind schedule have priority. Placement ends at the target or deadline. Traffic determines delivery. The 90% checkpoint is 4,500 opens. Anonymous viewers and the campaign owner do not count. These are internal counters and do not guarantee YouTube views.
8. During free booking read the guide, pick one team slot and enter every teammate's name and UID. The host saves the room ID and password separately, then publishes them to registered captains. Legacy events retain their five-minute unlock until updated. For existing paid registrations, open Past tournaments → Upload screenshot within 30 minutes of completion. Submit the rank, kills and image once. Missing proof triggers a bell reminder at closing and an update after 15 minutes. Free events retain host-only winner proof and full-room rules.
9. Run npm test to exercise paid evidence and settlement logic in isolated temporary databases. Tests include mocked services and no real transfers.

## Balance review

4.4 issued 20,000 paise as a starting test credit when an eligible account had no cash entries. This could occur at registration or login. Version 4.5 excludes that specific legacy reason from available funds and credit totals. Old requests and their holds remain visible. A hold means review is pending. Only Paid entries contribute to paid net. Before considering any payment, review old ledger entries, including simulated tips, memberships and test credits. Historical records have not been repriced or cancelled.

The support calculation for future memberships and Superchat is 70% to the host and 30% retained. Tournament and ad shares are separate. See UPDATE.md for production support checkout, tournament restrictions and test isolation.

## Update your existing hosted service

1. Compare the included code against your deployed branch and keep any later custom changes. Create a private backup of the current code and a consistent copy or snapshot of the SQLite data directory. Verify the backup can be restored before deploying. If the service uses temporary storage, preserve the database before restarting.
2. Test this folder locally. In a separate branch of your existing repository, replace the application files at the same level as package.json. Include public/updates.js. Keep your existing .env, database, Git metadata and secrets outside the upload. Check the diff before merging. Automatic deployments can start when you push to a connected branch.
3. Keep the same single Node service and persistent disk path. Use npm ci --ignore-scripts && node lib/verify-release.js to build and npm start to run. Set ARENA_LIVE=1, ARENA_DATA_DIR to the directory already containing arena.sqlite, and ARENA_URL to the exact HTTPS origin without a trailing slash. For the address shown in your recording use https://arena-2q6f.onrender.com if still current. Set OWNER_PASSWORD privately to 16 or more characters. Existing accounts keep their existing passwords. Preserve PILOT_PASSWORD if your test site is access restricted. The included render.yaml is a template for a new service only.
4. Keep YOUTUBE_API_KEY for YouTube discovery. Without it, use direct links and a limited catalog. For email set RESEND_API_KEY and STREAK_FROM to a verified sender. Optional Google login uses GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET with the origin plus /google-callback. Restart after configuration. Check /healthz, sign in with an existing account, verify balances and test a new registration in a separate browser.
5. Optional AdSense settings are ADSENSE_CLIENT, ADSENSE_SLOT and ADSENSE_ENABLED=1 for the standalone /play-guide article only. No ads are inserted into YouTube playback. No ad account, domain, sender or payment account has been connected by this package.
6. Before public distribution review CREDITS.md and replace sample art and avatars with assets you own or have licensed. Review privacy requirements and set upload limits and retention for your audience. This single-process SQLite build stores images and messages with the app data. Monitor disk use and back it up. External delivery and live video depend on your provider accounts and embed permissions.
