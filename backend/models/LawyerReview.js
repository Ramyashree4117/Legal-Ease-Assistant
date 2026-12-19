import mongoose from "mongoose";

const lawyerReviewSchema = new mongoose.Schema({
  lawyerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  citizenId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  caseId: { type: mongoose.Schema.Types.ObjectId, ref: "Case", required: true, unique: true },
  rating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
  comment: { type: String, trim: true, maxlength: 1200, default: "" }
}, { timestamps: true });

lawyerReviewSchema.index({ lawyerId:  1, createdAt: -1 });
lawyerReviewSchema.index({ citizenId: 1, caseId: 1 }, { unique: true });

export default mongoose.model("LawyerReview", lawyerReviewSchema);
