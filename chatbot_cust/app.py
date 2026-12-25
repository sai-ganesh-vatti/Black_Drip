"""
Black Drip Customer Care RAG Retrieval API.

Serves chunked knowledge base entries from `chunks.json` and provides a fast,
dependency-free BM25-style retrieval endpoint for customer support chatbots.
"""

from __future__ import annotations

import asyncio
import json
import math
import re
import signal
import sys
from collections import Counter
from pathlib import Path
from typing import Any

import uvicorn
from fastapi import FastAPI, HTTPException, Query
from pydantic import BaseModel, Field

from chunker import build_chunks
from pipeline import build_tfidf_index, execute_pipeline

BASE_DIR = Path(__file__).resolve().parent
INFO_PATH = BASE_DIR / "info.txt"
CHUNKS_PATH = BASE_DIR / "chunks.json"

TOKEN_RE = re.compile(r"[a-z0-9]+")

app = FastAPI(
    title="Black Drip Customer Care RAG Service",
    version="0.1.0",
    description="Chunked customer care knowledge base and retrieval API for Black Drip.",
)


class SearchRequest(BaseModel):
    query: str = Field(..., min_length=2, description="Customer question or search terms.")
    top_k: int = Field(default=3, ge=1, le=10, description="Number of chunks to return.")


class RechunkRequest(BaseModel):
    chunk_size: int = Field(default=480, ge=150, le=2000)
    overlap: int = Field(default=80, ge=0, le=400)


def tokenize(text: str) -> list[str]:
    return TOKEN_RE.findall(text.lower())


def load_chunks_payload() -> dict[str, Any]:
    if not CHUNKS_PATH.exists():
        chunks = build_chunks(INFO_PATH)
        payload = {
            "source_file": INFO_PATH.name,
            "chunk_size": 480,
            "overlap": 80,
            "total_chunks": len(chunks),
            "chunks": chunks,
        }
        CHUNKS_PATH.write_text(
            json.dumps(payload, indent=2, ensure_ascii=False) + "\n",
            encoding="utf-8",
        )
        return payload

    return json.loads(CHUNKS_PATH.read_text(encoding="utf-8"))


def score_chunks(query: str, chunks: list[dict[str, Any]], top_k: int) -> list[dict[str, Any]]:
    query_tokens = tokenize(query)
    if not query_tokens or not chunks:
        return []

    doc_tokens = [tokenize(c["text"]) for c in chunks]
    num_docs = len(doc_tokens)
    avg_dl = sum(len(dt) for dt in doc_tokens) / max(1, num_docs)

    df: Counter[str] = Counter()
    for tokens in doc_tokens:
        df.update(set(tokens))

    k1 = 1.5
    b = 0.75
    scored: list[tuple[float, dict[str, Any]]] = []

    for chunk, tokens in zip(chunks, doc_tokens):
        tf = Counter(tokens)
        dl = len(tokens)
        score = 0.0
        for qt in query_tokens:
            if qt not in tf:
                continue
            idf = math.log(1 + (num_docs - df[qt] + 0.5) / (df[qt] + 0.5))
            freq = tf[qt]
            denom = freq + k1 * (1 - b + b * (dl / max(1.0, avg_dl)))
            score += idf * ((freq * (k1 + 1)) / denom)

        if score > 0:
            scored.append((round(score, 4), chunk))

    scored.sort(key=lambda item: item[0], reverse=True)
    return [
        {"score": s, **chunk}
        for s, chunk in scored[:top_k]
    ]


@app.get("/health")
def health() -> dict[str, Any]:
    payload = load_chunks_payload()
    return {
        "status": "ok",
        "total_chunks": payload.get("total_chunks", 0),
        "source_file": payload.get("source_file", INFO_PATH.name),
    }


@app.get("/chunks")
def get_chunks(section: str | None = Query(default=None)) -> dict[str, Any]:
    payload = load_chunks_payload()
    chunks = payload.get("chunks", [])
    if section:
        needle = section.strip().lower()
        chunks = [c for c in chunks if needle in c.get("section", "").lower()]
    return {
        "total": len(chunks),
        "chunks": chunks,
    }


@app.post("/search")
def search_chunks(body: SearchRequest) -> dict[str, Any]:
    payload = load_chunks_payload()
    results = score_chunks(body.query, payload.get("chunks", []), top_k=body.top_k)
    return {
        "query": body.query,
        "matches": len(results),
        "results": results,
    }


@app.post("/rechunk")
def rechunk(body: RechunkRequest) -> dict[str, Any]:
    if not INFO_PATH.exists():
        raise HTTPException(status_code=404, detail="info.txt not found")
    if body.overlap >= body.chunk_size:
        raise HTTPException(status_code=400, detail="overlap must be smaller than chunk_size")

    chunks = build_chunks(INFO_PATH, max_chars=body.chunk_size, overlap_chars=body.overlap)
    payload = {
        "source_file": INFO_PATH.name,
        "chunk_size": body.chunk_size,
        "overlap": body.overlap,
        "total_chunks": len(chunks),
        "chunks": chunks,
    }
    CHUNKS_PATH.write_text(
        json.dumps(payload, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    build_tfidf_index(list(chunks), save=True)
    return {"status": "rechunked", "total_chunks": len(chunks)}


@app.post("/chat")
def chat(body: SearchRequest) -> dict[str, Any]:
    """Run full pipeline: tokenize -> TF-IDF vector search -> model selection -> answer."""
    return execute_pipeline(body.query, top_k=body.top_k)


async def _serve_with_ctrl_c(host: str = "127.0.0.1", port: int = 8000) -> None:
    config = uvicorn.Config(
        app,
        host=host,
        port=port,
        log_level="info",
        timeout_graceful_shutdown=1,
    )
    server = uvicorn.Server(config)

    if hasattr(signal, "SIGBREAK"):
        signal.signal(signal.SIGBREAK, server.handle_exit)

    async def _signal_wakeup() -> None:
        # Keep Windows event loop responsive to Ctrl+C while idle.
        while not server.should_exit:
            await asyncio.sleep(0.2)

    wakeup_task = asyncio.create_task(_signal_wakeup())
    try:
        await server.serve()
    finally:
        server.should_exit = True
        wakeup_task.cancel()


def run_server(host: str = "127.0.0.1", port: int = 8000) -> None:
    if sys.platform == "win32":
        loop = asyncio.SelectorEventLoop()
        asyncio.set_event_loop(loop)
        try:
            loop.run_until_complete(_serve_with_ctrl_c(host=host, port=port))
        except KeyboardInterrupt:
            print("\nServer stopped.", flush=True)
        finally:
            loop.close()
    else:
        try:
            asyncio.run(_serve_with_ctrl_c(host=host, port=port))
        except KeyboardInterrupt:
            print("\nServer stopped.", flush=True)


if __name__ == "__main__":
    run_server()
