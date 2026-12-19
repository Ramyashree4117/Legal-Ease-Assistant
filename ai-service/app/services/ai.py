import os
import threading
from typing import Any
from dotenv import load_dotenv
from app.services.retrieval import retrieve
from app.services.legal_qa import match_legal_topic, extract_relevant_knowledge

load_dotenv()
MODEL = os.getenv("GEMINI_MODEL", "gemini-3.6-flash")

_CLIENT_LOCK = threading.Lock()
_CLIENTS: dict[str, Any] = {}
_THINKING_UNSUPPORTED_MODELS: set[str] = set()


def _get_genai_client(api_key: str):
    """Reuse a thread-safe Gemini client per API key to keep HTTP connections pooled."""
    from google import genai

    with _CLIENT_LOCK:
        client = _CLIENTS.get(api_key)
        if client is None:
            client = genai.Client(api_key=api_key)
            _CLIENTS[api_key] = client
        return client


CASE_CONTEXT_FIELDS = (
    ("caseNumber", "Case number"), ("title", "Case title"),
    ("caseType", "Case type"), ("status", "Case status"),
    ("description", "Case description"), ("court", "Potential forum"),
    ("location", "Case location"), ("nextHearing", "Next hearing"),
)


def format_case_context(case_context: Any) -> str:
    """Format relevant case facts and attached document text without MongoDB IDs or nested personal records."""
    if not isinstance(case_context, dict):
        return ""
    lines = []
    for key, label in CASE_CONTEXT_FIELDS:
        value = case_context.get(key)
        if isinstance(value, (str, int, float)) and str(value).strip():
            limit = 4000 if key == "description" else 500
            clean_value = " ".join(str(value).split())[:limit]
            lines.append(f"- **{label}:** {clean_value}")

    documents = case_context.get("documents")
    if isinstance(documents, list) and documents:
        lines.append("\n### Attached Case Documents")
        for idx, doc in enumerate(documents[:5], start=1):
            if not isinstance(doc, dict):
                continue
            name = str(doc.get("name") or f"Document {idx}").strip()
            extracted = str(doc.get("extractedText") or "").strip()
            summary = str(doc.get("summary") or "").strip()
            content = extracted[:15000] if extracted else summary[:4000]
            if content:
                lines.append(f"\n#### Document {idx}: {name}\n{content}")

    return "\n".join(lines)



def classify_chat_intent(message: str, has_case_context: bool) -> str:
    """Route chat intent in priority order: case_document_qa -> dispute_guidance -> concept_explanation."""
    import re
    if has_case_context:
        return "case_document_qa"
    q = (message or "").strip().lower()
    if re.search(
        r"\b(next step|what should i do|how do i|how to|dispute|grievance|notice|refund|evict|unpaid|complaint|file a case|sue|cheque bounce|not returned|withheld)\b",
        q,
    ):
        return "dispute_guidance"
    return "concept_explanation"


def _extract_case_document_answer(message: str, case_context: Any, lang_key: str) -> str:
    """Answer directly from attached case documents and case metadata before any generic rules."""
    import re

    q_tokens = {t for t in re.findall(r"[a-zA-Z0-9]{3,}", (message or "").lower())}
    matches: list[tuple[int, str, str]] = []

    if isinstance(case_context, dict):
        documents = case_context.get("documents") or []
        for doc in documents:
            if not isinstance(doc, dict):
                continue
            doc_name = str(doc.get("name") or "Case Document")
            raw_text = str(doc.get("extractedText") or doc.get("summary") or "")
            for para in re.split(r"\n{1,}|(?<=[.!?])\s+(?=[A-Z0-9])", raw_text):
                clean = " ".join(para.split()).strip()
                if len(clean) < 20:
                    continue
                p_tokens = {t for t in re.findall(r"[a-zA-Z0-9]{3,}", clean.lower())}
                overlap = len(q_tokens & p_tokens)
                if overlap > 0:
                    matches.append((overlap, doc_name, clean[:600]))

        desc = str(case_context.get("description") or "").strip()
        if desc and not matches:
            matches.append((1, str(case_context.get("title") or "Selected Case"), desc[:600]))

    matches.sort(key=lambda item: item[0], reverse=True)
    top_matches = matches[:3]

    if top_matches:
        bullets = "\n".join(f"- **{src}:** {snippet}" for _, src, snippet in top_matches)
        if lang_key == "kn":
            return f"### ಆಯ್ದ ಪ್ರಕರಣ ಮತ್ತು ದಾಖಲೆಗಳಿಂದ ಮಾಹಿತಿ\n\n{bullets}"
        if lang_key == "hi":
            return f"### चयनित मामले और दस्तावेज़ों से जानकारी\n\n{bullets}"
        return f"### From Your Selected Case & Documents\n\n{bullets}"

    if lang_key == "kn":
        return "ಆಯ್ದ ಪ್ರಕರಣ ಅಥವಾ ಅದಕ್ಕೆ ಲಗತ್ತಿಸಲಾದ ದಾಖಲೆಗಳಲ್ಲಿ ಈ ಪ್ರಶ್ನೆಗೆ ಸಂಬಂಧಿಸಿದ ನಿರ್ದಿಷ್ಟ ಮಾಹಿತಿ ಕಂಡುಬಂದಿಲ್ಲ."
    if lang_key == "hi":
        return "चयनित मामले या संलग्न दस्तावेज़ों में आपके प्रश्न से संबंधित विशिष्ट जानकारी नहीं मिली।"
    return "The selected case and its attached documents do not appear to mention that specific detail."


def _model_unavailable_notice(lang_key: str) -> str:
    """Explicit error/retry message when the LLM is unavailable for open-ended queries."""
    if lang_key == "kn":
        return (
            "ಪ್ರಸ್ತುತ AI ಮಾದರಿ (Gemini) ಲಭ್ಯವಿಲ್ಲ ಅಥವಾ ಕಾನ್ಫಿಗರ್ ಆಗಿಲ್ಲ (`GEMINI_API_KEY` ಖಾಲಿಯಾಗಿದೆ). "
            "ದಯವಿಟ್ಟು API ಕೀ ಪರಿಶೀಲಿಸಿ ಅಥವಾ ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.\n\n"
            "ಇದು ಸಾಮಾನ್ಯ ಕಾನೂನು ಮಾಹಿತಿಯಾಗಿದ್ದು, ವಕೀಲರ ಅಧಿಕೃತ ಕಾನೂನು ಸಲಹೆಯಲ್ಲ."
        )
    if lang_key == "hi":
        return (
            "वर्तमान में AI मॉडल (Gemini) उपलब्ध या कॉन्फ़िगर नहीं है (`GEMINI_API_KEY` रिक्त है)। "
            "कृपया API कुंजी जांचें या कुछ समय बाद पुनः प्रयास करें।\n\n"
            "यह सामान्य कानूनी जानकारी है, किसी वकील द्वारा कानूनी प्रतिनिधित्व नहीं।"
        )
    return (
        "The AI model is currently unavailable or not configured (`GEMINI_API_KEY` is missing). "
        "Please configure the API key or retry in a moment.\n\n"
        "This is general legal information, not legal representation."
    )


def fallback_chat(
    message: str,
    role: str,
    location: str,
    case_context: Any,
    knowledge: list[dict],
    language: str = "en-IN"
) -> str:
    context_text = format_case_context(case_context)
    lang_lower = (language or "en-IN").lower()
    lang_key = "kn" if lang_lower in ("kn-in", "kn") else "hi" if lang_lower in ("hi-in", "hi") else "en"
    location_label = (location or "").strip() or "Bengaluru, Karnataka, India"

    intent = classify_chat_intent(message, bool(context_text))

    # (a) Selected Case / Document Q&A (highest priority; never override with textbook definitions)
    if intent == "case_document_qa":
        doc_answer = _extract_case_document_answer(message, case_context, lang_key)
        disclaimer = (
            "ಇದು ಸಾಮಾನ್ಯ ಕಾನೂನು ಮಾಹಿತಿಯಾಗಿದ್ದು, ವಕೀಲರ ಅಧಿಕೃತ ಕಾನೂನು ಸಲಹೆಯಲ್ಲ."
            if lang_key == "kn"
            else "यह सामान्य कानूनी जानकारी है, किसी वकील द्वारा कानूनी प्रतिनिधित्व नहीं।"
            if lang_key == "hi"
            else "This is general legal information, not legal representation."
        )
        return f"{doc_answer}\n\n{disclaimer}"

    # (b) Concept & Statutory Explanation (no "Suggested next steps" footer)
    if intent == "concept_explanation":
        direct_answer = match_legal_topic(message, lang_key)
        if direct_answer:
            disclaimer = (
                "ಇದು ಸಾಮಾನ್ಯ ಕಾನೂನು ಮಾಹಿತಿಯಾಗಿದ್ದು, ವಕೀಲರ ಅಧಿಕೃತ ಕಾನೂನು ಸಲಹೆಯಲ್ಲ."
                if lang_key == "kn"
                else "यह सामान्य कानूनी जानकारी है, किसी वकील द्वारा कानूनी प्रतिनिधित्व नहीं।"
                if lang_key == "hi"
                else "This is general legal information, not legal representation."
            )
            return f"{direct_answer}\n\n{disclaimer}"
        # (d) Error / Retry Fallback for open-ended questions when model is unavailable
        return _model_unavailable_notice(lang_key)

    # (c) Domain-Specific Dispute Guidance & Conditional Next Steps Footer
    direct_answer = match_legal_topic(message, lang_key)
    relevant_kb = "" if direct_answer else extract_relevant_knowledge(message, knowledge, max_snippets=2)
    body = direct_answer or (f"### Relevant Guidance\n{relevant_kb}" if relevant_kb else "")

    if lang_key == "kn":
        body_block = f"\n\n{body}" if body else ""
        return (
            f"ನೀವು ಕೇಳಿದ ಪ್ರಶ್ನೆಗೆ ಸಾಮಾನ್ಯ ಕಾನೂನು ಮಾಹಿತಿ ಇಲ್ಲಿದೆ:{body_block}\n\n"
            f"ಸ್ಥಳ: {location_label}\n\n"
            "ಸೂಚಿಸಿದ ಮುಂದಿನ ಕ್ರಮಗಳು:\n"
            "1. ಸಂಬಂಧಿತ ದಾಖಲೆಗಳು, ನೋಟಿಸ್‌ಗಳು ಮತ್ತು ಸಾಕ್ಷ್ಯಗಳನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಇರಿಸಿ.\n"
            "2. ದಿನಾಂಕಗಳು ಮತ್ತು ಪಕ್ಷಕಾರರೊಂದಿಗೆ ಕಾಲಾನುಕ್ರಮದ ವಿವರಗಳನ್ನು ಸಿದ್ಧಪಡಿಸಿ.\n"
            "3. ನಿರ್ದಿಷ್ಟ ಕಾನೂನು ಸಲಹೆಗಾಗಿ ಅರ್ಹ ವಕೀಲರನ್ನು ಸಂಪರ್ಕಿಸಿ.\n\n"
            "ಇದು ಸಾಮಾನ್ಯ ಕಾನೂನು ಮಾಹಿತಿಯಾಗಿದ್ದು, ವಕೀಲರ ಅಧಿಕೃತ ಕಾನೂನು ಸಲಹೆಯಲ್ಲ."
        )

    if lang_key == "hi":
        body_block = f"\n\n{body}" if body else ""
        return (
            f"आपके प्रश्न से संबंधित सामान्य कानूनी जानकारी यहाँ है:{body_block}\n\n"
            f"स्थान: {location_label}\n\n"
            "सुझाए गए अगले कदम:\n"
            "1. सभी प्रासंगिक दस्तावेज़, नोटिस और साक्ष्य सुरक्षित रखें।\n"
            "2. तिथियों और पक्षों के साथ एक समयरेखा तैयार करें।\n"
            "3. विशिष्ट कानूनी सलाह के लिए किसी योग्य वकील से परामर्श लें।\n\n"
            "यह सामान्य कानूनी जानकारी है, किसी वकील द्वारा कानूनी प्रतिनिधित्व नहीं।"
        )

    body_block = f"\n\n{body}" if body else ""
    return (
        f"Here is general legal information for your question:{body_block}\n\n"
        f"**Location context:** {location_label}\n\n"
        "Suggested next steps:\n"
        "1. Preserve relevant documents, notices, messages and evidence.\n"
        "2. Prepare a chronological timeline with dates and parties.\n"
        "3. Verify current forms, fees and deadlines with an official source or qualified lawyer.\n\n"
        "This is general legal information, not legal representation."
    )


def fallback_explain(
    question: str,
    location: str,
    knowledge: list[dict],
    language: str = "en-IN"
) -> str:
    sources = "\n\n".join(x["text"] for x in knowledge)
    source_block = f"\n\n{sources}" if sources else ""
    lang_lower = (language or "en-IN").lower()

    if lang_lower in ("kn-in", "kn"):
        return (
            f"ಕಾರ್ಯವಿಧಾನದ ಮಾರ್ಗದರ್ಶನ: {question}{source_block}\n\n"
            "ಕಾನೂನು ಸಮಸ್ಯೆಯನ್ನು ಮತ್ತು ಅದನ್ನು ನಿರ್ವಹಿಸುವ ಪ್ರಾಧಿಕಾರವನ್ನು ಗುರುತಿಸಿ. ಸತ್ಯಾಂಶಗಳ ಕಾಲಾನುಕ್ರಮದ ಪಟ್ಟಿ ಸಿದ್ಧಪಡಿಸಿ, "
            "ದಾಖಲೆಗಳನ್ನು ಸಂಗ್ರಹಿಸಿ, ಮತ್ತು ಶುಲ್ಕಗಳು ಹಾಗೂ ಅರ್ಜಿ ನಮೂನೆಗಳನ್ನು ಅಧಿಕೃತ ಪ್ರಾಧಿಕಾರದಿಂದ ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.\n\n"
            f"ಸ್ಥಳ: {location or 'ಸೂಚಿಸಲಾಗಿಲ್ಲ'}.\n"
            "ಈ ವಿವರಣೆಯು ಸಾಮಾನ್ಯ ಮಾಹಿತಿಯಾಗಿದ್ದು, ಕಾನೂನು ಪ್ರತಿನಿಧಿತ್ವವಲ್ಲ."
        )

    if lang_lower in ("hi-in", "hi"):
        return (
            f"प्रक्रिया संबंधी मार्गदर्शन: {question}{source_block}\n\n"
            "कानूनी मुद्दे और उससे संबंधित अधिकृत निकाय की पहचान करें। एक तथ्यात्मक समयरेखा तैयार करें, "
            "सहायक दस्तावेज़ एकत्र करें, और वर्तमान प्रक्रिया, शुल्क और प्रपत्रों की पुष्टि करें।\n\n"
            f"स्थान संदर्भ: {location or 'निर्दिष्ट नहीं'}.\n"
            "यह स्पष्टीकरण सामान्य जानकारी है और इसे कानूनी प्रतिनिधित्व नहीं माना जाना चाहिए।"
        )

    return (
        f"Procedure guidance for: {question}{source_block}\n\n"
        "Identify the legal issue and the authority that handles it. Prepare a short factual timeline, "
        "collect supporting documents, and verify the current procedure, fees, forms and jurisdiction "
        "with the relevant official authority. If the matter is disputed, urgent or high-risk, consult a qualified lawyer.\n\n"
        f"Location context: {location or 'Not specified'}.\n"
        "This explanation is general information and should not be treated as legal representation."
    )


def gemini_generate(
    prompt: str,
    *,
    max_output_tokens: int | None = None,
    temperature: float | None = None,
    response_mime_type: str | None = None,
    thinking_budget: int | None = 0,
    timeout_seconds: float | None = 25.0,
) -> str | None:
    """Generate a text answer with connection reuse, bounded timeout, and minimal thinking latency."""
    import time

    key = os.getenv("GEMINI_API_KEY", "").strip()
    if not key:
        print("Gemini API key is missing; using local fallback.")
        return None

    started = time.monotonic()
    try:
        from google.genai import types

        client = _get_genai_client(key)
        use_thinking_cfg = thinking_budget is not None and MODEL not in _THINKING_UNSUPPORTED_MODELS

        def _build_config(include_thinking: bool) -> types.GenerateContentConfig:
            cfg_kwargs: dict[str, Any] = {}
            if max_output_tokens is not None:
                cfg_kwargs["max_output_tokens"] = max_output_tokens
            if temperature is not None:
                cfg_kwargs["temperature"] = temperature
            if response_mime_type is not None:
                cfg_kwargs["response_mime_type"] = response_mime_type
            if timeout_seconds is not None and timeout_seconds > 0:
                cfg_kwargs["http_options"] = types.HttpOptions(timeout=int(timeout_seconds * 1000))
            if include_thinking:
                cfg_kwargs["thinking_config"] = types.ThinkingConfig(thinking_budget=thinking_budget)
            return types.GenerateContentConfig(**cfg_kwargs)

        try:
            response = client.models.generate_content(
                model=MODEL,
                contents=prompt,
                config=_build_config(use_thinking_cfg),
            )
        except Exception as exc:
            msg = str(exc).lower()
            if use_thinking_cfg and ("thinking" in msg or "budget" in msg):
                _THINKING_UNSUPPORTED_MODELS.add(MODEL)
                response = client.models.generate_content(
                    model=MODEL,
                    contents=prompt,
                    config=_build_config(False),
                )
            else:
                raise

        # Avoid response.text: some Gemini responses contain non-text parts
        # (for example thought_signature) which can trigger SDK warnings.
        text_parts = []
        for candidate in (response.candidates or []):
            content = getattr(candidate, "content", None)
            if not content:
                continue
            for part in (content.parts or []):
                part_text = getattr(part, "text", None)
                if isinstance(part_text, str) and part_text.strip():
                    text_parts.append(part_text.strip())

        answer = "\n".join(text_parts).strip()
        print(f"Gemini generation completed in {time.monotonic() - started:.1f}s; text_returned={bool(answer)}")
        return answer or None
    except Exception as exc:
        print(f"Gemini request failed after {time.monotonic() - started:.1f}s; using fallback: {type(exc).__name__}: {exc}")
        return None
