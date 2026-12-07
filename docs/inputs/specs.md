# Meals planner — input for the OpenSpec process

Source: design conversation of 2026-11-06 → 2026-12-07 (mockups reviewed and corrected by the owner).
This is raw input for `openspec`, not a finished spec: it separates what the owner decided from what
was proposed and still needs confirming (see "Open questions" at the end).

## 1. Goal

A small self-hosted web app that plans the family's lunches and dinners for the week from a **closed
list of meals**, produces a **shopping checklist** from the chosen meals' ingredients, and makes the
**kitchen speaker announce** the few preparations that must happen the day before (defrost, soak).

No suitable existing app was found, hence a custom one. It is a family tool on a home LAN/VPN, not a
product: keep it small.

## 2. Users and context

- **Users:** the owner (admin) and the rest of the family, mostly from **phones**, some from a PC.
- **Access:** LAN/VPN only. No login for now (a reverse-proxy access list is the fallback if needed).
- **Language:** **all UI text and all spoken announcements are in Spanish.** Code, docs and commits in English.
- **Hosting:** Docker container on the existing Debian home server (Ansible-managed, repo
  `~/git/personal/homeserver`), behind Nginx Proxy Manager with the wildcard certificate on `proxy-net`.
  The app lives in its **own repository** (this one), publishes an image to `ghcr.io`, and the homeserver
  repo only pins it in `services/<svc>/docker-compose.yml`, as `ai-tasks-automation` does.

## 3. Scope

### In (first version)

1. Weekly menu view with change / move actions.
2. Manual menu generation.
3. Shopping checklist derived from the menu.
4. Day-before speaker announcements for selected meals.
5. Admin: manage the closed meal list.

### Out (explicitly dropped by the owner)

- Quantities anywhere (ingredients and shopping list are names only).
- Drag and drop (replaced by a "Mover a…" button).
- Scheduled / automatic generation (generation is a manual action only).
- Configurable generation rules screen (rules are few and hardcoded).
- Announcements settings screen (speaker, volume, quiet hours, meal times, margins).
- "Send to app" button / external shopping-list sync (deferred, see §9).
- Nutrition data, recipes, per-person preferences, multiple households.

## 4. Domain model

**Meal** (the closed list)

- `name` (unique), `category`: `verde` (saludable) | `azul` (equilibrado) | `rojo` (poco saludable).
- `ingredients`: plain list of names, no quantities. Names are shared across meals so the shopping list can merge them.
- `active` flag.
- Placement: allowed `slots` (comida, cena or both), allowed `days`, `season` (months), "no repetir hasta
  pasadas N semanas" (1–4, default 2).
- Optional **prep time** in minutes (a reminder only; see below).
- Optional **announcement**: kind (`descongelar` | `poner en remojo` | other), time (default 21:30), spoken text
  (default generated from kind + meal name, editable), always for the evening before.

**Week menu**

- A Monday–Sunday week with 14 slots (7 days × comida/cena), each holding one meal.
- State: `borrador` → `confirmado`.
- Per slot: `locked` ("fijado") flag.
- History of past menus, used for "last served N weeks ago".

**Shopping list** — derived from the confirmed menu: the union of its meals' ingredients, de-duplicated by name,
with the meals that need each. Per item: stable id, `checked`. Plus free-form **extras** (milk, fruit…) that are
not tied to a meal. Ticking persists. When the menu changes, the list is rebuilt and existing ticks are kept for
items that remain.

**Announcement** — one per (menu slot, meal with an announcement): due time, text, `enabled`, `sent_at`, `result`.

## 5. Behaviour

### 5.1 Week menu view

- Mobile first: one card per day with two tappable meal rows (Comida, Cena). Each row shows the meal name, a
  colour dot + label (Saludable / Equilibrado / Poco saludable), and small icons for "tiene aviso" and "fijado".
- From ~760px wide: two columns, the week on the left and the selected meal's detail panel on the right
  (on phones the same panel is a bottom sheet).
- A summary strip shows counts per colour and flags a broken rule.
- Tapping a meal opens the panel with two modes:
  - **Cambiar por otro:** 5 suggested replacements, not already in the week. Ranking: same category first,
    then longest since last served. Each shows a one-line reason ("Mismo color · hace 5 semanas", or a
    warning such as "Se comió la semana pasada"). "Usar" replaces the meal.
  - **Mover a…:** lists the other 13 slots with the meal currently there; "Aquí" **swaps** the two meals
    (and their locked flags).
- Replace and move show a confirmation line with **Deshacer** (one level is enough).
- **Fijar / quitar fijado** pins a slot so regeneration leaves it alone.

### 5.2 Generation

- **Manual only:** a "Generar otro menú" button, with a confirmation ("se cambian todos los platos menos los fijados").
- Produces a **borrador**; the family reviews and presses **Confirmar menú**. Confirming (re)builds the
  shopping list and schedules the announcements. Reopening is allowed.
- Hardcoded rules (a handful, in code, no UI):
  - at least 5 `verde` and at most 2 `rojo` meals per week (**proposed values, confirm**);
  - a meal respects its own slots, days, season and repeat gap;
  - never the same meal twice in a week.
- If the rules cannot be met with the active meals, generation fails with a clear message rather than
  silently relaxing a rule.
- Weekly cadence is by habit (the owner generates on Fridays for the following week); the app does not enforce it.

### 5.3 Shopping list

- A plain checklist, alphabetical, each row showing the meals that need it. No send/export button in v1.
- Extras: add and remove free-text items.
- Changing a meal after confirming updates the list automatically; already-ticked items stay ticked.

### 5.4 Announcements

- Only meals flagged with an announcement produce one, normally "the ones prepared the day before".
- Screen: next announcement card, plus the week's list with an on/off toggle each, "Silenciar hoy",
  "Saltar este" and "Probar" (plays a test through the speaker).
- Delivery uses the existing speaker chain (§7.3). The app decides **when**, Home Assistant decides **how**.
- Scheduler design constraint: the container is stopped and restarted every night by the backup job, so
  **never rely on in-memory timers**. Poll every minute for due, unsent announcements and persist `sent_at`
  (idempotent, survives restarts). A reminder missed because the container was down should still fire if still
  relevant (define a grace window).
- A failed delivery is recorded, shown in the UI, and reported to Uptime Kuma (§7.4).

### 5.5 Admin: meals

- "Platos": searchable list with colour filter, active toggle, and per row the name and a short subtitle.
  The owner asked for **only name and ingredient list** as a reminder, not detail.
- "Editar plato": name, colour, ingredient list (add/remove, autocomplete from known names so the list merges),
  "Dónde puede ir" (slots, days, season, repeat gap — confirmed by the owner as right), "Tiempo y aviso"
  (prep time, announcement toggle/kind/time/text, "Probar en el altavoz" — also confirmed as right), delete.
- Warn when deactivating a meal would make generation impossible.

## 6. Mockups (reference, not normative)

Interactive design canvas (private to the owner), Spanish, mobile first: docs/inputs/meals.html
(screens: Menú semanal, Cambiar por otro, Mover a…, Compra, Avisos, Platos, Editar plato, plus two-column
variants of Menú and Platos). Visual language: white cards on warm grey, one green accent, category colours
green `#1F9D55` / blue `#2F6FDB` / red `#D63B4F`, Inter + Space Grotesk, touch targets ≥44px, real buttons
and labelled inputs.

## 7. Technical decisions (owner's questions, answered)

### 7.1 Storage: SQLite

Small but relational (meals ↔ ingredients, menus ↔ slots, history for "last served"), with concurrent writes
from several phones. One file under the service's appdata directory, covered by the host's nightly backup.
Plain JSON was rejected (re-implements safe writes and queries); PouchDB was rejected (offline sync and
conflict handling are not needed on a LAN). Because the file is SQLite, either the container goes in the
backup job's stop list or the app takes its own consistent copy (`VACUUM INTO`); decide in the design.

### 7.2 Stack

- Backend: **Node.js** with Fastify or Hono, `better-sqlite3`, scheduler in the same process. (Python + FastAPI
  was the accepted alternative; Node chosen for one language end to end and consistency with the owner's other
  services.)
- Frontend: **React + Vite** single-page app served by the same container. **Not Next.js** (no SSR need, and a
  long-running scheduler fits poorly).
- Installable **PWA** (manifest) for phone home screens.
- One image, one container, one exposed port behind NPM. Config via environment variables.

### 7.3 Speaker integration (Home Assistant)

Existing chain: Home Assistant → Music Assistant → Sendspin → `sendspin-bt-bridge` → Bluetooth speaker.
The app does **not** talk to the speaker. Proposed: create a Home Assistant script (e.g. `script.menu_announce`
with a `message` field) that calls `tts.speak` on the speaker's `media_player` entity; the app calls it through
HA's REST API (`POST /api/services/script/<name>`) with a long-lived token of a **dedicated non-admin HA user**,
kept in Ansible Vault. This keeps the entity name, voice and volume in one place (the entity id has changed
before after bridge upgrades; verify the current one in the homeserver repo's `docs/bluetooth-audio/gotchas.md`).
The same script serves the "Probar" buttons.

### 7.4 Operations (homeserver conventions to plan for)

Appdata directory declared in the storage role; vault secrets and the README secrets table; backup
stop-list entry; Uptime Kuma monitors (checks use Retries 5 + retry interval 60; push monitors for the
announcement path with a periodic push of real state); image tier entry; boot start order if a shared
network is owned; NPM proxy host on `proxy-net`; Homepage tile; README Step. The homeserver repo's
`service-added-checklist` skill lists these.

## 8. Non-functional requirements

- Phone-first, usable one-handed; PC layout is two columns. Works on current Chrome and Safari.
- Accessible: real buttons/inputs/labels, ≥44px targets, 4.5:1 text contrast, state not conveyed by colour alone
  (category has a text label next to the dot).
- Idempotent, restart-safe background work; no data loss on container stop.
- Sensible empty and error states (no active meals, HA unreachable, impossible rules).
- Small footprint; no external cloud dependency in the core path.

## 9. Deferred: Microsoft To Do sync (phase 2)

Possible via Microsoft Graph To Do endpoints (`Tasks.ReadWrite`, `offline_access`), with a one-time
device-code sign-in for a personal account, a stored refresh token that must be kept alive (reported to expire
after ~90 days unused, so sync at least weekly), and a task-id mapping to avoid duplicates. Not in v1, but
**give shopping items stable ids from the start** so this can be added without a data-model change. Verify the
current Graph/personal-account limits before designing it.

## 10. Open questions for the OpenSpec process

1. Category thresholds: confirm ≥5 `verde` and ≤2 `rojo` per week (invented in the mockup, not stated by the owner).
2. Keep the **borrador → confirmar** step and **fijar** (both proposed by Claude, not requested)? Drop if unwanted.
3. Announcement timing: fixed 21:30 the evening before, editable per meal — correct? Grace window for missed ones?
4. Meal times (14:00/14:30 and 21:00) and prep time: only needed if announcements stay "day before"; is `prep time` still wanted at all?
5. Who can edit the meal list — everyone on the LAN, or admin-only behind an access list?
6. Initial meal data: where does the first closed list come from (hand entry, import file, seed in repo)?
7. SQLite backup strategy: stop-list vs `VACUUM INTO`.
8. History retention for "last served" and past menus.
9. Month/season handling for meals without a season (all year).
10. Exact label wording for the red category ("poco saludable") and the other UI strings.
