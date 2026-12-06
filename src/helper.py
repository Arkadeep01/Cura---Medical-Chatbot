from langchain_community.document_loaders import PyPDFLoader, DirectoryLoader
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_community.embeddings import FastEmbedEmbeddings
from langchain.schema import Document
from typing import List
from pathlib import Path
import os

#Extract Data From the PDF File
def load_pdf_files(data_dir: str) -> list[Document]:
  documents: list[Document] = []
  for pdf_path in Path(data_dir).glob("*.pdf"):
    documents.extend(PyPDFLoader(str(pdf_path)).load())

  return documents



def filter_to_minimal_documents(documents: List[Document]) -> List[Document]:
    """
    Given a list of Document objects, return a new list containing only 
    the "source" in the metadata and the original count.
    """

    minimal_docs: List[Document] = []
    for doc in documents:
      src = doc.metadata.get("source")
      minimal_docs.append(
        Document(
          page_content=doc.page_content,
          metadata={"source": src}
        )
      )
    return minimal_docs



#Split the Data into Text Chunks
def text_split(minimal_docs):
  text_splitter = RecursiveCharacterTextSplitter(
    chunk_size=1000,
    chunk_overlap=150,
    length_function=len
  )
  texts_chunks = text_splitter.split_documents(minimal_docs)
  return texts_chunks



#Download the Embeddings from HuggingFace 
def download_embeddings():
  return FastEmbedEmbeddings(
    model_name="sentence-transformers/all-MiniLM-L6-v2",
    cache_dir=os.path.join(os.getcwd(), ".fastembed_cache")
  )