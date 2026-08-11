# Deployment

## Local

```bash
docker compose -f docker-compose.dev.yml up -d postgres
pnpm install
pnpm db:push && pnpm db:seed
pnpm -r --filter=./packages/* build
pnpm dev
```

## Production container

```bash
docker build --target web -t whatsinvoice-web .
docker build --target worker -t whatsinvoice-worker .
```

Required secrets: `DATABASE_URL`, `NEXTAUTH_SECRET` (>=32 chars), storage credentials if not local.

Use Neon for managed Postgres. Point `STORAGE_*` at an S3-compatible bucket when ready.
