FROM python:3.11-slim

# Non-root user (Hugging Face Spaces runs containers as uid 1000)
RUN useradd -m -u 1000 user
USER user

ENV HOME=/home/user \
    PATH=/home/user/.local/bin:$PATH \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    HF_HOME=/home/user/.cache/huggingface \
    PIP_DEFAULT_TIMEOUT=300 \
    PIP_RETRIES=10

WORKDIR $HOME/app

# Dependencies first (best layer caching)
COPY --chown=user requirements.txt setup.py ./
COPY --chown=user src ./src

# CPU-only PyTorch first, so requirements.txt doesn't pull the CUDA build
RUN pip install torch --index-url https://download.pytorch.org/whl/cpu && \
    pip install -r requirements.txt

# Bake the embedding model into the image
RUN python -c "from src.helper import download_embeddings; download_embeddings()"

# After the model is cached, never call the Hub at runtime
ENV HF_HUB_OFFLINE=1

# App code last, so code edits don't invalidate the model layer
COPY --chown=user . .

EXPOSE 7860

CMD ["python", "app.py"]