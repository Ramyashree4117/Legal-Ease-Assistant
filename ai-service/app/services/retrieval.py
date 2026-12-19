import re
from pathlib import Path
from typing import List, Dict

KB_DIR = Path(__file__).resolve().parents[2] / "knowledge-base"
STOP_WORDS = {"the", "and", "for", "with", "this", "that", "what", "how", "are", "can", "you", "your", "about", "from", "into", "have", "has", "does", "not", "a", "an", "to", "of", "in", "on", "is", "it"}


def tokens(text: str) -> set[str]:
    return {t for t in re.findall(r"[a-zA-Z]{3,}", text.lower()) if t not in STOP_WORDS}


def retrieve(query: str, top_k: int = 3) -> List[Dict[str, str]]:
    q = tokens(query)
    if not q or not KB_DIR.exists():
        return []
    results = []
    for path in KB_DIR.glob("*.md"):
        text = path.read_text(encoding="utf-8")
        doc_tokens = tokens(text)
        overlap = len(q & doc_tokens)
        phrase_bonus = sum(1 for term in q if term in text.lower())
        score = overlap * 2 + phrase_bonus
        if score:
            results.append({"title": path.stem.replace("-", " ").title(), "text": text, "score": score})
    results.sort(key=lambda x: x["score"], reverse=True)
    return results[:top_k]
