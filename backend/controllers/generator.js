import axios from "axios";
import Document from "../models/Document.js";
import Case from "../models/Case.js";
import { deleteCloudinaryAsset, uploadBufferToCloudinary } from "../config/cloudinary.js";

const AI_URL = process.env.AI_SERVICE_URL || "http://127.0.0.1:8000";

export async function getTemplates(req, res) {
  try {
    const { data } = await axios.get(`${AI_URL}/templates`, { timeout: 10000 });
    res.json(data);
  } catch (error) {
    // Safe fallback if AI service is temporarily slow to respond
    res.json({
      templates: [
        {
          id: "rental_deposit_request",
          name: "Rental Deposit Refund Request Letter",
          description: "Formal request letter to landlord for return of security/rental deposit after vacating.",
          languages: ["en"],
          required_fields: ["sender", "recipient", "amount", "currency", "location", "issue", "outcome"]
        },
        {
          id: "landlord_repair_notice",
          name: "Tenant Notice for Urgent Property Repairs & Maintenance",
          description: "Formal notice to landlord or property manager to rectify urgent structural, electrical, or plumbing defects.",
          languages: ["en"],
          required_fields: ["sender", "recipient", "amount", "currency", "location", "issue", "outcome"]
        },
        {
          id: "consumer_complaint_notice",
          name: "Consumer Complaint Notice (Defective Goods / Service)",
          description: "Pre-litigation legal notice to seller/service provider demanding refund or replacement.",
          languages: ["en"],
          required_fields: ["sender", "recipient", "amount", "currency", "location", "issue", "outcome"]
        },
        {
          id: "unauthorized_transaction_dispute",
          name: "Bank Grievance Notice for Unauthorized Electronic Transaction",
          description: "Grievance letter to bank demanding refund and reversal of unauthorized electronic or UPI debit.",
          languages: ["en"],
          required_fields: ["sender", "recipient", "amount", "currency", "location", "issue", "outcome"]
        },
        {
          id: "unpaid_dues_demand",
          name: "Demand Notice for Unpaid Dues / Debt Recovery",
          description: "Formal demand notice to debtor/client for payment of overdue loans, invoices, or business dues.",
          languages: ["en"],
          required_fields: ["sender", "recipient", "amount", "currency", "location", "issue", "outcome"]
        },
        {
          id: "cheque_bounce_notice",
          name: "Statutory Demand Notice for Cheque Dishonour",
          description: "Statutory demand notice under Negotiable Instruments provisions demanding payment within 15 days following cheque bounce.",
          languages: ["en"],
          required_fields: ["sender", "recipient", "amount", "currency", "location", "issue", "outcome"]
        },
        {
          id: "promissory_note_demand",
          name: "Demand Notice for Repayment under Promissory Note",
          description: "Demand notice to borrower for repayment of principal sum and accrued interest pursuant to executed Promissory Note.",
          languages: ["en"],
          required_fields: ["sender", "recipient", "amount", "currency", "location", "issue", "outcome"]
        },
        {
          id: "employment_settlement_request",
          name: "Request for Full & Final Settlement & Relieving Documents",
          description: "Formal letter by employee requesting pending salary dues, PF/gratuity, and relieving letter.",
          languages: ["en"],
          required_fields: ["sender", "recipient", "amount", "currency", "location", "issue", "outcome"]
        },
        {
          id: "service_termination_notice",
          name: "Notice of Contract Termination for Material Breach",
          description: "Formal notice terminating a service contract or vendor agreement for persistent breach, demanding unspent advance refund.",
          languages: ["en"],
          required_fields: ["sender", "recipient", "amount", "currency", "location", "issue", "outcome"]
        },
        {
          id: "nda_breach_cease_desist",
          name: "Cease & Desist Notice for Confidentiality / NDA Breach",
          description: "Cease and desist demand to former employee, partner, or third party misusing proprietary trade secrets or breaching NDA.",
          languages: ["en"],
          required_fields: ["sender", "recipient", "amount", "currency", "location", "issue", "outcome"]
        }
      ]
    });
  }
}

export async function generateDraft(req, res) {
  const payload = req.validatedDraftInput;
  if (!payload) {
    return res.status(400).json({ message: "Invalid request payload" });
  }

  // If a caseId was provided, verify user has access to it
  if (payload.caseId) {
    const c = await Case.findById(payload.caseId).select("_id citizenId lawyerId");
    if (!c || (String(c.citizenId) !== String(req.user._id) && String(c.lawyerId) !== String(req.user._id))) {
      return res.status(403).json({ message: "Case access denied" });
    }
  }

  try {
    const { data } = await axios.post(`${AI_URL}/generate-draft`, payload, {
      timeout: 45000,
      headers: { "Content-Type": "application/json" }
    });

    // Validate the AI response contract
    if (!data || data.status !== "DRAFT" || !data.content || typeof data.content !== "string") {
      return res.status(502).json({
        message: "The AI service returned an incomplete draft. Please try again."
      });
    }

    res.json({
      status: "DRAFT",
      template: data.template || payload.template,
      language: data.language || payload.language,
      title: data.title || "Rental Deposit Refund Request Letter",
      content: data.content,
      placeholders: Array.isArray(data.placeholders) ? data.placeholders : [],
      warnings: Array.isArray(data.warnings) ? data.warnings : []
    });
  } catch (err) {
    console.error("AI service draft generation error:", err.message);
    if (err.code === "ECONNABORTED" || err.response?.status === 504) {
      return res.status(504).json({ message: "The document generation request timed out. Please try again." });
    }
    return res.status(502).json({
      message: "AI document generation service is currently unavailable. Please verify the FastAPI service is running."
    });
  }
}

export async function exportDocx(req, res) {
  const { title, content } = req.body || {};

  if (!content || typeof content !== "string" || !content.trim()) {
    return res.status(400).json({ message: "Document content is required for export" });
  }

  if (content.length > 50000) {
    return res.status(400).json({ message: "Document content exceeds maximum export limit" });
  }

  const safeTitle = typeof title === "string" && title.trim() ? title.trim().slice(0, 200) : "Rental Deposit Refund Request";

  try {
    const response = await axios.post(
      `${AI_URL}/export-docx`,
      { title: safeTitle, content },
      {
        timeout: 30000,
        responseType: "arraybuffer",
        headers: { "Content-Type": "application/json" }
      }
    );

    const filename = `${safeTitle.replace(/[^a-zA-Z0-9_-]/g, "_")}.docx`;

    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Content-Length", response.data.length);
    res.send(Buffer.from(response.data));
  } catch (err) {
    console.error("DOCX export upstream error:", err.message);
    res.status(502).json({ message: "Failed to generate DOCX file from AI service." });
  }
}

export async function saveGeneratedDocument(req, res) {
  const { title, content, caseId } = req.body || {};

  if (!content || typeof content !== "string" || !content.trim()) {
    return res.status(400).json({ message: "Document content is required" });
  }

  let verifiedCaseId = null;
  if (caseId) {
    const c = await Case.findById(caseId);
    if (!c || (String(c.citizenId) !== String(req.user._id) && String(c.lawyerId) !== String(req.user._id))) {
      return res.status(403).json({ message: "Case access denied" });
    }
    verifiedCaseId = c._id;
  }

  const safeTitle = typeof title === "string" && title.trim() ? title.trim().slice(0, 200) : "Rental Deposit Refund Request";
  let cloudinaryAsset;

  try {
    // Generate DOCX binary buffer via Python service
    const response = await axios.post(
      `${AI_URL}/export-docx`,
      { title: safeTitle, content },
      {
        timeout: 30000,
        responseType: "arraybuffer",
        headers: { "Content-Type": "application/json" }
      }
    );

    const sanitizedBase = safeTitle.replace(/[^a-zA-Z0-9_-]/g, "_");
    const fileName = `${sanitizedBase}.docx`;
    const fileBuffer = Buffer.from(response.data);
    cloudinaryAsset = await uploadBufferToCloudinary(fileBuffer, fileName);

    const doc = await Document.create({
      ownerId: req.user._id,
      caseId: verifiedCaseId,
      name: `${sanitizedBase}.docx`,
      type: "GENERATED",
      mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      size: fileBuffer.length,
      secureUrl: cloudinaryAsset.secureUrl,
      cloudinaryPublicId: cloudinaryAsset.publicId,
      cloudinaryFormat: cloudinaryAsset.format,
      extractedText: content,
      summary: "AI-generated legal document draft."
    });

    res.status(201).json(doc);
  } catch (err) {
    if (cloudinaryAsset?.publicId) {
      try {
        await deleteCloudinaryAsset(cloudinaryAsset.publicId);
      } catch (cleanupError) {
        console.error("Orphaned generated Cloudinary upload cleanup failed:", cleanupError.message);
      }
    }
    console.error("Save generated document error:", err.message);
    res.status(500).json({ message: "Failed to save generated document to storage." });
  }
}
