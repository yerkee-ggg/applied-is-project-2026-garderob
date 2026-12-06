FROM python:3.12-slim
WORKDIR /workspace
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 DATABASE_URL=sqlite:////data/warehouse.sqlite3
COPY requirements.txt requirements.lock.txt ./
RUN pip install --no-cache-dir -r requirements.txt && useradd --uid 10001 --create-home warehouse && mkdir /data && chown warehouse /data
COPY --chown=warehouse app ./app
USER warehouse
EXPOSE 8000
CMD ["sh","-c","python -m app.seed && uvicorn app.main:app --host 0.0.0.0 --port 8000"]
