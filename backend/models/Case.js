import mongoose from "mongoose";

const STATUS = [
  "CREATED",
  "LAWYER_REQUESTED",
  "LAWYER_ASSIGNED",
  "IN_PROGRESS",
  "HEARING_SCHEDULED",
  "RESOLVED",
  "CLOSED"
];

const historySchema = new mongoose.Schema({
  status: { type: String, enum: STATUS, required: true },
  note: { type: String, default: "" },
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  createdAt: { type: Date, default: Date.now }
}, { _id: true });

const caseSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  caseType: { type: String, default: "General" },
  classification: { detectedType: { type: String, default: "General" }, confidence: { type: Number, default: 0 }, method: { type: String, default: "" }, automatic: { type: Boolean, default: true } },
  citizenId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  lawyerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  status: { type: String, enum: STATUS, default: "CREATED" },
  court: { type: String, default: "" },
  location: { type: String, default: "" },
  nextHearing: { type: Date, default: null },
  notes: [{
    text: String,
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    createdAt: { type: Date, default: Date.now }
  }],
  statusHistory: { type: [historySchema], default: [] }
}, { timestamps: true });

caseSchema.index({ citizenId: 1, updatedAt: -1 });
caseSchema.index({ lawyerId: 1, updatedAt: -1 });

export { STATUS };
export default mongoose.model("Case", caseSchema);
