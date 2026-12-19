import mongoose from "mongoose";

const schema = new mongoose.Schema({
  adminId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  action: { type: String, required: true },
  targetType: { type: String, default: "SYSTEM" },
  targetId: { type: String, default: "" },
  details: { type: String, default: "" },
}, { timestamps: true });
schema.index({ createdAt: -1 });
export default mongoose.model("AdminAuditLog", schema);
