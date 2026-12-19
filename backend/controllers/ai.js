import axios from "axios";
import Case from "../models/Case.js";
import Document from "../models/Document.js";

const ALLOWED_LOCALES = new Set(["en-in", "kn-in", "hi-in", "en"]);

function sanitizeCaseContext(rawCase) {
  if (!rawCase || typeof rawCase !== "object") return null;
  const allowedCaseFields = ["title", "description", "caseType", "status", "court", "location", "nextHearing"];
  const clean = Object.fromEntries(
    allowedCaseFields
      .filter((key) => typeof rawCase[key] === "string" && rawCase[key].trim())
      .map((key) => [key, rawCase[key].trim().slice(0, key === "description" ? 4000 : 500)])
  );
  return Object.keys(clean).length > 0 ? clean : null;
}

async function buildCaseContextWithDocuments(caseId, userId, fallbackRawCase) {
  const cleanCaseId = typeof caseId === "string" ? caseId.trim() : "";
  if (!cleanCaseId) {
    return null;
  }

  let caseContext = sanitizeCaseContext(fallbackRawCase);
  const c = await Case.findOne({
    _id: cleanCaseId,
    $or: [{ citizenId: userId }, { lawyerId: userId }],
  }).select("title description caseType status court location nextHearing");

  if (!c) {
    return caseContext;
  }

  caseContext = {
    ...(caseContext || {}),
    title: c.title || caseContext?.title || "",
    description: (c.description || caseContext?.description || "").slice(0, 4000),
    caseType: c.caseType || caseContext?.caseType || "",
    status: c.status || caseContext?.status || "",
    court: c.court || caseContext?.court || "",
    location: c.location || caseContext?.location || "",
    nextHearing: c.nextHearing ? new Date(c.nextHearing).toISOString().split("T")[0] : (caseContext?.nextHearing || ""),
  };

  const docs = await Document.find({ caseId: c._id })
    .select("name type extractedText summary createdAt")
    .sort("-createdAt")
    .limit(5);

  let remainingBudget = 60000;
  const formattedDocs = [];
  for (const doc of docs) {
    if (remainingBudget <= 0) break;
    const text = String(doc.extractedText || "").trim().slice(0, Math.min(25000, remainingBudget));
    const summary = String(doc.summary || "").trim().slice(0, 4000);
    if (text || summary) {
      formattedDocs.push({
        name: doc.name,
        type: doc.type,
        extractedText: text,
        summary,
      });
      remainingBudget -= text.length;
    }
  }

  if (formattedDocs.length > 0) {
    caseContext.documents = formattedDocs;
  }

  return caseContext;
}

export async function chat(req, res) {
  if (req.user.role !== "CITIZEN") {
    return res.status(403).json({ message: "AI Assistant is available to citizens only" });
  }

  let language = "en-IN";
  if (req.body.language !== undefined && req.body.language !== null && req.body.language !== "") {
    const raw = String(req.body.language).trim();
    if (!ALLOWED_LOCALES.has(raw.toLowerCase())) {
      return res.status(400).json({
        message: "Unsupported language. Allowed: en-IN, kn-IN, hi-IN",
      });
    }
    language = raw.toLowerCase() === "en" ? "en-IN" : raw;
  }

  // Only attach case & document context when a valid caseId is explicitly selected.
  const hasSelectedCase = typeof req.body.caseId === "string" && req.body.caseId.trim() !== "";
  const caseContext = hasSelectedCase
    ? await buildCaseContextWithDocuments(req.body.caseId, req.user._id, req.body.caseContext)
    : null;

  const payload = {
    message: typeof req.body.message === "string" ? req.body.message : "",
    role: req.user.role,
    location: req.user.location,
    caseContext,
    history: Array.isArray(req.body.history)
      ? req.body.history.slice(-8)
          .filter((item) => item && ["user", "assistant"].includes(item.role) && typeof item.content === "string")
          .map((item) => ({ role: item.role, content: item.content.slice(0, 4000) }))
      : [],
    language,
  };

  try {
    const { data } = await axios.post(
      `${process.env.AI_SERVICE_URL}/chat`,
      payload,
      { timeout: 110000 }
    );
    res.json(data);
  } catch (e) {
    console.error("LegalEase AI chat request failed:", {
      message: e.message,
      code: e.code,
      status: e.response?.status,
      response: e.response?.data,
    });
    res.status(e.code === "ECONNABORTED" ? 504 : 502).json({
      message: e.code === "ECONNABORTED"
        ? "The AI service took too long to respond. Please try again."
        : "Could not communicate with the AI service. Check the FastAPI terminal for details.",
    });
  }
}

export async function explain(req, res) {
  if (req.user.role !== "CITIZEN") {
    return res.status(403).json({ message: "AI Assistant is available to citizens only" });
  }

  let language = "en-IN";
  if (req.body.language !== undefined && req.body.language !== null && req.body.language !== "") {
    const raw = String(req.body.language).trim();
    if (!ALLOWED_LOCALES.has(raw.toLowerCase())) {
      return res.status(400).json({
        message: "Unsupported language. Allowed: en-IN, kn-IN, hi-IN",
      });
    }
    language = raw.toLowerCase() === "en" ? "en-IN" : raw;
  }

  try {
    const { data } = await axios.post(
      `${process.env.AI_SERVICE_URL}/explain`,
      {
        question: req.body.question,
        location: req.user.location,
        language,
      }
    );
    res.json(data);
  } catch {
    res.status(502).json({ message: "AI service is unavailable" });
  }
}
