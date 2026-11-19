# Database backup

Every night at 03:00 (Tehran) a GitHub Action (`.github/workflows/backup.yml`) dumps the database, encrypts it and
uploads it to the media storage (Liara) under `.kf/backups/db-YYYY-MM-DD.tar.gz.gpg`. The last 30 days are kept.
Admin → Storage shows the latest one. GitHub emails the repository owner when a run fails.

What's in a backup:
- `public.dump` — all of the app's tables (structure + data), PostgreSQL custom format.
- `auth-users.sql` — accounts: `auth.users` and `auth.identities` (data only).
- `created-at.txt` — when it was taken.

Not included: files (videos, audio, PDFs live on Liara; covers in Supabase Storage).

## Setup (once)

GitHub → the repository → Settings → Secrets and variables → Actions → New repository secret:

| Secret | Value |
|---|---|
| `SUPABASE_DB_URL` | Supabase → Connect → **Session pooler** connection string (with the database password). |
| `BACKUP_PASSPHRASE` | A long random passphrase. **Keep it somewhere safe outside GitHub** — without it a backup can't be opened. |
| `MEDIA_S3_ENDPOINT`, `MEDIA_S3_BUCKET`, `MEDIA_S3_ACCESS_KEY`, `MEDIA_S3_SECRET_KEY` | The same values as in Vercel. |

Then Actions → Database backup → Run workflow, to take the first one.

## Restore

```bash
gpg --decrypt db-YYYY-MM-DD.tar.gz.gpg | tar -xzf -
# into a (new) Supabase project, PostgreSQL 17 client tools:
psql "$DB_URL" -f auth-users.sql          # accounts first: the app's tables point to them
pg_restore --no-owner --no-privileges --dbname "$DB_URL" public.dump
```
Restore into a fresh project, or after clearing the tables that will be restored; try it on a spare project first.
