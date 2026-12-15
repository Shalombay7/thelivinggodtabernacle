# LGT API

## Frontend release and deployment

Generate Prisma Client, build the frontend, sync its static export into the API package, and build the API before committing a release:

```bash
npm run release:build
```

Commit and push the resulting changes, including `lgt-api/src/next-site`. On the hosting account, pull the commit and run the API build and view verification before restarting Passenger.

For releases that add a Prisma migration, run the following from the repository root on the hosting account after pulling and before restarting Passenger:

```bash
npm run prisma:generate -w lgt-api
npm run prisma:migrate:deploy -w lgt-api
npm run build
npm run verify:views -w lgt-api
touch /home/thelivin/app.thelivinggodtabernacle.org/lgt-api/tmp/restart.txt
```

The analytics migration creates an empty event table, so its counters begin at zero. It preserves uploaded media, playlists, and ministry content.

Backend API for The Living God Tabernacle.

## Requirements

- Node.js 20+
- MySQL (optional unless you use Prisma-backed features)

## Setup

```bash
npm install
```

Create `.env` (optional for now):

```bash
PORT=3000
DATABASE_URL=mysql://user:pass@localhost:3306/lgt
```

## Run

```bash
npm run start:dev
```

## Endpoints

- `GET /` public status response
- `GET /api` basic hello response
- `GET /api/health` health check
- `GET /docs` Swagger UI

## Prisma

```bash
npm install
npx prisma generate
```

The generated Prisma client is committed in `generated/prisma` so the cPanel
deployment can run without platform-specific Prisma engines. The app now uses
the Prisma MySQL adapter at runtime, so `DATABASE_URL` should point to the
MySQL database on your hosting account.
