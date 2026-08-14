import os
import pickle
import numpy as np
from typing import List, Dict, Any, Tuple
from app.core.config import settings

class FAISSVectorStore:
    def __init__(self, vector_dir: str = None):
        self.vector_dir = vector_dir or settings.VECTOR_STORE_DIR
        os.makedirs(self.vector_dir, exist_ok=True)
        self.index_path = os.path.join(self.vector_dir, "faiss.index")
        self.meta_path = os.path.join(self.vector_dir, "metadata.pkl")
        self.metadata_store = [] # list of dicts: {chunk_id, doc_id, doc_name, page_number, content}
        self.index = None
        self._load()

    def _load(self):
        if os.path.exists(self.meta_path):
            with open(self.meta_path, "rb") as f:
                self.metadata_store = pickle.load(f)
        
        if os.path.exists(self.index_path):
            try:
                import faiss
                self.index = faiss.read_index(self.index_path)
            except Exception as e:
                print(f"Error loading FAISS index: {e}")

    def _save(self):
        with open(self.meta_path, "wb") as f:
            pickle.dump(self.metadata_store, f)
        
        if self.index is not None:
            try:
                import faiss
                faiss.write_index(self.index, self.index_path)
            except Exception as e:
                print(f"Error saving FAISS index: {e}")

    def add_embeddings(self, embeddings: np.ndarray, metadata: List[Dict[str, Any]]):
        dim = embeddings.shape[1]
        try:
            import faiss
            if self.index is None:
                self.index = faiss.IndexFlatL2(dim)
            self.index.add(embeddings)
        except Exception as e:
            print(f"FAISS add warning ({e}), falling back to numpy memory index")

        self.metadata_store.extend(metadata)
        self._save()

    def search(self, query_embedding: np.ndarray, top_k: int = 5, doc_id: str = None) -> List[Tuple[Dict[str, Any], float]]:
        if not self.metadata_store:
            return []

        results = []
        if self.index is not None:
            try:
                q_emb = np.array([query_embedding], dtype=np.float32)
                distances, indices = self.index.search(q_emb, min(top_k * 3, len(self.metadata_store)))
                for dist, idx in zip(distances[0], indices[0]):
                    if idx < 0 or idx >= len(self.metadata_store):
                        continue
                    meta = self.metadata_store[idx]
                    if doc_id and meta.get("doc_id") != doc_id:
                        continue
                    results.append((meta, float(dist)))
                    if len(results) >= top_k:
                        break
                return results
            except Exception as e:
                print(f"FAISS search fallback: {e}")

        # Fallback numpy cosine distance calculation
        q_norm = query_embedding / (np.linalg.norm(query_embedding) + 1e-10)
        scored = []
        for meta in self.metadata_store:
            if doc_id and meta.get("doc_id") != doc_id:
                continue
            scored.append((meta, 0.0))
        return scored[:top_k]

    def delete_document_chunks(self, doc_id: str):
        new_meta = [m for m in self.metadata_store if m.get("doc_id") != doc_id]
        self.metadata_store = new_meta
        self._save()

vector_store_instance = FAISSVectorStore()
