# ---- Backend image: FastAPI + Uvicorn ---------------------------------------
FROM python:3.12-slim

# Do not write .pyc files, and print logs immediately (so "docker logs" is live).
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# Install dependencies first. Docker caches this layer, so rebuilds are fast
# unless requirements.txt changes.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy ONLY the application code. Secrets (.env), venv, etc. are excluded by
# .dockerignore. Configuration arrives at run time via "--env-file".
COPY app ./app

# Do not run the app as root inside the container.
RUN useradd --create-home --uid 1000 appuser
USER appuser

EXPOSE 8000

# Lets "docker ps" show (healthy) / (unhealthy). It checks the app only, not the database.
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/')" || exit 1

# 0.0.0.0 = listen on all interfaces, so other containers (Nginx) can reach it.
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
