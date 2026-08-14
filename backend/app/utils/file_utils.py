import os
import re

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt"}

def sanitize_filename(filename: str) -> str:
    filename = os.path.basename(filename)
    clean_name = re.sub(r'[^a-zA-Z0-9_.-]', '_', filename)
    return clean_name

def is_allowed_file(filename: str) -> bool:
    ext = os.path.splitext(filename)[1].lower()
    return ext in ALLOWED_EXTENSIONS

def clean_text(text: str) -> str:
    if not text:
        return ""
    # Normalize whitespace while preserving line breaks where meaningful
    text = re.sub(r'\r\n', '\n', text)
    text = re.sub(r'[ \t]+', ' ', text)
    text = re.sub(r'\n{3,}', '\n\n', text)
    return text.strip()
