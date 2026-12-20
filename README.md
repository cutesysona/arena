# ArenaPass 4.4 — tournament chat and review desk

Node.js 24+ with built-in SQLite, HTML/CSS/JavaScript. Run npm ci --ignore-scripts for tests and Paytm staging. Separate workspace URLs, role guards, modular discovery and finance modules. The same data persists in arena.sqlite.

## New in 4.4

Read ArenaPass_Go_Live.md for GitHub, Render, DNS, email codes, Paytm staging and ads. Use test data and keep credentials private. For an upgrade, stop the old server and back up version 4.3 before copying its database into this local folder.

- Staff → My tasks → Open → Tournament chat. The same thread is in Match review, My rooms and Past tournaments. The owner, host and assigned receipt or result reviewers can send text, one image or a voice note up to 45 seconds. Use HTTPS or localhost, allow microphone access, stop recording and press Send. Attachments and messages expire after seven days. Chat is private to the review team. Request details marks the evidence for correction. Resubmit the result through the match form.
- Close via My rooms → select a match → Completed → Update match. Open and Live rooms block simultaneous creation. A completed room remains available for verification after the next room opens.
- For free matches, unfilled rooms have no prize. Free Fire Battle Royale requires 48 real registrations or 12 full squads. Other formats require the configured capacity. A host submits one winning screenshot within 24 hours. An assigned reviewer or owner verifies it. Existing 4.3 decisions remain unchanged.
- Staff credits are a single shared pool on paid simulation settlement. Subtract VIP and first-loss credits from the 20% website portion and floor at zero. Allocate 5% of that remainder in paise by completed receipt and result checks. ₹500 without credits yields ₹5 shared across all staff. General support, free matches, ad revenue and manual assignments add nothing. Earnings are displayed in My tasks and Work board. No staff bank transfer is made.

## Earlier features

- Stop the older server before copying a backup of arena.sqlite to the new folder. Never overwrite the original file. Already booked rooms from 4.2 retain individual registration. Empty and new team rooms use captain booking.
- For 48-player squads choose one of 12 slots and enter all four names and UIDs. The captain pays four simulated fees and receives room credentials, results and team prizes. The VIP refund covers one player. The captain shares credentials privately with teammates. Managers, reviewers and registered captains see lineups. UIDs are self-reported.
- Open Past tournaments after completion and use Report gameplay. The captain selects an opposing slot, describes the incident and can attach an image. Use Contact for follow-up. Active complaints pause unsettled awards. Later reports do not automatically reverse earlier awards.
- In /app choose Creator Studio. Enter a channel and public promo. Studio video URLs are converted to watch links. Check that the owner can view the video. In /admin open Verification, check evidence manually, then approve or reject. Open /creator with that same approved account. Demo creators in the list are separate accounts.
- In /admin open Staff and create reviewers. Work board shows their online status, task history, and completion percentage. Add one task per line and choose automatic distribution or a specific person. Each new assignment appears in the staff notification bell and My tasks. Auto-assignment chooses the smallest open queue, including offline staff whose accounts are enabled. Adding staff rebalances unstarted work. Declined items go to another reviewer or wait for reassignment.
- Staff use /staff and Start. Manual tasks require a completion note and owner approval. Linked tasks finish through checking the receipt, settling a paid match, or resolving a ticket. Reopening a ticket returns it to the queue. Progress is completed tasks divided by current assignments including completed work, excluding cancelled items. It measures task count, not hours or quality.
- See HOSTING.md for a private HTTPS pilot on your own server.

## 1. Start in Windows / VS Code

1. Install Node.js 24 or newer from https://nodejs.org/.
2. Extract the ZIP into a new folder. Open the **ArenaPass44** folder (the one containing package.json and server.js) in VS Code.
3. Double-click **Start-Windows.cmd** in File Explorer to start the server and open the site automatically. Or in VS Code, choose Terminal > New Terminal and run `npm run dev`. Local simulation also works without installing the optional gateway.
4. First start: copy the randomly generated owner password from the terminal. Keep it private.
5. Open the user dashboard URL printed in the terminal (normally http://127.0.0.1:3000/app). Create an account with test information.
6. Open the owner dashboard URL printed in the terminal (normally http://127.0.0.1:3000/admin). ID: owner. Use the generated password.
7. Open the creator dashboard URL printed in the terminal (normally http://127.0.0.1:3000/creator). For the bundled example use sona@example.test / CreatorDemo24!.
8. If the owner password is lost, stop the server and run `node server.js --reset-owner` in the project folder. Restart with the new password.

### Startup troubleshooting

- Port 3000 already in use: by default the server now tries 3001, 3002, up to 3010, then an OS-assigned free port. Always use the actual URLs printed at startup. No need to stop other apps.
- npm ENOENT / missing package.json: open the extracted ArenaPass44 folder in VS Code, not C:\Windows\System32. Run `dir package.json` in the terminal to confirm the correct folder before `npm run dev`. The Windows launcher automatically switches to the correct folder.
- If you configured PORT explicitly, an occupied port produces a friendly error. Remove PORT from .env and any inherited terminal environment (PowerShell: `Remove-Item Env:PORT -ErrorAction SilentlyContinue`) for automatic selection, or set PORT=0 to request an available port.
- A second launch from the same folder is blocked to protect the local database. Keep the first terminal open, use its URLs, and stop it with Ctrl+C before restarting or resetting the owner password.
- The Windows launcher uses the default browser. If it does not open, copy the URL printed in the terminal.
## 2. YouTube discovery

New tabs: Trending, Search, Live, Videos, Shorts, Channel, History. Without a key, a labelled sample catalog is available. To connect real public search:

- Open https://console.cloud.google.com/ and create/select a project.
- Enable YouTube Data API v3 in APIs & Services > Library.
- Create an API key in Credentials and restrict it to YouTube Data API v3. Keep it server-side.
- Copy .env.example to .env, fill YOUTUBE_API_KEY, save, then restart Node. The API uses public metadata only. Search results use a 15-minute memory cache, bounded cache and request budget. The quota budget is per process, and YouTube enforces the actual project quota. Trending uses mostPopular. The Shorts tab searches for short-duration candidates because the API does not provide a precise Shorts filter. Video playback is through youtube-nocookie.com embeds with YouTube's controls and branding intact; videos with embedding restrictions may not play. History records opened videos here, not verified viewing duration, stays with the current account, and can be cleared. Records older than 30 days are excluded. No owner Premium proxy or Google account password.

## 3. Live, Google and chat

- Use separate Chrome profiles to test different roles. This build starts a fresh database and includes sample rooms. Keep any older installation and its database separately. Do not copy older databases into this version. Old records have different slot, payout and proof fields.
- Owner → Channel & links. Enter your public YouTube channel ID (UC followed by 22 characters), group invite and WhatsApp channel URL. Owner → Broadcasts or Creator → Streaming. Start the broadcast in YouTube Studio first, enable embedding, copy the public watch or /live/ link, choose Portrait for a 9:16 feed and publish. Any signed-in member can list a stream through Live streams → Go live. This shares an existing broadcast. It does not ingest a camera or OBS feed.
- Test from the printed HTTP URL. If a feed looks small, select Portrait and try Theater or YouTube fullscreen. Black bars baked into the source require fixing the stream canvas in the broadcasting software. If embedding is restricted, use Open on YouTube. The sample tiles use recordings. The platform cannot guarantee every source plays.
- Live alerts, replies and room notifications use polling about every 5.5 seconds while open. The host can pin a comment or switch to followers-only chat. Chat and memberships are local to this project. Four one-time test tiers last 30 days. Superchat and membership credit the full demo face value to the channel. No automatic renewal.
- To enable Google email verification create a Google OAuth web client. Register http://127.0.0.1:3000/google-callback, matching your chosen port. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env, restart and use the 127.0.0.1 URL. Select Verify with Google during signup, then set your separate ArenaPass password twice. Standard email signup remains available without verification. The mobile number gets a format check only. Use fake details for testing.

## 4. Match walkthrough

1. Owner or approved creator → New tournament. Pick a mode and player count. For a quick test pick a two-player room starting four minutes from now. Enter room ID and password together in the private field. Creators may have one Open or Live event. Completed events never block a new room. Owner can publish without approval.
2. On /app use two new accounts in separate browser profiles. Choose a slot, enter a unique game UID and player name, confirm mobile play, then select a demo payment option. Wallet debits test balances only. Paytm / UPI simulation is a local synthetic receipt, with no gateway call. The slot is checked again at confirmation. No slot is held during checkout.
3. A first paid booking with the right code qualifies for selection. Official seed code ARENAVIP. Creator code in VIP passes. Full paid room required, at most 3 per match and 20 per host each calendar month. A refund is demo wallet credit. The owner can instead award 50% in coins to first-match bottom-half players after proof. This placement rule approximates early elimination. Gifts can exceed the owner's share in tiny rooms. Review economics before using real budgets.
4. Only registrants see room access from five minutes before start. Managers can edit credentials. Only mobile play is allowed by declaration and manual host review. Hosts can disqualify unfair play. No automatic emulator detection.
5. Set Completed. Find the event under Past tournaments. Paid entrants must submit an image, rank and kills within 30 minutes. The host has 24 hours to submit a report. For a full free room the host picks the winning slot and uploads the screenshot. A reviewer confirms it for one 50-coin award (₹5 equivalent). Requests for more information do not extend deadlines.
6. Owner → Staff → add a reviewer. At /staff use that account to verify demo receipts and review evidence. Staff cannot approve withdrawals or see the owner ledger. Check screenshots manually. After 30 minutes, settle if a report is available. Without a report, settle after 24 hours and host income is forfeited. Disqualify conflicting or invalid claims before settling. Test settlement posts demo wallet entries once.
7. The example split for 48 × ₹20 gives ₹960 gross, ₹611.04 performance, ₹60.96 winner, ₹96 host, ₹192 website before gifts. Performance is proportional to kills among eligible reports. With zero kills it goes to eligible winners. Winner bonus splits equally between rank-one claimants up to the team size. Unclaimed amounts and fractional paise stay unassigned. No per-kill amount is guaranteed. Owner-hosted rooms do not issue a separate creator credit.

## 5. Wallet, milestones and support

- Ten coins represent ₹1. Redeem blocks of 100. The first referral earns 50 coins immediately. Other referrals need 20 check-in days. Limit 10 credits in 30 days. These are simulations without identity or anti-fraud verification.
- Withdrawals reserve the full amount until rejected or paid. Owner → Payout queue → Details → Approve, then Details → Mark paid and enter a unique test reference. Two ₹100 approvals produce ₹180 approved net. Only marking both paid moves that ₹180 to paid net. Withdrawal fee 10%. Members minimum ₹100. Creator minimum ₹100, then ₹1,000, then ₹10,000 with one monthly emergency request from ₹5,000. The ₹50,000 paid-net bank-label threshold is a demo business rule. Never enter actual financial credentials.
- Creator approval requires owner review of promo video plus channel link and either 5,000 YouTube subscribers or 500 new ArenaPass followers over 30 days with 100 signed-in stream opens (unique per listing). These are platform visits, not verified YouTube views. Subscriber counts are reviewed manually. Loyalty requires 30 check-ins and resets after three missed days. The badge is independent of creator approval.
- Creator check-ins grant one-time ₹10 at 15 active days and ₹50 at 30 with 2,000 followers. Owner → Finance manually records website ad simulations per creator. Base share 50%, 65% at 10,000 recent followers, or 70% with loyalty and 1,000+ followers. Highest rate applies. Owner can grant a ₹1,000–₹5,000 milestone once per month at 10,000 recent followers.
- Creator Promotions features an on-site sponsored card for five days with a 5,000 unique opens target for a simulated ₹500. A target is not guaranteed views. Add owned MP4 files to public/media with simple filenames like match-day.mp4. An optional sponsor.mp4 plays after ten minutes of active playback in Arena videos. Reward applies once daily after 180 minutes of local playback or 10 quick guide completions in Rewards. No YouTube watch incentives, ad overlays or ad rewards. No Google ad serving, live mid-roll control or automatic revenue import.
- Contact or Tickets → New message. Staff and owner can request evidence, reply, close and reopen. Record a voice note with microphone permission or send a screenshot. Replies reopen a thread. Message bodies and attachments expire after seven days in the active database. Subject, audit metadata and separate match evidence remain. Owner chat restrictions last 1, 3, 7 or 90 days. Choose 0 to lift.

## 6. Development and testing

Run npm test from this directory. Tests use isolated temporary databases and a simulated clock. YouTube API tests use a mock. Google OAuth, live playback, microphones and Windows launcher need testing on your own device with configured services.

Project map
- server.js handles HTTP, sessions, database persistence and role-scoped snapshots.
- lib/arena.js implements match operations, chat controls, campaigns and ticket threads.
- lib/finance.js implements cash in paise, coin credits and withdrawal decisions.
- lib/roles.js, lib/google.js and lib/youtube.js handle permissions and external APIs.
- public contains the browser UI, fonts, scripts and sample media. games.json contains editable presets.

Local mode listens on loopback. HOSTING.md describes the optional private server pilot. Use a fresh folder with test accounts. It stores application state and attachments in one local SQLite record and uses in-memory sessions. It is unsuitable for public deployment. Before a real service, replace demo accounts, add production authentication and moderation, scalable data storage, file validation, fraud review, secure payment reconciliation, applicable age checks and legal review. No money is collected or paid out. Never expose .env, SQLite files or passwords.

Game guide presets are suggested room sizes, not universal limits. Free Fire uses the requested custom 48 players, 24 pairs or 12 squads. The guide also includes mobile duels, BGMI, PUBG Mobile and COD Mobile. Confirm formats in the current client.

References
- https://ff.garena.com/en/article/541/
- https://www.battlegroundsmobileindia.com/en/news/11490
- https://www.pubgmobile.com/en/event/teamDeathmatchMode/
- https://www.callofduty.com/mobile
- https://developers.google.com/youtube/terms/developer-policies-guide
- https://developers.google.com/identity/protocols/oauth2/web-server

## 7. Streak warnings in 4.1

Open Rewards → Daily streak reminders → Preview to see the design at any hour. Members and creators with a check-in yesterday get an in-app banner and bell alert between 6 pm and midnight India time if they haven't checked in today. The timer uses your device clock. Claiming the 10 daily coins clears the alert. Missing midnight resets the daily streak. The separate loyalty badge still allows two missed days.

For an upgrade from versions 4.0–4.2, stop the old server with Ctrl+C, back up its arena.sqlite and copy that database into ArenaPass44 before the first launch. Keep the original as a backup. Existing passwords still apply. Copy any custom .env settings privately. Ignore earlier-version migration advice for this specific 4.0 → 4.1 upgrade.

Optional email setup

1. Set up Google verification as described above. Create a Resend account with an approved sender and set RESEND_API_KEY and STREAK_FROM in .env. Set ARENA_URL to the site's origin without a trailing slash. A loopback address opens on the server computer only. Never expose this demo on the internet.
2. Restart the server. In Rewards verify the same email through Google, then turn email reminders on. Each user must opt in. Turn off in Rewards at any time. No email is sent by default.
3. Keep the server running. It checks every minute while running and sends at most one reminder per eligible IST day. Delivery failures retry after 15 minutes within the warning window. Opening the email link does not claim coins automatically.
