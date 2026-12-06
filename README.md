---
title: Cura Medical Chatbot
emoji: 🩺
colorFrom: blue
colorTo: green
sdk: gradio
app_file: app.py
pinned: false
---

# Cura Medical Chatbot

A **Retrieval-Augmented Generation (RAG)** medical chatbot that answers health questions using context retrieved from *The Gale Encyclopedia of Medicine*. It combines **Flask**, **LangChain**, **Google Gemini**, **Pinecone**, and local **Hugging Face embeddings**, and runs as a Docker container (Render-ready; listens on the `PORT` variable, default **7860**).

## Architecture

<p align="center">
  <img src="static/assets/Medical%20Chatbot.png" alt="Cura RAG architecture: medical book, chunking, embeddings, Pinecone vector database, LLM" width="800">
</p>

<p align="center"><em>Retrieval returns the top 5 chunks (k=5) from Pinecone.</em></p>

## Features

- **Grounded answers:** the LLM must answer only from retrieved passages and refuses when the context is insufficient.
- **Semantic search:** 384-dimensional `all-MiniLM-L6-v2` embeddings in a serverless Pinecone index (`cura-medical-chatbot`, cosine similarity, top 5 matches).
- **Model fallbacks:** `gemini-3.5-flash-lite` with fallback to `gemini-3.5-flash`, `gemini-3.1-flash-lite`, and `gemini-flash-lite-latest` on quota or availability errors.
- **Safe prompt:** no diagnoses, prescriptions, or dosages; emergency symptoms trigger advice to contact a doctor or local emergency services.
- **Polished chat UI:** light/dark themes, starter questions, typing indicator, clear chat, retry on failure, dismissible disclaimer, and `Enter`-to-send.
- **Health endpoint:** `GET /health` returns `{"status": "ok"}`.
- **Reproducible ingestion:** PDF chunks are de-duplicated by SHA-256 with deterministic IDs, so re-running the indexing script is idempotent.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Language / runtime | Python 3.11 (`python:3.11-slim` in Docker) |
| LLM | Google Gemini via `langchain-google-genai` |
| Orchestration | LangChain (`create_retrieval_chain`, `create_stuff_documents_chain`) |
| Vector store | Pinecone serverless index, cosine similarity |
| Embeddings | `sentence-transformers/all-MiniLM-L6-v2` (Hugging Face, local) |
| Web | Flask + Jinja2 templates + vanilla HTML/CSS/JS |
| Config | `python-dotenv` (`.env` locally, platform secrets in deployment) |
| Deployment | Docker container (Render-ready), `PORT` variable, default 7860 |

## How It Works

1. **Ingestion (once):** `store_input.py` loads PDFs from `data/`, filters metadata to `source`, splits text into 1000-character chunks with 150-character overlap, removes duplicates, creates the Pinecone index if needed, clears it, and upserts the embedded chunks.
2. **Query (runtime):** `app.py` validates the index at startup, embeds the incoming question, retrieves the 5 most similar chunks, injects them into the system prompt in `src/prompt.py`, and returns the Gemini answer to the browser as plain text.

## Project Structure

```text
app.py                  Flask app, RAG chain, routes (/, /health, /get)
store_input.py          One-time Pinecone index population script
src/helper.py           PDF loading, filtering, chunking, embeddings
src/prompt.py           Context-grounded system prompt
templates/index.html    Chat interface
static/                 script.js, style.css, assets/ (logo and favicons)
data/Medical_book.pdf   Knowledge base source PDF
research/trials.ipynb   Local experiments
docs/                   project_description.md, Tech_Spec.md
Dockerfile              Non-root container, model cached at build, port 7860
requirements.txt        Python dependencies
setup.py                Package metadata
```

## Getting Started

### Prerequisites

- Python 3.10+ (3.11 recommended)
- A Pinecone API key
- A Google Gemini API key
- Docker (only for container builds)

### 1. Install dependencies

```bash
pip install -r requirements.txt
```

This also installs the local package via `setup.py` (`-e .`).

### 2. Configure environment

Create a `.env` file in the project root (it is gitignored):

```text
PINECONE_API_KEY=your_pinecone_api_key
GEMINI_API_KEY=your_gemini_api_key
```

### 3. Populate the vector index (once)

```bash
python store_input.py
```

This creates `cura-medical-chatbot` (384 dimensions, cosine, serverless `us-east-1`) if absent, deletes any existing vectors, and uploads the unique chunks. Run it only when the knowledge base changes.

### 4. Run the app

```bash
python app.py
```

Open <http://localhost:7860>. The app fails fast with a clear message if the Pinecone key is missing, the index does not exist, or its dimension is not 384.

## API

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/` | Renders the chat interface |
| `GET` | `/health` | Returns `{"status": "ok"}` |
| `GET`, `POST` | `/get` | Accepts form field `msg`, returns the generated answer as plain text |

## Deployment

The app runs as a Docker container (Render-ready). The `Dockerfile` builds a non-root (UID 1000) image, installs dependencies, bakes the embedding model into the image, and serves the Flask app with Gunicorn on the `PORT` variable (default **7860**). Set `PINECONE_API_KEY` and `GEMINI_API_KEY` as environment variables/secrets and make sure the Pinecone index has already been populated.

There is no GitHub Actions / AWS ECR / EC2 pipeline in this repository.

## Documentation

- [Project description](docs/project_description.md)
- [Technical specification](docs/Tech_Spec.md)

## Medical Disclaimer

This project is for educational and informational purposes only. It is **not** a substitute for professional medical advice, diagnosis, or treatment. Always seek the advice of a qualified healthcare provider with any questions you may have regarding a medical condition.
