from datetime import datetime
from enum import Enum

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserRole(str, Enum):
    admin = "admin"
    user = "user"


class ObservationCategory(str, Enum):
    safety = "safety"
    quality = "quality"
    maintenance = "maintenance"
    incident = "incident"


class Priority(str, Enum):
    low = "low"
    medium = "medium"
    high = "high"
    critical = "critical"


class Status(str, Enum):
    open = "open"
    in_progress = "in_progress"
    resolved = "resolved"
    closed = "closed"


class ErrorResponse(BaseModel):
    detail: str


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    role: UserRole = UserRole.user


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: EmailStr
    role: UserRole
    created_at: datetime


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserResponse


class ObservationCreate(BaseModel):
    title: str
    description: str
    category: ObservationCategory
    priority: Priority
    location: str


class ObservationUpdate(BaseModel):
    status: Status | None = None
    priority: Priority | None = None
    description: str | None = None
    location: str | None = None


class ObservationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str
    category: ObservationCategory
    priority: Priority
    location: str
    status: Status
    created_by: int
    created_at: datetime


class ObservationPatchResponse(BaseModel):
    id: int
    status: Status
    priority: Priority
    updated_at: datetime


class ObservationListResponse(BaseModel):
    items: list[ObservationOut]
    total: int
    limit: int
    offset: int


class TaskCreate(BaseModel):
    observation_id: int
    assigned_user: int
    due_date: datetime
    notes: str = ""


class TaskUpdate(BaseModel):
    status: Status | None = None
    assigned_user: int | None = None
    due_date: datetime | None = None
    notes: str | None = None


class TaskOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    observation_id: int
    assigned_user: int
    status: Status
    due_date: datetime
    notes: str
    created_at: datetime


class TaskPatchResponse(BaseModel):
    id: int
    status: Status
    notes: str
    updated_at: datetime


class TaskListResponse(BaseModel):
    items: list[TaskOut]
    total: int
    limit: int
    offset: int


class DashboardResponse(BaseModel):
    open_observations: int
    resolved_observations: int
    observations_by_category: dict[str, int]
    overdue_tasks: int


class ActivityLogOut(BaseModel):
    id: int
    entity_type: str
    entity_id: int
    observation_id: int
    action: str
    performed_by: int
    metadata: dict[str, object]
    created_at: datetime


class ObservationCommentCreate(BaseModel):
    content: str = Field(min_length=1, max_length=2000)


class ObservationCommentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    observation_id: int
    content: str
    created_by: int
    created_at: datetime


class ObservationAttachmentOut(BaseModel):
    id: int
    observation_id: int
    file_path: str
    file_url: str
    original_filename: str
    content_type: str
    created_by: int
    created_at: datetime
