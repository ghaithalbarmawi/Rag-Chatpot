# app.py
import shutil
import uuid
from pathlib import Path

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from Retrieval.retriever import retrieve_chunks
from Retrieval.prompt import build_prompt
from Retrieval.llm import generate_answer
from ingestion.pipeline import COLLECTION_NAME, ingest_file, get_supported_extensions

app = FastAPI()

UPLOAD_DIR = Path(__file__).resolve().parent / "documents" / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

# Enable CORS for Vite React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ChatRequest(BaseModel):
    query: str


@app.get("/api/health")
async def health_check():
    return {"status": "ok", "collection": COLLECTION_NAME}


@app.post("/api/ingest")
async def ingest_endpoint(file: UploadFile = File(...)):
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file selected")

    suffix = Path(file.filename).suffix.lower()
    if suffix not in set(get_supported_extensions()):
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type. Supported: {', '.join(get_supported_extensions())}",
        )

    destination = UPLOAD_DIR / f"{uuid.uuid4().hex}_{Path(file.filename).name}"
    try:
        with destination.open("wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        ingest_file(str(destination))
        return {
            "message": "File ingested successfully",
            "file_name": file.filename,
            "collection": COLLECTION_NAME,
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/api/chat")
async def chat_endpoint(request: ChatRequest):
    try:
        query = request.query.strip()
        if not query:
            raise HTTPException(status_code=400, detail="Query cannot be empty")

        # 1. Retrieve real chunks from ChromaDB
        chunks = retrieve_chunks(query, k=3)

        # 2. Extract sources and pages for citations
        sources = []
        for doc in chunks:
            file_name = doc.metadata.get("file_name") or doc.metadata.get("source", "doc")
            page = doc.metadata.get("page", None)
            if page is not None:
                sources.append(f"{file_name} (p. {page + 1})")
            else:
                sources.append(f"{file_name}")

        # Remove duplicate citations while preserving order
        unique_sources = list(dict.fromkeys(sources))

        # 3. Build prompt and generate answer using Gemini API
        prompt = build_prompt(query, chunks)
        answer = generate_answer(prompt)

        return {
            "answer": answer,
            "sources": unique_sources
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="127.0.0.1", port=8000, reload=True)