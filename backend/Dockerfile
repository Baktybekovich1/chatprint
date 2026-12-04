FROM python:3.12-slim

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1 \
    UPLOAD_DIR=/data/uploads

WORKDIR /app
COPY pyproject.toml ./
COPY engine ./engine
COPY config ./config
COPY accounts ./accounts
COPY reports ./reports
COPY manage.py entrypoint.sh ./
RUN pip install --no-cache-dir . \
    && useradd --system --create-home app \
    && mkdir -p /data/uploads /app/staticfiles \
    && chown -R app:app /data /app/staticfiles \
    && chmod +x /app/entrypoint.sh

USER app
EXPOSE 8000
ENTRYPOINT ["/app/entrypoint.sh"]
CMD ["web"]
