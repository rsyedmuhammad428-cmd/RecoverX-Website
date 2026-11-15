# RecoverX website

The public download site for RecoverX, plus a private admin dashboard with download statistics.

- `/`: landing page with features, FAQ and the Download button
- `/api/download/recoverx`: records one download start and redirects to the installer
- `/admin`: statistics dashboard. Sign in at `/admin/login`; there is a quiet "Admin" link in the footer.

The dashboard counts **download starts**, meaning clicks on Download. It does not count completed downloads or installs. Bots are stored but excluded from all statistics and exports. No raw IP addresses are stored, only a salted SHA-256 hash.

## Run locally

Requirements: Node 20.19+ and Docker Desktop.

```bash
npm install                 # also generates the Prisma client
cp .env.example .env        # then fill in the values (see below)
npm run db:up               # starts PostgreSQL in Docker
npx prisma migrate deploy   # creates the tables
npm run db:seed             # optional, empty database only: 500 FAKE downloads for testing charts
npm run dev                 # http://localhost:3000
```

### Admin password

```bash
npm run hash-password -- "a long password you will remember"
```

The script prints two versions of the hash:

- **Local `.env` file:** use the line where every `$` is escaped as `\$`. Without the backslashes, Next.js treats `$...` as a variable and the hash breaks.
- **Vercel dashboard:** paste the plain hash, without backslashes.

## Deploy to Vercel

1. Push this folder to a Git repository and import it in Vercel. The framework is detected as Next.js.
2. Add a Postgres database: in the Vercel project, go to **Storage → Create → Neon (Postgres)** and connect it. This sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED` automatically.
3. In **Settings → Environment Variables**, add the rest of the variables from `.env.example`:
   `RECOVERX_INSTALLER_URL`, `RECOVERX_VERSION`, `RECOVERX_RELEASE_DATE`, `RECOVERX_INSTALLER_SHA256`, `IP_HASH_SALT`, `AUTH_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH` and `ADMIN_TIMEZONE`.
   Generate the secrets with `openssl rand -hex 32` and `openssl rand -base64 32`.
4. Deploy. The `vercel-build` script runs `prisma migrate deploy` before `next build`, so the tables are created on the first deploy.

Do not run `npm run db:seed` against the production database.

### Releasing a new version

Change `RECOVERX_INSTALLER_URL`, `RECOVERX_VERSION`, `RECOVERX_INSTALLER_SHA256` and `RECOVERX_RELEASE_DATE` in Vercel, then redeploy. The landing page is rendered at build time, so the redeploy is what shows the new version. No code changes are needed.

To get the checksum:

```powershell
Get-FileHash .\RecoverX-Setup.exe -Algorithm SHA256
```

## Checks

```bash
npm run typecheck
npm run lint
npm test        # Vitest; statistics SQL runs against an in-process Postgres (PGlite)
npm run build
```

## Where things live

| Path | What |
| --- | --- |
| `src/lib/content.ts` | All website copy. Edit text here. |
| `src/app/api/download/[product]/route.ts` | Download counter and redirect |
| `src/lib/download.ts` | Logging rules: prefetch, HEAD, bots; every click counts |
| `src/lib/bots.ts` | Bot user-agent patterns |
| `src/lib/stats.ts` | All statistics SQL (time zone aware) |
| `src/lib/csv.ts` | CSV export: BOM, quoting, formula-injection guard |
| `src/proxy.ts`, `src/lib/auth/*` | Admin session, login and rate limit |
| `prisma/schema.prisma` | Database schema |

## Limits to know about

- Anyone who already has the direct installer link can download without being counted. The release page's own download count is a rough backup figure.
- The login rate limit is 5 failed attempts per 15 minutes per IP hash. It is stored in the database, so it works across Vercel's serverless instances.
