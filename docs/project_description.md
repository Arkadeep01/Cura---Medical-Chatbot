# 🩺 Cura Medical Chatbot

An end-to-end **Retrieval-Augmented Generation (RAG) medical chatbot** web application that answers health questions using context retrieved from *The Gale Encyclopedia of Medicine*. Built with **Python, Flask, LangChain, Google Gemini, Pinecone, and Hugging Face embeddings**, containerized with **Docker**, and served on port **7860** (the standard Hugging Face Spaces Docker port).

---

## ✨ Key Features

* **Context-Grounded Answers:** Retrieves relevant passages from the medical knowledge base before generating a response; the system prompt in `src/prompt.py` instructs the model to answer only from the retrieved context and to refuse when evidence is missing.
* **Semantic Vector Search:** Documents are embedded with `sentence-transformers/all-MiniLM-L6-v2` (384 dimensions) and indexed in a serverless **Pinecone** index (`cura-medical-chatbot`, cosine similarity) for fast top-5 retrieval.
* **Model Fallbacks:** The primary model is `gemini-3.5-flash-lite`, with automatic fallback to `gemini-3.5-flash`, `gemini-3.1-flash-lite`, and `gemini-flash-lite-latest` when a model is unavailable or out of quota.
* **Model-Agnostic Quality Controls:** Embeddings are generated locally (no embedding API key needed), and the ingestion script de-duplicates chunks with SHA-256 fingerprints and assigns deterministic IDs so re-indexing is idempotent.
* **Interactive Chat UI:** A responsive Flask-served interface in `templates/index.html` with light/dark themes, starter questions, typing indicator, clear-chat button, dismissible medical disclaimer, retry on failure, and `Enter`-to-send behavior.
* **Health Check:** A `GET /health` endpoint returns `{"status": "ok"}` for uptime monitoring.
* **Containerized Deployment:** The `Dockerfile` runs as a non-root user on Python 3.11, pre-downloads the embedding model at build time, and forces offline Hugging Face Hub access at runtime for reliability.

---

## 🛠️ Tech Stack

* **Language & Runtime:** Python 3.11 (Docker image `python:3.11-slim`)
* **LLM:** Google Gemini via `langchain-google-genai` (`ChatGoogleGenerativeAI`), with fallback chain
* **Orchestration:** LangChain (`create_retrieval_chain`, `create_stuff_documents_chain`, `ChatPromptTemplate`)
* **Vector Database:** Pinecone serverless index (`cura-medical-chatbot`, dimension 384, metric `cosine`, `us-east-1` on AWS)
* **Embeddings:** Hugging Face `sentence-transformers/all-MiniLM-L6-v2` via `HuggingFaceEmbeddings`
* **PDF Processing:** `pypdf` (`PyPDFLoader`) and `RecursiveCharacterTextSplitter`
* **Backend & Frontend:** Flask, Jinja2 templates, vanilla HTML/CSS/JavaScript
* **Configuration:** `python-dotenv` (`.env` for local development; platform secrets in deployment)
* **Deployment:** Docker image served on port **7860**, configured for **Hugging Face Spaces** (Docker SDK) via the frontmatter in `README.md`

---

## 🏗️ How It Works

1. **Data Ingestion (offline, run once):** `store_input.py` loads every PDF in `data/`, strips metadata down to `source`, splits text into overlapping chunks (`chunk_size=1000`, `chunk_overlap=150`), removes duplicate chunks by SHA-256 fingerprint, creates the Pinecone index if it does not exist, clears it, and upserts all chunks with deterministic IDs.
2. **Retrieval & Generation (online):** On each question from the chat UI, `POST /get` embeds the query, retrieves the 5 most similar chunks from Pinecone, injects them into the system prompt from `src/prompt.py`, and streams the Gemini answer back to the frontend as plain text. `app.py` also validates at startup that the index exists and has 384 dimensions.

---

## 📁 Project Layout

```text
app.py                  Flask app, RAG chain, routes (/, /health, /get)
store_input.py          One-time script that builds/populates the Pinecone index
src/helper.py           PDF loading, metadata filtering, chunking, embeddings
src/prompt.py           Context-grounded system prompt with safety rules
templates/index.html    Chat interface (MediCare Assistant)
static/script.js        Chat interactions, themes, retry, abort handling
static/style.css        Light/dark theme and responsive layout
static/assets/          Cura logo and favicon files
data/Medical_book.pdf   Source knowledge base ("The Gale Encyclopedia of Medicine")
research/trials.ipynb   Local experimentation notebook
Dockerfile              Container definition (non-root, port 7860)
requirements.txt        Python dependencies
setup.py                Local package metadata
.env                    Local API keys (gitignored)
docs/                   Project description and technical specification
README.md               Hugging Face Space metadata + project overview
```

---

## ⚠️ Medical Disclaimer

*This project is for educational and informational purposes only. It is **not** a substitute for professional medical advice, diagnosis, or treatment. Always seek the advice of a qualified healthcare provider with any questions you may have regarding a medical condition.*
