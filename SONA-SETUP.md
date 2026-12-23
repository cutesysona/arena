# Cutesy Sona FF · GitHub and Render

This update is based on ArenaPass 6.1 Community. It changes the YouTube discovery tab and the shared channel highlights. Other creators' Arena videos and the separate Live streams section remain available. AdSense and database settings are unchanged.

## Before publishing

1. Back up the current database privately. Compare with the current main branch to preserve any newer work. Extract the ZIP into a separate folder and copy the contents into your local clone, preserving folder structure. Keep .git and secrets private. Do not put this ZIP or a real .env in Git.
2. Use a clean branch and Node 24. For an existing Community release, the changed files are listed in the git add command. Check each command before continuing.

```powershell
git switch -c sona-social
npm ci --ignore-scripts
node lib/verify-release.js
npm test
git add lib/sona.js lib/feed.js lib/pages.js lib/release.json server.js public/index.html public/discovery.js public/app.js public/watch.js public/help-topics.js public/launch.css test-feed.cjs .env.example SONA-SETUP.md README.md START_HERE.txt
git diff --cached --stat
node lib/verify-release.js --staged
git commit -m "Show Cutesy Sona FF uploads and Instagram video recommendations"
git push -u origin sona-social
```

3. Merge the reviewed pull request into the branch connected to the existing Render service. Keep its Docker settings, database URL and scope. No new service or DNS changes are needed. Check Render Events for the correct commit.

## Connect the feeds

- YouTube uses YOUTUBE_API_KEY with YouTube Data API v3 enabled. Replace the key visible in the prior recording with a fresh one. Keep credentials in Render Environment. No channel ID is required. The uploads playlist combines regular videos and Shorts. Upcoming, live and archived broadcasts, private uploads and other channels are filtered out. Non-embeddable videos link to YouTube.
- To list Instagram video cards, use the professional Creator or Business account @cutesysonaff. In Meta for Developers create or select an app with Instagram API with Instagram Login. Connect the account and accept the tester invitation if prompted. Under Instagram > API setup with Instagram business login, generate a token for the connected account with instagram_business_basic. Follow https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/get-started/
- In the existing Render service, add INSTAGRAM_ACCESS_TOKEN with that token as its value. Save and deploy. Do not paste it in chat, HTML or GitHub. Dashboard tokens currently last 60 days. Renew before expiry and update Render. This version does not automatically renew the token.
- The Instagram tab lists available video posts, Reels and carousels containing video. Each card opens its original on Instagram. Load more follows the provider's pagination. Availability depends on permissions and platform limits. Photo-only posts and Stories are excluded. Without access, the profile and All Reels links stay available.
- To verify, open https://cutesysona.shop/app and choose YouTube. Check Latest, YouTube and Instagram, try the search box and open a video. Search covers loaded items. Feeds are cached for 15 minutes. If a provider is unavailable check its credentials, permissions and quota. Refresh the tab if an older pagination link expires.
