import mongoose from "mongoose";

const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { type: String, default: "GENERAL" },
  relatedCaseId: { type: mongoose.Schema.Types.ObjectId, ref: "Case", default: null },
  isRead: { type: Boolean, default: false }
}, { timestamps: true });

export default mongoose.model("Notification", schema);
