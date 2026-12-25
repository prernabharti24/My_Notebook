from app.schemas.user import (
    AuthResponse,
    ChangePasswordRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    UserLogin,
    UserProfileUpdate,
    UserRegister,
    UserResponse,
)
from app.schemas.folder import (
    BreadcrumbItem,
    FolderCreate,
    FolderMove,
    FolderResponse,
    FolderTreeNode,
    FolderUpdate,
)
from app.schemas.document import DocumentMove, DocumentResponse, DocumentUpdate
from app.schemas.note import NoteCreate, NoteResponse, NoteUpdate
from app.schemas.common import (
    DashboardResponse,
    FavouriteItemResponse,
    FavouriteToggleRequest,
    SearchResultItem,
    TrashItemResponse,
    WorkspaceSummary,
)

__all__ = [
    "AuthResponse",
    "ChangePasswordRequest",
    "ForgotPasswordRequest",
    "ResetPasswordRequest",
    "UserLogin",
    "UserProfileUpdate",
    "UserRegister",
    "UserResponse",
    "BreadcrumbItem",
    "FolderCreate",
    "FolderMove",
    "FolderResponse",
    "FolderTreeNode",
    "FolderUpdate",
    "DocumentMove",
    "DocumentResponse",
    "DocumentUpdate",
    "NoteCreate",
    "NoteResponse",
    "NoteUpdate",
    "DashboardResponse",
    "FavouriteItemResponse",
    "FavouriteToggleRequest",
    "SearchResultItem",
    "TrashItemResponse",
    "WorkspaceSummary",
]
