import os
from pathlib import Path
from groq import Groq
from dotenv import load_dotenv
from app.core.config import settings

# Explicitly load backend/.env
ENV_PATH = Path(__file__).resolve().parents[2] / ".env"
load_dotenv(ENV_PATH, override=True)


def get_groq_client():
    api_key = (
        settings.GROQ_API_KEY
        or os.getenv("GROQ_API_KEY", "")
    ).strip()

    if not api_key:
        print("❌ GROQ_API_KEY not found")
        return None

    print("✅ GROQ_API_KEY loaded successfully")

    return Groq(api_key=api_key)


def generate_answer(question: str, context: str) -> str:
    if not context or not context.strip():
        return "I couldn't find relevant content in the uploaded documents to answer this question."

    client = get_groq_client()

    system_prompt = (
        "You are an intelligent document question-answering assistant.\n"
        "Use ONLY the provided document context to answer the question.\n"
        "If the answer cannot be found in the context, say:\n"
        "\"I couldn't find the answer in the uploaded document.\"\n"
        "Do not hallucinate. Do not invent facts.\n"
        "Provide a clear, accurate, and structured answer based strictly on the retrieved context."
    )

    user_content = (
        f"Context:\n{context}\n\n"
        f"Question:\n{question}\n\n"
        "Answer:"
    )

    if not client:
        return (
            "GROQ_API_KEY could not be loaded by the backend. "
            "Please check backend/.env."
        )

    try:
        response = client.chat.completions.create(
            model=settings.GROQ_MODEL,
            messages=[
                {
                    "role": "system",
                    "content": system_prompt
                },
                {
                    "role": "user",
                    "content": user_content
                }
            ],
            temperature=0.2,
            max_tokens=1024
        )

        return response.choices[0].message.content.strip()

    except Exception as e:
        print(f"❌ Groq API call error: {e}")
        return f"Error connecting to Groq API: {str(e)}"