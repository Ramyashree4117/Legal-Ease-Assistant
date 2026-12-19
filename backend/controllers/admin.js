import mongoose from "mongoose";
import User from "../models/User.js";
import Case from "../models/Case.js";
import LawyerProfile from "../models/LawyerProfile.js";
import AdminAuditLog from "../models/AdminAuditLog.js";
import { createNotification } from "../services/notifications.js";

const userFields = "name email phone role location accountStatus createdAt updatedAt";
async function audit(req, action, targetType = "SYSTEM", targetId = "", details = "") {
  await AdminAuditLog.create({ adminId: req.user._id, action, targetType, targetId: String(targetId || ""), details });
}

export async function overview(req, res) {
  const [users, citizens, lawyers, suspendedUsers, cases, openCases, resolvedCases, pendingLawyers] = await Promise.all([
    User.countDocuments({ role: { $in: ["CITIZEN", "LAWYER"] } }), User.countDocuments({ role: "CITIZEN" }), User.countDocuments({ role: "LAWYER" }), User.countDocuments({ accountStatus: "SUSPENDED" }),
    Case.countDocuments(), Case.countDocuments({ status: { $nin: ["RESOLVED", "CLOSED"] } }), Case.countDocuments({ status: "RESOLVED" }),
    LawyerProfile.countDocuments({ verificationStatus: "PENDING" })
  ]);
  res.json({ users, citizens, lawyers, suspendedUsers, cases, openCases, resolvedCases, pendingLawyers });
}

export async function listUsers(req, res) {
  const { q = "", role = "ALL", status = "ALL" } = req.query;
  const filter = { role: { $in: ["CITIZEN", "LAWYER"] } };
  if (["CITIZEN", "LAWYER"].includes(role)) filter.role = role;
  if (["ACTIVE", "SUSPENDED"].includes(status)) filter.accountStatus = status;
  if (q.trim()) { const rx = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"); filter.$or = [{ name: rx }, { email: rx }, { phone: rx }]; }
  const users = await User.find(filter).select(userFields).sort({ createdAt: -1 }).limit(500);
  res.json(users);
}

export async function updateUserStatus(req, res) {
  const { status } = req.body;
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid user ID" });
  if (!["ACTIVE", "SUSPENDED"].includes(status)) return res.status(400).json({ message: "Status must be ACTIVE or SUSPENDED" });
  const user = await User.findOne({ _id: req.params.id, role: { $in: ["CITIZEN", "LAWYER"] } });
  if (!user) return res.status(404).json({ message: "Citizen or lawyer not found" });
  user.accountStatus = status; await user.save();
  await audit(req, status === "SUSPENDED" ? "USER_SUSPENDED" : "USER_REACTIVATED", "USER", user._id, `${user.email} set to ${status}`);
  res.json({ message: `Account ${status.toLowerCase()}`, user: { id: user._id, name: user.name, email: user.email, role: user.role, accountStatus: user.accountStatus } });
}

export async function listLawyers(req, res) {
  const profiles = await LawyerProfile.find().populate("userId", "name email phone location accountStatus createdAt").sort({ createdAt: -1 }).limit(500);
  res.json(profiles.filter(p => p.userId));
}

export async function updateLawyerVerification(req, res) {
  const { status } = req.body;
  if (!["PENDING", "VERIFIED", "REJECTED"].includes(status)) return res.status(400).json({ message: "Invalid verification status" });
  const profile = await LawyerProfile.findOne({ userId: req.params.id }).populate("userId", "name email");
  if (!profile) return res.status(404).json({ message: "Lawyer profile not found" });
  profile.verificationStatus = status; await profile.save();
  await audit(req, "LAWYER_VERIFICATION_UPDATED", "LAWYER", req.params.id, `Verification changed to ${status}`);
  if (status === "VERIFIED" && profile.userId) await createNotification({ io: req.io, userId: profile.userId._id, title: "Lawyer profile verified", message: "Your LegalEase lawyer profile has been verified.", type: "LAWYER_VERIFICATION" });
  res.json({ message: `Lawyer marked ${status.toLowerCase()}`, profile });
}

export async function listCases(req, res) {
  const data = await Case.find().populate("citizenId", "name email").populate("lawyerId", "name email").sort({ updatedAt: -1 }).limit(500);
  res.json(data);
}

export async function updateCaseStatus(req, res) {
  const allowed = ["CREATED", "LAWYER_REQUESTED", "LAWYER_ASSIGNED", "IN_PROGRESS", "HEARING_SCHEDULED", "RESOLVED", "CLOSED"];
  const { status, note = "Admin status update" } = req.body;
  if (!allowed.includes(status)) return res.status(400).json({ message: "Invalid case status" });
  const item = await Case.findById(req.params.id);
  if (!item) return res.status(404).json({ message: "Case not found" });
  const previous = item.status; item.status = status;
  item.statusHistory.push({ status, changedBy: req.user._id, note: String(note).slice(0, 500) });
  await item.save();
  await audit(req, "CASE_STATUS_UPDATED", "CASE", item._id, `${previous} -> ${status}`);
  await createNotification({ io: req.io, userId: item.citizenId, title: "Case status updated", message: `Your case "${item.title}" is now ${status.replaceAll("_", " ")}.`, type: "CASE_STATUS", relatedCaseId: item._id });
  res.json(item);
}

export async function listAuditLogs(req, res) {
  const rows = await AdminAuditLog.find().select("-ipAddress -targetId").populate("adminId", "name email").sort({ createdAt: -1 }).limit(300);
  res.json(rows);
}
