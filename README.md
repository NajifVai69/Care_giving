# CareConnect — Caregiver Finder

A mobile-friendly web app to **find, filter, and manage caregivers**. Built for the HCCL task.

A client in, say, **Gulshan** can filter the caregiver list to available nurses in Gulshan with one tap.
Caregivers can log in and **toggle their own availability**. Admins upload the source **Excel sheet**,
manage caregivers, and see incoming care requests.

## Tech stack

| Layer    | Choice                          | Why                                            |
|----------|---------------------------------|------------------------------------------------|
| Frontend | React + Vite                    | Fast, simple, mobile-first                     |
| Backend  | Node.js + Express               | Small REST API                                 |
| Storage  | JSON file (`server/data.json`)  | Zero native deps — runs anywhere instantly\*   |
| Excel    | `xlsx`                          | Parse uploaded `.xlsx/.xls/.csv`               |

\* The original plan used SQLite. `better-sqlite3` needs a native compile that failed in this
environment (no prebuilt binary for the Node patch + no working compiler), so the data layer is a
tiny JSON store with the **same function API** (`server/store.js`). To switch to real SQLite/Postgres
later, only the bodies of those functions change — nothing else.

## Three roles

| Role          | Can do                                                            | Login                        |
|---------------|------------------------------------------------------------------|------------------------------|
| **Client**    | Browse & filter caregivers, submit a care request                | none                         |
| **Caregiver** | Log in, toggle own availability                                  | phone + PIN                  |
| **Admin**     | Upload Excel, add/edit/delete caregivers, view requests          | password (`admin123`)        |

---

## Run it locally

You need **two terminals** (backend + frontend).

### 1. Backend (port 4000)

```bash
cd server
npm install
npm run seed          # load 8 sample caregivers  (run this while the server is STOPPED)
npm run sample-excel  # optional: create sample-caregivers.xlsx to test the upload
npm start             # http://localhost:4000
```

### 2. Frontend (port 5173)

```bash
cd client
npm install
npm run dev           # http://localhost:5173  — open this in your browser
```

Vite proxies `/api/*` to the backend automatically, so no extra config is needed in dev.

### Demo credentials
- **Admin** password: `admin123`
- **Caregiver** login: phone `01710000001`, PIN `1234` (every seeded caregiver uses PIN `1234`)

> **Note on the JSON store:** the server loads `data.json` into memory on startup and writes it back on
> every change. Run `npm run seed` only while the server is **stopped**, then start it — otherwise a
> running server's in-memory copy will overwrite the fresh seed.

---

## Excel format

The admin **Upload** accepts `.xlsx`, `.xls`, or `.csv`. Headers are case-insensitive:

| name         | age | gender | type         | location | phone       | pin  | available |
|--------------|-----|--------|--------------|----------|-------------|------|-----------|
| Ayesha Rahman| 34  | Female | Nurse        | Gulshan  | 01710000001 | 1234 | yes       |

`available` accepts `yes/no`, `1/0`, `true/false`, or `busy`. On upload you choose **Replace all** or
**Add to existing**.

---

## API reference

| Method | Path                                   | Auth       | Purpose                              |
|--------|----------------------------------------|------------|--------------------------------------|
| POST   | `/api/auth/admin`                      | —          | Admin login → token                  |
| POST   | `/api/auth/caregiver`                  | —          | Caregiver login → token              |
| GET    | `/api/caregivers?location=&type=&gender=&available=&q=` | — | Filtered list           |
| GET    | `/api/filters`                         | —          | Distinct locations/types/genders     |
| POST   | `/api/caregivers`                      | admin      | Create                               |
| PUT    | `/api/caregivers/:id`                  | admin      | Update                               |
| DELETE | `/api/caregivers/:id`                  | admin      | Delete                               |
| PATCH  | `/api/caregivers/:id/availability`     | caregiver/admin | Toggle availability (own row only) |
| POST   | `/api/upload?replace=true|false`       | admin      | Import Excel                         |
| POST   | `/api/requests`                        | —          | Client submits a care request        |
| GET    | `/api/requests`                        | admin      | List requests                        |

---

## Deploy (free tier)

### Backend → Render
1. Push this repo to GitHub.
2. Render → **New Web Service** → pick the repo, root directory `server`.
3. Build: `npm install` · Start: `npm start`.
4. Add env var `ADMIN_PASSWORD` (don't keep the demo default in production).
5. Copy the service URL, e.g. `https://care-api.onrender.com`.

> Render's free disk is **ephemeral** — `data.json` resets on redeploy/sleep. Fine for a demo. For
> persistence, attach a Render Disk or move `store.js` to a hosted DB (e.g. Render Postgres / Neon).

### Frontend → Vercel
1. Vercel → **Import Project** → root directory `client`.
2. Framework preset: **Vite** (build `npm run build`, output `dist`).
3. Add env var `VITE_API_URL` = your Render backend URL.
4. Deploy.

---

## Production hardening (what I'd do next)
- Hash passwords/PINs (bcrypt) and issue real **JWTs** instead of in-memory tokens.
- Move storage to **Postgres** (swap `store.js` only).
- Validate uploads (size/row caps) and request inputs with a schema (zod).
- Add caregiver self-signup + an admin approval queue.
- Pagination / map view for large caregiver lists.

## Project layout
```
caregiving/
├── server/            Express API + JSON store
│   ├── index.js       routes
│   ├── store.js       data layer (swap for SQL later)
│   ├── auth.js        token auth + role middleware
│   ├── seed.js        sample data
│   └── make-sample-excel.js
└── client/            React + Vite app
    └── src/
        ├── App.jsx            role tabs
        ├── api.js             API client
        └── pages/             ClientView · CaregiverView · AdminView
```
