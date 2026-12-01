from collections.abc import Generator
from io import BytesIO
from pathlib import Path

from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from Backend.app.database import Base, get_db
from Backend.app.main import UPLOAD_DIR, app
from Backend.app.models import CitizenReport


test_engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestSession = sessionmaker(bind=test_engine, autoflush=False, expire_on_commit=False)
Base.metadata.create_all(bind=test_engine)


def override_get_db() -> Generator[Session, None, None]:
    db = TestSession()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


def test_reports_cluster_and_can_be_tracked() -> None:
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)
    with TestClient(app) as client:
        assert client.get("/api/health").status_code == 200

        partial_location = client.post(
            "/api/reports",
            data={"category": "roads", "description": "A pothole beside the library", "latitude": "40.0"},
        )
        assert partial_location.status_code == 422

        invalid_category = client.post(
            "/api/reports",
            data={"category": "unknown-category", "description": "A pothole beside the library"},
        )
        assert invalid_category.status_code == 422

        invalid_image = client.post(
            "/api/reports",
            data={"category": "roads", "description": "A pothole beside the library"},
            files={"images": ("fake.png", b"not an image", "image/png")},
        )
        assert invalid_image.status_code == 415

        image_buffer = BytesIO()
        Image.new("RGB", (12, 12), color=(30, 120, 140)).save(image_buffer, format="PNG")
        uploaded_image = client.post(
            "/api/reports",
            data={"category": "other", "description": "A damaged public bench"},
            files={"images": ("bench.png", image_buffer.getvalue(), "image/png")},
        )
        assert uploaded_image.status_code == 201
        issue_id = uploaded_image.json()["issue"]["issue_id"]
        issue_detail = client.get(f"/api/clusters/{issue_id}")
        assert issue_detail.status_code == 200
        report_id = uploaded_image.json()["report_id"]
        with TestSession() as db:
            report = db.query(CitizenReport).filter_by(report_id=report_id).one()
            stored_image_url = report.image_urls[0]
        assert issue_detail.json()["photo_count"] == 1
        assert issue_detail.json()["evidence_urls"] == [stored_image_url]
        served_image = client.get(stored_image_url)
        assert served_image.status_code == 200
        assert served_image.headers["content-type"] == "image/png"
        (UPLOAD_DIR / Path(stored_image_url).name).unlink(missing_ok=True)

        first = client.post(
            "/api/reports",
            data={"category": "roads", "description": "Large pothole by the bus stop", "latitude": "40.0", "longitude": "-73.0"},
        )
        second = client.post(
            "/api/reports",
            data={"category": "roads", "description": "This road hazard is getting worse", "latitude": "40.0001", "longitude": "-73.0"},
        )

        assert first.status_code == 201
        assert second.status_code == 201
        first_issue = first.json()["issue"]
        second_issue = second.json()["issue"]
        assert first_issue["issue_id"] == second_issue["issue_id"]
        assert second_issue["report_count"] == 2

        tracked = client.get(f"/api/clusters/{first_issue['issue_id']}")
        assert tracked.status_code == 200
        assert tracked.json()["status"] == "Pending"


def test_registration_login_and_profile() -> None:
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)
    with TestClient(app) as client:
        registration = client.post(
            "/api/auth/register",
            json={"name": "Jordan Citizen", "email": "JORDAN@example.com", "phone": "555-0101", "password": "long-enough-password"},
        )
        assert registration.status_code == 201
        assert registration.json()["user"]["email"] == "jordan@example.com"
        assert "password" not in registration.json()["user"]

        token = registration.json()["access_token"]
        profile = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert profile.status_code == 200
        assert profile.json()["name"] == "Jordan Citizen"

        login = client.post(
            "/api/auth/login",
            json={"email": "jordan@example.com", "password": "long-enough-password"},
        )
        assert login.status_code == 200
        assert client.get("/api/auth/me").status_code == 401