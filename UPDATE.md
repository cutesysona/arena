# Update to 5.8.0

Follow README.md and START_HERE.txt. This is the full source release, not a partial patch.

- Preserve PostgreSQL connection and database scope. Do not create a replacement service or database to install this version.
- Old Paytm implementation is retired; the updated server disables all its old API routes. You may remove the old lib/paytm.js, test-checkout.cjs and test-paytm-response.cjs from your repository. Do not remove import-postgres.cjs or restore.cjs.
- Test requests, simulated credits and decisions are separate from historical real-money records and withdrawable balance.
- Old paid announcements do not silently become bookable. Create a new paid test event in the sandbox.
- The new theme preference defaults to dark and remembers subsequent user selection.
- Test mode does not collect real funds.

If the build says "not found" for import-postgres.cjs or restore.cjs, upload the actual included root-level file and make sure Render is building the latest commit with the correct root directory. Never create empty placeholder files just to pass the build.
