"""
Black Drip Customer Care Execution Pipeline.

Pipeline stages:
1. Take user input (CLI prompt or programmatic call).
2. Tokenize and normalize the input text.
3. Build TF-IDF vectors for knowledge-base chunks and the query, then rank via cosine similarity.
4. Select the appropriate model tier based on query intent, complexity, and vector confidence.
5. Execute response generation using the selected model (grounded local synthesis by default,
   or Gemini REST API when GEMINI_API_KEY is configured).
"""

from __future__ import annotations

import argparse
import json
import math
import os
import re
import urllib.error
import urllib.request
from collections import Counter
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any

from chunker import build_chunks

BASE_DIR = Path(__file__).resolve().parent
INFO_PATH = BASE_DIR / "info.txt"
CHUNKS_PATH = BASE_DIR / "chunks.json"
VECTORS_PATH = BASE_DIR / "vectors.json"

TOKEN_RE = re.compile(r"[a-z0-9]+")

STOPWORDS = frozenset(
    {
        "a", "an", "and", "are", "as", "at", "be", "but", "by", "can", "do",
        "does", "for", "from", "how", "i", "if", "in", "is", "it", "me", "my",
        "of", "on", "or", "our", "so", "that", "the", "their", "this", "to",
        "us", "was", "we", "what", "when", "where", "which", "who", "why",
        "will", "with", "you", "your",
    }
)

POLICY_KEYWORDS = frozenset(
    {"refund", "return", "exchange", "cancel", "cancellation", "defect", "damaged", "claim", "wrong"}
)
CUSTOM_3D_KEYWORDS = frozenset(
    {"3d", "fabric", "cotton", "denim", "terry", "satin", "hex", "decal", "custom", "customizer"}
)


@dataclass
class TokenizedInput:
    raw_text: str
    tokens: list[str]
    meaningful_tokens: list[str]
    token_count: int


@dataclass
class VectorMatch:
    chunk_id: str
    section: str
    cosine_similarity: float
    text: str


@dataclass
class ModelSelection:
    model_name: str
    provider: str
    tier: str
    reason: str
    confidence: float


# ─── Step 1: User Input ───────────────────────────────────────────────────────


def get_user_input(prompt_text: str = "Ask Black Drip Customer Care: ") -> str:
    """Read and validate raw text input from the terminal user."""
    while True:
        user_text = input(prompt_text).strip()
        if user_text:
            return user_text
        print("Please enter a question (or type 'exit' to quit).")


# ─── Step 2: Tokenization ─────────────────────────────────────────────────────


def normalize_token(token: str) -> str:
    """Normalize common English inflections without altering short/domain tokens."""
    if len(token) <= 3 or token.isdigit():
        return token
    if token.endswith("ies") and len(token) > 4:
        return token[:-3] + "y"
    if token.endswith("ing") and len(token) > 5:
        base = token[:-3]
        if len(base) >= 2 and base[-1] == base[-2]:
            base = base[:-1]
        return base
    if token.endswith("ed") and len(token) > 4:
        return token[:-2]
    if token.endswith("s") and not token.endswith(("ss", "us", "is")) and len(token) > 4:
        return token[:-1]
    return token


def tokenize_text(text: str) -> TokenizedInput:
    """Lowercase, extract alphanumeric tokens, normalize inflections, and filter stopwords."""
    tokens = TOKEN_RE.findall(text.lower())
    meaningful = [normalize_token(t) for t in tokens if t not in STOPWORDS]
    if not meaningful:
        meaningful = [normalize_token(t) for t in tokens]

    return TokenizedInput(
        raw_text=text,
        tokens=tokens,
        meaningful_tokens=meaningful,
        token_count=len(tokens),
    )


# ─── Step 3: Vectorization & Cosine Search ────────────────────────────────────


def load_chunks() -> list[dict[str, Any]]:
    """Load chunks from `chunks.json`, generating them from `info.txt` if missing."""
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
        return list(chunks)

    data = json.loads(CHUNKS_PATH.read_text(encoding="utf-8"))
    return data.get("chunks", [])


def build_tfidf_index(chunks: list[dict[str, Any]], save: bool = True) -> dict[str, Any]:
    """Build L2-normalized sparse TF-IDF vectors for all chunks."""
    doc_tokens = [tokenize_text(c["text"]).meaningful_tokens for c in chunks]
    num_docs = len(doc_tokens)
    df: Counter[str] = Counter()
    for tokens in doc_tokens:
        df.update(set(tokens))

    idf: dict[str, float] = {
        term: math.log((1 + num_docs) / (1 + freq)) + 1.0
        for term, freq in df.items()
    }

    chunk_vectors: list[dict[str, Any]] = []
    for chunk, tokens in zip(chunks, doc_tokens):
        tf = Counter(tokens)
        total = max(1, len(tokens))
        weights = {term: (count / total) * idf[term] for term, count in tf.items()}
        norm = math.sqrt(sum(w * w for w in weights.values())) or 1.0
        normalized = {term: round(w / norm, 6) for term, w in weights.items()}

        chunk_vectors.append(
            {
                "id": chunk["id"],
                "section": chunk["section"],
                "text": chunk["text"],
                "vector": normalized,
            }
        )

    index = {
        "vocab_size": len(idf),
        "total_chunks": len(chunk_vectors),
        "idf": {k: round(v, 6) for k, v in idf.items()},
        "items": chunk_vectors,
    }

    if save:
        VECTORS_PATH.write_text(
            json.dumps(index, indent=2, ensure_ascii=False) + "\n",
            encoding="utf-8",
        )

    return index


def vectorize_query(tokenized: TokenizedInput, idf: dict[str, float]) -> dict[str, float]:
    """Project tokenized user input into the TF-IDF vector space."""
    tf = Counter(tokenized.meaningful_tokens)
    total = max(1, len(tokenized.meaningful_tokens))
    weights: dict[str, float] = {}

    for term, count in tf.items():
        if term in idf:
            weights[term] = (count / total) * idf[term]

    norm = math.sqrt(sum(w * w for w in weights.values()))
    if norm == 0:
        return {}

    return {term: w / norm for term, w in weights.items()}


def cosine_similarity(vec_a: dict[str, float], vec_b: dict[str, float]) -> float:
    """Compute cosine similarity between two normalized sparse vectors."""
    if not vec_a or not vec_b:
        return 0.0
    if len(vec_a) > len(vec_b):
        vec_a, vec_b = vec_b, vec_a
    return sum(val * vec_b[term] for term, val in vec_a.items() if term in vec_b)


def search_vectors(
    tokenized: TokenizedInput,
    index: dict[str, Any],
    top_k: int = 3,
) -> tuple[dict[str, float], list[VectorMatch]]:
    """Vectorize the query and return the top-k matching chunks by cosine similarity."""
    query_vec = vectorize_query(tokenized, index["idf"])
    scored: list[VectorMatch] = []

    for item in index["items"]:
        sim = cosine_similarity(query_vec, item["vector"])
        if sim > 0:
            scored.append(
                VectorMatch(
                    chunk_id=item["id"],
                    section=item["section"],
                    cosine_similarity=round(sim, 4),
                    text=item["text"],
                )
            )

    scored.sort(key=lambda m: m.cosine_similarity, reverse=True)
    return query_vec, scored[:top_k]


# ─── Step 4: Model Selection ──────────────────────────────────────────────────


def select_appropriate_model(
    tokenized: TokenizedInput,
    matches: list[VectorMatch],
) -> ModelSelection:
    """
    Choose the best model tier based on query complexity, policy sensitivity,
    and vector retrieval confidence.
    """
    top_score = matches[0].cosine_similarity if matches else 0.0
    token_set = set(tokenized.meaningful_tokens)
    has_policy_intent = bool(token_set & POLICY_KEYWORDS)
    has_3d_intent = bool(token_set & CUSTOM_3D_KEYWORDS)
    has_gemini_key = bool(os.getenv("GEMINI_API_KEY"))

    if top_score < 0.12 or (has_policy_intent and tokenized.token_count >= 10):
        reason = (
            "Low vector similarity confidence requires deeper reasoning."
            if top_score < 0.12
            else "Complex multi-token policy/refund query requires reasoning tier."
        )
        return ModelSelection(
            model_name="gemini-2.5-pro" if has_gemini_key else "local-policy-reasoner",
            provider="google-gemini" if has_gemini_key else "local-rag",
            tier="reasoning",
            reason=reason,
            confidence=top_score,
        )

    if has_policy_intent or has_3d_intent or tokenized.token_count >= 7:
        return ModelSelection(
            model_name="gemini-2.5-flash" if has_gemini_key else "local-rag-synthesizer",
            provider="google-gemini" if has_gemini_key else "local-rag",
            tier="balanced",
            reason=(
                "Multi-part customization or policy query suited for balanced synthesis."
            ),
            confidence=top_score,
        )

    return ModelSelection(
        model_name="gemini-2.5-flash-lite" if has_gemini_key else "local-extractive-fast",
        provider="google-gemini" if has_gemini_key else "local-rag",
        tier="fast",
        reason="High-confidence single-intent FAQ matched directly in vector index.",
        confidence=top_score,
    )


# ─── Step 5: Model Execution ──────────────────────────────────────────────────


def call_gemini_model(model_name: str, query: str, matches: list[VectorMatch]) -> str | None:
    """Optionally call Google Gemini REST API if GEMINI_API_KEY is set."""
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return None

    context = "\n\n".join(f"[{m.chunk_id}] {m.text}" for m in matches)
    prompt = (
        "You are Black Drip Customer Care. Answer concisely using ONLY the verified context below. "
        "If the context does not cover the question, direct the customer to support@blackdrip.studio.\n\n"
        f"Context:\n{context}\n\nCustomer Question: {query}"
    )

    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{model_name}:generateContent?key={api_key}"
    )
    payload = json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return data["candidates"][0]["content"]["parts"][0]["text"].strip()
    except (urllib.error.URLError, KeyError, IndexError, TimeoutError):
        return None


def generate_answer(
    query: str,
    matches: list[VectorMatch],
    selection: ModelSelection,
) -> str:
    """Execute the selected model to produce a customer care answer."""
    if not matches:
        return (
            "I couldn't find an exact policy match in the Black Drip knowledge base. "
            "Please reach out to support@blackdrip.studio (Mon–Sat, 9 AM–8 PM IST)."
        )

    if selection.provider == "google-gemini":
        llm_answer = call_gemini_model(selection.model_name, query, matches)
        if llm_answer:
            return llm_answer

    # Offline Windows 11 grounded synthesis from retrieved vector chunks.
    if selection.tier == "fast":
        return matches[0].text

    combined = "\n\n".join(m.text for m in matches[:2])
    if selection.tier == "reasoning" and selection.confidence < 0.12:
        return (
            f"Closest policy reference (confidence {selection.confidence}):\n\n"
            f"{combined}\n\n"
            "For order-specific review, email claims@blackdrip.studio or support@blackdrip.studio."
        )

    return combined


# ─── Orchestrator ─────────────────────────────────────────────────────────────


def _info_needs_sync() -> bool:
    """Return True if chunks.json or vectors.json is missing or older than info.txt."""
    if not INFO_PATH.exists():
        return False
    if not CHUNKS_PATH.exists() or not VECTORS_PATH.exists():
        return True
    info_mtime = INFO_PATH.stat().st_mtime
    return (
        CHUNKS_PATH.stat().st_mtime < info_mtime
        or VECTORS_PATH.stat().st_mtime < info_mtime
    )


def sync_knowledge_base(force: bool = False) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """Ensure chunks.json and vectors.json are up to date with info.txt."""
    needs_rebuild = force or _info_needs_sync()
    if needs_rebuild or not CHUNKS_PATH.exists():
        chunks = list(build_chunks(INFO_PATH))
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
    else:
        chunks = load_chunks()

    if needs_rebuild or not VECTORS_PATH.exists():
        index = build_tfidf_index(chunks, save=True)
    else:
        index = json.loads(VECTORS_PATH.read_text(encoding="utf-8"))

    return chunks, index


def execute_pipeline(user_query: str, top_k: int = 3, rebuild_vectors: bool = False) -> dict[str, Any]:
    """Run all pipeline stages end-to-end for a single user query."""
    _, index = sync_knowledge_base(force=rebuild_vectors)

    tokenized = tokenize_text(user_query)
    query_vector, matches = search_vectors(tokenized, index, top_k=top_k)
    model_selection = select_appropriate_model(tokenized, matches)
    answer = generate_answer(user_query, matches, model_selection)

    return {
        "input": user_query,
        "tokenization": asdict(tokenized),
        "vector_search": {
            "vocab_size": index["vocab_size"],
            "query_nonzero_dims": len(query_vector),
            "top_matches": [asdict(m) for m in matches],
        },
        "selected_model": asdict(model_selection),
        "answer": answer,
    }


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Run the Black Drip tokenization -> vector -> model-selection pipeline."
    )
    parser.add_argument(
        "--query",
        type=str,
        default=None,
        help="Run a single query instead of interactive mode.",
    )
    parser.add_argument("--top-k", type=int, default=3, help="Top chunks to retrieve.")
    parser.add_argument(
        "--rebuild-vectors",
        action="store_true",
        help="Force rebuilding chunks.json and vectors.json from info.txt.",
    )
    parser.add_argument(
        "--sync-only",
        action="store_true",
        help="Rebuild chunks.json and vectors.json and exit.",
    )
    args = parser.parse_args()

    if args.sync_only:
        chunks, index = sync_knowledge_base(force=True)
        print(f"Synced {len(chunks)} chunks and {index['vocab_size']} vector terms.")
        return

    if args.query:
        result = execute_pipeline(
            args.query,
            top_k=args.top_k,
            rebuild_vectors=args.rebuild_vectors,
        )
        print(json.dumps(result, indent=2, ensure_ascii=False))
        return

    print("Black Drip Customer Care Pipeline (press Ctrl+C or type 'exit' to stop)\n")
    first_run = args.rebuild_vectors
    try:
        while True:
            user_query = get_user_input()
            if user_query.lower() in {"exit", "quit", "q"}:
                print("Goodbye.")
                break

            result = execute_pipeline(
                user_query,
                top_k=args.top_k,
                rebuild_vectors=first_run,
            )
            first_run = False

            print("\n--- Pipeline Trace ---")
            print(f"Tokens ({result['tokenization']['token_count']}): {result['tokenization']['meaningful_tokens']}")
            print(
                f"Vector Dims: {result['vector_search']['query_nonzero_dims']} / "
                f"{result['vector_search']['vocab_size']} vocab"
            )
            for m in result["vector_search"]["top_matches"]:
                print(f"  - {m['chunk_id']} (cosine={m['cosine_similarity']})")
            sel = result["selected_model"]
            print(f"Selected Model: {sel['model_name']} [tier={sel['tier']}, provider={sel['provider']}]")
            print(f"Reason: {sel['reason']}")
            print("\n--- Answer ---")
            print(result["answer"])
            print()
    except (KeyboardInterrupt, EOFError):
        print("\nStopped.")


if __name__ == "__main__":
    main()
