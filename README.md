# Rag Chat Bot

## 1. Project Overview
Rag Chat Bot is a Retrieval-Augmented Generation (RAG) application that allows users to upload documents and interact with them through a conversational interface. The system retrieves relevant content from a vector store and uses a Gemini-based language model to generate responses grounded in the uploaded knowledge base.

## 2. Objectives
The primary objectives of this project are to:
- enable users to upload documents such as PDF, TXT, and MD files
- ingest those files into a vector database for semantic retrieval
- provide a chat interface for asking questions about the uploaded content
- return grounded answers with references to the retrieved source documents

## 3. Scope
### In Scope
- document ingestion from supported text-based and PDF files
- chunking and embedding of uploaded documents
- semantic retrieval from ChromaDB
- chat-based question answering using Gemini
- a React frontend for user interaction

### Out of Scope
- support for non-text document formats such as images or spreadsheets
- multi-user authentication and role-based access control
- real-time collaboration features

## 4. Functional Requirements
- Users can upload documents through the web interface.
- The system can ingest uploaded files into the knowledge base.
- Users can ask natural language questions about the ingested documents.
- The system retrieves relevant chunks and generates contextual responses.
- The system provides source references for the retrieved content.

## 5. Non-Functional Requirements
- The application should be easy to run locally using Python and Node.js.
- The system should provide a responsive and user-friendly interface.
- The backend should support API-based communication between the frontend and the AI components.
- The solution should be maintainable and suitable for future extension.

## 6. Technology Stack
- Python
- FastAPI
- LangChain
- ChromaDB
- Hugging Face sentence-transformers
- Gemini API
- React + Vite
- Tailwind CSS

## 7. Project Structure
- app.py: FastAPI backend entry point
- ingest.py: document ingestion script
- ingestion/: ingestion pipeline components
- Retrieval/: retrieval and prompt generation logic
- rag-ui/: React frontend application
- chroma_db/: persisted vector database files

## 8. Setup Instructions
### Prerequisites
- Python 3.10+
- Node.js 18+
- A valid Gemini API key stored in the environment as GOOGLE_API_KEY

### Backend Setup
```bash
pip install -r requirements.txt
python app.py
```

### Frontend Setup
```bash
cd rag-ui
npm install
npm run dev
```

## 9. Usage
1. Start the backend server.
2. Start the frontend development server.
3. Upload a document through the UI.
4. Ask questions about the uploaded document in the chat interface.

## 10. Notes
This project is intended as a practical RAG implementation and can be extended to support more document formats, stronger retrieval strategies, and production deployment features.
