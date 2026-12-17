from typing import Literal

from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    email: str
    password: str


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: str
    password: str = Field(min_length=4, max_length=128)
    userType: str | None = "STUDENT"
    department: str | None = None
    phone: str | None = None


class ForgotPasswordRequest(BaseModel):
    email: str


class ResetPasswordRequest(BaseModel):
    token: str
    password: str = Field(min_length=4, max_length=128)


class UserCreateRequest(BaseModel):
    name: str
    email: str
    role: str = "USER"
    userType: str = "STUDENT"
    department: str | None = None
    departmentId: str | None = None
    status: str = "ACTIVE"
    phone: str | None = None
    password: str | None = Field(default=None, min_length=4, max_length=128)


class UserUpdateRequest(BaseModel):
    name: str | None = None
    email: str | None = None
    role: str | None = None
    userType: str | None = None
    department: str | None = None
    departmentId: str | None = None
    status: str | None = None
    phone: str | None = None
    password: str | None = Field(default=None, min_length=4, max_length=128)


class DepartmentCreateRequest(BaseModel):
    name: str
    code: str | None = None
    description: str | None = None
    status: str = "ACTIVE"


class DepartmentUpdateRequest(BaseModel):
    name: str | None = None
    code: str | None = None
    description: str | None = None
    status: str | None = None


class BuildingCreateRequest(BaseModel):
    name: str
    code: str | None = None
    description: str | None = None
    status: str = "ACTIVE"


class BuildingUpdateRequest(BaseModel):
    name: str | None = None
    code: str | None = None
    description: str | None = None
    status: str | None = None


class RoomCreateRequest(BaseModel):
    number: str
    buildingId: str
    building: str | None = None
    floor: str | None = None
    type: str | None = None
    status: str = "ACTIVE"


class RoomUpdateRequest(BaseModel):
    number: str | None = None
    buildingId: str | None = None
    building: str | None = None
    floor: str | None = None
    type: str | None = None
    status: str | None = None


class AssetCreateRequest(BaseModel):
    code: str
    name: str
    category: str | None = None
    departmentId: str | None = None
    department: str | None = None
    buildingId: str | None = None
    building: str | None = None
    room: str | None = None
    roomId: str | None = None
    description: str | None = None
    status: str = "ACTIVE"
    purchaseDate: str | None = None
    warrantyTill: str | None = None


class AssetUpdateRequest(BaseModel):
    code: str | None = None
    name: str | None = None
    category: str | None = None
    departmentId: str | None = None
    department: str | None = None
    buildingId: str | None = None
    building: str | None = None
    room: str | None = None
    roomId: str | None = None
    description: str | None = None
    status: str | None = None
    purchaseDate: str | None = None
    warrantyTill: str | None = None


class ComplaintCreateRequest(BaseModel):
    assetId: str | None = None
    asset: str | None = None
    assetCode: str | None = None
    building: str | None = None
    buildingId: str | None = None
    room: str | None = None
    department: str | None = None
    departmentId: str | None = None
    category: str | None = None
    title: str = Field(min_length=3, max_length=255)
    description: str | None = None
    priority: str = "MEDIUM"
    image: str | None = None


class AssignRequest(BaseModel):
    technicianId: str
    technicianName: str | None = None
    priority: str | None = None


class StatusUpdateRequest(BaseModel):
    status: Literal["SUBMITTED", "ASSIGNED", "IN_PROGRESS", "RESOLVED", "CLOSED", "REOPENED"]
    notes: str | None = None
    repairImage: str | None = None


class ConfirmRequest(BaseModel):
    confirmed: bool


class EmailSendRequest(BaseModel):
    to: str = Field(min_length=3, max_length=320)
    subject: str = Field(min_length=1, max_length=200)
    body: str = Field(min_length=1, max_length=10000)


class UploadRequest(BaseModel):
    dataUrl: str = Field(min_length=10, max_length=15_000_000)


class CommentRequest(BaseModel):
    text: str = Field(min_length=1, max_length=2000)
    author: str | None = None
    role: str | None = None
