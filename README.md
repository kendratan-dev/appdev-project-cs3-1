# Kalinga Queue

Clinic appointment scheduling, live queue tracking, and consultation status management built for **ADET 1** (BSCS 3-1), featuring a rule-based **Smart Queue Wait-Time & Priority Estimator**.

## What It Does

- **Guided Two-Step Intake:** Collects patient demographics, formats addresses, computes age from birthdates, requires guardian details for minors, checks slot availability, and generates formatted patient IDs (`PT-2026-11-001`).
- **Wait-Time & Priority Estimation:** Evaluates age brackets and visit reasons (such as acute symptoms vs. routine checkups) to assign `Routine`, `Priority`, or `Urgent` tags alongside estimated waiting times from active queue volume and average visit duration.
- **Separate Queue & Records Views:** Keeps live waiting/active consultation tracking distinct from searchable and filterable visit history.
- **Consultation State Flow:** Moves visits through `Scheduled`, `In Progress`, and `Completed` with persistence backed by Supabase.

## Repository Structure

```text
appdev-project-cs3-1/
├── backend/     # Node.js / Express REST API
└── frontend/    # Next.js web application
```

## Architecture & Stack

| Layer | Technology | Hosting |
| :--- | :--- | :--- |
| Frontend | Next.js (`frontend/`) | Vercel |
| Backend API | Node.js, Express (`backend/`) | Render |
| Database | PostgreSQL | Supabase |

## Local Setup

### 1. Backend (`backend/`)

Install dependencies and configure environment variables in `backend/.env` (do not commit real secrets or credentials):

```bash
cd backend
npm install
npm run dev
```

*(If your backend uses `npm start` or `node index.js` / `server.js` instead of `npm run dev`, use that script.)*

### 2. Frontend (`frontend/`)

In a separate terminal, install dependencies and configure environment variables in `frontend/.env.local` (such as your backend API URL):

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` in your browser to view the application.

## Live Deployment

- **Web App:** https://appdev-project-cs3-1.vercel.app
- **API & Database:** Deployed on Render and Supabase 

## Project Info

- **Course:** Application Development and Emerging Technologies (ADET 1)
- **Instructor:** Ma’am Ceilo Gabotero
- **Author:** Kendra Shanice Tan (BSCS 3-1)