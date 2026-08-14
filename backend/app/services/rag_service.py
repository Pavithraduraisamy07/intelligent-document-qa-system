from typing import Dict, Any, List, Optional
from app.services.embeddings import generate_single_embedding
from app.services.vector_store import vector_store_instance
from app.services.groq_service import generate_answer
from app.core.config import settings

def query_rag(question: str, document_id: Optional[str] = None) -> Dict[str, Any]:
    # 1. Convert question to embedding
    q_embedding = generate_single_embedding(question)

    # 2. Search FAISS index for top_k chunks
    top_k = settings.TOP_K
    search_results = vector_store_instance.search(q_embedding, top_k=top_k, doc_id=document_id)

    if not search_results:
        return {
            "answer": "No relevant document chunks found. Please upload a document first.",
            "sources": []
        }

    # 3. Construct context and format sources
    context_blocks = []
    sources = []
    seen_sources = set()

    for idx, (meta, score) in enumerate(search_results):
        doc_name = meta.get("doc_name", "Document")
        page_num = meta.get("page_number")
        content = meta.get("content", "")

        context_blocks.append(f"[Source {idx+1} | {doc_name} (Page {page_num or 'N/A'})]:\n{content}")

        source_key = (doc_name, page_num, content[:100])
        if source_key not in seen_sources:
            seen_sources.add(source_key)
            sources.append({
                "document": doc_name,
                "page": page_num,
                "content": content[:300] + "..." if len(content) > 300 else content
            })

    full_context = "\n\n".join(context_blocks)

    # 4. Generate answer via Groq LLM
    answer = generate_answer(question, full_context)

    return {
        "answer": answer,
        "sources": sources
    }
