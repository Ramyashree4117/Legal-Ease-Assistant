import Document from "../models/Document.js";
import Case from "../models/Case.js";
import axios from "axios";
import {
  createCloudinaryDownloadUrl,
  deleteCloudinaryAsset,
  uploadBufferToCloudinary
} from "../config/cloudinary.js";

async function extractText(buffer, mimeType) {
  if (mimeType === "text/plain") return buffer.toString("utf8");
  if (mimeType === "application/pdf") {
    const pdfParse = (await import("pdf-parse")).default;
    const data = await pdfParse(buffer);
    return data.text || "";
  }
  if (mimeType.includes("wordprocessingml.document")) {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ buffer });
    return result.value || "";
  }
  return "";
}

async function canAccessDocument(doc, userId) {
  if (String(doc.ownerId) === String(userId)) return true;
  if (!doc.caseId) return false;
  const c = await Case.findOne({
    _id: doc.caseId,
    $or: [{ citizenId: userId }, { lawyerId: userId }]
  }).select("_id");
  return Boolean(c);
}

export async function listDocuments(req, res) {
  const cases = await Case.find({
    $or: [{ citizenId: req.user._id }, { lawyerId: req.user._id }]
  }).select("_id title citizenId lawyerId");
  const caseIds = cases.map(c => c._id);
  const docs = await Document.find({
    $or: [{ ownerId: req.user._id }, { caseId: { $in: caseIds } }]
  }).populate("caseId", "title citizenId lawyerId").sort("-createdAt");
  res.json(docs);
}

export async function uploadDocument(req, res) {
  if (!req.file) return res.status(400).json({ message: "PDF, DOCX or TXT file is required" });
  const caseId = req.body.caseId || null;
  if (caseId) {
    const c = await Case.findById(caseId);
    if (!c || (String(c.citizenId) !== String(req.user._id) && String(c.lawyerId) !== String(req.user._id))) {
      return res.status(403).json({ message: "Case access denied" });
    }
  }
  let extractedText = "";
  try {
    extractedText = await extractText(req.file.buffer, req.file.mimetype);
  } catch (error) {
    console.warn("Document text extraction failed:", error.message);
  }

  let cloudinaryAsset;
  try {
    cloudinaryAsset = await uploadBufferToCloudinary(req.file.buffer, req.file.originalname);
  } catch (error) {
    console.error("Cloudinary document upload failed:", error.message);
    return res.status(502).json({ message: "Unable to store document in Cloudinary" });
  }

  try {
    const doc = await Document.create({
      ownerId: req.user._id,
      caseId,
      name: req.file.originalname,
      type: "UPLOAD",
      mimeType: req.file.mimetype,
      size: req.file.size,
      secureUrl: cloudinaryAsset.secureUrl,
      cloudinaryPublicId: cloudinaryAsset.publicId,
      cloudinaryFormat: cloudinaryAsset.format,
      extractedText
    });
    return res.status(201).json(doc);
  } catch (error) {
    try {
      await deleteCloudinaryAsset(cloudinaryAsset.publicId);
    } catch (cleanupError) {
      console.error("Orphaned Cloudinary upload cleanup failed:", cleanupError.message);
    }
    throw error;
  }
}

export async function downloadDocument(req, res) {
  const doc = await Document.findById(req.params.id);
  if (!doc) return res.status(404).json({ message: "Document not found" });
  if (!(await canAccessDocument(doc, req.user._id))) return res.status(403).json({ message: "Document access denied" });
  if (!doc.cloudinaryPublicId || !doc.cloudinaryFormat) {
    return res.status(410).json({ message: "This document is not in Cloudinary. Please re-upload it to download." });
  }

  try {
    const downloadUrl = createCloudinaryDownloadUrl(doc.cloudinaryPublicId, doc.cloudinaryFormat);
    const response = await axios.get(downloadUrl, {
      responseType: "stream",
      timeout: 30000,
      maxContentLength: 10 * 1024 * 1024
    });
    response.data.on("error", error => {
      console.error("Cloudinary document download stream failed:", error.message);
      if (res.headersSent) res.destroy(error);
      else res.status(502).json({ message: "Unable to download document from Cloudinary" });
    });
    res.attachment(doc.name);
    res.type(doc.mimeType || "application/octet-stream");
    return response.data.pipe(res);
  } catch (error) {
    console.error("Cloudinary document download failed:", error.message);
    return res.status(502).json({ message: "Unable to download document from Cloudinary" });
  }
}

function buildExtractiveSummary(text, title, language = "en-IN") {
  const clean = String(text || "").replace(/\r/g, "").replace(/[\t ]+/g, " ").trim();
  const langLower = String(language || "en-IN").toLowerCase();
  if (!clean) {
    if (langLower === "kn-in" || langLower === "kn") {
      return "ಈ ಫೈಲ್‌ನಿಂದ ಓದಬಹುದಾದ ಪಠ್ಯವನ್ನು ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಇದು ಸ್ಕ್ಯಾನ್ ಮಾಡಿದ PDF ಆಗಿದ್ದರೆ OCR ಮಾಡಿ ಮತ್ತೆ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.";
    }
    if (langLower === "hi-in" || langLower === "hi") {
      return "इस फ़ाइल से पठनीय पाठ नहीं निकाला जा सका। यदि यह स्कैन की गई PDF है, तो OCR चलाकर पुनः अपलोड करें।";
    }
    return "No extractable text was found. This file may be scanned or image-only. Upload a text-based PDF, DOCX or TXT file, or run OCR before summarizing.";
  }

  const paragraphs = clean.split(/\n{2,}|(?<=[.!?])\s+(?=[A-Z0-9])/).map(x => x.replace(/\s+/g, " ").trim()).filter(x => x.length > 35);
  const important = /\b(agreement|party|parties|shall|must|may not|required|obligation|payment|amount|date|期限|deadline|term|termination|notice|renewal|breach|liability|indemnity|confidential|dispute|jurisdiction|court|期限|effective|expiry|expires|rent|deposit|salary|compensation|interest|penalty|deliver|deliverable|warranty|guarantee)\b/i;
  const scored = paragraphs.map((line, index) => ({ line, index, score: (important.test(line) ? 3 : 0) + Math.min(line.length / 220, 2) + (index === 0 ? 1 : 0) }))
    .sort((a, b) => b.score - a.score).slice(0, 8).sort((a, b) => a.index - b.index);
  const excerpt = scored.map(x => `- ${x.line.slice(0, 700)}`).join("\n");
  const dates = [...new Set(clean.match(/\b(?:\d{1,2}[\/-]){1,2}\d{2,4}|\b\d{4}-\d{2}-\d{2}\b/g) || [])].slice(0, 12);
  const amounts = [...new Set(clean.match(/(?:₹|INR|Rs\.?|\$|USD|EUR)\s?[\d,]+(?:\.\d{1,2})?/gi) || [])].slice(0, 12);
  const safeTitle = String(title || "Uploaded document").replace(/[\r\n]/g, " ");

  if (langLower === "kn-in" || langLower === "kn") {
    return `## ದಾಖಲೆಯ ಅವಲೋಕನ\n\n**${safeTitle}** ದಾಖಲೆಯಲ್ಲಿ ${clean.length.toLocaleString("en-IN")} ಅಕ್ಷರಗಳ ಪಠ್ಯವಿದೆ. AI ಸೇವೆ ಲಭ್ಯವಿಲ್ಲದ ಕಾರಣ ದಾಖಲೆಯ ಮೂಲ ಪದಗಳಿಂದ ಪ್ರಮುಖ ಅಂಶಗಳನ್ನು ತೋರಿಸಲಾಗಿದೆ.\n\n## ಕಂಡುಬಂದ ಪ್ರಮುಖ ಅಂಶಗಳು\n\n${excerpt || "- ದಾಖಲೆಯ ಪಠ್ಯವನ್ನು ಓದಬಹುದಾದ ವಿಭಾಗಗಳಾಗಿ ವಿಂಗಡಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ."}\n\n## ಗುರುತಿಸಲಾದ ದಿನಾಂಕಗಳು\n\n${dates.length ? dates.map(x => `- ${x}`).join("\n") : "- ಸ್ಪಷ್ಟ ದಿನಾಂಕಗಳು ಕಂಡುಬಂದಿಲ್ಲ."}\n\n## ಗುರುತಿಸಲಾದ ಮೊತ್ತಗಳು\n\n${amounts.length ? amounts.map(x => `- ${x}`).join("\n") : "- ಸ್ಪಷ್ಟ ಹಣಕಾಸಿನ ಮೊತ್ತಗಳು ಕಂಡುಬಂದಿಲ್ಲ."}\n\n> **ಮುಖ್ಯ ಸೂಚನೆ:** ಇದು ಪಠ್ಯ-ಆಧಾರಿತ ಸಾರಾಂಶವಾಗಿದೆ, ಕಾನೂನು ಸಲಹೆಯಲ್ಲ. ಮೂಲ ದಾಖಲೆಯನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಅರ್ಹ ವಕೀಲರನ್ನು ಸಂಪರ್ಕಿಸಿ.`;
  }

  if (langLower === "hi-in" || langLower === "hi") {
    return `## दस्तावेज़ का अवलोकन\n\n**${safeTitle}** में ${clean.length.toLocaleString("en-IN")} अक्षरों का पाठ है। AI सेवा उपलब्ध न होने के कारण दस्तावेज़ के मूल शब्दों से मुख्य बिंदु दिखाए गए हैं।\n\n## पाए गए मुख्य बिंदु\n\n${excerpt || "- दस्तावेज़ के पाठ को पठनीय अनुभागों में विभाजित नहीं किया जा सका।"}\n\n## पहचानी गई तिथियाँ\n\n${dates.length ? dates.map(x => `- ${x}`).join("\n") : "- कोई स्पष्ट दिनांक नहीं मिली।"}\n\n## पहचानी गई राशियाँ\n\n${amounts.length ? amounts.map(x => `- ${x}`).join("\n") : "- कोई स्पष्ट मौद्रिक राशि नहीं मिली।"}\n\n> **महत्वपूर्ण:** यह पाठ-आधारित सारांश है, कानूनी सलाह नहीं। मूल दस्तावेज़ की जाँच करें और योग्य वकील से परामर्श लें।`;
  }

  return `## Document overview\n\n**${safeTitle}** contains ${clean.length.toLocaleString("en-IN")} characters of readable text. This is an extractive summary generated locally because the AI summarization service was unavailable.\n\n## Key points found\n\n${excerpt || "- The document text could not be divided into readable sections. Review the original document."}\n\n## Dates identified\n\n${dates.length ? dates.map(x => `- ${x}`).join("\n") : "- No clearly formatted dates were detected."}\n\n## Amounts identified\n\n${amounts.length ? amounts.map(x => `- ${x}`).join("\n") : "- No clearly formatted monetary amounts were detected."}\n\n> **Important:** This fallback highlights text found in the document; it does not interpret legal effect or replace review of the complete original document by a qualified lawyer.`;
}

export async function summarize(req, res) {
  const doc = await Document.findById(req.params.id);
  if (!doc) return res.status(404).json({ message: "Document not found" });
  if (!(await canAccessDocument(doc, req.user._id))) return res.status(403).json({ message: "Document access denied" });

  const allowedLocales = new Set(["en-in", "kn-in", "hi-in", "en"]);
  const rawLang = String(req.body?.language || "en-IN").trim();
  const language = !allowedLocales.has(rawLang.toLowerCase())
    ? "en-IN"
    : rawLang.toLowerCase() === "en"
      ? "en-IN"
      : rawLang;

  // Some PDFs contain very large amounts of extracted text. Keep the request
  // within the AI service's documented limit instead of failing with HTTP 422.
  const extractedText = String(doc.extractedText || "").trim();
  if (!extractedText) {
    return res.status(422).json({
      message: "No readable text could be extracted from this file. If it is a scanned PDF, run OCR and upload the searchable PDF again."
    });
  }

  let summary = "";
  let summaryMethod = "extractive-fallback";
  try {
    const aiBaseUrl = (process.env.AI_SERVICE_URL || "http://127.0.0.1:8000").replace(/\/$/, "");
    const { data } = await axios.post(`${aiBaseUrl}/summarize`, {
      text: extractedText.slice(0, 180000),
      title: doc.name,
      language
    }, { timeout: 90000, maxBodyLength: 2 * 1024 * 1024 });
    if (typeof data?.summary === "string" && data.summary.trim()) {
      summary = data.summary.trim();
      summaryMethod = data.method || "ai";
    }
  } catch (error) {
    console.warn("Document AI summarization unavailable; using local extractive summary:", error.response?.data?.detail || error.message);
  }

  if (!summary) summary = buildExtractiveSummary(extractedText.slice(0, 180000), doc.name, language);
  doc.summary = summary;
  await doc.save();
  res.json({ ...doc.toObject(), summaryMethod, language, summaryTruncated: extractedText.length > 180000 });
}

export async function deleteDocument(req, res) {
  const doc = await Document.findOne({ _id: req.params.id, ownerId: req.user._id });
  if (!doc) return res.status(404).json({ message: "Document not found or you are not the owner" });
  if (doc.cloudinaryPublicId) await deleteCloudinaryAsset(doc.cloudinaryPublicId);
  await Document.deleteOne({ _id: doc._id });
  res.json({ message: "Document deleted" });
}
