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

## Release

Pushing a `v*` tag publishes `ghcr.io/samuelcasanova/meals-planner:<version>`. Set the same version in `package.json` first, as `/api/health` reports it.

```sh
git tag v0.1.0
git push origin v0.1.0
```
