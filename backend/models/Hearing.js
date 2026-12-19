import mongoose from "mongoose";

const schema = new mongoose.Schema({
  caseId: { type: mongoose.Schema.Types.ObjectId, ref: "Case", required: true },
  lawyerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  citizenId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  date: { type: Date, required: true },
  type: { type: String, default: "Consultation" },
  location: { type: String, default: "" },
  notes: { type: String, default: "" },
  status: { type: String, enum: ["SCHEDULED", "COMPLETED", "CANCELLED"], default: "SCHEDULED" }
}, { timestamps: true });

export default mongoose.model("Hearing", schema);
