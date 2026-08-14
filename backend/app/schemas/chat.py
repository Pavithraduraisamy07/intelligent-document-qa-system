from pydantic import BaseModel
from typing import List, Optional

class ChatRequest(BaseModel):
    document_id: Optional[str] = None
    question: str

class SourceReferenceSchema(BaseModel):
    document: str
    page: Optional[int] = None
    content: str

class ChatResponse(BaseModel):
    answer: str
    sources: List[SourceReferenceSchema]

class SearchRequest(BaseModel):
    question: str
    document_id: Optional[str] = None
    top_k: Optional[int] = 5

class SearchResult(BaseModel):
    document_id: str
    document_name: str
    chunk_index: int
    page_number: Optional[int]
    content: str
    score: float
