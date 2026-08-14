from typing import List, Dict, Any
from app.core.config import settings

def chunk_pages(pages: List[Dict[str, Any]], chunk_size: int = None, chunk_overlap: int = None) -> List[Dict[str, Any]]:
    """
    Splits page text into overlapping chunks while tracking page number.
    Returns list of dicts: [{"chunk_index": int, "page_number": int, "content": str}]
    """
    if chunk_size is None:
        chunk_size = settings.CHUNK_SIZE
    if chunk_overlap is None:
        chunk_overlap = settings.CHUNK_OVERLAP

    chunks = []
    global_index = 0

    for page_data in pages:
        page_num = page_data.get("page", 1)
        text = page_data.get("content", "")
        if not text:
            continue

        if len(text) <= chunk_size:
            chunks.append({
                "chunk_index": global_index,
                "page_number": page_num,
                "content": text
            })
            global_index += 1
        else:
            start = 0
            while start < len(text):
                end = start + chunk_size
                chunk_str = text[start:end].strip()
                if chunk_str:
                    chunks.append({
                        "chunk_index": global_index,
                        "page_number": page_num,
                        "content": chunk_str
                    })
                    global_index += 1
                start += (chunk_size - chunk_overlap)

    return chunks
