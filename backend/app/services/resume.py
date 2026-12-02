import asyncio
import re
from dataclasses import dataclass
from io import BytesIO
from pathlib import Path
from zipfile import BadZipFile, ZipFile

from docx import Document
from pypdf import PdfReader

ALLOWED_RESUME_SIGNATURES = {
    ".pdf": b"%PDF-",
    ".docx": b"PK\x03\x04",
}
MAX_PDF_PAGES = 50
MAX_DOCX_ENTRIES = 1_000
MAX_DOCX_UNCOMPRESSED_BYTES = 25 * 1024 * 1024
MAX_EXTRACTED_CHARACTERS = 60_000
MIN_EXTRACTED_CHARACTERS = 40


@dataclass(frozen=True, slots=True)
class ResumeUpload:
    filename: str
    data: bytes


class InvalidResumeError(Exception):
    pass


class ResumeTooLargeError(Exception):
    pass


class UnreadableResumeError(Exception):
    pass


def validate_resume(filename: str, data: bytes, max_bytes: int) -> str:
    if len(data) > max_bytes:
        raise ResumeTooLargeError
    extension = Path(filename).suffix.lower()
    signature = ALLOWED_RESUME_SIGNATURES.get(extension)
    if signature is None or not data.startswith(signature):
        message = "Upload a PDF or DOCX file."
        raise InvalidResumeError(message)
    return extension


async def extract_resume_text(upload: ResumeUpload, max_bytes: int) -> str:
    text = await extract_document_text(upload.filename, upload.data, max_bytes)
    if len(re.sub(r"\s", "", text)) < MIN_EXTRACTED_CHARACTERS:
        message = "The CV does not contain enough readable text"
        raise UnreadableResumeError(message)
    return text


async def extract_document_text(filename: str, data: bytes, max_bytes: int) -> str:
    extension = validate_resume(filename, data, max_bytes)
    return await asyncio.to_thread(_extract_document_text, extension, data)


def _extract_document_text(extension: str, data: bytes) -> str:
    try:
        parts = _extract_pdf(data) if extension == ".pdf" else _extract_docx(data)
    except UnreadableResumeError:
        raise
    except Exception as error:
        message = "The document could not be read"
        raise UnreadableResumeError(message) from error
    return _join_text(parts)


def _extract_pdf(data: bytes) -> list[str]:
    reader = PdfReader(BytesIO(data))
    if reader.is_encrypted:
        message = "Encrypted PDFs are not supported"
        raise UnreadableResumeError(message)
    if len(reader.pages) > MAX_PDF_PAGES:
        message = "The PDF has too many pages"
        raise UnreadableResumeError(message)
    return [page.extract_text() or "" for page in reader.pages]


def _extract_docx(data: bytes) -> list[str]:
    try:
        with ZipFile(BytesIO(data)) as archive:
            entries = archive.infolist()
            if len(entries) > MAX_DOCX_ENTRIES:
                message = "The DOCX contains too many files"
                raise UnreadableResumeError(message)
            if any(entry.flag_bits & 1 for entry in entries):
                message = "Encrypted DOCX files are not supported"
                raise UnreadableResumeError(message)
            if sum(entry.file_size for entry in entries) > MAX_DOCX_UNCOMPRESSED_BYTES:
                message = "The DOCX expands beyond the supported size"
                raise UnreadableResumeError(message)
            names = {entry.filename for entry in entries}
            if "[Content_Types].xml" not in names or "word/document.xml" not in names:
                message = "The file is not a valid DOCX document"
                raise UnreadableResumeError(message)
    except BadZipFile as error:
        message = "The DOCX archive is invalid"
        raise UnreadableResumeError(message) from error

    document = Document(BytesIO(data))
    parts = [paragraph.text for paragraph in document.paragraphs]
    parts.extend(
        cell.text
        for table in document.tables
        for row in table.rows
        for cell in row.cells
    )
    return parts


def _join_text(parts: list[str]) -> str:
    lines: list[str] = []
    length = 0
    for part in parts:
        clean = " ".join(part.replace("\x00", " ").split())
        if not clean:
            continue
        remaining = MAX_EXTRACTED_CHARACTERS - length
        if remaining <= 0:
            break
        clean = clean[:remaining]
        lines.append(clean)
        length += len(clean) + 1
    return "\n".join(lines)
