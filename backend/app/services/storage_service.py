import uuid
from abc import ABC, abstractmethod
from pathlib import Path

from fastapi import HTTPException, status

from app.config import get_settings

settings = get_settings()


class StorageBackend(ABC):
    """Abstract storage interface designed for seamless cloud integration (e.g., S3/GCS)."""

    @abstractmethod
    def save_bytes(self, user_id: int, extension: str, content: bytes) -> tuple[str, str]:
        """Persist bytes and return (stored_filename, relative_storage_path)."""

    @abstractmethod
    def resolve_path(self, storage_path: str) -> Path:
        """Resolve local file path safely with path traversal protection."""

    @abstractmethod
    def delete_file(self, storage_path: str) -> None:
        """Delete a stored object permanently."""


class LocalStorageBackend(StorageBackend):
    def __init__(self, root: Path):
        self.root = root.resolve()
        self.root.mkdir(parents=True, exist_ok=True)

    def save_bytes(self, user_id: int, extension: str, content: bytes) -> tuple[str, str]:
        user_dir = self.root / f"user_{user_id}"
        user_dir.mkdir(parents=True, exist_ok=True)
        stored_filename = f"{uuid.uuid4().hex}.{extension}"
        rel_path = f"user_{user_id}/{stored_filename}"
        abs_path = self.resolve_path(rel_path)
        abs_path.write_bytes(content)
        return stored_filename, rel_path

    def resolve_path(self, storage_path: str) -> Path:
        candidate = (self.root / storage_path).resolve()
        try:
            candidate.relative_to(self.root)
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid storage path.",
            ) from exc
        return candidate

    def delete_file(self, storage_path: str) -> None:
        path = self.resolve_path(storage_path)
        if path.exists() and path.is_file():
            path.unlink()


def get_storage_backend() -> StorageBackend:
    # Future: return S3StorageBackend / GCSStorageBackend when STORAGE_BACKEND != "local"
    return LocalStorageBackend(settings.upload_root)
