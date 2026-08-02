from pathlib import Path

from ingestion.loader import SUPPORTED_EXTENSIONS, load_document
from ingestion.cleaner import clean_documents
from ingestion.structure import detect_structure
from ingestion.chunker import chunk_documents
from ingestion.metadata import enrich_metadata
from ingestion.embeddings import get_embedding_model

from langchain_chroma import Chroma


COLLECTION_NAME = "rag_documents"
ROOT_DIR = Path(__file__).resolve().parent.parent
PERSIST_DIRECTORY = ROOT_DIR / "chroma_db"


def build_collection_name(file_name):
    return COLLECTION_NAME


def get_supported_extensions():
    return sorted(SUPPORTED_EXTENSIONS)


def get_vectorstore(collection_name: str | None = None):
    embeddings = get_embedding_model()
    return Chroma(
        persist_directory=str(PERSIST_DIRECTORY),
        collection_name=collection_name or COLLECTION_NAME,
        embedding_function=embeddings,
    )


def ingest_file(file_path, collection_name: str | None = None):
    path = Path(file_path).expanduser().resolve()
    if not path.exists():
        raise FileNotFoundError(f"File not found: {path}")

    suffix = path.suffix.lower()
    if suffix not in SUPPORTED_EXTENSIONS:
        raise ValueError(
            f"Unsupported file type '{suffix}'. Supported: {', '.join(get_supported_extensions())}"
        )

    documents = load_document(str(path))
    documents = clean_documents(documents)
    documents = detect_structure(documents)
    chunks = chunk_documents(documents)
    chunks = enrich_metadata(chunks)

    vectorstore = get_vectorstore(collection_name)
    vectorstore.add_documents(chunks)
    return vectorstore


def ingest_documents(file_paths, collection_name: str | None = None):
    if isinstance(file_paths, (str, Path)):
        file_paths = [file_paths]

    all_chunks = []
    for file_path in file_paths:
        path = Path(file_path).expanduser().resolve()
        documents = load_document(str(path))
        documents = clean_documents(documents)
        documents = detect_structure(documents)
        chunks = chunk_documents(documents)
        chunks = enrich_metadata(chunks)
        all_chunks.extend(chunks)

    if not all_chunks:
        raise ValueError("No content chunks were generated from the provided files")

    vectorstore = get_vectorstore(collection_name)
    vectorstore.add_documents(all_chunks)
    return vectorstore