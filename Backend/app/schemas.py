from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class ClusterOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    issue_id: str
    category: str
    description: str
    address: str
    latitude: float | None
    longitude: float | None
    status: str
    report_count: int
    evidence_urls: list[str] = []
    photo_count: int = 0
    created_at: datetime


class ReportCreated(BaseModel):
    report_id: str
    issue: ClusterOut
    message: str


class DashboardStats(BaseModel):
    total_issues: int
    total_reports: int
    pending: int
    in_progress: int
    resolved: int


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    phone: str = Field(default="", max_length=30)
    password: str = Field(min_length=10, max_length=128)

    @field_validator("name")
    @classmethod
    def normalize_name(cls, value: str) -> str:
        normalized = value.strip()
        if len(normalized) < 2:
            raise ValueError("Name must contain at least two non-space characters.")
        return normalized

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    phone: str
    role: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut