import math
import uuid
import warnings
from io import BytesIO
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated

from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse
from PIL import Image, UnidentifiedImageError
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from .database import Base, engine, get_db
from .auth import router as auth_router
from .config import APP_ENV, CORS_ORIGINS, FRONTEND_DIST_DIR, IS_PRODUCTION, UPLOAD_DIR
from .models import CitizenReport, IssueCluster
from .schemas import ClusterOut, DashboardStats, ReportCreated


MAX_IMAGE_BYTES = 8 * 1024 * 1024
MAX_IMAGES = 3
MAX_IMAGE_PIXELS = 40_000_000
MAX_REQUEST_BYTES = MAX_IMAGES * MAX_IMAGE_BYTES + 1024 * 1024
ALLOWED_IMAGE_TYPES = {
    "image/jpeg": ("JPEG", ".jpg"),
    "image/png": ("PNG", ".png"),
    "image/webp": ("WEBP", ".webp"),
}
ALLOWED_CATEGORIES = {"roads", "waste", "water", "lighting", "public-space", "other"}
DUPLICATE_RADIUS_METERS = 120
MAX_CLUSTER_CANDIDATES = 500


@asynccontextmanager
async def lifespan(_: FastAPI):
    try:
        Base.metadata.create_all(bind=engine)
    except Exception as error:
        raise RuntimeError("Database is reachable but CivicPulse tables could not be created.") from error
    yield


app = FastAPI(title="CivicPulse API", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(auth_router)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR, check_dir=False), name="uploads")


@app.middleware("http")
async def enforce_request_size(request: Request, call_next):
    content_length = request.headers.get("content-length")
    if content_length:
        try:
            if int(content_length) > MAX_REQUEST_BYTES:
                return JSONResponse(status_code=413, content={"detail": "Request body is too large."})
        except ValueError:
            return JSONResponse(status_code=400, content={"detail": "Invalid content length."})
    return await call_next(request)


def distance_in_meters(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    earth_radius = 6_371_000
    lat_delta = math.radians(lat2 - lat1)
    lon_delta = math.radians(lon2 - lon1)
    haversine = (
        math.sin(lat_delta / 2) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(lon_delta / 2) ** 2
    )
    return earth_radius * 2 * math.atan2(math.sqrt(haversine), math.sqrt(1 - haversine))


async def store_images(images: list[UploadFile] | None) -> tuple[list[str], list[Path]]:
    if not images:
        return [], []
    if len(images) > MAX_IMAGES:
        raise HTTPException(status_code=400, detail=f"Upload no more than {MAX_IMAGES} images.")

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    validated_images: list[tuple[bytes, str]] = []
    for image in images:
        declared_type = ALLOWED_IMAGE_TYPES.get(image.content_type or "")
        if declared_type is None:
            raise HTTPException(status_code=415, detail="Images must be JPG, PNG, or WebP.")
        contents = await image.read(MAX_IMAGE_BYTES + 1)
        if len(contents) > MAX_IMAGE_BYTES:
            raise HTTPException(status_code=413, detail="Each image must be 8 MB or smaller.")
        try:
            with warnings.catch_warnings():
                warnings.simplefilter("error", Image.DecompressionBombWarning)
                with Image.open(BytesIO(contents)) as decoded:
                    actual_format = decoded.format
                    if decoded.width * decoded.height > MAX_IMAGE_PIXELS:
                        raise HTTPException(status_code=413, detail="Image dimensions are too large.")
                    decoded.verify()
        except (UnidentifiedImageError, OSError, Image.DecompressionBombError, Image.DecompressionBombWarning):
            raise HTTPException(status_code=415, detail="One or more files are not valid images.") from None

        if actual_format != declared_type[0]:
            raise HTTPException(status_code=415, detail="Image content does not match its file type.")
        validated_images.append((contents, declared_type[1]))

    image_urls: list[str] = []
    saved_files: list[Path] = []
    try:
        for contents, extension in validated_images:
            file_path = UPLOAD_DIR / f"{uuid.uuid4().hex}{extension}"
            file_path.write_bytes(contents)
            saved_files.append(file_path)
            image_urls.append(f"/uploads/{file_path.name}")
    except OSError:
        for file_path in saved_files:
            file_path.unlink(missing_ok=True)
        raise HTTPException(status_code=503, detail="Image storage is unavailable.") from None
    return image_urls, saved_files


@app.get("/api/health")
def health(db: Session = Depends(get_db)) -> dict[str, str]:
    try:
        db.execute(select(1))
    except Exception as error:
        raise HTTPException(status_code=503, detail="Database is unavailable.") from error
    return {"status": "ok", "environment": APP_ENV}


@app.post("/api/reports", response_model=ReportCreated, status_code=201)
async def create_report(
    category: Annotated[str, Form(min_length=2, max_length=40)],
    description: Annotated[str, Form(min_length=8, max_length=2000)],
    address: Annotated[str, Form(max_length=240)] = "",
    latitude: Annotated[float | None, Form(ge=-90, le=90)] = None,
    longitude: Annotated[float | None, Form(ge=-180, le=180)] = None,
    images: Annotated[list[UploadFile] | None, File()] = None,
    db: Session = Depends(get_db),
) -> ReportCreated:
    normalized_category = category.strip().lower().replace(" ", "-")
    if normalized_category not in ALLOWED_CATEGORIES:
        raise HTTPException(status_code=422, detail="Choose a valid issue category.")
    normalized_description = description.strip()
    if len(normalized_description) < 8:
        raise HTTPException(status_code=422, detail="Description must contain at least 8 non-space characters.")
    if (latitude is None) != (longitude is None):
        raise HTTPException(status_code=422, detail="Provide both GPS coordinates or neither.")

    normalized_address = address.strip()
    if IS_PRODUCTION and engine.dialect.name == "postgresql":
        db.execute(text("SELECT pg_advisory_xact_lock(hashtext(:category))"), {"category": normalized_category})

    saved_files: list[Path] = []
    try:
        image_urls, saved_files = await store_images(images)
        cluster = None
        if latitude is not None and longitude is not None:
            latitude_delta = DUPLICATE_RADIUS_METERS / 110_000
            longitude_scale = max(abs(math.cos(math.radians(latitude))), 0.01)
            longitude_delta = min(180, latitude_delta / longitude_scale)
            candidates = db.scalars(
                select(IssueCluster)
                .where(
                    IssueCluster.category == normalized_category,
                    IssueCluster.latitude.between(latitude - latitude_delta, latitude + latitude_delta),
                    IssueCluster.longitude.between(longitude - longitude_delta, longitude + longitude_delta),
                    IssueCluster.status.not_in(["Resolved", "Closed"]),
                )
                .order_by(IssueCluster.created_at.desc())
                .limit(MAX_CLUSTER_CANDIDATES)
            ).all()
            cluster = next(
                (
                    candidate
                    for candidate in candidates
                    if distance_in_meters(latitude, longitude, candidate.latitude, candidate.longitude)
                    <= DUPLICATE_RADIUS_METERS
                ),
                None,
            )

        report_id = f"RPT-{uuid.uuid4().hex[:8].upper()}"
        if cluster is None:
            cluster = IssueCluster(
                issue_id=f"CP-{uuid.uuid4().hex[:8].upper()}",
                category=normalized_category,
                description=normalized_description,
                address=normalized_address,
                latitude=latitude,
                longitude=longitude,
                status="Pending",
                report_count=1,
            )
            db.add(cluster)
            db.flush()
            message = "Your issue was reported."
        else:
            cluster.report_count += 1
            if not cluster.address and normalized_address:
                cluster.address = normalized_address
            message = "Your report was added to an existing nearby issue."

        db.add(CitizenReport(report_id=report_id, cluster_id=cluster.id, description=normalized_description, image_urls=image_urls))
        db.commit()
        db.refresh(cluster)
        return ReportCreated(report_id=report_id, issue=cluster_response(cluster, db), message=message)
    except Exception:
        db.rollback()
        for file_path in saved_files:
            file_path.unlink(missing_ok=True)
        raise


def cluster_response(cluster: IssueCluster, db: Session) -> ClusterOut:
    reports = db.scalars(
        select(CitizenReport)
        .where(CitizenReport.cluster_id == cluster.id)
        .order_by(CitizenReport.created_at.asc())
    ).all()
    evidence_urls = list(dict.fromkeys(
        url
        for report in reports
        for url in (report.image_urls or [])
        if isinstance(url, str) and url
    ))
    return ClusterOut(
        issue_id=cluster.issue_id,
        category=cluster.category,
        description=cluster.description,
        address=cluster.address,
        latitude=cluster.latitude,
        longitude=cluster.longitude,
        status=cluster.status,
        report_count=cluster.report_count,
        evidence_urls=evidence_urls,
        photo_count=len(evidence_urls),
        created_at=cluster.created_at,
    )


@app.get("/api/clusters", response_model=list[ClusterOut])
def list_clusters(
    search: str = "",
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db),
) -> list[IssueCluster]:
    if len(search) > 120:
        raise HTTPException(status_code=422, detail="Search must be 120 characters or fewer.")
    if not 1 <= limit <= 100 or offset < 0:
        raise HTTPException(status_code=422, detail="Invalid pagination values.")
    query = select(IssueCluster).order_by(IssueCluster.created_at.desc()).limit(limit).offset(offset)
    if search.strip():
        term = f"%{search.strip()}%"
        query = query.where(
            (IssueCluster.issue_id.ilike(term))
            | (IssueCluster.category.ilike(term))
            | (IssueCluster.address.ilike(term))
            | (IssueCluster.description.ilike(term))
        )
    return [cluster_response(cluster, db) for cluster in db.scalars(query).all()]


@app.get("/api/clusters/{issue_id}", response_model=ClusterOut)
def get_cluster(issue_id: str, db: Session = Depends(get_db)) -> ClusterOut:
    cluster = db.scalar(select(IssueCluster).where(IssueCluster.issue_id == issue_id.upper()))
    if cluster is None:
        raise HTTPException(status_code=404, detail="Issue not found.")
    return cluster_response(cluster, db)


@app.get("/api/dashboard/stats", response_model=DashboardStats)
def dashboard_stats(db: Session = Depends(get_db)) -> DashboardStats:
    total_issues = db.scalar(select(func.count(IssueCluster.id))) or 0
    total_reports = db.scalar(select(func.count(CitizenReport.id))) or 0
    statuses = dict(
        db.execute(
            select(IssueCluster.status, func.count(IssueCluster.id)).group_by(IssueCluster.status)
        ).all()
    )
    return DashboardStats(
        total_issues=total_issues,
        total_reports=total_reports,
        pending=statuses.get("Pending", 0),
        in_progress=statuses.get("In Progress", 0),
        resolved=statuses.get("Resolved", 0),
    )


if FRONTEND_DIST_DIR.joinpath("index.html").is_file():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIST_DIR / "assets", check_dir=False), name="frontend-assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_frontend(full_path: str):
        if full_path.startswith(("api/", "uploads/")):
            raise HTTPException(status_code=404, detail="Not found.")
        requested_file = FRONTEND_DIST_DIR / full_path
        if full_path and requested_file.is_file() and FRONTEND_DIST_DIR in requested_file.resolve().parents:
            return FileResponse(requested_file)
        return FileResponse(FRONTEND_DIST_DIR / "index.html")