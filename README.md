# VAANI

VAANI — **Voice Assistant for Accessible Neighbourhood Issue Reporting** — is a voice-first civic complaint prototype for Indian citizens. It recognizes a problem in the browser, uses a local rule-based classifier, routes the complaint to a department, registers it in PostgreSQL, and supports ticket tracking and status updates.

## Public Repository Status

This repository is ready to be committed and published. It has not been published until you create and push the GitHub repository yourself.

## Features

- Mobile-first English and Kannada voice reporting with a bilingual interface, Web Speech API, and SpeechSynthesis
- Typed fallback when microphone or speech recognition is unavailable
- English and Kannada language selection for the interface and voice input
- Rule-based English and Kannada classification for roads, water, garbage, drains, and streetlights
- Editable complaint review and explicit confirmation before registration
- PostgreSQL-backed registration and unique `VN-XXXX` ticket IDs
- Receipt, status timeline, status lookup, and demo administration dashboard
- Docker Compose startup with health checks and persistent database storage

## Technology Stack

- React 18, Vite, JavaScript, CSS
- Node.js 20, Express
- PostgreSQL 16, `pg`
- Docker Compose and Nginx
- Browser Web Speech API / SpeechSynthesis

## Architecture

```text
Browser -> Nginx :8080 -> React /api proxy -> Express :3000 -> PostgreSQL :5432
```

## Folder Structure

```text
client/                 React application and Nginx image
server/src/             Express API, controllers, routes, classifier
server/src/config/      PostgreSQL pool configuration
database/init.sql       PostgreSQL schema and seed records
docker-compose.yml      Complete local application stack
.env.example            Safe demonstration defaults
```

## Prerequisites

- Docker Desktop or Docker Engine with Docker Compose
- A modern browser (Chrome or Edge recommended for speech recognition)
- Git

## Run from a GitHub Clone

```bash
git clone <YOUR-PUBLIC-REPOSITORY-URL>
cd <repository-folder>
docker compose up --build
```

Open **http://localhost:8080**.

To run in the background:

```bash
docker compose up --build -d
docker compose logs -f
```

To stop and remove containers while keeping complaint data:

```bash
docker compose down
```

To reset seeded and registered data:

```bash
docker compose down -v
docker compose up --build
```

The `.env` file is optional. Docker Compose contains safe demo defaults. Optional `.env` values are shown in `.env.example`.

## API Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Backend and database health |
| POST | `/api/complaints/classify` | Classify a complaint description |
| POST | `/api/complaints` | Register a confirmed complaint |
| GET | `/api/complaints` | Administrative complaint list |
| GET | `/api/complaints/:ticketId` | Retrieve a complaint |
| PATCH | `/api/complaints/:ticketId/status` | Update complaint status |

## Demo Ticket IDs

- `VN-4082` — Garbage — Gandhi Chowk — In Progress
- `VN-1045` — Damaged Roads — MG Road — Assigned
- `VN-7721` — Water Supply — Indiranagar — Resolved

## Local Development

Frontend:

```bash
cd client
npm install
npm run dev
```

Backend:

```bash
cd server
npm install
npm run dev
```

PostgreSQL must be running and environment variables must match it.

## Testing and Verification

Run syntax/build checks when dependencies are available:

```bash
cd client && npm install && npm run build
cd ../server && npm install && npm run check
```

Docker validation:

```bash
docker compose config
docker compose up --build
curl http://localhost:8080/api/health
```

Code-size verification counts original source, configuration, SQL, and documentation while excluding dependencies and builds:

```bash
find client/src server/src database -type f | xargs wc -l
```

On Windows PowerShell, use:

```powershell
Get-ChildItem client/src,server/src,database -Recurse -File | Get-Content | Measure-Object -Line
```

## Known Limitations

- Classification is rule-based; confidence values are demonstration estimates, not measured model accuracy.
- Browser speech recognition support varies. It may require internet connectivity and a supported browser.
- Kannada speech recognition and voice output depend on browser support and installed speech voices; select English or Kannada explicitly.
- GPS location is not inferred or requested automatically.
- The administration dashboard is intentionally unsecured for demonstration and is not suitable for production government use.

## Database

Docker initializes `database/init.sql` only on first creation of the `vaani_postgres` volume. Data persists through normal `docker compose down`. The database port is not published outside the Docker network.

## Disclaimer

VAANI is a hackathon prototype. It is not connected to any official government complaint system and must not be presented as evidence of filing an official municipal complaint.

## Publish to GitHub

```bash
git init
git add .
git commit -m "Build VAANI voice civic complaint prototype"
git branch -M main
git remote add origin <YOUR-GITHUB-REPOSITORY-URL>
git push -u origin main
```
