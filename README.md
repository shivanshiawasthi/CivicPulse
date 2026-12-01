# CivicPulse

CivicPulse is a community civic-issue reporting prototype. Residents can submit an issue with a category, description, optional photos, and optional GPS coordinates; nearby reports of the same category are grouped into one public issue that can be tracked by its issue number.

## Stack

- Frontend: React 19, React Router, Vite, and plain CSS
- Backend: Python 3.10+, FastAPI, and SQLAlchemy
- Local persistence: SQLite
- Evidence uploads: local files under `Database/uploads/`

The frontend and API are separate applications. Vite proxies `/api` and `/uploads` to the local FastAPI server during development.

## Run locally (Windows PowerShell)

From the repository root, create and activate a virtual environment, then install the Python requirements:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

Start the API in one terminal:

```powershell
python -m uvicorn Backend.app.main:app --reload --port 8000
```

Install and start the frontend in a second terminal:

```powershell
cd Frontend
npm install
npm run dev
```

Open the Vite URL printed in the terminal. The API health check is at `http://127.0.0.1:8000/api/health`, and interactive API docs are at `http://127.0.0.1:8000/docs`.

## Verify

```powershell
# From the repository root, with the virtual environment active
python -m pytest

# From Frontend/
npm run build
npm run lint
```

## Deploy on Render

The repository includes a Render blueprint (`render.yaml`) and a multi-stage `Dockerfile`. The blueprint provisions a PostgreSQL database, generates `CIVICPULSE_SECRET_KEY`, mounts persistent storage for uploads, and runs Alembic migrations before deploying the web service. The API serves the built Vite app from the same origin, so production browser requests do not need cross-origin configuration.

1. Push this repository to a Git provider and create a new Render Blueprint from it.
2. Review the generated web service/database and approve provisioning. The blueprint uses paid persistent resources; confirm the current plan and pricing in Render before creating them.
3. Wait for the image build, migration, and health check to complete. The service health check is `/api/health`.
4. Configure a custom domain and HTTPS in Render if required. Keep `APP_ENV=production` and rotate `CIVICPULSE_SECRET_KEY` only with a planned token invalidation.

For a different host, build `Dockerfile`, provide `APP_ENV=production`, `CIVICPULSE_DATABASE_URL` (PostgreSQL), a random secret of at least 32 characters in `CIVICPULSE_SECRET_KEY`, and persistent `CIVICPULSE_UPLOAD_DIR`; then run `python -m alembic upgrade head` before starting `uvicorn Backend.app.main:app --host 0.0.0.0 --port 8000`. Configure `CORS_ORIGINS` only when the browser app is hosted on another origin. The production app intentionally does not create database tables at startup.

Uploads are still served publicly by URL and stored on the configured persistent disk. For public deployment, ensure images contain no sensitive information; a production privacy policy, moderation, rate limiting, malware scanning, and managed object storage remain necessary before broad public use.

## Current API

- `POST /api/auth/register`: create a citizen account and return a bearer token
- `POST /api/auth/login`: validate credentials and return a bearer token
- `GET /api/auth/me`: return the signed-in citizen; requires `Authorization: Bearer <token>`
- `POST /api/reports`: create a report, optionally attach up to three images and GPS coordinates
- `GET /api/clusters`: list public issues; accepts an optional `search` query
- `GET /api/clusters/{issue_id}`: retrieve an issue for tracking
- `GET /api/dashboard/stats`: read aggregate issue/report counts

Nearby reports are grouped by category within 120 metres when both reports have GPS coordinates. This is a deterministic prototype rule, not AI classification. Reports without coordinates create separate issues.

## Prototype boundaries

This is a local development MVP, not a production civic-services deployment. JWT signing uses a local-only fallback secret; set `CIVICPULSE_SECRET_KEY` to a strong random secret before any shared deployment. Browser tokens are stored in local storage. Authority status updates, notifications, durable object storage, moderation, rate limiting, and production database migrations still need to be implemented before public deployment. Do not expose the development API or uploaded files to the public internet as-is.
