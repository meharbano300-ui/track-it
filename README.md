# Track IT · Asset Management System

A warehouse asset-tracking web application. Operators register assets (ID, category, Photograph, History), every device on the network can search and view them, and scanners / ERP systems can send records automatically through the same API.

**Stack:** React 19 + Vite · Node.js + Express 4 · MongoDB + Mongoose · Multer (uploads) · Server-Sent Events (live updates)

![dashboard](screenshots/1-dashboard-desktop.png)

## Features

| Area | What it does |
|---|---|

| **Overview** | Live totals, category donut, 14-day activity chart, status breakdown, live feed |
| **All Assets** | Table or photo grid, search by Asset ID, filters (category, status and source), sorting, CSV export |

| **Overview** | Live totals, category donut, 14-days activity chart, status breakdown, live feed |
| **All Assets** | Table or photo grid, search by Asset ID, filters (category, status, source), sorting, CSV export |

| **Photo Gallery** | Browse photographs grouped by category |
| **Add Asset** | Form with Asset ID, category, photograph, status, location, notes |
| **Asset detail** | Photo, QR code, print label (80×40 mm), edit and delete |
| **Automation** | `POST /api/ingest` for scanners / ERP / IoT, API-key protection, ingest log, test-scan button |
| **Activity Log** *(new)* | Audit trail of every create / edit / delete, searchable and filterable; survives deletion of the asset |
| **Profile** *(new)* | Editable name, role, email, phone, department, bio and photo, saved in the database |
| **Professional header** *(new)* | Page icon, title and subtitle, date, record book, live DB status, refresh and user menu |

## What is stored in MongoDB

The database is `asset_management`. It now holds **four collections**:

| Collection | Model | Contents |
|---|---|---|
| `assets` | `models/Asset.js` | Asset ID, category, status, location, notes, source, **photograph (binary)** |
| `ingestlogs` | `models/IngestLog.js` | One row per automated request (source, created / duplicates / failed). Auto-deleted after 30 days |
| `activitylogs` *(new)* | `models/ActivityLog.js` | Audit trail: action, asset ID, category, source, detail, time |
| `profiles` *(new)* | `models/Profile.js` | Administrator profile: name, role, email, phone, department, bio, photo |

Yes, any other data (users, locations, bio, etc.) can be stored the same way: add a model in `backend/src/models/`, a controller function and a route.

## What changed in this version

**Backend**
- New models `ActivityLog` and `Profile`; indexes are created at startup in `config/db.js`.
- `createRecord`, `update` and `remove` now write an activity row (non-blocking: a logging failure never breaks the main operation).
- New endpoints: `GET /api/activity`, `GET /api/profile`, `PUT /api/profile`, `GET /api/profile/photo`.

**Frontend**
- Redesigned top bar (`App.jsx`, styles at the end of `App.css`): gradient icon tile, breadcrumb with page subtitle, date chip, user chip that opens the profile editor, gradient accent line.
- New page `components/Activity.jsx` and dialog `components/ProfileModal.jsx`; new sidebar entry **Activity Log**.
- `api.js` gained `getActivity`, `getProfile`, `saveProfile`.
- The production build in `frontend/dist` was rebuilt.

Existing features, endpoints and data are unchanged. Old databases work as they are (new collections are created automatically).

## Run with Docker (recommended)

```bash
# optional: cp .env.example .env  and set INGEST_API_KEY
docker compose up --build -d
docker compose logs -f app
```

Open `http://localhost:5000`, or `http://SERVER-IP:5000` from any phone / PC on the same network (allow TCP 5000 in the firewall). Data lives in a Docker volume; **never run `docker compose down -v`** unless you want to erase everything.

## Run without Docker

Requires **Node.js 20.19+** and **MongoDB 7+** on `127.0.0.1:27017`.

```bash
cd frontend && npm install && npm run build
cd ../backend && npm install
cp .env.example .env        # edit MONGO_URI / INGEST_API_KEY if needed
npm start                   # API + UI on http://localhost:5000
```

Development: `cd backend && npm run dev` and `cd frontend && npm run dev` (UI on :5173, proxies `/api`).

## Automated data

`POST /api/ingest` accepts one record, an array, or `{ "source": "erp", "assets": [...] }` (max 500). Existing IDs are skipped and reported as duplicates, so clients can retry safely. If `INGEST_API_KEY` is set, send it in the `x-api-key` header.

```bash
curl -X POST http://SERVER:5000/api/ingest -H "Content-Type: application/json" -H "x-api-key: YOUR_KEY" \
  -d '{"source":"erp","assets":[{"assetId":"ERP-2001","category":"Computer","location":"Rack 3"}]}'
```

Simulator: `cd backend && npm run simulate` (options: `--batch 25`, `--url`, `--key`, `--source`). Set `ENABLE_DEMO_TOOLS=false` in production to hide the test-scan button.

## REST API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/assets?search=&category=&source=&status=` | List records (newest first) |
| GET | `/api/assets/:assetId` | One record |
| GET | `/api/assets/:assetId/photo` | Photograph |
| POST | `/api/assets` | Create (`multipart/form-data`) |
| PATCH | `/api/assets/:assetId` | Edit / replace photo |
| DELETE | `/api/assets/:assetId` | Delete |
| POST | `/api/ingest` | Automated / bulk ingestion (API key) |
| GET | `/api/gallery` | Categories with counts and cover photo |
| GET | `/api/stats` | Totals, categories, statuses |
| GET | `/api/automation` | Sources, ingest log, key status |
| POST | `/api/automation/demo-scan` | Demo scanner record |
| GET | `/api/activity?search=&action=` | Audit trail |
| GET / PUT | `/api/profile` | Read / update profile (PUT is `multipart/form-data`) |
| GET | `/api/profile/photo` | Profile photo |
| GET | `/api/export.csv` | CSV export |
| GET | `/api/events` | Server-Sent Events stream |
| GET | `/api/health` | Database status |

## Project structure

```
backend/   src/{server.js, events.js, config/db.js, models/, routes/, controllers/, middleware/}
           scripts/simulator.js
frontend/  src/{App.jsx, App.css, api.js, components/}
docker-compose.yml, Dockerfile, screenshots/
```

Layers are separated (routes → controllers → models), so a new feature only needs a model, a controller function and a route.

## Screenshots

| | |
|---|---|
| ![](screenshots/2-top-bar-record-book.png) | ![](screenshots/3-search-by-asset-id.png) |
| ![](screenshots/4-photo-grid-desktop.png) | ![](screenshots/5-record-detail-desktop.png) |
| ![](screenshots/6-add-form-desktop.png) | ![](screenshots/8-automation.png) |

- Updated documentation

---

## 🤝 Contribution Guidelines

Contributions are welcome!

If you want to improve this project:

1. Create a new branch for your changes.
2. Make meaningful improvements to the code or documentation.
3. Test your changes before submitting.
4. Open a Pull Request for review.
5. Provide a clear description of your changes.

Thank you for contributing to Track-It!

---

## 🐛 Reporting Issues

If you encounter a bug or unexpected behavior:

1. Check whether the issue has already been reported.
2. Provide a clear description of the problem.
3. Include steps to reproduce the issue.
4. Share relevant screenshots or error messages.
5. Describe the expected behavior.

Your feedback helps improve Track-It!


