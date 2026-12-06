from flask import Flask, render_template, request
from langchain_google_genai import ChatGoogleGenerativeAI
from google.api_core.exceptions import NotFound, ResourceExhausted
from src.helper import download_embeddings
from langchain_pinecone import PineconeVectorStore
from pinecone import Pinecone
from langchain.chains import create_retrieval_chain
from langchain.chains.combine_documents import create_stuff_documents_chain
from langchain_core.prompts import ChatPromptTemplate
from dotenv import load_dotenv
from src.prompt import system_prompt
import os

app = Flask(__name__)

load_dotenv()

PINECONE_API_KEY = os.getenv("PINECONE_API_KEY")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

os.environ["GEMINI_API_KEY"] = GEMINI_API_KEY # type: ignore
os.environ["PINECONE_API_KEY"] = PINECONE_API_KEY # type: ignore


embeddings = download_embeddings()

index_name = "cura-medical-chatbot"
EMBEDDING_DIMENSION = 384


def load_vector_store():
    if not PINECONE_API_KEY:
        raise RuntimeError(
            "PINECONE_API_KEY is not set. Set it in the environment before starting the app."
        )
    pc = Pinecone(api_key=PINECONE_API_KEY)
    if not pc.has_index(index_name):
        raise RuntimeError(
            f"Pinecone index '{index_name}' does not exist. "
            "Run `python store_input.py` once to create and populate it before starting the app."
        )
    index_info = pc.describe_index(index_name)
    if index_info.dimension != EMBEDDING_DIMENSION:
        raise RuntimeError(
            f"Pinecone index '{index_name}' has dimension {index_info.dimension}, "
            f"but embeddings use {EMBEDDING_DIMENSION}. "
            "Rebuild the index with `python store_input.py`."
        )
    return PineconeVectorStore.from_existing_index(
        index_name=index_name,
        embedding=embeddings
    )


docsearch = load_vector_store()

retriever = docsearch.as_retriever(search_type="similarity", search_kwargs={"k": 5})

CHAT_MODELS = [
    "gemini-3.5-flash-lite",
    "gemini-3.5-flash",
    "gemini-3.1-flash-lite",
    "gemini-flash-lite-latest",
]


def build_chat_model(model_name):
    return ChatGoogleGenerativeAI(
        model=model_name,
        google_api_key=GEMINI_API_KEY,
        temperature=0,
        max_retries=1,
        timeout=60,
    )


chat_model = build_chat_model(CHAT_MODELS[0]).with_fallbacks(
    [build_chat_model(model_name) for model_name in CHAT_MODELS[1:]],
    exceptions_to_handle=(ResourceExhausted, NotFound),
)

prompt = ChatPromptTemplate.from_messages(
    [
        ("system", system_prompt),
        ("human", "{input}"),
    ]
)

question_answer_chain = create_stuff_documents_chain(chat_model, prompt)
rag_chain = create_retrieval_chain(retriever, question_answer_chain)


@app.route("/")
def index():
    return render_template("index.html")

@app.route("/health")
def health():
    return {"status": "ok"}, 200

@app.route("/get", methods=["GET", "POST"])
def chat():
    msg = request.form["msg"]
    print(msg)
    response = rag_chain.invoke({"input": msg})
    print("Response : ", response["answer"])
    return str(response["answer"])

if __name__ == '__main__':
    app.run(host="0.0.0.0", port=7860, debug=False, use_reloader=False)
