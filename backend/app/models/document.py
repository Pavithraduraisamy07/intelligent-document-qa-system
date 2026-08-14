# Document data models
from dataclasses import dataclass
from typing import Optional, List

@dataclass
class DocumentModel:
    id: str
    filename: str
    file_type: str
    file_path: str
    upload_date: str
    total_chunks: int

@dataclass
class ChunkModel:
    id: str
    document_id: str
    chunk_index: int
    page_number: Optional[int]
    content: str
