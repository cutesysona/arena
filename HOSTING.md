# Invite-only server pilot

Use this setup for a small group of testers on one Linux server. You need a domain pointing to that machine, Docker with Compose, and inbound ports 80 and 443. Leave port 3000 private. These steps create a new test database. All balances and payments are simulated. Use fictional data.

1. Copy the extracted source folder to the server without any local databases or secrets. Enter the folder with compose.yaml.
2. Create a separate preview password for invited testers. Run this command, then enter the preview password when prompted. Save the resulting hash.

   ```sh
   docker run --rm -it caddy:2-alpine caddy hash-password
   ```

3. Create a private .env beside compose.yaml. Replace all example values. Keep single quotes around the hash so dollar signs stay literal. Choose a long, unique owner password of at least 16 characters. Never share it with testers.

   ```dotenv
   ARENA_HOST=arena.example.org
   OWNER_PASSWORD='replace-with-your-private-owner-password'
   PILOT_HASH='paste-the-complete-hash-here'
   ```

4. Run the following commands from that folder.

   ```sh
   chmod 600 .env
   docker compose config --quiet
   docker compose up -d --build
   docker compose ps
   docker compose logs --tail 50 gateway arena
   ```

5. Visit your HTTPS domain. Enter preview and your separate tester password at the browser prompt. Open /admin and use owner with the initial owner password. Open /app in a separate browser profile and register test accounts. Confirm creator review and staff assignment before inviting others. The hosted database starts with only the owner. There are no sample logins.
6. To stop, run docker compose stop. Keep the database volume. Back up the stopped database volume before upgrading. The initial password setting only applies to a new database. To recover owner access, stop the service and run docker compose run --rm arena node server.js --reset-owner, save the new password privately and restart with docker compose up -d.

This build uses a single Node process with a SQLite record, memory sessions and polling. Restarting signs everyone out. Keep a single instance and test upload sizes, backups and restoration before wider use. See README.md for limits. The pilot keeps Google login and reminder delivery off unless those providers are separately configured. Do not publish an unrestricted money service with this build.
