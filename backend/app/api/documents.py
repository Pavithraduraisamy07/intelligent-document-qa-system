import os
import uuid
import datetime
from fastapi import APIRouter, UploadFile, File, HTTPException, BackgroundTasks
from typing import List
from app.core.config import settings
from app.core.database import get_db_connection
from app.schemas.document import DocumentResponse, DocumentDetailResponse
from app.utils.file_utils import is_allowed_file, sanitize_filename
from app.services.document_processor import extract_text_from_file
from app.services.chunker import chunk_pages
from app.services.embeddings import generate_embeddings
from app.services.vector_store import vector_store_instance

router = APIRouter()

@router.post("/documents/upload", response_model=DocumentResponse)
async def upload_document(file: UploadFile = File(...)):
    # 1. Validate file
    if not is_allowed_file(file.filename):
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file format. Allowed formats: PDF, DOCX, TXT."
        )

    clean_name = sanitize_filename(file.filename)
    doc_id = str(uuid.uuid4())
    os.makedirs(settings.UPLOADS_DIR, exist_ok=True)
    file_path = os.path.join(settings.UPLOADS_DIR, f"{doc_id}_{clean_name}")

    # 2. Save file
    try:
        contents = await file.read()
        if not contents:
            raise HTTPException(status_code=400, detail="Uploaded file is empty.")
        with open(file_path, "wb") as f:
            f.write(contents)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save file: {str(e)}")

    # 3. Extract text
    file_ext = os.path.splitext(clean_name)[1].lower().strip('.')
    pages = extract_text_from_file(file_path, file_ext)

    if not pages:
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(status_code=400, detail="Could not extract readable text from document.")

    # 4. Chunk text
    chunks = chunk_pages(pages, chunk_size=settings.CHUNK_SIZE, chunk_overlap=settings.CHUNK_OVERLAP)

    if not chunks:
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(status_code=400, detail="No valid text chunks generated from document.")

    # 5. Embed & store in FAISS
    chunk_texts = [c["content"] for c in chunks]
    embeddings = generate_embeddings(chunk_texts)

    conn = get_db_connection()
    cursor = conn.cursor()

    upload_date = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    # Insert Document
    cursor.execute(
        "INSERT INTO documents (id, filename, file_type, file_path, upload_date, total_chunks) VALUES (?, ?, ?, ?, ?, ?)",
        (doc_id, clean_name, file_ext.upper(), file_path, upload_date, len(chunks))
    )

    faiss_meta = []
    # Insert Chunks
    for c in chunks:
        chunk_id = str(uuid.uuid4())
        cursor.execute(
            "INSERT INTO chunks (id, document_id, chunk_index, page_number, content) VALUES (?, ?, ?, ?, ?)",
            (chunk_id, doc_id, c["chunk_index"], c["page_number"], c["content"])
        )
        faiss_meta.append({
            "chunk_id": chunk_id,
            "doc_id": doc_id,
            "doc_name": clean_name,
            "page_number": c["page_number"],
            "content": c["content"]
        })

    conn.commit()
    conn.close()

    # Add to vector store
    vector_store_instance.add_embeddings(embeddings, faiss_meta)

    return DocumentResponse(
        id=doc_id,
        filename=clean_name,
        file_type=file_ext.upper(),
        upload_date=upload_date,
        total_chunks=len(chunks)
    )

@router.get("/documents", response_model=List[DocumentResponse])
def get_documents():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, filename, file_type, upload_date, total_chunks FROM documents ORDER BY upload_date DESC")
    rows = cursor.fetchall()
    conn.close()

    return [
        DocumentResponse(
            id=row["id"],
            filename=row["filename"],
            file_type=row["file_type"],
            upload_date=row["upload_date"],
            total_chunks=row["total_chunks"]
        )
        for row in rows
    ]

@router.get("/documents/{document_id}", response_model=DocumentDetailResponse)
def get_document_by_id(document_id: str):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM documents WHERE id = ?", (document_id,))
    doc_row = cursor.fetchone()

    if not doc_row:
        conn.close()
        raise HTTPException(status_code=404, detail="Document not found")

    cursor.execute("SELECT id, document_id, chunk_index, page_number, content FROM chunks WHERE document_id = ? ORDER BY chunk_index ASC", (document_id,))
    chunk_rows = cursor.fetchall()
    conn.close()

    chunks = [
        {
            "id": r["id"],
            "document_id": r["document_id"],
            "chunk_index": r["chunk_index"],
            "page_number": r["page_number"],
            "content": r["content"]
        }
        for r in chunk_rows
    ]

    return DocumentDetailResponse(
        id=doc_row["id"],
        filename=doc_row["filename"],
        file_type=doc_row["file_type"],
        upload_date=doc_row["upload_date"],
        total_chunks=doc_row["total_chunks"],
        file_path=doc_row["file_path"],
        chunks=chunks
    )

@router.delete("/documents/{document_id}")
def delete_document(document_id: str):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT file_path FROM documents WHERE id = ?", (document_id,))
    row = cursor.fetchone()

    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Document not found")

    file_path = row["file_path"]

    cursor.execute("DELETE FROM chunks WHERE document_id = ?", (document_id,))
    cursor.execute("DELETE FROM documents WHERE id = ?", (document_id,))
    conn.commit()
    conn.close()

    # Remove physical file
    if os.path.exists(file_path):
        try:
            os.remove(file_path)
        except Exception:
            pass

    # Remove vector embeddings
    vector_store_instance.delete_document_chunks(document_id)

    return {"message": "Document and associated vector embeddings deleted successfully"}
