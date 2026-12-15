"""
Semantic + size-bounded chunker for Black Drip customer care knowledge base.

Reads `info.txt`, parses `[SECTION: ...]` blocks, splits each section into
overlapping chunks aligned to paragraph/sentence boundaries, and writes `chunks.json`.
"""

from __future__ import annotations

import argparse
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import TypedDict


class ChunkRecord(TypedDict):
    id: str
    section: str
    chunk_index: int
    char_count: int
    word_count: int
    approx_tokens: int
    source: str
    text: str


SECTION_PATTERN = re.compile(r"^\[SECTION:\s*(.+?)\]\s*$")


def parse_sections(raw_text: str) -> list[tuple[str, str]]:
    """Parse `[SECTION: Title]` markers into `(section_title, body_text)` pairs."""
    sections: list[tuple[str, str]] = []
    current_title = "General"
    buffer: list[str] = []

    for line in raw_text.splitlines():
        match = SECTION_PATTERN.match(line.strip())
        if match:
            body = "\n".join(buffer).strip()
            if body:
                sections.append((current_title, body))
            current_title = match.group(1).strip()
            buffer = []
        else:
            buffer.append(line)

    trailing_body = "\n".join(buffer).strip()
    if trailing_body:
        sections.append((current_title, trailing_body))

    return sections


def split_into_units(text: str, max_chars: int) -> list[str]:
    """Split text into paragraphs/lines/sentences small enough to pack cleanly."""
    paragraphs = [p.strip() for p in re.split(r"\n\s*\n", text) if p.strip()]
    units: list[str] = []

    for para in paragraphs:
        if len(para) <= max_chars:
            units.append(para)
            continue

        # Fall back to single lines, then sentence boundaries.
        lines = [ln.strip() for ln in para.splitlines() if ln.strip()]
        for ln in lines:
            if len(ln) <= max_chars:
                units.append(ln)
                continue

            sentences = [
                s.strip()
                for s in re.split(r"(?<=[.!?])\s+", ln)
                if s.strip()
            ]
            for sent in sentences:
                if len(sent) <= max_chars:
                    units.append(sent)
                else:
                    # Hard wrap by words as last resort.
                    words = sent.split()
                    current = ""
                    for word in words:
                        candidate = f"{current} {word}".strip()
                        if len(candidate) <= max_chars:
                            current = candidate
                        else:
                            if current:
                                units.append(current)
                            current = word
                    if current:
                        units.append(current)

    return units


def chunk_section(
    title: str,
    body: str,
    max_chars: int,
    overlap_chars: int,
) -> list[str]:
    """Pack semantic units into overlapping chunks capped at `max_chars`."""
    units = split_into_units(body, max_chars=max_chars)
    if not units:
        return []

    chunks: list[str] = []
    current_units: list[str] = []
    current_len = 0

    for unit in units:
        sep_len = 1 if current_units else 0
        if current_len + sep_len + len(unit) <= max_chars:
            current_units.append(unit)
            current_len += sep_len + len(unit)
            continue

        chunk_text = "\n".join(current_units).strip()
        if chunk_text:
            chunks.append(chunk_text)

        # Carry trailing overlap units into the next chunk.
        overlap_units: list[str] = []
        overlap_len = 0
        if overlap_chars > 0:
            for prev in reversed(current_units):
                added_len = len(prev) + (1 if overlap_units else 0)
                if overlap_len + added_len <= overlap_chars and (
                    overlap_len + added_len + 1 + len(unit) <= max_chars
                ):
                    overlap_units.insert(0, prev)
                    overlap_len += added_len
                else:
                    break

        current_units = [*overlap_units, unit]
        current_len = sum(len(u) for u in current_units) + max(0, len(current_units) - 1)

    if current_units:
        final_chunk = "\n".join(current_units).strip()
        if final_chunk:
            chunks.append(final_chunk)

    return chunks


def slugify(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-") or "section"


def build_chunks(
    input_path: Path,
    max_chars: int = 480,
    overlap_chars: int = 80,
) -> list[ChunkRecord]:
    raw_text = input_path.read_text(encoding="utf-8")
    sections = parse_sections(raw_text)
    records: list[ChunkRecord] = []

    for section_title, body in sections:
        section_slug = slugify(section_title)
        section_chunks = chunk_section(
            title=section_title,
            body=body,
            max_chars=max_chars,
            overlap_chars=overlap_chars,
        )
        for idx, text in enumerate(section_chunks, start=1):
            contextual_text = f"[{section_title}]\n{text}"
            words = contextual_text.split()
            records.append(
                ChunkRecord(
                    id=f"{section_slug}-{idx:02d}",
                    section=section_title,
                    chunk_index=idx,
                    char_count=len(contextual_text),
                    word_count=len(words),
                    approx_tokens=max(1, round(len(words) * 1.33)),
                    source=input_path.name,
                    text=contextual_text,
                )
            )

    return records


def main() -> None:
    base_dir = Path(__file__).resolve().parent
    parser = argparse.ArgumentParser(
        description="Convert Black Drip info.txt into RAG-ready JSON chunks."
    )
    parser.add_argument(
        "--input",
        type=Path,
        default=base_dir / "info.txt",
        help="Path to input knowledge base text file.",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=base_dir / "chunks.json",
        help="Path to output JSON chunks file.",
    )
    parser.add_argument(
        "--chunk-size",
        type=int,
        default=480,
        help="Maximum character length per chunk body (default: 480).",
    )
    parser.add_argument(
        "--overlap",
        type=int,
        default=80,
        help="Overlap character budget between adjacent chunks (default: 80).",
    )
    args = parser.parse_args()

    chunks = build_chunks(
        input_path=args.input,
        max_chars=args.chunk_size,
        overlap_chars=args.overlap,
    )

    payload = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "source_file": args.input.name,
        "chunk_size": args.chunk_size,
        "overlap": args.overlap,
        "total_chunks": len(chunks),
        "chunks": chunks,
    }

    args.output.write_text(
        json.dumps(payload, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    print(f"Generated {len(chunks)} chunks -> {args.output}")


if __name__ == "__main__":
    main()
