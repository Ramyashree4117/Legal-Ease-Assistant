import mongoose from "mongoose";
import User from "../models/User.js";
import LawyerProfile from "../models/LawyerProfile.js";
import LawyerReview from "../models/LawyerReview.js";
import Case from "../models/Case.js";

export async function searchLawyers(req, res) {
  if (req.user.role !== "CITIZEN") return res.status(403).json({ message: "Only citizens can search for lawyers" });
  const { q = "", location = "", specialization = "" } = req.query;
  const cleanQ = q.trim().toLowerCase();
  const cleanLocation = location.trim().toLowerCase();
  const cleanSpecialization = specialization.trim().toLowerCase();

  const profiles = await LawyerProfile.find({ verificationStatus: "VERIFIED" })
    .sort({ rating: -1, experience: -1 })
    .limit(200);
  const ids = profiles.map(p => p.userId);
  const users = await User.find({ _id: { $in: ids }, role: "LAWYER", accountStatus: { $ne: "SUSPENDED" } }).select("-password");
  const userMap = new Map(users.map(u => [String(u._id), u]));

  const results = profiles.filter(profile => {
    const user = userMap.get(String(profile.userId));
    if (!user) return false;
    const userText = `${user.name || ""} ${user.email || ""} ${user.location || ""}`.toLowerCase();
    const profileText = `${(profile.specialization || []).join(" ")} ${profile.bio || ""} ${profile.location || ""}`.toLowerCase();
    if (cleanQ && !userText.includes(cleanQ) && !profileText.includes(cleanQ)) return false;
    if (cleanLocation && !userText.includes(cleanLocation) && !String(profile.location || "").toLowerCase().includes(cleanLocation)) return false;
    if (cleanSpecialization && !String((profile.specialization || []).join(" ")).toLowerCase().includes(cleanSpecialization)) return false;
    return true;
  });

  const reviewRows = await LawyerReview.aggregate([
    { $match: { lawyerId: { $in: results.map(p => p.userId) } } },
    { $group: { _id: "$lawyerId", average: { $avg: "$rating" }, count: { $sum: 1 } } }
  ]);
  const ratingMap = new Map(reviewRows.map(r => [String(r._id), { rating: Math.round(r.average * 10) / 10, ratingCount: r.count }]));
  const ranked = results.map(profile => ({ user: userMap.get(String(profile.userId)), profile: { ...profile.toObject(), ...(ratingMap.get(String(profile.userId)) || { rating: 0, ratingCount: 0 }) } }));
  ranked.sort((a, b) => b.profile.rating - a.profile.rating || b.profile.experience - a.profile.experience);
  res.json(ranked);
}

export async function getOwnProfile(req, res) {
  if (req.user.role !== "LAWYER") return res.status(403).json({ message: "Lawyer only" });

  const profile = await LawyerProfile.findOne({ userId: req.user._id });
  res.json({ profile: profile || null });
}

export async function getLawyer(req, res) {
  if (req.user.role !== "CITIZEN") return res.status(403).json({ message: "Only citizens can view lawyer discovery" });
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid lawyer id" });
  const user = await User.findOne({ _id: req.params.id, role: "LAWYER", accountStatus: { $ne: "SUSPENDED" } }).select("-password");
  if (!user) return res.status(404).json({ message: "Lawyer not found" });
  const profile = await LawyerProfile.findOne({ userId: user._id, verificationStatus: "VERIFIED" });
  if (!profile) return res.status(404).json({ message: "Verified lawyer not found" });
  const reviews = await LawyerReview.find({ lawyerId: user._id }).populate("citizenId", "name").sort("-createdAt").limit(20).lean();
  const rating = reviews.length ? await LawyerReview.aggregate([
    { $match: { lawyerId: user._id } },
    { $group: { _id: null, average: { $avg: "$rating" }, count: { $sum: 1 } } }
  ]) : [];
  res.json({ user, profile: { ...profile.toObject(), rating: rating[0] ? Math.round(rating[0].average * 10) / 10 : 0, ratingCount: rating[0]?.count || 0 }, reviews });
}

export async function updateProfile(req, res) {
  if (req.user.role !== "LAWYER") return res.status(403).json({ message: "Lawyer only" });
  const allowed = ["barId", "specialization", "experience", "bio", "location", "availability"];
  const data = {};
  for (const k of allowed) if (req.body[k] !== undefined) data[k] = req.body[k];
  data.experience = Math.max(0, Number(data.experience) || 0);
  if (data.location !== undefined) {
    req.user.location = String(data.location).trim();
    await req.user.save();
  }
  const profile = await LawyerProfile.findOneAndUpdate({ userId: req.user._id }, { userId: req.user._id, ...data }, { returnDocument: "after", upsert: true, setDefaultsOnInsert: true });
  res.json(profile);
}

export async function deleteProfile(req, res) {
  if (req.user.role !== "LAWYER") return res.status(403).json({ message: "Lawyer only" });

  const profile = await LawyerProfile.findOneAndDelete({ userId: req.user._id });
  if (!profile) return res.status(404).json({ message: "Professional profile not found" });

  res.json({ message: "Professional profile deleted successfully" });
}


export async function getLawyerReviews(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid lawyer id" });
  const lawyer = await User.findOne({ _id: req.params.id, role: "LAWYER", accountStatus: { $ne: "SUSPENDED" } }).select("_id");
  if (!lawyer) return res.status(404).json({ message: "Lawyer not found" });
  const [reviews, summary] = await Promise.all([
    LawyerReview.find({ lawyerId: lawyer._id }).populate("citizenId", "name").sort("-createdAt").limit(30).lean(),
    LawyerReview.aggregate([{ $match: { lawyerId: lawyer._id } }, { $group: { _id: null, average: { $avg: "$rating" }, count: { $sum: 1 } } }])
  ]);
  res.json({ reviews, rating: summary[0] ? Math.round(summary[0].average * 10) / 10 : 0, ratingCount: summary[0]?.count || 0 });
}

export async function submitLawyerReview(req, res) {
  if (req.user.role !== "CITIZEN") return res.status(403).json({ message: "Only citizens can review lawyers" });
  const { caseId } = req.body;
  const rating = Number(req.body.rating);
  const comment = String(req.body.comment || "").trim();
  if (!mongoose.isValidObjectId(caseId)) return res.status(400).json({ message: "Select a valid completed case" });
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return res.status(400).json({ message: "Choose a rating from 1 to 5 stars" });
  if (comment.length > 1200) return res.status(400).json({ message: "Review must be 1,200 characters or fewer" });
  const lawyer = await User.findOne({ _id: req.params.id, role: "LAWYER", accountStatus: { $ne: "SUSPENDED" } }).select("_id");
  if (!lawyer) return res.status(404).json({ message: "Lawyer not found" });
  const completedCase = await Case.findOne({ _id: caseId, citizenId: req.user._id, lawyerId: lawyer._id, status: { $in: ["RESOLVED", "CLOSED"] } });
  if (!completedCase) return res.status(403).json({ message: "You can review this lawyer only after a case assigned to them is resolved or closed" });
  const review = await LawyerReview.findOneAndUpdate(
    { caseId: completedCase._id, citizenId: req.user._id },
    { $set: { lawyerId: lawyer._id, rating, comment } },
    { returnDocument: "after", upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  const [summary] = await LawyerReview.aggregate([
    { $match: { lawyerId: lawyer._id } },
    { $group: { _id: null, average: { $avg: "$rating" }, count: { $sum: 1 } } }
  ]);
  await LawyerProfile.updateOne({ userId: lawyer._id }, { $set: { rating: summary ? Math.round(summary.average * 10) / 10 : 0, ratingCount: summary?.count || 0 } });
  res.status(200).json({ message: "Your review has been saved", review, rating: summary ? Math.round(summary.average * 10) / 10 : 0, ratingCount: summary?.count || 0 });
}
