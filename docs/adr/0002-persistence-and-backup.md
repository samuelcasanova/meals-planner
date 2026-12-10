# 0002: Persistence and backup

- Status: Accepted
- Date: 2026-12-10

## Context

One process, one household and little data. The nightly backup job on the homeserver already stops containers while it runs.

## Decision

### SQLite through the built-in `node:sqlite`

- Considered: `better-sqlite3`, named in the initial proposal.
- Why: no native addon to compile in the image and no extra dependency.
- The database runs in WAL mode.

### Migrations are plain SQL files, one folder per context

- Applied at start-up by `src/platform/sqlite/migrate.ts` and recorded per context in `schema_migrations`.
- No other option was weighed.

### Backup by stopping the container

- Considered: `VACUUM INTO`, which snapshots a live database.
- Why: a stopped database file is consistent without any application code. `VACUUM INTO` would add a scheduled job and a second file to back up.
- The server closes the database on `SIGTERM`, so `docker stop` leaves everything in the main file.

## Consequences

- The homeserver backup plan must include the container in its stop list.
- `node:sqlite` is a release candidate (stability 1.2). Only infrastructure code uses it, and the repository tests catch API changes on a Node upgrade.
- Node's type definitions do not yet declare the `Database` class, so `src/platform/sqlite/node-sqlite.d.ts` does.
- The database does not repeat the allowed values of domain concepts: the domain checks them when saving and loading.
