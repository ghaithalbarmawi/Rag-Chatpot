from pathlib import Path

from langchain_chroma import Chroma
from ingestion.embeddings import get_embedding_model
from ingestion.pipeline import COLLECTION_NAME


def get_vectorstore():
    embeddings = get_embedding_model()
    persist_directory = str(Path(__file__).resolve().parent.parent / "chroma_db")

    vectorstore = Chroma(
        persist_directory=persist_directory,
        collection_name=COLLECTION_NAME,
        embedding_function=embeddings,
    )

    return vectorstore


def retrieve_chunks(query: str, k: int = 3):
    vectorstore = get_vectorstore()
    docs = vectorstore.similarity_search(query, k=k)
    return docs
