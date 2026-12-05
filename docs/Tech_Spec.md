# Technical Specification: RAG Medical Chatbot

## 1. Overview
This document outlines the technical architecture for an end-to-end **Retrieval-Augmented Generation (RAG) Medical Chatbot**. The application allows users to ask medical questions via a web interface and receive accurate, context-grounded responses derived from a medical knowledge base (*The Gale Encyclopedia of Medicine*), powered by OpenAI GPT, LangChain, Pinecone, and Flask, and deployed to AWS via an automated CI/CD pipeline.

---

## 2. Technology Stack
* **Programming Language:** Python 3.10+
* **LLM:** Google Gemini (`gemini-3.5-flash-lite`, `gemini-3.5-flash`, `gemini-3.1-flash-lite`)
* **Orchestration Framework:** LangChain (`langchain`, `langchain_google_genai`, `langchain-pinecone`, `langchain-community`)
* **Vector Database:** Pinecone (Serverless Index, Cosine Similarity)
* **Embeddings:** Hugging Face (`sentence-transformers`, 384 dimensions)
* **Web Framework:** Flask (REST API + HTML/CSS Chat UI)
* **Containerization:** Docker
* **CI/CD & Cloud Infrastructure:** GitHub Actions, AWS IAM, AWS ECR, AWS EC2 (Ubuntu)

---

## 3. System Architecture

### 3.1 Data Ingestion & Indexing Pipeline (Offline)
1. **Document Loading:** Extract raw text from the source PDF(s) using `PyPDFLoader` (`pypdf`).
2. **Metadata Filtering:** Strip unnecessary metadata, retaining only `source` and `page_content` to optimize storage.
3. **Text Chunking:** Split documents using `RecursiveCharacterTextSplitter` with `chunk_size=1500` and `chunk_overlap=150`.
4. **Embedding Generation:** Convert text chunks into 384-dimensional dense vectors using `HuggingFaceEmbeddings` (`all-MiniLM-L6-v2`).
5. **Vector Storage:** Upsert the generated embeddings into a Pinecone Serverless index (`us-east-1`, `metric="cosine"`).

### 3.2 Retrieval & Generation Pipeline (Online)
1. **User Query:** User submits a medical query via the Flask web UI.
2. **Vector Search:** The query is embedded and matched against the Pinecone index using a similarity retriever (`k=3` top relevant chunks).
3. **Prompt Augmentation:** LangChain's `create_stuff_documents_chain` injects the retrieved context into a system prompt instructing the LLM to answer concisely and rely strictly on the provided context.
4. **Response Generation:** `gemini-3.5-flash-lite` generates the final response, which is returned to the Flask frontend.

---

## 4. Project Directory Structure
```text
├── .github/
│   └── workflows/
│       └── cicd.yaml           # GitHub Actions CI/CD pipeline
├── data/
│   └── medical_book.pdf        # Source knowledge base
├── src/
│   ├── __init__.py
│   ├── helper.py               # PDF loading, chunking, and embedding utilities
│   └── prompt.py               # System prompt templates
├── static/
│   └── style.css               # Frontend styling
├── templates/
│   └── chat.html               # Chat interface
├── app.py                      # Flask application & RAG chain initialization
├── store_index.py              # One-time script to populate Pinecone index
├── Dockerfile                  # Container definition
├── requirements.txt            # Python dependencies
├── setup.py                    # Local package installation
└── .env                        # Environment variables (excluded from git)
```

---

## 5. API & Interface Design

### Endpoints
* **`GET /`**
  * **Description:** Renders the main chat interface (`chat.html`).
* **`POST /get`**
  * **Description:** Accepts a user message, runs the LangChain retrieval chain, and returns the generated answer.
  * **Request Payload:** Form data (`msg`: string)
  * **Response:** Plain text / JSON response containing the LLM's answer.

---

## 6. Environment Variables & Secrets
The following secrets must be configured in `.env` (for local development) and GitHub Repository Secrets (for CI/CD):
* `OPENAI_API_KEY`: Authentication key for OpenAI GPT-4o.
* `PINECONE_API_KEY`: Authentication key for Pinecone vector database.
* `AWS_ACCESS_KEY_ID` & `AWS_SECRET_ACCESS_KEY`: IAM credentials with ECR and EC2 permissions.
* `AWS_REGION`: Target AWS region (e.g., `us-east-1`).
* `ECR_REPOSITORY_NAME`: Name of the Amazon ECR repository.

---

## 7. Deployment & CI/CD Pipeline (AWS)

### 7.1 Containerization (`Dockerfile`)
* Base image: `python:3.10-slim-buster`
* Installs dependencies from `requirements.txt`.
* Exposes port `8082` and runs `python3 app.py`.

### 7.2 Automated Workflow (`cicd.yaml`)
Triggered on `push` to the `main` branch:
1. **Continuous Integration:**
   * Checks out the repository.
   * Authenticates with AWS IAM and logs into Amazon ECR.
   * Builds the Docker image and pushes it to the ECR repository.
2. **Continuous Deployment (Self-Hosted Runner on EC2):**
   * An Ubuntu EC2 instance configured as a GitHub self-hosted runner pulls the latest Docker image from ECR.
   * Stops/removes any existing running container.
   * Launches the new container on port `8080` with injected environment variables (`OPENAI_API_KEY`, `PINECONE_API_KEY`).

---

## 8. Security & Operational Considerations
* **Medical Disclaimer:** The UI should clearly state that the chatbot provides informational responses only and is not a substitute for professional medical advice.
* **Network Security:** Configure AWS EC2 Security Groups to allow inbound traffic on port `8080` (or route through an Application Load Balancer / Nginx reverse proxy on HTTPS port `443`).
* **Rate Limiting & Cost Control:** Monitor OpenAI API usage and Pinecone read/write units to prevent unexpected billing spikes.