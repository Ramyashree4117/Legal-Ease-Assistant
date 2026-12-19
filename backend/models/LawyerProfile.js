import mongoose from "mongoose";

const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  barId: { type: String, default: "" },
  specialization: [{ type: String }],
  experience: { type: Number, default: 0 },
  bio: { type: String, default: "" },
  location: { type: String, default: "" },
  availability: { type: String, default: "Available for consultation" },
  rating: { type: Number, default: 0, min: 0, max: 5 },
  ratingCount: { type: Number, default: 0, min: 0 },
  verificationStatus: { type: String, enum: ["PENDING", "VERIFIED", "REJECTED"], default: "PENDING" }
}, { timestamps: true });

export default mongoose.model("LawyerProfile", schema);
