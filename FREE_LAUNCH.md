Read CREATOR-START.md first for the current free creator release. It supersedes earlier tournament, reward and live stream instructions.

For this AdSense release follow ADSENSE-DEPLOY.md first. Earlier partial file lists do not include the ad changes.

# ArenaPass 6.1 • Free community

## Protect existing accounts first

1. In the current owner dashboard download Back up accounts. Keep it private. Confirm your database provider has a recent backup. Never upload a backup or .env to GitHub. If data is on a free instance's temporary filesystem, migrate it to persistent storage before redeploying.
2. Rotate all credentials previously visible in screenshots. Replace the stored owner password via Profile or the recovery procedure in README.md. Revoke unused Paytm credentials. Update Google OAuth, YouTube and Resend credentials on Render.
3. Use Node 24+. Extract the ZIP to a new folder. Open that folder in VS Code. Run npm ci --ignore-scripts, node lib/verify-release.js, npm test. The final simulation suite runs only in a disposable copy. Use npm start for a local preview with a separate database and test owner password.
4. Update the complete tree in the existing clean GitHub clone. Include hidden .dockerignore, lib/release.json, import-postgres.cjs and all public files. The included Prepare-GitHub.ps1 stages files in a clean cutesysona/arena clone on a new branch. Review the changes, commit, push and merge into Render's connected branch.
5. Keep the existing service, database URL and storage scope. Changing ARENA_SANDBOX changes which accounts are loaded. For an existing public sandbox keep ARENA_LIVE=1, ARENA_SANDBOX=1, ARENA_PUBLIC_TEST=1. For a production-scope database keep ARENA_SANDBOX=0, ARENA_PUBLIC_TEST=0 and remove PILOT_PASSWORD. Keep ARENA_STORAGE=postgres if already using PostgreSQL. For SQLite keep its existing persistent disk and path. Set ARENA_REQUIRE_EXISTING_DB=1 after confirming existing data. Set ARENA_TEST_FIXTURES=0 and ARENA_MANUAL_TEST=0. Use ARENA_URL=https://cutesysona.shop without a trailing slash. Register the same origin for Google sign-in and its /google-callback URL. Keep one server instance.
6. Deploy the new commit. Look for 6.1.0 and existing accounts loaded. Stop if the scope or player count is unexpected. Verify /healthz, /, /app, /privacy, /play-guide and /ads.txt in an incognito browser. Confirm old sign-in works. Confirm /admin still requires owner sign-in. Keep the prior backup and Git revision for rollback.

## Test before sharing

- Members earn no new coins. Approved creators keep daily and qualified referral points.
- Create a match, join with a game name and UID and share access before the countdown ends. No image is needed.
- Confirm 50 coins for the eligible creator after independent approval. See CREATOR-START.md for details.
- Payments, memberships, paid rooms, VIP, promotions, conversion and payouts stay blocked. Old records are retained. 1,000 coins is a points milestone. Payouts require separate development and review after 10,000 active players. No exchange rate or withdrawal is promised.
- Before any giveaway publish eligibility, dates, selection and prize distribution. The 10,000 INR is a planned total. Keep subscribing and following optional.

## Integrations

- YouTube Data API v3. Enable it and set a server-only YOUTUBE_API_KEY restricted to that API. The app loads the handle's public count and up to six recent uploads. Allow a few seconds for the initial cache and reload the homepage. Direct links to Shorts, full videos and Instagram remain available. Hindi Listen uses device speech synthesis. Install a Hindi voice if required.
- AI Help. Local help works without an API key. Optional detailed replies require OPENAI_API_KEY and ARENA_HELP_MODEL set to a Responses API model available to your account. Use server secrets only. Signed-in users opt in per question. Cloud usage can cost money. Account answers stay local. Use Message team for issues beyond the help guide.
- AdSense. Set ADSENSE_CLIENT=ca-pub-4452420538906749 and ADSENSE_ENABLED=1. Leave ADSENSE_SLOT unset for Auto ads. A real display slot is optional on /play-guide. In Google AdSense check Sites, verify the domain, request review, then enable Auto ads on approved pages. Review privacy and consent settings for your visitors. No ad refresh timer or paid clicks. Ads are limited to public editorial pages.
- Owner report. In Google Cloud enable AdSense Management API. Use a dedicated OAuth web client. Configure consent for the AdSense owner. For a one-time setup use Google's OAuth 2.0 Playground with your own client, redirect URI https://developers.google.com/oauthplayground and offline access. Authorize only https://www.googleapis.com/auth/adsense.readonly with the publisher account, exchange the code, then store ADSENSE_OAUTH_ID, ADSENSE_OAUTH_SECRET and ADSENSE_REFRESH_TOKEN as Render secrets. Remove the Playground redirect after setup. Testing-mode grants can expire. Set ADSENSE_REPORT_START to your first monetized date in YYYY-MM-DD format for a cumulative report, otherwise it starts January 1 UTC. Owner Overview and Finance show estimated INR for cutesysona.shop. Check actual payments in Google AdSense. Reports cache for 15 minutes. If unavailable, verify authorization, account, date and domain.
- Run a load test before increasing traffic. This release still uses one application writer, in-memory sessions, full-state storage and polling. It has not been capacity tested for 10,000 simultaneous users.
