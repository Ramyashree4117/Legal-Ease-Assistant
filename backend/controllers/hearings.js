import Hearing from "../models/Hearing.js";
import Case from "../models/Case.js";
import { createNotification } from "../services/notifications.js";

const ALLOWED_UPDATE_FIELDS = ["date", "type", "location", "notes", "status"];

export async function listHearings(req, res) {
  const filter = req.user.role === "LAWYER" ? { lawyerId: req.user._id } : { citizenId: req.user._id };
  const hearings = await Hearing.find(filter).populate("caseId", "title").sort("date");
  res.json(hearings);
}

export async function createHearing(req, res) {
  if (req.user.role !== "LAWYER") return res.status(403).json({ message: "Only lawyers can schedule hearings" });
  const date = new Date(req.body.date);
  if (!req.body.date || Number.isNaN(date.getTime()) || date <= new Date()) return res.status(400).json({ message: "Hearing date and time must be valid and in the future" });
  const c = await Case.findOne({ _id: req.body.caseId, lawyerId: req.user._id });
  if (!c) return res.status(404).json({ message: "Assigned case not found" });
  const h = await Hearing.create({
    caseId: c._id, lawyerId: req.user._id, citizenId: c.citizenId,
    date, type: String(req.body.type || "Court Hearing").trim(),
    location: String(req.body.location || "").trim(), notes: String(req.body.notes || "").trim()
  });
  c.nextHearing = h.date;
  c.status = "HEARING_SCHEDULED";
  c.statusHistory.push({ status: "HEARING_SCHEDULED", changedBy: req.user._id, note: `Hearing scheduled for ${h.date.toLocaleString()}.` });
  await c.save();
  await createNotification({ io: req.io, userId: c.citizenId, title: "Hearing scheduled", message: `A ${h.type} is scheduled for ${h.date.toLocaleString()}.`, type: "HEARING", relatedCaseId: c._id });
  res.status(201).json(h);
}

export async function updateHearing(req, res) {
  const h = await Hearing.findById(req.params.id);
  if (!h) return res.status(404).json({ message: "Hearing not found" });
  if (String(h.lawyerId) !== String(req.user._id) && String(h.citizenId) !== String(req.user._id)) return res.status(403).json({ message: "Access denied" });

  const updates = {};
  for (const key of ALLOWED_UPDATE_FIELDS) if (req.body[key] !== undefined) updates[key] = req.body[key];
  if (updates.date !== undefined) {
    const nextDate = new Date(updates.date);
    if (Number.isNaN(nextDate.getTime())) return res.status(400).json({ message: "Invalid hearing date" });
    if (nextDate <= new Date() && updates.status !== "COMPLETED" && updates.status !== "CANCELLED") return res.status(400).json({ message: "Scheduled hearing date must be in the future" });
    updates.date = nextDate;
  }
  if (updates.status && !["SCHEDULED", "COMPLETED", "CANCELLED"].includes(updates.status)) return res.status(400).json({ message: "Invalid hearing status" });
  if (updates.status !== undefined && req.user.role !== "LAWYER") return res.status(403).json({ message: "Only the assigned lawyer can change hearing status" });
  if (req.user.role !== "LAWYER" && Object.keys(updates).length) return res.status(403).json({ message: "Only the assigned lawyer can edit hearing details" });
  Object.assign(h, updates);
  await h.save();

  const c = await Case.findById(h.caseId);
  if (c) {
    if (h.status === "CANCELLED") {
      if (String(c.nextHearing) === String(h.date)) c.nextHearing = null;
      if (c.status === "HEARING_SCHEDULED") c.status = "IN_PROGRESS";
    } else if (h.status === "COMPLETED" && c.status === "HEARING_SCHEDULED") {
      c.status = "IN_PROGRESS";
      if (String(c.nextHearing) === String(h.date)) c.nextHearing = null;
    } else if (h.status === "SCHEDULED") {
      c.nextHearing = h.date;
      if (c.status !== "HEARING_SCHEDULED") {
        c.status = "HEARING_SCHEDULED";
        c.statusHistory.push({ status: "HEARING_SCHEDULED", changedBy: req.user._id, note: `Hearing scheduled for ${h.date.toLocaleString()}.` });
      }
    }
    await c.save();
  }
  res.json(h);
}
