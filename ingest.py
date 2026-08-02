import argparse
from pathlib import Path

from ingestion.pipeline import ingest_documents, ingest_file


ROOT_DIR = Path(__file__).resolve().parent
DOCUMENTS_DIR = ROOT_DIR / "documents"


def discover_supported_files(base_dir: Path):
    if not base_dir.exists():
        return []

    return sorted(
        str(path)
        for path in base_dir.rglob("*")
        if path.is_file() and path.suffix.lower() in {".pdf", ".txt", ".md"}
    )


def main():
    parser = argparse.ArgumentParser(description="Ingest documents into the Chroma knowledge base")
    parser.add_argument("path", nargs="?", help="Optional file or folder to ingest")
    args = parser.parse_args()

    target = Path(args.path).expanduser().resolve() if args.path else DOCUMENTS_DIR

    if target.is_dir():
        files = discover_supported_files(target)
        if not files:
            raise SystemExit(f"No supported files were found in {target}")
        vectorstore = ingest_documents(files)
    else:
        vectorstore = ingest_file(str(target))

    print("================================")
    print("INGESTION COMPLETED")
    print("================================")
    print("Total vectors stored:", vectorstore._collection.count())


if __name__ == "__main__":
    main()