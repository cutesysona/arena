# ArenaPass 6.1 · Community pages update

Deploy to the existing GitHub repository and Render service for cutesysona.shop. This ZIP contains the whole application. No database migration or DNS change is needed. Google decides AdSense approval separately.

## AdSense rollout

The script is in the head of public/index.html. The Node server fills in the validated publisher ID and removes the script from restricted responses. Public pages are generated independently by lib/portal.js, lib/ads.js and lib/pages.js. Deploy the entire application. Never host the public folder separately.

1. Keep ADSENSE_CLIENT=ca-pub-4452420538906749 and ADSENSE_ENABLED=1 in Render. Public content pages including /privacy use Auto ads after deployment. Check placement previews and keep consent controls accessible. The results page waits for verified results. ADSENSE_SLOT is still optional for /play-guide.
2. For the dashboard open AdSense > Ads > By site > edit cutesysona.shop > Excluded pages. Exclude https://cutesysona.shop/app from Auto ads, apply the change and wait for it to take effect. This matters because private tools and public Home share one browser document. Do not exclude the whole domain.
3. In Ads > By ad unit > Display ads create a responsive display unit named ArenaPass Home. Copy just the numeric data-ad-slot value. Do not paste the entire Google snippet again.
4. Add ADSENSE_APP_SLOT with that number and ADSENSE_APP_EXCLUDED=1 on Render only after the exclusion is active. The flag is your confirmation. It cannot set or check exclusions in Google. Save and deploy. To disable the dashboard unit, set ADSENSE_APP_EXCLUDED=0. To disable all new ad loads, set ADSENSE_ENABLED=0.
5. The dashboard manual unit appears below the Home feed on direct /app visits. It requests once per full page load. It is removed on dialogs, search or navigating away. The Google library may remain loaded in the same browser document. New admin, staff, owner, creator and referral requests get the verification meta tag only. No ad unit is placed in account forms, support conversations, chat or private dashboards.
6. Never click your own ads to test. Use View Source to check for a single adsbygoogle.js script in eligible heads. Approval, fill and position are controlled by Google. See https://support.google.com/adsense/answer/9262311 and https://support.google.com/adsense/answer/48182.

## Before publication

- Review the text in lib/pages.js, particularly /terms, /privacy, /fair-play, /contact and /giveaway. Confirm that @cutesysonaff can receive general sign-in inquiries. Private issues use the existing in-app Contact system.
- The giveaway is a proposal with entries closed. Before opening it, publish the organizer, age and geographic eligibility, dates and time zone, free entry process, prize breakdown, selection method, verification, notification and claim process, data use and applicable platform rules. No entry form is active.
- The browser switch on /privacy#choices stores ap_ads=off for 180 days and prevents the AdSense loader and manual unit on new requests. It does not manage Google's consent signals. Configure applicable consent messages in AdSense under Privacy & messaging. For personalized ads in the EEA, UK and Switzerland, configure a Google-certified CMP, for example Google's European regulations message. Include a way to withdraw consent. Review your actual vendors and policies before publishing. See https://support.google.com/adsense/answer/13554116 and https://support.google.com/adsense/answer/1348695.
- Back up your existing accounts privately. Confirm the database has persistent storage and a recoverable backup before redeploying. Do not redeploy a service whose only data is on ephemeral disk.

## GitHub from Windows

1. Extract the ZIP outside your repository. In your up-to-date local clone, start with a clean working tree. Check that the base matches your current version. Merge any newer edits instead of overwriting them.
2. Create a branch with git switch -c arena-ads-update. Copy the contents of the extracted folder into the repository root beside package.json, preserving the lib and public subfolders and the existing .git directory. Do not upload the ZIP, .env, credentials, database files or backups.
3. From the repository root with Node 24 and no live credentials, run each command separately. Stop if a check fails.

```powershell
npm ci --ignore-scripts
node lib/verify-release.js
npm test
git status --short
git add .gitattributes .gitignore .dockerignore .env.example lib public server.js test-public-beta.cjs ADSENSE-DEPLOY.md Prepare-GitHub.ps1 README.md START_HERE.txt
git diff --cached --stat
node lib/verify-release.js --staged
git commit -m "Extend AdSense to public pages and add a controlled Home unit"
git push -u origin arena-ads-update
```

4. Review the diff for any private data and unintended changes before committing. Open a pull request into the branch used by Render. The staged check verifies that GitHub will receive the exact application bytes from this build. If a checksum differs, restore the corresponding matching release file or manually reconcile your newer edits and hashes before deploying. Do not bypass verification.

## Render

Keep the existing service, persistent database, scope, ARENA_SANDBOX, ARENA_PUBLIC_TEST, account settings and Resend secrets unchanged. Keep the current public site accessible without a pilot password. The included render.yaml is an example for new services only. Keep one instance.

| Setting | Expected for this domain |
|---|---|
| Node | 24.x |
| Build | npm ci --omit=dev --ignore-scripts && node lib/verify-release.js |
| Start | npm start |
| Health | /healthz |
| ARENA_URL | https://cutesysona.shop |
| ADSENSE_CLIENT | ca-pub-4452420538906749 |
| ADSENSE_ENABLED | 1 for ads, 0 to disable the loader |
| ADSENSE_SLOT | Leave unset for Auto ads alone |

Merge the reviewed branch and watch Events in the existing Render service. If automatic deploy is disabled, use Manual Deploy and select the latest commit. Confirm the new commit goes live and existing accounts load. If deployment fails, roll back to the previous working commit and inspect logs. Do not reset storage or disable the existing database guard.

## Live checks

1. Visit https://cutesysona.shop/healthz and expect ok. Open /sitemap.xml and check the new links in the homepage footer.
2. Check /results against a verified free tournament. An empty archive is expected until there is a verified winner. Only public match details are displayed.
3. Check /privacy#choices. Turn off ads, then load / and /play-guide again. View source should contain no adsbygoogle.js. Restore default and check for one loader on each when enabled. Check /app with the settings above. Direct /admin responses should contain no ad script.
4. Open /ads.txt. Expect google.com, pub-4452420538906749, DIRECT, f08c47fec0942fa0. In AdSense go to Sites, select cutesysona.shop and check for updates if available. Leave any review in progress.
5. Sign in with an existing test account, confirm the tournament board and Contact screen, and verify email delivery through Resend logs. No live credentials are included in this archive.
