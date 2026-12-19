import EmergencyRequest from "../models/EmergencyRequest.js";
export async function createEmergencyRequest(req, res) {
 const { subject, description, contactPhone = "", urgency = "HIGH" } = req.body;
 if (!String(subject || "").trim() || !String(description || "").trim()) return res.status(400).json({ message: "Subject and description are required" });
 if (!["LOW", "NORMAL", "HIGH", "CRITICAL"].includes(urgency)) return res.status(400).json({ message: "Invalid urgency" });
 const item = await EmergencyRequest.create({ userId: req.user._id, subject: String(subject).trim(), description: String(description).trim(), contactPhone: String(contactPhone).trim(), urgency });
 res.status(201).json(item);
}
export async function listMyEmergencies(req, res) { res.json(await EmergencyRequest.find({ userId: req.user._id }).sort({ createdAt: -1 })); }
