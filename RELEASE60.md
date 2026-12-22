# ArenaPass 6.0 • inspection and rollout

## Pre-change audit of 5.9
The public GET checks on cutesysona.shop returned 200 for / and /app with 5.9.0, no publisher snippet in the homepage and 404 for /ads.txt. The screenshot shows the site awaiting ownership verification. Live Render variables, AdSense approval, provider accounts and production database contents were not available for inspection.

|Area|Finding and cause|Action and test|
|---|---|---|
|Verification|public/index.html omitted the loader. server.js added only an optional meta tag. lib/ads.js gated ads.txt on a valid client and only loaded the display unit on /play-guide with a slot.|Use one public head tag and one publisher identity. Test HTML and ads.txt together, with and without a slot.|
|Security|server.js blocked remote scripts on the app and reused the shell on private screens.|Keep app CSP. Isolate ads on public content and test private routes.|
|Registrations|public/app.js filtered out all closed matches before testing joined. server.js already returns the signed-in user's registration.|Filter all registrations first. Test historical, active and cancelled records.|
|Results|lib/arena.js stores simulation awards per slot. Closed matches had no discoverable personal history in My tournaments.|Link awards and show results from stored verified entries. Test with sandbox fixtures.|
|Help|public/assist.js used generic topics with no registration or transaction context.|Answer supported status questions using only the active session snapshot. Test guest and player responses.|
|Storage|lib/postgres-store.js stores scoped state in arenapass_state. This release uses Node sessions and PostgreSQL or SQLite, with no Supabase Auth client or per-table RLS integration found.|No schema change. Preserve database and scope. Test existing persistence suite.|

Before updating, export a database backup, record the current Git commit, preserve the same DATABASE_URL, storage and sandbox settings, and rotate exposed credentials. Revert the application commit for rollback. Set ADSENSE_ENABLED=0 to stop the loader. Do not reset the database.

## Render and Google setup

Deploy the entire release, including lib/portal.js, lib/release.json and public/portal.css. Use the existing public test database. Configure the following on Render, not in a committed .env file.

    ADSENSE_CLIENT=ca-pub-4452420538906749
    ADSENSE_ENABLED=1

Leave ADSENSE_SLOT unset for Auto ads. The optional numeric data-ad-slot from a real display unit adds one unit to /play-guide. The client ID is not a slot. Set ARENA_URL to https://cutesysona.shop with no trailing slash when this is the primary domain. Do not change the existing database scope. Only use ARENA_LIVE=1, ARENA_SANDBOX=1, ARENA_PUBLIC_TEST=1 for your existing hosted public sandbox. Those flags do not enable real payments.

1. Keep Auto ads off while preparing the site. Save and deploy. Check the homepage while logged out. View source and search for ca-pub-4452420538906749. Expect one external adsbygoogle.js script. The script is in public/index.html and the server emits it with a random CSP nonce on public content. Use the Node server, not static hosting.
2. Open https://cutesysona.shop/ads.txt and confirm the single line below. If the site still shows the old 5.9 interface, check the Render commit and custom domain. If the root shows a login prompt, fix public access first.
   
       google.com, pub-4452420538906749, DIRECT, f08c47fec0942fa0

3. Under AdSense Sites select cutesysona.shop and verify using the code snippet. Alternatives are the meta tag and ads.txt. Request review. Verification is separate from approval. Review your privacy disclosures, content rights, regional consent requirements and traffic sources before serving ads. Configure a Google-certified consent platform where required. This package does not configure your Google account.
4. After approval, go to Ads, edit this site and turn on Auto ads. In Overlay formats enable Vignette ads. Set Advanced settings → Vignette ad frequency to 10 minutes and apply to site. This is a frequency limit for eligible visits. No automatic ad refresh, forced video interruptions or rewards for viewing or clicking ads. Read real reports in AdSense. Do not click your own ads.
5. Open /app and test login and booking. Public ad pages are / and /play-guide. Private app, sign-up, payment, staff, creator and admin pages exclude the loader. The original dashboard remains at /app. Sharing /app alone will not create AdSense impressions there.

Google references
- https://support.google.com/adsense/answer/7584263
- https://support.google.com/adsense/answer/13956167
- https://support.google.com/adsense/answer/1346295
- https://support.google.com/adsense/answer/16283098

## Scope and checks

|Feature|Status|Evidence or limitation|
|---|---|---|
|AdSense template, ads.txt, route separation|FIXED|test-public-beta.cjs checks publisher, script count, CSP nonce, exclusions and seller record. Chromium with simulated ad response checked public pages at 360 and 1280 pixels and a guide display slot.|
|Public homepage and discovery|PARTIALLY WORKING|Server-rendered schedule, recent verified winners, top players by wins, FAQ, app link, guide, privacy, robots and sitemap. No per-match SEO pages, analytics integration or measured production Web Vitals.|
|My tournaments|FIXED|public/app.js filters signed-in registrations including closed matches. Chromium fixture covered completed, cancelled, live and Won filtering. No external data migration.|
|Rewards and verification|PARTIALLY WORKING|Owner sandbox tournament creation optionally accepts prizeFormat Podium and firstPct, secondPct, thirdPct. Default Performance remains. Podium splits 70% of booked fees among positions by configured percentages. Shares total 100%, rounded down to paise. Unfilled shares remain unallocated. One verified entry per funded position. Credit references are recorded. test-manual-funding.cjs covers over-allocation, three positions, duplicates and restart. No real disbursement.|
|Wallet, memberships and refunds|PARTIALLY WORKING|Manual test funding only. No bank transfers, real payouts, live merchant approval or verified AdSense revenue API.|
|Support and assistant|PARTIALLY WORKING|public/assist.js uses existing authenticated snapshot for selected balance, registration, prize, join and ticket queries. Browser tested simulated prize status. No account-changing tools. Local matching is limited, not full conversational understanding. External AI, email and video integration not tested live.|
|Auth and access|WORKING|Local test suite covers authorization, password reset with mock email, registration and public mode. Does not certify deployment security.|
|Existing gameplay, owner tools, notifications and mobile layouts|PARTIALLY WORKING|Existing flows retained. Not every button, device, language or moderator workflow was tested. No new live games editor, universal CSV export, push notification service or full lifecycle redesign.|
|Supabase Auth migration, per-table RLS, live provider integration, consent platform installation|NOT IMPLEMENTED|No access to production database, Google dashboard or merchant configuration. No database migrations or new credentials. No production changes made.|

The audit covers local source and tested paths. Review RELEASE60.md and README.md together. The release does not certify compliance, income, review outcome or full production readiness.
