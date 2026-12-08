from __future__ import annotations

import uuid
from dataclasses import dataclass
from datetime import date

from fastapi import UploadFile

from app.core.config import settings
from app.core.errors import ValidationError

SIGNATURES = (
    (b"%PDF-", "application/pdf", ".pdf"),
    (b"\x89PNG\r\n\x1a\n", "image/png", ".png"),
    (b"\xff\xd8\xff", "image/jpeg", ".jpg"),
)


@dataclass(frozen=True)
class StoredFile:
    storage_path: str
    original_name: str
    mime_type: str


async def store(files: list[UploadFile], today: date) -> list[StoredFile]:
    if not files:
        raise ValidationError("Adjunta al menos un justificante")
    if len(files) > settings.upload_max_files:
        raise ValidationError(f"Máximo {settings.upload_max_files} justificantes")

    payloads = [await _read(file) for file in files]
    relative_dir = f"{today.year:04d}/{today.month:02d}"
    folder = settings.uploads_dir / relative_dir
    folder.mkdir(parents=True, exist_ok=True)

    stored: list[StoredFile] = []
    try:
        for original_name, mime_type, suffix, data in payloads:
            filename = f"{uuid.uuid4().hex}{suffix}"
            stored.append(
                StoredFile(f"{relative_dir}/{filename}", original_name, mime_type)
            )
            (folder / filename).write_bytes(data)
    except Exception:
        remove(stored)
        raise
    return stored


def remove(stored: list[StoredFile]) -> None:
    for item in stored:
        (settings.uploads_dir / item.storage_path).unlink(missing_ok=True)


async def _read(file: UploadFile) -> tuple[str, str, str, bytes]:
    name = file.filename or ""
    data = await file.read(settings.upload_max_bytes + 1)
    if len(data) > settings.upload_max_bytes:
        raise ValidationError(
            f"«{name}» supera los {settings.upload_max_bytes // 1048576} MB"
        )
    for signature, mime_type, suffix in SIGNATURES:
        if data.startswith(signature):
            return name, mime_type, suffix, data
    raise ValidationError(f"«{name}» no es un PDF, PNG ni JPEG")
