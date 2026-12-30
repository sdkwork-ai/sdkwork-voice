# VOICE Database Module

Canonical lifecycle assets for `sdkwork-voice` per `DATABASE_FRAMEWORK_SPEC.md`.

- moduleId: `voice`
- serviceCode: `VOICE`
- tablePrefix: `voice_`
- databaseRole: `authoritative-server`
- engine: PostgreSQL

## Initialization state

This module is in **initialization state** for greenfield deployments:

1. **Baseline** — `database/ddl/baseline/{engine}/0001_voice_baseline.sql` contains the full DDL snapshot.
2. **Migrations** - `database/migrations/{engine}/` carries 2 ordered incremental migration(s); the committed baseline plus these migrations replay to the current contract.
3. **Drift** — run `pnpm db:drift:check` before release.

## Commands

```bash
pnpm run db:validate
pnpm run db:materialize:contract
pnpm run db:plan
pnpm run db:init
pnpm run db:migrate
pnpm run db:seed
pnpm run db:status
pnpm run db:drift:check
```
