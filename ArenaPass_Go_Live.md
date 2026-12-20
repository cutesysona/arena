# ArenaPass 4.4 | From Windows to a private Render test

Proposed address **arena.cutesysona.shop**. Preserve the existing main website. This package does not change DNS, open a subscription or connect an account by itself.

## 1. Test the code locally

Install Node.js 24 from https://nodejs.org/ and extract the ZIP. In VS Code open ArenaPass44, then Terminal → New Terminal. Run each command on its own line.

```powershell
npm.cmd ci --ignore-scripts
npm.cmd test
npm.cmd run dev
```

For a quick local demo without Paytm, double-click Start-Windows.cmd. The terminal prints the actual URLs and a first-run password for ID owner. Separate browser profiles keep user, staff and owner sessions independent. Stop with Ctrl+C. Back up version 4.3 before copying its stopped arena.sqlite to a new local folder. Keep a fresh copy of the source for GitHub. Do not upload databases or private recordings.

## 2. Publish a new private repository

Install Git for Windows from https://git-scm.com/download/win and GitHub CLI from https://cli.github.com/. Restart VS Code. Use a fresh extraction without private files. The following script runs tests, checks the GitHub account, commits the project and creates cutesysona/ArenaPass as a new private repository.

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\Publish-GitHub.ps1
```

Complete GitHub browser login as cutesysona if prompted. Never send the device code to another person. If Windows blocks the script, inspect it in VS Code and run its commands manually or use GitHub Desktop → Add local repository → Create a repository here → Publish repository → Keep this code private. Check that .env, databases, node_modules and all personal files are excluded. Never force push. If the repository name already exists, inspect that repository before proceeding. Do not replace Earn-With-me-.

If git commit succeeded but the remote creation failed, check git remote -v and the GitHub account first. For an absent remote and absent remote repository use gh repo create cutesysona/ArenaPass --private --source=. --remote=origin --push. For later updates inspect git status, stage only the changed project files, commit and push.

## 3. Connect Render

1. Go to https://dashboard.render.com/ → New → Blueprint. Connect GitHub and grant access to the new private repository. Choose main. Check that render.yaml is at the repository root.
2. Review charges before confirming. The Blueprint uses one paid Node web service and a 1 GB persistent disk. Do not use an ephemeral disk for accounts or payments. For manual setup select Node, build npm ci --ignore-scripts, start npm start, health check /healthz, Node 24, one instance and disk mount /var/data. Match every variable in render.yaml.
3. For ARENA_URL enter https://arena.cutesysona.shop without a trailing slash. Set OWNER_PASSWORD and PILOT_PASSWORD to two different random passwords of at least 20 characters. Use the Render environment settings. Keep those secrets out of Git. The first password initializes a new database only. The second protects the tester area.
4. Deploy. Render provides a hostname ending in .onrender.com. The browser application requires the exact ARENA_URL origin. Until DNS is ready use the Render hostname only for /healthz or temporarily set ARENA_URL to that exact HTTPS origin and redeploy.
5. In service Settings → Custom Domains add arena.cutesysona.shop. At your domain provider add only a CNAME named arena pointing to the precise hostname Render shows, without https:// or a path. Check for an existing arena record before changing anything. Do not edit @, www or existing email records. Click Verify and wait for HTTPS. If you changed ARENA_URL temporarily, restore it now.
6. Open https://arena.cutesysona.shop/healthz for ok. The root and /play-guide show the public article. Visit /app, /admin, /staff or /creator for the pilot. First enter preview with PILOT_PASSWORD at the browser prompt. Then sign in to /admin as owner with OWNER_PASSWORD. Add reviewers in Staff. The hosted database has no example logins. Test registration and all roles, restart and verify records persist. Keep backups.

## 4. Resend email verification and streaks

No Gmail password or Gmail API key is needed. Create a Resend account at https://resend.com/domains and add a sending subdomain such as mail.cutesysona.shop. Copy the exact DNS records supplied by Resend and verify them. Create a sending key at https://resend.com/api-keys. In Render Environment add RESEND_API_KEY and STREAK_FROM with a sender like ArenaPass <verify@mail.cutesysona.shop>. Save and redeploy.

Register with an inbox you control. Enter the code from the message. Codes have a 10-minute lifetime, five attempts and a one-minute resend cooldown. In hosted mode with Resend configured, unverified users must verify before participating. Previously registered accounts can use Enter code → Resend code. Verified users and creators can enable Rewards → Email reminders. With the process running, the scheduler checks each minute after 6 pm IST and attempts one daily warning if yesterday was claimed and today is missing. Check delivery logs and spam if necessary. The in-app warning also works without keys.

## 5. Paytm UPI staging

1. Apply for merchant access and obtain sandbox credentials from Paytm Business. Ask the provider which product categories and test payment modes are supported. Never use a personal UPI PIN or a production key here.
2. Add PAYTM_MODE=staging, PAYTM_MID and PAYTM_MERCHANT_KEY in Render Environment. Redeploy. Leave PAYTM_MODE unset for local simulation. The app only contacts staging endpoints. Test checkout requires an accessible HTTPS callback at /paytm-return.
3. Try a membership, Superchat, promotion or paid test room. Use test data only. On return select Check payments → Verify. If the provider still says pending, retry verification later without paying twice. Creator promotions can also be checked from /app.
4. The server recomputes amounts, signs requests and verifies Paytm status, signature, MID, order ID, transaction ID and amount. A redirect or screenshot cannot activate the purchase. Slots are rechecked after verification. If a slot fills or a stream ends, inspect Needs review. There is no automatic refund, webhook reconciliation or production switch. The owner records simulated outbound payments separately in Payout queue. Do not transfer real money based on test records.
5. Real-money entry-funded competitions require independent Indian legal classification and merchant clearance. Do not collect money, promote or pay out for prohibited games. Keep the pilot private and use simulated funds.

## 6. AdSense and YouTube

Use the existing account at https://www.google.com/adsense/. Check Sites for cutesysona.shop and avoid duplicate registrations. The main site and root ads.txt remain under your own control. When Google asks for a root verification tag, put the account meta tag from Google on your existing main website too. Merge the authorized seller line into the main domain ads.txt without deleting existing entries. The subdomain code cannot edit the main website.

Set ADSENSE_CLIENT to the ca-pub- identifier from your account. Check the public /play-guide source and /ads.txt. Request review in AdSense. Add original public content, contact information, privacy policy, consent controls and all applicable disclosures before enabling ads. Approval and income are not guaranteed. Keep ads off restricted or incentivized content. Once eligible, create a responsive Display ad unit, set ADSENSE_SLOT to the numeric data-ad-slot value and ADSENSE_ENABLED=1. Redeploy. There is one manual display placement on the public guide. Google serves the ad when eligible. The code does not import earnings reports.

YouTube controls all embedded video and livestream ads. No extra ads cover or interrupt the player. For your own licensed MP4s, add a video and sponsor.mp4 under public/media before deploying. Arena videos can show that sponsor clip every ten minutes of active normal playback. This is a local sponsor placement and has no Google revenue integration. No independent native live ad insertion is included. Never pay users for clicking or viewing ordinary AdSense ads.

## 7. Before a public launch

Keep the private gate. This is a test build using a single SQLite state record, in-memory sessions, polling and demo wallets. Use fictional data. Review access control, rate limiting, fraud, moderation, email delivery, privacy, media rights, database migration, offsite backups, upload scanning, legal classifications and payment reconciliation before wider use. Do not put private keys or passwords into a chat or screenshot.

### Provider references

- https://cli.github.com/manual/gh_repo_create
- https://render.com/docs/disks
- https://render.com/docs/custom-domains
- https://resend.com/docs/dashboard/domains/introduction
- https://www.paytmpayments.com/docs/api/v3/transaction-status-api/
- https://support.google.com/adsense/answer/7584263
- https://support.google.com/youtube/answer/132596
- https://www.pib.gov.in/PressReleasePage.aspx?PRID=2241804
