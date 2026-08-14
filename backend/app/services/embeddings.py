import numpy as np
from typing import List

_model = None

def get_embedding_model():
    global _model
    if _model is None:
        try:
            from sentence_transformers import SentenceTransformer
            _model = SentenceTransformer('all-MiniLM-L6-v2')
        except Exception as e:
            print(f"SentenceTransformer not available ({e}), falling back to tfidf embeddings")
            _model = "tfidf"
    return _model

def generate_embeddings(texts: List[str]) -> np.ndarray:
    model = get_embedding_model()
    if model != "tfidf" and hasattr(model, 'encode'):
        embeddings = model.encode(texts, show_progress_bar=False)
        return np.array(embeddings, dtype=np.float32)
    else:
        # TF-IDF fallback for lightweight execution
        from sklearn.feature_extraction.text import TfidfVectorizer
        vectorizer = TfidfVectorizer(max_features=384)
        X = vectorizer.fit_transform(texts).toarray()
        if X.shape[1] < 384:
            padded = np.zeros((X.shape[0], 384), dtype=np.float32)
            padded[:, :X.shape[1]] = X
            return padded
        return X.astype(np.float32)

def generate_single_embedding(text: str) -> np.ndarray:
    return generate_embeddings([text])[0]
