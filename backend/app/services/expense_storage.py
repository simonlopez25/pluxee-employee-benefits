from __future__ import annotations

from dataclasses import dataclass

from fastapi import UploadFile

from app.core.config import settings
from app.core.errors import ValidationError

SIGNATURES = (
    (b"%PDF-", "application/pdf"),
    (b"\x89PNG\r\n\x1a\n", "image/png"),
    (b"\xff\xd8\xff", "image/jpeg"),
)


@dataclass(frozen=True)
class StoredFile:
    original_name: str
    mime_type: str
    content: bytes


async def collect(files: list[UploadFile]) -> list[StoredFile]:
    """Valida los justificantes y devuelve su contenido en memoria.

    El contenido se guarda después en la base de datos, nunca en disco: en
    Vercel el sistema de archivos de la función es de solo lectura.
    """
    if not files:
        raise ValidationError("Adjunta al menos un justificante")
    if len(files) > settings.upload_max_files:
        raise ValidationError(f"Máximo {settings.upload_max_files} justificantes")

    payloads = [await _read(file) for file in files]

    total = sum(len(content) for _, _, content in payloads)
    if total > settings.upload_max_total_bytes:
        raise ValidationError(
            f"Los justificantes suman más de {_mb(settings.upload_max_total_bytes)} en total"
        )

    return [StoredFile(name, mime_type, content) for name, mime_type, content in payloads]


def _mb(size: int) -> str:
    return f"{size / 1048576:g} MB"


async def _read(file: UploadFile) -> tuple[str, str, bytes]:
    name = file.filename or ""
    data = await file.read(settings.upload_max_bytes + 1)
    if len(data) > settings.upload_max_bytes:
        raise ValidationError(f"«{name}» supera los {_mb(settings.upload_max_bytes)}")
    for signature, mime_type in SIGNATURES:
        if data.startswith(signature):
            return name, mime_type, data
    raise ValidationError(f"«{name}» no es un PDF, PNG ni JPEG")
