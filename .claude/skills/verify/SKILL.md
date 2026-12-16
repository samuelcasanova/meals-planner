---
name: verify
description: How to run this app to verify a change at its surface (server API, CLI commands). Use when verifying a change by running it.
---

# Verify recipe

- Node 26: `export PATH=$HOME/.nvm/versions/node/v26.15.0/bin:$PATH` (the shell default is 24).
- Always use a temp database: `d=$(mktemp -d); export DATABASE_PATH=$d/v.db`. The default path is `/data/meals.db`.

## Server

```sh
PORT=3917 node src/apps/server/main.ts > $d/server.log 2>&1 &
rtk proxy curl -s localhost:3917/api/meals
kill $(ss -ltnpH 'sport = :3917' | grep -o 'pid=[0-9]*' | cut -d= -f2)
```

- Stop it by port, as above: `node` is a shell wrapper here, so `$!` is not the server's pid and the server stays up.
- Before starting, check the port is free (`ss -ltnH 'sport = :3917'`), or the checks run against an old server.

- Use `rtk proxy curl`: the rtk hook truncates plain `curl` output.
- Routes: `/api/health`, `/api/meals`, `/api/meals/:id`, `/api/ingredients`, `/api/ingredients/:id`.

## CLI

```sh
node src/apps/cli/importCatalog.ts seed/meals.json   # needs an empty catalog
```

- Probe with small seed files written to `$d`, a fresh `DATABASE_PATH` per case.
- Read results back through the server API, not the database.
