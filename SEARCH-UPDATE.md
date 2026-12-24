For this AdSense release follow ADSENSE-DEPLOY.md first. Earlier partial file lists do not include the ad changes.

# ArenaPass · Cutesy Sona FF search update

This is the complete Community 6.1 application, with the original YouTube tab. Use the existing Render service, storage and account scope. No database migration or DNS changes are needed. Keep API keys, .env and backups out of GitHub.

1. Back up your database privately. Start on a clean, current branch of your GitHub clone. Compare locally if you have made changes since the Community ZIP.
2. For a matching Community deployment copy the following files into the same paths in the repository. The new logo file and manifest must ship together.

   - lib/portal.js
   - lib/release.json
   - public/index.html
   - public/arenapass-logo.png
   - server.js
   - test-public-beta.cjs

3. From the repository root, use Node 24 and run these commands separately. Stop on errors and check the staged files before committing.

```powershell
npm ci --ignore-scripts
node lib/verify-release.js
npm test
git add lib/portal.js lib/release.json public/index.html public/arenapass-logo.png server.js test-public-beta.cjs
git diff --cached --stat
node lib/verify-release.js --staged
git commit -m "Update ArenaPass search title and logo for Cutesy Sona FF"
git push
```

4. Merge into the branch linked to Render. Confirm the latest commit is live in Render Events. If automatic deployment is off, use Manual Deploy and select the latest commit. Keep the existing Docker configuration.
5. Open https://cutesysona.shop/ and check the browser tab title. Verify /arena.png and /favicon.ico both show the purple ArenaPass mark. The organization image is /arenapass-logo.png. Check /healthz and an existing login.
6. In Google Search Console select the verified property for cutesysona.shop. Inspect https://cutesysona.shop/ and choose Test live URL. Check the rendered HTML for the new title and /arena.png, then choose Request indexing. Submit https://cutesysona.shop/sitemap.xml in Sitemaps if missing. Leave a successful sitemap in place.
7. Google chooses the final title, description, favicon and position. Processing may take days or weeks. Track branded queries in Search Console Performance. Link to the homepage from your official public profiles where appropriate.
