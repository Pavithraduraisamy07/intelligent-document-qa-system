from pydantic import BaseModel
from typing import List, Optional

class ChunkSchema(BaseModel):
    id: str
    document_id: str
    chunk_index: int
    page_number: Optional[int] = None
    content: str

class DocumentResponse(BaseModel):
    id: str
    filename: str
    file_type: str
    upload_date: str
    total_chunks: int

class DocumentDetailResponse(DocumentResponse):
    file_path: str
    chunks: List[ChunkSchema] = []
