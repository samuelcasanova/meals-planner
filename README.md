# Meals planner

Family weekly menu app. For now it holds the meal catalog ("Platos"). TypeScript, Fastify, React and SQLite.

## Run locally

Needs Node 26 (`nvm install` reads `.nvmrc`) and, for the smoke test, Google Chrome.

```sh
nvm use
npm ci
npm run dev        # web on http://localhost:5173, API on http://localhost:3000, data in ./meals.db
```

To run it as in production, with the API serving the built web on http://localhost:3000:

```sh
npm run build
DATABASE_PATH=meals.db npm start
```

## Checks

```sh
npm test
npm run typecheck
BASE_URL=http://localhost:3000 npm run smoke   # read-only, against a running app
```

## Environment variables

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `3000` | Port the server listens on |
| `DATABASE_PATH` | `/data/meals.db` | SQLite database file |

## Container

```sh
docker build -t meals-planner:dev .
docker run --rm --read-only -v meals-data:/data -p 3000:3000 meals-planner:dev
```

It runs as the `node` user (uid 1000), so a host folder mounted at `/data` must be writable by that user.

## Import the initial catalog

One-off: loads `seed/meals.json` into an empty catalog, all or nothing. It refuses a catalog that already has meals or ingredients, and entries still carrying a `review` mark.

Locally, against the dev database (delete `meals.db`, `meals.db-wal` and `meals.db-shm` first if it has data):

```sh
DATABASE_PATH=meals.db node src/apps/cli/importCatalog.ts seed/meals.json
```

In the container, with nobody editing meanwhile. The image does not ship the seed and its root is read-only, so copy it into the data volume:

```sh
docker cp seed/meals.json <container>:/data/meals.json
docker exec <container> node src/apps/cli/importCatalog.ts /data/meals.json
docker exec <container> rm /data/meals.json
```

To start again, stop the container, delete `/data/meals.db` and its `-wal`/`-shm` files, and start it again.

## Release

Pushing a `v*` tag publishes `ghcr.io/samuelcasanova/meals-planner:<version>`. Set the same version in `package.json` first, as `/api/health` reports it.

```sh
git tag v0.1.0
git push origin v0.1.0
```
