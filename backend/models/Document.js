import mongoose from "mongoose";

const schema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  caseId: { type: mongoose.Schema.Types.ObjectId, ref: "Case", default: null },
  name: { type: String, required: true },
  type: { type: String, default: "UPLOAD" },
  mimeType: { type: String, default: "" },
  size: { type: Number, default: 0 },
  path: { type: String, default: "" },
  extractedText: { type: String, default: "" },
  summary: { type: String, default: "" }
}, { timestamps: true });

export default mongoose.model("Document", schema);
