# Caregiver Finder — Complete Guide

A web app where clients request caregivers, admins manage those requests and assign caregivers, and caregivers update their own availability. All data is stored in a single Excel file (`data.xlsx`).

---

## Table of Contents

1. [How the App Works](#1-how-the-app-works)
2. [Folder Structure](#2-folder-structure)
3. [The Backend — Server](#3-the-backend--server)
4. [The Frontend — Client](#4-the-frontend--client)
5. [How the Three Roles Work](#5-how-the-three-roles-work)
6. [How the Excel Database Works](#6-how-the-excel-database-works)
7. [Upload to GitHub](#7-upload-to-github)
8. [Deploy Online](#8-deploy-online)

---

## 1. How the App Works

Think of it as three separate people using the same website:

```
CLIENT          →  fills a request form (name, location, service type)
                         ↓
ADMIN           →  sees the request, searches for a matching caregiver,
                   assigns them, and marks the job done
                         ↓
CAREGIVER       →  logs in and toggles their own availability on/off
```

The website talks to a backend server that reads and writes to `data.xlsx`.
No external database is needed — everything lives in that one Excel file.

---

## 2. Folder Structure

```
caregiving/
│
├── server/              ← Node.js backend (the API)
│   ├── index.js         ← All API routes (the "menu" of what the server can do)
│   ├── store.js         ← Reads/writes data.xlsx (the database layer)
│   ├── auth.js          ← Login logic, tokens
│   ├── seed.js          ← Fills data.xlsx with sample caregivers
│   ├── data.xlsx        ← The actual database (Excel file)
│   └── package.json     ← Server dependencies list
│
├── client/              ← React frontend (the website)
│   ├── src/
│   │   ├── App.jsx          ← Main app, tab switching between the 3 roles
│   │   ├── api.js           ← All fetch calls to the backend in one place
│   │   ├── pages/
│   │   │   ├── ClientView.jsx    ← Request form for clients
│   │   │   ├── AdminView.jsx     ← Full admin panel
│   │   │   └── CaregiverView.jsx ← Availability toggle for caregivers
│   │   ├── components/
│   │   │   └── CaregiverCard.jsx ← Reusable caregiver info card
│   │   └── styles.css       ← All visual styling
│   └── package.json     ← Frontend dependencies list
│
├── .gitignore           ← Files NOT to upload to GitHub
├── README.md
└── GUIDE.md             ← This file
```

---

## 3. The Backend — Server

The backend is built with **Node.js + Express**. Think of it as a waiter:
- The frontend (website) places an order (makes a request)
- The backend (waiter) goes to the kitchen (`store.js`), gets the data, and brings it back

### Key files

#### `index.js` — The Routes
This is the "menu" of everything the server can do. Every URL the frontend can call is defined here.

| Method | URL | Who can use it | What it does |
|--------|-----|---------------|--------------|
| POST | `/api/auth/admin` | Anyone | Admin login with password |
| POST | `/api/auth/caregiver` | Anyone | Caregiver login with phone + PIN |
| GET | `/api/caregivers` | Anyone | Get list of caregivers (with filters) |
| GET | `/api/filters` | Anyone | Get dropdown options (locations, types) |
| POST | `/api/caregivers` | Admin only | Add a new caregiver |
| PUT | `/api/caregivers/:id` | Admin only | Edit a caregiver |
| DELETE | `/api/caregivers/:id` | Admin only | Delete a caregiver |
| PATCH | `/api/caregivers/:id/availability` | Admin + Caregiver | Toggle availability |
| POST | `/api/upload` | Admin only | Upload an Excel file of caregivers |
| POST | `/api/requests` | Anyone | Submit a care request |
| GET | `/api/requests` | Admin only | See all requests |
| PATCH | `/api/requests/:id` | Admin only | Assign caregiver / mark done |
| GET | `/api/assignments` | Admin only | See all active assignments |

#### `store.js` — The Database Layer
Instead of a real database like MySQL, this project uses `data.xlsx` as the database.
- On startup it reads `data.xlsx` into memory
- Every time data changes (add, edit, delete), it writes back to `data.xlsx`
- The Excel file has 3 sheets: **Caregivers**, **Requests**, **Meta**

#### `auth.js` — Login System
Uses simple tokens (like a temporary ID card). When you log in:
1. Server checks your password/PIN
2. If correct, generates a random token and gives it to you
3. You send that token with every request so the server knows who you are
4. Tokens are stored in memory — they reset when the server restarts

---

## 4. The Frontend — Client

Built with **React + Vite**. Think of it as the actual website the user sees in the browser.

### Key files

#### `App.jsx` — The Main Shell
Shows a header and three tabs (Client / Caregiver / Admin). Clicking a tab switches which page is shown.

#### `api.js` — Talks to the Backend
Every time the website needs data (e.g. load caregivers, submit a request), it calls a function in `api.js`. This keeps all backend communication in one place.

```
Browser → api.js → fetch() → Backend server → data.xlsx
```

#### `pages/ClientView.jsx` — Client Page
A simple form with:
- Name, phone number
- Location dropdown (loaded from backend)
- Service type dropdown (loaded from backend)
- Notes text box
- Submit button → sends request to `/api/requests`

#### `pages/AdminView.jsx` — Admin Page
Three inner tabs:
- **Requests** — all client requests, with Find Match / Assign / Mark Done buttons
- **Assignments** — shows which caregiver is assigned to which client
- **Caregivers** — search, add, edit, delete caregivers, upload Excel

#### `pages/CaregiverView.jsx` — Caregiver Page
Login with phone + PIN, then a single toggle button to set themselves Available or Busy.

---

## 5. How the Three Roles Work

### Client
1. Opens the website
2. Clicks the **Client** tab
3. Fills in the form — name, phone, location, what service they need, any notes
4. Hits **Submit request**
5. Done — they get a confirmation message. They do NOT see any caregivers.

### Admin
1. Clicks the **Admin** tab
2. Logs in with password (`admin123` by default)
3. Goes to **Requests** tab — sees all submitted requests
4. Clicks **Find match →** on a request
   - Auto-switches to Caregivers tab
   - Filters are pre-filled with that request's location and service type
   - Matching available caregivers appear instantly
5. Clicks **Assign to [Client Name]** on a caregiver card
   - Request status changes to **Assigned**
   - Caregiver's name is saved against that request
6. Once the job is done, clicks **Mark as Done ✓**
   - Request status changes to **Done**
7. Can also check **Assignments** tab to see all active caregiver-client pairings

### Caregiver
1. Clicks the **Caregiver** tab
2. Logs in with phone number + PIN (default PIN: `1234`)
3. Sees their profile and a toggle button
4. Clicks **Set as Busy** or **Set as Available**
5. This updates their row in `data.xlsx` immediately

---

## 6. How the Excel Database Works

`data.xlsx` has 3 sheets:

### Sheet 1: Caregivers
| id | name | age | gender | type | location | phone | pin | available |
|----|------|-----|--------|------|----------|-------|-----|-----------|
| 1 | Ayesha Rahman | 34 | Female | Nurse | Gulshan | 01710000001 | 1234 | 1 |

- `available`: `1` = available, `0` = busy

### Sheet 2: Requests
| id | status | client_name | client_phone | location | type | notes | assigned_caregiver_id | assigned_caregiver_name | created_at |
|----|--------|-------------|--------------|----------|------|-------|-----------------------|------------------------|------------|
| 1 | assigned | Rahim Mia | 017... | Gulshan | Nurse | ... | 1 | Ayesha Rahman | 2026-06-07... |

- `status`: `pending` → `assigned` → `done`

### Sheet 3: Meta
Stores the next available ID numbers so IDs never repeat.

### Uploading a new Excel file
Admin can upload a `.xlsx` file from the browser. The columns must be named:
`name`, `age`, `gender`, `type`, `location`, `phone`, `pin`, `available`

The available column accepts: `1`, `yes`, `true` for available — and `0`, `no`, `false`, `busy` for not available.

---

## 7. Upload to GitHub

### First time — create the repo

**Step 1:** Go to [github.com](https://github.com) → click **New repository**
- Give it a name e.g. `caregiver-finder`
- Keep it **Public** or **Private** (your choice)
- Do NOT check "Add README" (we already have one)
- Click **Create repository**

**Step 2:** Open terminal in the `caregiving` folder and run:

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/caregiver-finder.git
git push -u origin main
```

> Replace `YOUR_USERNAME` with your actual GitHub username.

### After making changes — push updates

```bash
git add .
git commit -m "describe what you changed"
git push
```

---

## 8. Deploy Online

We use two free services:
- **Render** — hosts the backend (Node.js server)
- **Vercel** — hosts the frontend (React website)

---

### Part A — Deploy Backend on Render

**Step 1:** Go to [render.com](https://render.com) → Sign up (use GitHub login)

**Step 2:** Click **New** → **Web Service**

**Step 3:** Connect your GitHub repo (`caregiver-finder`)

**Step 4:** Fill in the settings:

| Field | Value |
|-------|-------|
| Name | `caregiver-api` (anything you like) |
| Root Directory | `server` |
| Runtime | `Node` |
| Build Command | `npm install` |
| Start Command | `npm start` |

**Step 5:** Add an environment variable:
- Key: `ADMIN_PASSWORD`
- Value: choose a strong password (e.g. `mySecurePass2024`)

**Step 6:** Click **Create Web Service**

Wait 2–3 minutes. Render gives you a URL like:
```
https://caregiver-api.onrender.com
```
Copy this URL — you need it for the frontend.

> **Note:** On the free plan, the server "sleeps" after 15 minutes of no use. The first request after sleep takes ~30 seconds to wake up. This is normal.

> **Note:** `data.xlsx` resets every time Render redeploys because free tier has no persistent disk. For a real production app, switch to a proper database like PostgreSQL (Render offers one free).

---

### Part B — Deploy Frontend on Vercel

**Step 1:** Go to [vercel.com](https://vercel.com) → Sign up (use GitHub login)

**Step 2:** Click **Add New** → **Project**

**Step 3:** Import your GitHub repo (`caregiver-finder`)

**Step 4:** Fill in the settings:

| Field | Value |
|-------|-------|
| Root Directory | `client` |
| Framework Preset | Vite |
| Build Command | `npm run build` |
| Output Directory | `dist` |

**Step 5:** Add an environment variable:
- Key: `VITE_API_URL`
- Value: your Render backend URL e.g. `https://caregiver-api.onrender.com`

**Step 6:** Click **Deploy**

Wait 1–2 minutes. Vercel gives you a URL like:
```
https://caregiver-finder.vercel.app
```

That is your live website. Share it with anyone.

---

### After deploying — pushing updates

Every time you push code to GitHub, both Render and Vercel will **automatically redeploy**. You don't need to do anything extra.

```bash
# make your changes, then:
git add .
git commit -m "what I changed"
git push
```
Both services pick up the change within 2–3 minutes.

---

## Quick Reference

| Thing | Value |
|-------|-------|
| Frontend (local) | http://localhost:5173 |
| Backend (local) | http://localhost:4000 |
| Admin password | `admin123` (change in production!) |
| Caregiver PIN | `1234` (default) |
| Database file | `server/data.xlsx` |
| Backend host | Render (free) |
| Frontend host | Vercel (free) |
