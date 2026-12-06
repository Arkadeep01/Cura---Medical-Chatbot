FROM python:3.11-slim

RUN useradd -m -u 1000 user
USER user

ENV HOME=/home/user \
    PATH=/home/user/.local/bin:$PATH \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DEFAULT_TIMEOUT=300 \
    PIP_RETRIES=10

WORKDIR $HOME/app

COPY --chown=user requirements.txt setup.py ./
COPY --chown=user src ./src

RUN pip install -r requirements.txt

RUN python -c "from src.helper import download_embeddings; download_embeddings()"

COPY --chown=user . .

EXPOSE 7860

CMD ["sh", "-c", "gunicorn -b 0.0.0.0:${PORT:-7860} --timeout 120 --workers 1 --threads 2 app:app"]
