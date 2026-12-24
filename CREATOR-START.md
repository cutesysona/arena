# ArenaPass • Free creator edition

Use this guide first. This release keeps the existing account database, site branding, AdSense integration and paid-feature blocks. All new match registrations are individual, including duo and squad. Teams form in the game. Older matches keep their original slot rules. Existing coin history is retained.

## Update the existing service

1. Download a private account backup from the owner dashboard. Check your provider backup and persistent database before deploying.
2. Extract the ZIP into a clean folder. In the existing GitHub repository, put the contents at the project root alongside package.json. Include the complete lib and public folders. Commit .gitattributes too. Never upload a database, credentials or .env.
3. Keep the same Render service, storage, DATABASE_URL, domain, email and AdSense variables. Use Node 24. Build with `npm ci --omit=dev --ignore-scripts && node lib/verify-release.js`. Start with `npm start`. Do not run any reset or database import for this update.
4. Enable YouTube Data API v3 in the Google Cloud project. Add YOUTUBE_API_KEY as a server environment secret in Render. Restrict the key to that API. Without a working key the site will refuse live listings. No change to GoDaddy or Resend is required for this feature.
5. Deploy the commit. Check /healthz, existing sign-in and a test tournament. For local tests use a disposable database, install dependencies and run `npm test`. YouTube tests use mocked provider responses.

## Trial match

- Approved creator opens Creator Studio → New tournament. Choose a delay of 5 minutes to 5 hours, game, format and player limit. The match title is automatic. Use Copy invite link.
- Signed-in players enter their in-game name and UID and choose Join free. A slot is assigned automatically. My tournaments reopens the countdown.
- Before the start, the host enters both credentials and chooses Share ID & password. Eligible registered players see them immediately. The countdown runs to the scheduled start. Missing details cancel the event. Otherwise the status switches to Live. Match status does not create a video broadcast.
- After play, set status to Completed and submit the winning player and attendance within 24 hours. No file or receipt is needed. Owner or authorized staff reviews the result in Match review. One approved result credits the eligible creator host 50 coins. Owner-hosted matches give no host coins. Existing creator activity and qualified referral awards continue. Players earn no new coins. Cash withdrawals, paid entry and automatic revenue distribution stay off.
- Owner → Overview displays estimated daily browsers, page loads on / and /app, online members and active members in 30 days. Estimates include reloads as views and can include bots. A day-only cookie helps count returning browsers once per IST day. Totals save approximately every 15 seconds. Up to 30 days with visits are retained. These are not ad impressions or verified unique people.

## Live streaming and ads

Use Creator Studio → Streaming. Start a public, embeddable YouTube Live on the approved channel, then paste the watch or live URL. Owners can list a public broadcast. An approved creator's channel link must match the stream channel. Check creator ownership manually when approving applications. Old live listings need to be submitted again. The site checks active listings about every 45 seconds and hides stale ones if checks fail. Quota or embedding restrictions can affect availability.

Creator Studio → Earn shows current site viewers, registrations, verified hosted matches and points. Website AdSense reports belong to the publisher. They are not assigned to individual streamers. There is no cash payout service in this release.

On eligible channels open YouTube Studio → Create → Go live → Stream or Manage → Edit → Monetization → On → Scheduled → 6 minutes. Ad delivery depends on YouTube. The site does not inject ads into the player. See https://support.google.com/youtube/answer/7385599 and https://developers.google.com/youtube/terms/developer-policies. See ADSENSE-DEPLOY.md for separate website ad configuration.
