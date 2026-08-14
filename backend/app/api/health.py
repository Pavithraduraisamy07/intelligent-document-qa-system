from fastapi import APIRouter
from app.core.config import settings
from app.core.database import get_db_connection
import os

router = APIRouter()

@router.get("/health")
def health_check():
    groq_configured = bool(settings.GROQ_API_KEY or os.environ.get("GROQ_API_KEY"))
    
    total_docs = 0
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) FROM documents")
        total_docs = cursor.fetchone()[0]
        conn.close()
    except Exception:
        pass

    return {
        "status": "ok",
        "system": "Intelligent Document QA System (RAG)",
        "groq_available": groq_configured,
        "groq_model": settings.GROQ_MODEL,
        "total_documents": total_docs,
        "vector_store_status": "ready"
    }
