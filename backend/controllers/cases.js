import mongoose from "mongoose";
import Case from "../models/Case.js";
import CaseRequest from "../models/CaseRequest.js";
import User from "../models/User.js";
import LawyerProfile from "../models/LawyerProfile.js";
import LawyerReview from "../models/LawyerReview.js";
import { STATUS } from "../models/Case.js";
import { createNotification } from "../services/notifications.js";
import { classifyCase, scoreLawyer } from "../services/caseIntelligence.js";

function populateCase(query) {
  return query
    .populate("citizenId", "name email phone location")
    .populate("lawyerId", "name email phone location");
}

function canAccess(c, userId) {
  return String(c.citizenId?._id || c.citizenId) === String(userId) ||
    String(c.lawyerId?._id || c.lawyerId) === String(userId);
}

function allowedTransition(from, to) {
  if (from === to) return true;
  const transitions = {
    CREATED: ["LAWYER_REQUESTED", "CLOSED"],
    LAWYER_REQUESTED: ["LAWYER_ASSIGNED", "CREATED", "CLOSED"],
    LAWYER_ASSIGNED: ["IN_PROGRESS", "CLOSED"],
    IN_PROGRESS: ["HEARING_SCHEDULED", "RESOLVED", "CLOSED"],
    HEARING_SCHEDULED: ["IN_PROGRESS", "RESOLVED", "CLOSED"],
    RESOLVED: ["CLOSED", "IN_PROGRESS"],
    CLOSED: []
  };
  return transitions[from]?.includes(to) || false;
}

function addHistory(c, status, userId, note = "") {
  c.status = status;
  c.statusHistory.push({ status, changedBy: userId, note });
}

export async function listCases(req, res) {
  const filter = req.user.role === "CITIZEN"
    ? { citizenId: req.user._id }
    : { lawyerId: req.user._id };
  const cases = await populateCase(Case.find(filter).sort("-updatedAt"));
  await Case.populate(cases, { path: "statusHistory.changedBy", select: "name role" });
  res.json(cases);
}

export async function getCase(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid case id" });
  const c = await populateCase(Case.findById(req.params.id));
  if (!c) return res.status(404).json({ message: "Case not found" });
  if (!canAccess(c, req.user._id)) return res.status(403).json({ message: "Access denied" });
  await Case.populate(c, [
    { path: "statusHistory.changedBy", select: "name role" },
    { path: "notes.authorId", select: "name role" }
  ]);
  res.json(c);
}

export async function classifyCasePreview(req, res) {
  if (req.user.role !== "CITIZEN") return res.status(403).json({ message: "Only citizens can classify a case" });
  const title = String(req.body.title || "").trim();
  const description = String(req.body.description || "").trim();
  if (!description) return res.status(400).json({ message: "Describe the legal issue to detect its case type" });
  res.json(classifyCase(title, description));
}

export async function lawyerRecommendations(req, res) {
  if (req.user.role !== "CITIZEN") return res.status(403).json({ message: "Only citizens can view lawyer recommendations" });
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid case id" });
  const c = await Case.findOne({ _id: req.params.id, citizenId: req.user._id });
  if (!c) return res.status(404).json({ message: "Case not found" });
  if (c.lawyerId) return res.status(409).json({ message: "A lawyer is already assigned to this case" });
  const profiles = await LawyerProfile.find({ verificationStatus: "VERIFIED" }).limit(300);
  const ids = profiles.map(p => p.userId);
  const users = await User.find({ _id: { $in: ids }, role: "LAWYER", accountStatus: { $ne: "SUSPENDED" } }).select("name email phone location");
  const userMap = new Map(users.map(u => [String(u._id), u]));
  const ratingRows = await LawyerReview.aggregate([
    { $match: { lawyerId: { $in: ids } } },
    { $group: { _id: "$lawyerId", average: { $avg: "$rating" }, count: { $sum: 1 } } }
  ]);
  const ratingMap = new Map(ratingRows.map(row => [String(row._id), { rating: Math.round(row.average * 10) / 10, ratingCount: row.count }]));
  const recommendations = profiles.map(profile => {
    const user = userMap.get(String(profile.userId));
    if (!user) return null;
    const publicProfile = { ...profile.toObject(), ...(ratingMap.get(String(profile.userId)) || { rating: 0, ratingCount: 0 }) };
    const match = scoreLawyer(publicProfile, user, c);
    return { user, profile: publicProfile, matchScore: match.score, reasons: [match.specializationMatch && "Specialization matches your case", match.locationMatch && "Practices in a matching location", `${profile.experience || 0} years of experience`].filter(Boolean) };
  }).filter(Boolean).sort((a, b) => b.matchScore - a.matchScore).slice(0, 8);
  res.json({ caseType: c.caseType, location: c.location, recommendations });
}

export async function createCase(req, res) {
  if (req.user.role !== "CITIZEN") return res.status(403).json({ message: "Only citizens can create cases" });
  const title = String(req.body.title || "").trim();
  const description = String(req.body.description || "").trim();
  if (!title || !description) return res.status(400).json({ message: "Case title and issue description are required" });
  const detected = classifyCase(title, description);
  const requestedType = String(req.body.caseType || "").trim();
  const useAutomaticType = !requestedType || ["auto", "auto detect", "general"].includes(requestedType.toLowerCase());
  const finalType = useAutomaticType ? detected.caseType : requestedType;
  const c = await Case.create({
    title,
    description,
    caseType: finalType,
    classification: { detectedType: detected.caseType, confidence: detected.confidence, method: detected.method, automatic: useAutomaticType },
    court: req.body.court || "",
    location: req.body.location || req.user.location || "",
    citizenId: req.user._id,
    status: "CREATED",
    statusHistory: [{ status: "CREATED", changedBy: req.user._id, note: "Case created by citizen." }]
  });
  res.status(201).json({ ...c.toObject(), classification: { ...(c.classification?.toObject?.() || c.classification || {}), detectedType: detected.caseType, confidence: detected.confidence, method: detected.method, automatic: useAutomaticType } });
}

export async function updateCase(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid case id" });
  const c = await Case.findById(req.params.id);
  if (!c) return res.status(404).json({ message: "Case not found" });
  if (!canAccess(c, req.user._id)) return res.status(403).json({ message: "Access denied" });

  const updates = {};
  for (const key of ["title", "description", "caseType", "court", "location", "nextHearing"]) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }
  Object.assign(c, updates);

  if (req.body.status && req.body.status !== c.status) {
    if (req.user.role !== "LAWYER") return res.status(403).json({ message: "Only the assigned lawyer can change case status" });
    if (!allowedTransition(c.status, req.body.status)) {
      return res.status(400).json({ message: `Invalid case status transition: ${c.status} → ${req.body.status}` });
    }
    const note = req.body.statusNote || req.body.note || `Status changed to ${req.body.status.replaceAll("_", " ")}.`;
    addHistory(c, req.body.status, req.user._id, note);
  } else if (req.body.note) {
    c.notes.push({ text: req.body.note, authorId: req.user._id });
  }

  await c.save();
  const fresh = await populateCase(Case.findById(c._id));
  await Case.populate(fresh, [
    { path: "statusHistory.changedBy", select: "name role" },
    { path: "notes.authorId", select: "name role" }
  ]);
  res.json(fresh);
}

export async function sendRequest(req, res) {
  if (req.user.role !== "CITIZEN") return res.status(403).json({ message: "Only citizens can request lawyers" });
  const { caseId, lawyerId } = req.body;
  const c = await Case.findOne({ _id: caseId, citizenId: req.user._id });
  const lawyer = await User.findOne({ _id: lawyerId, role: "LAWYER", accountStatus: { $ne: "SUSPENDED" } });
  const profile = lawyer ? await LawyerProfile.findOne({ userId: lawyer._id, verificationStatus: "VERIFIED" }) : null;
  if (!c || !lawyer || !profile) return res.status(404).json({ message: "Case or verified lawyer not found" });
  if (c.lawyerId) return res.status(409).json({ message: "This case already has a lawyer" });
  const existing = await CaseRequest.findOne({ caseId, lawyerId, status: "PENDING" });
  if (existing) return res.status(409).json({ message: "Request already pending" });
  addHistory(c, "LAWYER_REQUESTED", req.user._id, `Lawyer request sent to ${lawyer.name}.`);
  await c.save();
  const request = await CaseRequest.create({ caseId, citizenId: req.user._id, lawyerId });
  await createNotification({ io: req.io, userId: lawyerId, title: "New case request", message: `A citizen requested your help for ${c.title}.`, type: "CASE_REQUEST", relatedCaseId: c._id });
  res.status(201).json(request);
}

export async function requests(req, res) {
  if (req.user.role !== "LAWYER") return res.status(403).json({ message: "Lawyers only" });
  const data = await CaseRequest.find({ lawyerId: req.user._id })
    .populate("caseId")
    .populate("citizenId", "name email phone location")
    .sort("-createdAt");
  res.json(data);
}

export async function respondRequest(req, res) {
  if (req.user.role !== "LAWYER") return res.status(403).json({ message: "Lawyers only" });
  const r = await CaseRequest.findOne({ _id: req.params.id, lawyerId: req.user._id }).populate("caseId");
  if (!r) return res.status(404).json({ message: "Request not found" });
  if (r.status !== "PENDING") return res.status(409).json({ message: "This request has already been processed" });
  if (!["ACCEPTED", "REJECTED"].includes(req.body.status)) return res.status(400).json({ message: "Invalid status" });

  r.status = req.body.status;
  await r.save();

  if (r.status === "ACCEPTED") {
    r.caseId.lawyerId = req.user._id;
    addHistory(r.caseId, "LAWYER_ASSIGNED", req.user._id, `Case accepted by ${req.user.name}.`);
    await r.caseId.save();
    await CaseRequest.updateMany({ caseId: r.caseId._id, _id: { $ne: r._id }, status: "PENDING" }, { $set: { status: "REJECTED" } });
    await createNotification({ io: req.io, userId: r.citizenId, title: "Lawyer accepted your case", message: `Your case "${r.caseId.title}" has been accepted.`, type: "CASE_ASSIGNED", relatedCaseId: r.caseId._id });
  } else {
    const remaining = await CaseRequest.countDocuments({ caseId: r.caseId._id, status: "PENDING" });
    if (remaining === 0 && !r.caseId.lawyerId) {
      addHistory(r.caseId, "CREATED", req.user._id, "Lawyer request declined; case is available for another request.");
      await r.caseId.save();
    }
    await createNotification({ io: req.io, userId: r.citizenId, title: "Lawyer declined your request", message: `Your lawyer request for "${r.caseId.title}" was declined.`, type: "CASE_REQUEST", relatedCaseId: r.caseId._id });
  }
  res.json(r);
}
