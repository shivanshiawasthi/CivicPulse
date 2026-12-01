import os
from pathlib import Path


APP_ENV = os.getenv("APP_ENV", "development").strip().lower()
IS_PRODUCTION = APP_ENV == "production"
ROOT_DIR = Path(__file__).resolve().parents[2]
DEFAULT_DATABASE = ROOT_DIR / "Database" / "civicpulse.db"
DATABASE_URL = os.getenv("CIVICPULSE_DATABASE_URL", f"sqlite:///{DEFAULT_DATABASE.as_posix()}")
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql+psycopg://", 1)
elif DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+psycopg://", 1)

DEFAULT_UPLOAD_DIR = ROOT_DIR / "Database" / "uploads"
UPLOAD_DIR = Path(os.getenv("CIVICPULSE_UPLOAD_DIR", str(DEFAULT_UPLOAD_DIR))).resolve()
FRONTEND_DIST_DIR = Path(os.getenv("FRONTEND_DIST_DIR", str(ROOT_DIR / "Frontend" / "dist"))).resolve()

raw_origins = os.getenv("CORS_ORIGINS", "")
if raw_origins.strip():
    CORS_ORIGINS = [origin.strip().rstrip("/") for origin in raw_origins.split(",") if origin.strip()]
elif IS_PRODUCTION:
    CORS_ORIGINS = []
else:
    CORS_ORIGINS = ["http://localhost:5173", "http://127.0.0.1:5173"]

SECRET_KEY = os.getenv("CIVICPULSE_SECRET_KEY", "")
if IS_PRODUCTION and len(SECRET_KEY) < 32:
    raise RuntimeError("CIVICPULSE_SECRET_KEY must contain at least 32 characters in production.")
if not SECRET_KEY:
    SECRET_KEY = "local-development-only-change-this-secret"