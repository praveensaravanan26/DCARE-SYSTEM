FROM python:3.11-slim

WORKDIR /app

# Install Tesseract OCR and OpenMP runtime for XGBoost
RUN apt-get update && apt-get install -y --no-install-recommends \
    tesseract-ocr \
    libgomp1 \
    libgl1 \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r /app/requirements.txt

COPY . /app/ai-service

ENV DCARE_MODELS_DIR=/app/models
ENV DCARE_UPLOAD_DIR=/app/uploaded-documents
ENV PYTHONPATH=/app/ai-service

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--app-dir", "/app/ai-service", "--host", "0.0.0.0", "--port", "8000"]
