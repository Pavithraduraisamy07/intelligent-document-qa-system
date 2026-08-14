import os
from typing import List, Dict, Any
from app.utils.file_utils import clean_text

def extract_text_from_file(file_path: str, file_type: str) -> List[Dict[str, Any]]:
    """
    Extracts text from PDF, DOCX, or TXT file.
    Returns list of dicts: [{"page": page_num, "content": text}]
    """
    ext = file_type.lower().strip('.')
    pages = []

    if ext == 'pdf':
        try:
            import pypdf
            reader = pypdf.PdfReader(file_path)
            for i, page in enumerate(reader.pages):
                extracted = page.extract_text() or ""
                cleaned = clean_text(extracted)
                if cleaned:
                    pages.append({"page": i + 1, "content": cleaned})
        except Exception as e:
            # Fallback to PyPDF2 if pypdf fails
            import PyPDF2
            with open(file_path, "rb") as f:
                reader = PyPDF2.PdfReader(f)
                for i, page in enumerate(reader.pages):
                    extracted = page.extract_text() or ""
                    cleaned = clean_text(extracted)
                    if cleaned:
                        pages.append({"page": i + 1, "content": cleaned})

    elif ext == 'docx':
        import docx
        doc = docx.Document(file_path)
        full_text = []
        for para in doc.paragraphs:
            if para.text.strip():
                full_text.append(para.text.strip())
        content = clean_text("\n".join(full_text))
        if content:
            pages.append({"page": 1, "content": content})

    elif ext in ['txt', 'text', 'md']:
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            content = clean_text(f.read())
            if content:
                pages.append({"page": 1, "content": content})

    return pages
