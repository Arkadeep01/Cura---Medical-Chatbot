from dotenv import load_dotenv
import os
import time
import hashlib
from src.helper import load_pdf_files, filter_to_minimal_documents, text_split, download_embeddings

from langchain_pinecone import PineconeVectorStore
from pinecone import ServerlessSpec
from pinecone import Pinecone
load_dotenv()

PINECONE_API_KEY = os.getenv("PINECONE_API_KEY")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

os.environ["GEMINI_API_KEY"] = GEMINI_API_KEY # type: ignore
os.environ["PINECONE_API_KEY"] = PINECONE_API_KEY # type: ignore


extracted_data = load_pdf_files("data")
filter_data = filter_to_minimal_documents(extracted_data)
text_chunks = text_split(filter_data)

seen_fingerprints = set()
unique_chunks = []
for chunk in text_chunks:
    fingerprint = hashlib.sha256(chunk.page_content.encode("utf-8")).hexdigest()
    if fingerprint not in seen_fingerprints:
        seen_fingerprints.add(fingerprint)
        unique_chunks.append(chunk)

chunk_ids = [
    hashlib.sha256(chunk.page_content.encode("utf-8")).hexdigest()[:32]
    for chunk in unique_chunks
]

embeddings = download_embeddings()

pinecone_api_key = PINECONE_API_KEY
pc = Pinecone(api_key=pinecone_api_key)


index_name = "cura-medical-chatbot"  # change if desired

if not pc.has_index(index_name):
    pc.create_index(
        name=index_name,
        dimension=384,
        metric="cosine",
        spec=ServerlessSpec(cloud="aws", region="us-east-1"),
    )

while not pc.describe_index(index_name).status["ready"]:
    time.sleep(1)

index = pc.Index(index_name)
index.delete(delete_all=True)

docsearch = PineconeVectorStore.from_documents(
    documents=unique_chunks,
    index_name=index_name,
    embedding=embeddings,
    ids=chunk_ids,
)

print(f"Upserted {len(unique_chunks)} unique chunks into '{index_name}'.")
