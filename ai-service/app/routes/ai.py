from fastapi import APIRouter, Response
from pydantic import BaseModel, Field, field_validator
from app.services.ai import fallback_chat, fallback_explain, gemini_generate, format_case_context
from app.services.retrieval import retrieve
from app.services.document_templates import (
    SUPPORTED_TEMPLATES,
    DocumentGenerationRequest,
    DocumentDraftResponse,
    generate_document_draft,
    export_document_to_docx
)

router = APIRouter()

SUPPORTED_LOCALES = {"en-in", "kn-in", "hi-in", "en"}

class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=12000)
    role: str = "CITIZEN"
    location: str = ""
    caseContext: dict | None = None
    history: list[dict] = Field(default_factory=list)
    language: str = "en-IN"

    @field_validator("role")
    @classmethod
    def role_value(cls, value):
        return value if value == "CITIZEN" else "CITIZEN"

    @field_validator("language")
    @classmethod
    def validate_language(cls, value: str) -> str:
        clean = (value or "").strip()
        if not clean or clean.lower() not in SUPPORTED_LOCALES:
            raise ValueError(f"Unsupported language '{value}'. Allowed: en-IN, kn-IN, hi-IN")
        if clean.lower() == "en":
            return "en-IN"
        return clean

class ExplainRequest(BaseModel):
    question: str = Field(min_length=1, max_length=12000)
    location: str = ""
    language: str = "en-IN"

    @field_validator("language")
    @classmethod
    def validate_language(cls, value: str) -> str:
        clean = (value or "").strip()
        if not clean or clean.lower() not in SUPPORTED_LOCALES:
            raise ValueError(f"Unsupported language '{value}'. Allowed: en-IN, kn-IN, hi-IN")
        if clean.lower() == "en":
            return "en-IN"
        return clean

class SummarizeRequest(BaseModel):
    text: str = Field(min_length=1, max_length=200000)
    title: str = ""
    language: str = "en-IN"

    @field_validator("language")
    @classmethod
    def validate_language(cls, value: str) -> str:
        clean = (value or "").strip()
        if not clean or clean.lower() not in SUPPORTED_LOCALES:
            raise ValueError(f"Unsupported language '{value}'. Allowed: en-IN, kn-IN, hi-IN")
        if clean.lower() == "en":
            return "en-IN"
        return clean

class ExportDocxRequest(BaseModel):
    title: str = Field(default="Legal Document Draft", max_length=200)
    content: str = Field(min_length=1, max_length=50000)

@router.post("/chat")
def chat(req: ChatRequest):
    import time
    request_started = time.monotonic()
    knowledge = retrieve(req.message, 3)
    print(f"AI chat retrieval completed in {time.monotonic() - request_started:.2f}s; sources={len(knowledge)}")
    knowledge_text = "\n\n".join(f"SOURCE: {x['title']}\n{x['text']}" for x in knowledge)

    lang_lower = req.language.lower()
    if lang_lower in ("kn-in", "kn"):
        lang_instruction = (
            "LANGUAGE INSTRUCTION (MANDATORY): You MUST formulate your entire response in clear, natural Kannada (ಕನ್ನಡ). "
            "Use respectful, everyday Kannada accessible to a non-lawyer citizen. "
            "Explain legal terms simply while accurately preserving all numbers, dates, party names, amounts, and citations."
        )
    elif lang_lower in ("hi-in", "hi"):
        lang_instruction = (
            "LANGUAGE INSTRUCTION (MANDATORY): You MUST formulate your entire response in clear, natural Hindi (हिन्दी). "
            "Use respectful, everyday Hindi accessible to a non-lawyer citizen. "
            "Explain legal terms simply while accurately preserving all numbers, dates, party names, amounts, and citations."
        )
    else:
        lang_instruction = "LANGUAGE INSTRUCTION: Answer in plain, clear English for a non-lawyer."

    case_summary = format_case_context(req.caseContext)
    location_context = (req.location or "").strip() or "Bengaluru, Karnataka, India"
    selected_case_context = case_summary or "None"
    safe_history = [
        {"role": item.get("role"), "content": str(item.get("content", ""))[:4000]}
        for item in req.history[-8:]
        if isinstance(item, dict) and item.get("role") in ("user", "assistant")
    ]
    prompt = f"""You are LegalEase AI Assistant, a helpful, accurate legal information assistant focused on Indian law.

CURRENT CONTEXT:
- User Location: {location_context}
- Response Language: {req.language}
- Selected Case & Document Context:
{selected_case_context}

Recent conversation:
{safe_history}

Retrieved knowledge (general background only; do not present it as current statute):
{knowledge_text or 'No matching knowledge was retrieved.'}

User question: {req.message}

{lang_instruction}

INSTRUCTIONS & RESPONSE PRIORITY:
1. DOCUMENT / CASE-FIRST PRIORITY:
   - If "Selected Case & Document Context" contains case details or uploaded document text (not "None"), prioritize answering the user's question directly from that case or document.
   - Cite exact clause numbers, section titles, amounts, dates, or parties from the document.
   - Do NOT override document questions with generic textbook definitions (for example, if the user asks about "jurisdiction" in an agreement, extract the governing law/jurisdiction clause from the document rather than defining the word "jurisdiction").
   - If the uploaded document does not contain the requested information, explicitly state that it is not mentioned in the selected case/document before offering general Indian legal context.

2. CONCEPT & STATUTORY EXPLANATIONS (When No Relevant Case Document Applies):
   - If the user asks a definitional, constitutional, or statutory question (e.g., "What is Article 21?", "Difference between bailable and non-bailable offenses", "What is a legal notice?"), provide a clear, direct, and accurate explanation under Indian law first.
   - Do NOT append dispute checklists ("Suggested next steps") to pure definitional or document-summary questions.

3. PRACTICAL DISPUTE & PROCEDURAL GUIDANCE:
   - Only when the user describes an active dispute, grievance, notice, or asks "what are my next steps", provide practical, structured next steps tailored to {location_context} and applicable Indian law (e.g., preserving evidence, building a timeline, checking official portals/deadlines).

4. TONE, LANGUAGE & GUARDRAILS:
   - Respond strictly in {req.language} using clean Markdown and clear, accessible language.
   - Do not invent case facts, statutes, or document clauses. Never output raw JSON, MongoDB objects, or internal IDs.
   - End with a single brief reminder: "This is general legal information, not legal representation." """

    answer = gemini_generate(prompt) or fallback_chat(
        req.message, req.role, req.location, req.caseContext, knowledge, language=req.language
    )
    print(f"AI chat request completed in {time.monotonic() - request_started:.2f}s")
    return {
        "answer": answer,
        "sources": [x["title"] for x in knowledge],
        "language": req.language
    }

@router.post("/explain")
def explain(req: ExplainRequest):
    knowledge = retrieve(req.question, 3)
    knowledge_text = "\n\n".join(f"SOURCE: {x['title']}\n{x['text']}" for x in knowledge)

    lang_lower = req.language.lower()
    if lang_lower in ("kn-in", "kn"):
        lang_instruction = "LANGUAGE INSTRUCTION: Explain in clear Kannada (ಕನ್ನಡ)."
    elif lang_lower in ("hi-in", "hi"):
        lang_instruction = "LANGUAGE INSTRUCTION: Explain in clear Hindi (हिन्दी)."
    else:
        lang_instruction = "LANGUAGE INSTRUCTION: Explain in clear English."

    prompt = f"""Explain this legal procedure in simple language for a non-lawyer in {req.location or 'the user jurisdiction'}.
{lang_instruction}
Retrieved general knowledge:
{knowledge_text or 'No matching knowledge was retrieved.'}
Question: {req.question}
Avoid invented legal citations. Explain likely steps, documents, authority/jurisdiction considerations, what happens next, and when to get a lawyer. Clearly label uncertainty and tell the user to verify current official requirements."""

    answer = gemini_generate(prompt) or fallback_explain(
        req.question, req.location, knowledge, language=req.language
    )
    return {
        "answer": answer,
        "sources": [x["title"] for x in knowledge],
        "language": req.language
    }

def _translate_text_fallback(text: str, target_lang: str) -> str:
    """Translate a short snippet to target_lang ('kn' or 'hi') via MyMemory when Gemini is unavailable."""
    import httpx

    snippet = (text or "").strip()[:480]
    if not snippet or target_lang not in ("kn", "hi"):
        return text
    try:
        resp = httpx.get(
            "https://api.mymemory.translated.net/get",
            params={"q": snippet, "langpair": f"en|{target_lang}"},
            timeout=5.0,
        )
        if resp.status_code == 200:
            translated = (resp.json().get("responseData") or {}).get("translatedText", "").strip()
            if translated:
                return translated
    except Exception:
        pass
    return text


def _translate_lines_parallel(lines: list[str], target_lang: str) -> list[str]:
    """Translate extracted summary points concurrently so fallback stays fast."""
    from concurrent.futures import ThreadPoolExecutor

    if not lines or target_lang not in ("kn", "hi"):
        return lines
    with ThreadPoolExecutor(max_workers=min(len(lines), 4)) as executor:
        return list(executor.map(lambda line: _translate_text_fallback(line, target_lang), lines))


def _extractive_document_summary(text: str, title: str, language: str = "en-IN") -> str:
    """Useful no-key/offline fallback that surfaces clauses in the user's preferred locale."""
    import re
    clean = re.sub(r"[\t ]+", " ", (text or "").replace("\r", "")).strip()
    paragraphs = [re.sub(r"\s+", " ", part).strip() for part in re.split(r"\n{2,}|(?<=[.!?])\s+(?=[A-Z0-9])", clean)]
    paragraphs = [part for part in paragraphs if len(part) > 35]
    terms = re.compile(r"\b(agreement|party|parties|shall|must|required|obligation|payment|amount|date|deadline|term|termination|notice|renewal|breach|liability|indemnity|confidential|dispute|jurisdiction|court|effective|expiry|rent|deposit|salary|penalty|warranty)\b", re.I)
    ranked = sorted(enumerate(paragraphs), key=lambda item: (3 if terms.search(item[1]) else 0) + min(len(item[1]) / 220, 2) + (1 if item[0] == 0 else 0), reverse=True)[:8]
    selected = sorted(ranked, key=lambda item: item[0])
    dates = list(dict.fromkeys(re.findall(r"\b(?:\d{1,2}[/-]){1,2}\d{2,4}|\b\d{4}-\d{2}-\d{2}\b", clean)))[:12]
    amounts = list(dict.fromkeys(re.findall(r"(?:₹|INR|Rs\.?|\$|USD|EUR)\s?[\d,]+(?:\.\d{1,2})?", clean, re.I)))[:12]

    doc_name = title or "Uploaded document"
    lang_lower = (language or "en-IN").lower()
    raw_lines = [line[:450] for _, line in selected]

    if lang_lower in ("kn-in", "kn"):
        translated_lines = _translate_lines_parallel(raw_lines, "kn")
        key_points = "\n".join(f"- {line}" for line in translated_lines) or "- ದಾಖಲೆಯ ಪಠ್ಯವನ್ನು ಓದಬಹುದಾದ ವಿಭಾಗಗಳಾಗಿ ವಿಂಗಡಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ."
        date_lines = "\n".join(f"- {v}" for v in dates) if dates else "- ಸ್ಪಷ್ಟ ದಿನಾಂಕಗಳು ಕಂಡುಬಂದಿಲ್ಲ."
        amount_lines = "\n".join(f"- {v}" for v in amounts) if amounts else "- ಸ್ಪಷ್ಟ ಹಣಕಾಸಿನ ಮೊತ್ತಗಳು ಕಂಡುಬಂದಿಲ್ಲ."
        return (
            f"## ದಾಖಲೆಯ ಅವಲೋಕನ\n\n**{doc_name}** ದಾಖಲೆಯಲ್ಲಿ {len(clean):,} ಅಕ್ಷರಗಳ ಪಠ್ಯವಿದೆ.\n\n"
            f"## ಕಂಡುಬಂದ ಪ್ರಮುಖ ಅಂಶಗಳು\n\n{key_points}\n\n"
            f"## ಗುರುತಿಸಲಾದ ದಿನಾಂಕಗಳು\n\n{date_lines}\n\n"
            f"## ಗುರುತಿಸಲಾದ ಮೊತ್ತಗಳು\n\n{amount_lines}\n\n"
            "> **ಮುಖ್ಯ ಸೂಚನೆ:** ಇದು ಪಠ್ಯ-ಆಧಾರಿತ ಸಾರಾಂಶವಾಗಿದೆ, ಕಾನೂನು ಸಲಹೆಯಲ್ಲ. ಮೂಲ ದಾಖಲೆಯನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಅರ್ಹ ವಕೀಲರನ್ನು ಸಂಪರ್ಕಿಸಿ."
        )

    if lang_lower in ("hi-in", "hi"):
        translated_lines = _translate_lines_parallel(raw_lines, "hi")
        key_points = "\n".join(f"- {line}" for line in translated_lines) or "- दस्तावेज़ के पाठ को पठनीय अनुभागों में विभाजित नहीं किया जा सका।"
        date_lines = "\n".join(f"- {v}" for v in dates) if dates else "- कोई स्पष्ट दिनांक नहीं मिली।"
        amount_lines = "\n".join(f"- {v}" for v in amounts) if amounts else "- कोई स्पष्ट मौद्रिक राशि नहीं मिली।"
        return (
            f"## दस्तावेज़ का अवलोकन\n\n**{doc_name}** में {len(clean):,} अक्षरों का पाठ है।\n\n"
            f"## पाए गए मुख्य बिंदु\n\n{key_points}\n\n"
            f"## पहचानी गई तिथियाँ\n\n{date_lines}\n\n"
            f"## पहचानी गई राशियाँ\n\n{amount_lines}\n\n"
            "> **महत्वपूर्ण:** यह पाठ-आधारित सारांश है, कानूनी सलाह नहीं। मूल दस्तावेज़ की जाँच करें और योग्य वकील से परामर्श लें।"
        )

    key_points = "\n".join(f"- {line[:700]}" for _, line in selected) or "- The document text could not be divided into readable sections."
    return (f"## Document overview\n\n**{doc_name}** contains {len(clean):,} characters of extracted text. "
            "The AI model was unavailable, so this is an extractive summary of the document's own wording.\n\n"
            f"## Key points found\n\n{key_points}\n\n## Dates identified\n\n"
            f"{chr(10).join('- ' + value for value in dates) if dates else '- No clearly formatted dates were detected.'}\n\n"
            f"## Amounts identified\n\n{chr(10).join('- ' + value for value in amounts) if amounts else '- No clearly formatted monetary amounts were detected.'}\n\n"
            "> **Important:** This is a text-based overview, not legal advice. Check the original document and consult a qualified lawyer about its legal effect.")


@router.post("/summarize")
def summarize(req: SummarizeRequest):
    from concurrent.futures import ThreadPoolExecutor

    lang_lower = req.language.lower()
    if lang_lower in ("kn-in", "kn"):
        lang_instruction = (
            "LANGUAGE INSTRUCTION (MANDATORY): Write and translate the ENTIRE summary — including all Markdown headings, "
            "explanations, and bullet points — into clear, natural Kannada (ಕನ್ನಡ) accessible to a non-lawyer. "
            "Accurately preserve all numbers, dates, amounts, and proper nouns."
        )
    elif lang_lower in ("hi-in", "hi"):
        lang_instruction = (
            "LANGUAGE INSTRUCTION (MANDATORY): Write and translate the ENTIRE summary — including all Markdown headings, "
            "explanations, and bullet points — into clear, natural Hindi (हिन्दी) accessible to a non-lawyer. "
            "Accurately preserve all numbers, dates, amounts, and proper nouns."
        )
    else:
        lang_instruction = "LANGUAGE INSTRUCTION: Write the summary in plain, clear English for a non-lawyer."

    # Use large chunks (within Gemini's context window) so typical documents
    # finish in 1 call, and parallelize multi-chunk documents.
    text = req.text.strip()
    chunk_size = 80000
    chunks = [text[i:i + chunk_size] for i in range(0, len(text), chunk_size)]

    def _summarize_chunk(item: tuple[int, str]) -> str | None:
        index, chunk = item
        part_label = f"part ({index} of {len(chunks)}) of " if len(chunks) > 1 else ""
        prompt = (
            f"Summarize this {part_label}legal document in plain language for a non-lawyer.\n"
            f"Title: {req.title}\n"
            f"{lang_instruction}\n"
            "Preserve parties, dates, amounts, duties, deadlines, termination, renewal, penalties, "
            "liability, dispute resolution and unusual clauses. Clearly mark uncertainty. "
            "Use clean Markdown headings and concise bullets. Do not invent facts or provide legal advice.\n\n"
            f"DOCUMENT:\n{chunk}"
        )
        return gemini_generate(
            prompt,
            max_output_tokens=1200,
            temperature=0.2,
            thinking_budget=0,
            timeout_seconds=25.0,
        )

    if len(chunks) == 1:
        first = _summarize_chunk((1, chunks[0]))
        chunk_summaries = [first] if first else []
    else:
        with ThreadPoolExecutor(max_workers=min(len(chunks), 4)) as executor:
            results = list(executor.map(_summarize_chunk, enumerate(chunks, start=1)))
        chunk_summaries = results if all(results) else []

    if chunk_summaries:
        if len(chunk_summaries) == 1:
            return {"summary": chunk_summaries[0], "method": "gemini", "language": req.language}
        combined = "\n\n".join(f"### Part {i}\n{value}" for i, value in enumerate(chunk_summaries, start=1))
        final_prompt = (
            "Consolidate these summaries of consecutive parts of one legal document into one concise, "
            "coherent plain-language Markdown summary. Remove repetition while preserving every distinct "
            f"date, amount, party, obligation, deadline and unusual clause. Do not invent facts.\n{lang_instruction}\n\n"
            + combined
        )
        final = gemini_generate(
            final_prompt,
            max_output_tokens=1500,
            temperature=0.2,
            thinking_budget=0,
            timeout_seconds=25.0,
        )
        return {"summary": final or combined, "method": "gemini", "language": req.language}

    return {
        "summary": _extractive_document_summary(text, req.title, language=req.language),
        "method": "extractive-fallback",
        "language": req.language,
    }

@router.get("/templates")
def list_templates():
    return {"templates": list(SUPPORTED_TEMPLATES.values())}

@router.post("/generate-draft", response_model=DocumentDraftResponse)
def generate_draft(req: DocumentGenerationRequest):
    return generate_document_draft(req)

@router.post("/export-docx")
def export_docx(req: ExportDocxRequest):
    docx_stream = export_document_to_docx(req.title, req.content)
    clean_title = "".join(c for c in req.title if c.isalnum() or c in (" ", "_", "-")).strip().replace(" ", "_")
    filename = f"{clean_title or 'Legal_Draft'}.docx"
    return Response(
        content=docx_stream.getvalue(),
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )
