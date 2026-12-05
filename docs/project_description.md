# 🩺 RAG Medical Chatbot

An end-to-end **Retrieval-Augmented Generation (RAG) Medical Chatbot** web application that answers medical questions using verified context from a medical knowledge base. Built with **Python, LangChain, OpenAI GPT-4o, Pinecone, and Flask**, and deployed to **AWS** via an automated **GitHub Actions CI/CD** pipeline.

---

## ✨ Key Features

* **Context-Grounded Answers:** Uses Retrieval-Augmented Generation (RAG) to retrieve relevant medical literature before generating responses, reducing hallucinations.
* **Semantic Vector Search:** Converts medical documents into 384-dimensional embeddings (`all-MiniLM-L6-v2`) and stores them in a serverless **Pinecone** vector database for fast cosine-similarity retrieval.
* **Interactive Web Interface:** Clean, responsive **Flask** chat UI for real-time Q&A.
* **Automated Cloud Deployment:** Containerized with **Docker** and automatically built, pushed to **AWS ECR**, and deployed to **AWS EC2** on every push to `main`.

---

## 🛠️ Tech Stack

* **Language:** Python 3.10+
* **LLM & Orchestration:** OpenAI GPT-4o, LangChain
* **Vector Database & Embeddings:** Pinecone (Serverless), Hugging Face (`sentence-transformers/all-MiniLM-L6-v2`)
* **Backend & Frontend:** Flask, HTML/CSS
* **DevOps & Cloud:** Docker, GitHub Actions, AWS IAM, AWS ECR, AWS EC2

---

## 🏗️ How It Works

1. **Data Ingestion (Offline):** Medical PDFs are loaded, split into overlapping text chunks (`chunk_size=500`, `chunk_overlap=20`), embedded, and indexed into Pinecone.
2. **Retrieval & Generation (Online):** When a user submits a question in the Flask app, the query is embedded and matched against Pinecone to fetch the top 3 most relevant chunks. LangChain injects this context into a system prompt, and GPT-4o generates a concise, accurate response.

---

## ⚠️ Medical Disclaimer

*This project is for educational and informational purposes only. It is **not** a substitute for professional medical advice, diagnosis, or treatment. Always seek the advice of a qualified healthcare provider with any questions you may have regarding a medical condition.*