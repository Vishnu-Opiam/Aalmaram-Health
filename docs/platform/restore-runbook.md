# Backups and restore (ACX.5)

Production runs on Neon Postgres (connected through Vercel). Neon keeps the database's history, so a
"backup" is a point in time inside the plan's restore window, and a restore is a new **branch** made from that
point. Nothing here has been run against production by an agent; the drill below is for a person with Neon access.

Check in the Neon console how long the current plan keeps history (the restore window). If it is shorter than we
would want to look back after a bad change, that is a plan decision (PROGRESS.md → Blockers).

Uploaded files (travel documents, feedback photos, invoices) live in Vercel Blob, not in Postgres. A database
restore does not bring back a deleted file, and a restored row can point at a file that no longer exists.

## The drill (do this before real money, then every quarter)

1. **Make a restore branch.** In the Neon console, open the project and create a branch from a point in time
   (for example one hour ago). Name it `restore-drill-YYYY-MM-DD`. The production branch is not touched.
2. **Check it.** Copy the branch's connection string and run, from a checkout of the repo:

   ```powershell
   $env:DATABASE_URL = "<the restore branch connection string>"; npm run db:restore-check; Remove-Item Env:DATABASE_URL
   ```

   The script only reads (a READ ONLY transaction). It prints the last migration, the newest audit and payment
   rows, and the row count of every table. Check: the last migration matches production; the newest rows are
   just before the point you chose; no table you expect to have rows is empty.
3. **Optionally look at it.** Point a Vercel *preview* deployment (never production) at the branch through its
   `DATABASE_URL`, sign in as staff and open a trip, an invoice and a client.
4. **Write it down.** Date, the point in time, how long the branch took to create, what the check printed, who did
   it. Add it to the session log in PROGRESS.md.
5. **Delete the branch.** It holds personal data like production does.

## A real restore

1. Stop the damage first: if a deploy caused it, roll back the deployment in Vercel.
2. Make a branch from just before the problem, as in step 1, and check it as in step 2.
3. Decide with the team: either **move production to the branch** (Neon's restore, which replaces the
   production branch's data; anything written after the point is lost), or **copy the lost rows back** from the
   branch into production by hand when only a few rows went missing.
4. Note what was lost between the restore point and the restore, and tell the people affected (bookings and
   payments recorded in that window must be re-entered from the vendor and payment provider records).
5. Record it in PROGRESS.md (Decisions) with what changed so it does not happen again.

## Local practice

`npm run db:restore-check` works against the local database too (`DATABASE_URL` from `.env` must point to
`localhost`). The local embedded Postgres has no `pg_dump`, so there is no local dump-and-restore drill.
