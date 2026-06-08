import os
import shutil
import subprocess
import tempfile
from pathlib import Path

from app.config import get_settings
from app.models.file import File

settings = get_settings()

CONVERTIBLE_EXTENSIONS = {"doc", "docx", "xls", "xlsx", "rtf", "odt", "ods"}
NATIVE_IMAGE_EXTENSIONS = {"png", "jpg", "jpeg"}
NATIVE_TEXT_EXTENSIONS = {"txt"}


class PreviewServiceError(Exception):
    pass


def _get_extension(filename: str) -> str:
    return Path(filename).suffix.lstrip(".").lower()


def is_convertible(filename: str) -> bool:
    return _get_extension(filename) in CONVERTIBLE_EXTENSIONS


def _cache_path(file_id: int) -> str:
    os.makedirs(settings.preview_cache_dir, exist_ok=True)
    return os.path.join(settings.preview_cache_dir, f"{file_id}.pdf")


def remove_cached_preview(file_id: int) -> None:
    cache = _cache_path(file_id)
    if os.path.isfile(cache):
        os.remove(cache)


def _convert_to_pdf(source_path: str, cache_path: str) -> str:
    if os.path.isfile(cache_path) and os.path.getmtime(cache_path) >= os.path.getmtime(source_path):
        return cache_path

    with tempfile.TemporaryDirectory() as tmpdir:
        result = subprocess.run(
            [
                "soffice",
                "--headless",
                "--invisible",
                "--nologo",
                "--nofirststartwizard",
                "--convert-to",
                "pdf",
                "--outdir",
                tmpdir,
                source_path,
            ],
            capture_output=True,
            text=True,
            timeout=settings.preview_convert_timeout,
        )

        if result.returncode != 0:
            raise PreviewServiceError("Document conversion failed")

        pdf_files = list(Path(tmpdir).glob("*.pdf"))
        if not pdf_files:
            raise PreviewServiceError("Document conversion produced no output")

        shutil.move(str(pdf_files[0]), cache_path)

    return cache_path


def resolve_preview(record: File) -> tuple[str, str]:
    ext = _get_extension(record.name)

    if ext == "pdf":
        return record.storage_path, "application/pdf"

    if ext in NATIVE_IMAGE_EXTENSIONS:
        return record.storage_path, record.mime_type

    if ext in NATIVE_TEXT_EXTENSIONS:
        return record.storage_path, "text/plain; charset=utf-8"

    if ext in CONVERTIBLE_EXTENSIONS:
        pdf_path = _convert_to_pdf(record.storage_path, _cache_path(record.id))
        return pdf_path, "application/pdf"

    raise PreviewServiceError("Preview is not supported for this file type")
