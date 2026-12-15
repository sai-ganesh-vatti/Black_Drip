# Black Drip Customer Care Chatbot RAG Setup (Windows 11 Native)

This folder contains the customer care knowledge base, chunking pipeline, and FastAPI retrieval service running natively on **Windows 11** (no WSL, Linux, or Docker required).

## Files

- `info.txt` — Structured customer care knowledge base (About Black Drip, service range, active days/hours, order & cancellation policy, return/refund rules, fabric care, and support contacts).
- `chunker.py` — Section-aware chunking script that converts `info.txt` into overlapping RAG chunks.
- `chunks.json` — Generated JSON chunks ready for retrieval or vector embedding.
- `app.py` — FastAPI retrieval & chat service (`/health`, `/chunks`, `/search`, `/chat`, `/rechunk`).
- `pipeline.py` — End-to-end execution pipeline: user input -> tokenization -> TF-IDF vector search (`vectors.json`) -> model selection -> response generation.
- `requirements.txt` — Python dependencies installed in `.venv`.
- `start.ps1` / `start.bat` — One-click Windows 11 launch scripts.

## Run Interactive Pipeline (CLI)

From the project root:

```powershell
.\chatbot_cust\.venv\bin\python.exe chatbot_cust\pipeline.py
```

Or run a single query directly:

```powershell
.\chatbot_cust\.venv\bin\python.exe chatbot_cust\pipeline.py --query "What is your return policy?"
```

*(Optional: set `$env:GEMINI_API_KEY` to route selected models `gemini-2.5-flash-lite` / `gemini-2.5-flash` / `gemini-2.5-pro` to Gemini instead of local RAG synthesis.)*

## Regenerate Chunks

```powershell
.\chatbot_cust\.venv\bin\python.exe chatbot_cust\chunker.py --chunk-size 480 --overlap 80
```

## Run API Directly on Windows 11

From the project root:

```powershell
.\chatbot_cust\start.ps1
```

Or double-click `chatbot_cust\start.bat` (or run `chatbot_cust\start.bat` in Command Prompt).

### API Endpoints (`http://127.0.0.1:8000`)

- `GET http://127.0.0.1:8000/health` — Service health and loaded chunk count
- `GET http://127.0.0.1:8000/chunks` — List all chunks (supports `?section=return`)
- `POST http://127.0.0.1:8000/search` — Query relevant chunks:
  ```json
  { "query": "What is your return policy for custom garments?", "top_k": 3 }
  ```
- `POST http://127.0.0.1:8000/chat` — Run full tokenize -> vector -> model-selection pipeline
- `POST http://127.0.0.1:8000/rechunk` — Rebuild `chunks.json` and `vectors.json` after updating `info.txt`
- Interactive Swagger docs: `http://127.0.0.1:8000/docs`
