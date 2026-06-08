from pathlib import Path

import filetype

from app.config import get_settings

settings = get_settings()

# Office Open XML and ODF containers are ZIP archives.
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
        raise FileValidationError(
            f"File content ({kind.extension}) does not match extension .{ext}"
        )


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
