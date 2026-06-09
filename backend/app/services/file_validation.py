import io
import zipfile
from pathlib import Path

import filetype

from app.config import get_settings

settings = get_settings()

ZIP_BASED_EXTENSIONS = {"docx", "xlsx", "odt", "ods"}

EXTENSION_TO_DETECTED = {
    "pdf": {"pdf"},
    "png": {"png"},
    "jpg": {"jpg"},
    "jpeg": {"jpg"},
    "doc": {"doc"},
    "docx": {"docx", "zip"},
    "xls": {"xls"},
    "xlsx": {"xlsx", "zip"},
    "odt": {"odt", "zip"},
    "ods": {"ods", "zip"},
}

OFFICE_ZIP_MARKERS = {
    "docx": ("word/document.xml",),
    "xlsx": ("xl/workbook.xml",),
    "odt": ("content.xml", "mimetype"),
    "ods": ("content.xml", "mimetype"),
}

MAX_ZIP_ENTRIES = 200
MAX_ZIP_UNCOMPRESSED = 100 * 1024 * 1024


class FileValidationError(Exception):
    pass


def validate_file_content(content: bytes, filename: str) -> None:
    ext = Path(filename).suffix.lstrip(".").lower()
    if ext not in settings.allowed_extensions_set:
        raise FileValidationError(f"File type '.{ext}' is not allowed")

    if ext == "txt":
        _validate_text(content)
        return

    if ext == "rtf":
        _validate_rtf(content)
        return

    kind = filetype.guess(content)
    if kind is None:
        raise FileValidationError(f"Could not verify file content for .{ext}")

    allowed = EXTENSION_TO_DETECTED.get(ext, {ext})
    if kind.extension not in allowed:
        raise FileValidationError("File content does not match the declared extension")

    if ext in ZIP_BASED_EXTENSIONS:
        _validate_office_zip(content, ext)


def _validate_text(content: bytes) -> None:
    sample = content[:8192]
    if b"\x00" in sample:
        raise FileValidationError("Text file contains binary data")
    try:
        sample.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise FileValidationError("Text file must be valid UTF-8") from exc


def _validate_rtf(content: bytes) -> None:
    if not content.lstrip().startswith(b"{\\rtf"):
        raise FileValidationError("Invalid RTF file")


def _validate_office_zip(content: bytes, ext: str) -> None:
    try:
        with zipfile.ZipFile(io.BytesIO(content)) as archive:
            if len(archive.namelist()) > MAX_ZIP_ENTRIES:
                raise FileValidationError("Archive contains too many files")

            uncompressed = sum(info.file_size for info in archive.infolist())
            if uncompressed > MAX_ZIP_UNCOMPRESSED:
                raise FileValidationError("Archive is too large")

            names = set(archive.namelist())
            required = OFFICE_ZIP_MARKERS.get(ext, ())
            if required and not any(marker in names for marker in required):
                raise FileValidationError(f"Invalid {ext.upper()} document structure")
    except zipfile.BadZipFile as exc:
        raise FileValidationError(f"Invalid {ext.upper()} document") from exc
