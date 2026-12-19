import mongoose from "mongoose";

const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  subject: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, required: true, trim: true, maxlength: 5000 },
  contactPhone: { type: String, default: "" },
  urgency: { type: String, enum: ["LOW", "NORMAL", "HIGH", "CRITICAL"], default: "HIGH" },
  status: { type: String, enum: ["OPEN", "IN_PROGRESS", "REFERRED", "RESOLVED", "CLOSED"], default: "OPEN" },
  adminNote: { type: String, default: "" },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }
}, { timestamps: true });

schema.index({ status: 1, urgency: 1, createdAt: -1 });
export default mongoose.model("EmergencyRequest", schema);
