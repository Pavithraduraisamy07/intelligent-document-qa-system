from fastapi import APIRouter, HTTPException
from typing import List
from app.schemas.chat import ChatRequest, ChatResponse, SearchRequest, SearchResult
from app.services.rag_service import query_rag
from app.services.embeddings import generate_single_embedding
from app.services.vector_store import vector_store_instance

router = APIRouter()

@router.post("/chat", response_model=ChatResponse)
def chat_endpoint(request: ChatRequest):
    if not request.question or not request.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    result = query_rag(request.question.strip(), document_id=request.document_id)
    return result

@router.post("/search", response_model=List[SearchResult])
def search_endpoint(request: SearchRequest):
    if not request.question or not request.question.strip():
        raise HTTPException(status_code=400, detail="Search query cannot be empty.")

    q_embedding = generate_single_embedding(request.question.strip())
    top_k = request.top_k or 5
    results = vector_store_instance.search(q_embedding, top_k=top_k, doc_id=request.document_id)

    output = []
    for meta, dist in results:
        output.append(SearchResult(
            document_id=meta.get("doc_id", ""),
            document_name=meta.get("doc_name", "Document"),
            chunk_index=meta.get("chunk_index", 0),
            page_number=meta.get("page_number"),
            content=meta.get("content", ""),
            score=round(float(dist), 4)
        ))

    return output
