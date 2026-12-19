import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import LawyerProfile from "../models/LawyerProfile.js";
import Case from "../models/Case.js";
import CaseRequest from "../models/CaseRequest.js";
import Hearing from "../models/Hearing.js";
import Document from "../models/Document.js";
import Message from "../models/Message.js";
import Notification from "../models/Notification.js";
import { deleteCloudinaryAsset } from "../config/cloudinary.js";
import { createNotification } from "../services/notifications.js";
function tokenFor(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

function publicUser(user) {
  return { id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role, location: user.location, avatar: user.avatar, accountStatus: user.accountStatus || "ACTIVE" };
}

export async function register(req, res) {
  const {
    name,
    email,
    phone,
    password,
    role,
    location,
    specialization,
    experience,
    barId,
    bio,
  } = req.body;

  if (
    !name ||
    !email ||
    !password ||
    !["CITIZEN", "LAWYER"].includes(role)
  ) {
    return res.status(400).json({
      message:
        "Name, email, password and valid role are required",
    });
  }

  const normalizedEmail =
    email.trim().toLowerCase();

  const exists = await User.findOne({
    email: normalizedEmail,
  });

  if (exists) {
    return res.status(409).json({
      message: "Email already registered",
    });
  }

  const hash = await bcrypt.hash(password, 12);

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    phone: phone || "",
    password: hash,
    role,
    location:
      location || "Bengaluru, Karnataka",
  });

  if (role === "LAWYER") {
    await LawyerProfile.create({
      userId: user._id,
      specialization: Array.isArray(specialization)
        ? specialization.map(x => String(x).trim()).filter(Boolean)
        : String(specialization || "")
            .split(",")
            .map(x => x.trim())
            .filter(Boolean),
      experience:
        Number(experience) || 0,
      barId: barId || "",
      bio: bio || "",
      location: location || "",
      verificationStatus: "PENDING",
    });
  }
  try {
    await createNotification({
      userId: user._id,
      title: "Welcome to LegalEase",
      message:
        "Your LegalEase account has been created successfully. You can now use the legal assistant, manage documents and track your cases.",
      type: "WELCOME",
    });
  } catch (notificationError) {
  
    console.error(
      "Welcome notification error:",
      notificationError
    );
  }

  res.status(201).json({
    token: tokenFor(user),
    user: publicUser(user),
  });
}

export async function login(req, res) {
  const { email, password, role } = req.body;
  const user = await User.findOne({ email: (email || "").trim().toLowerCase() });
  if (!user || !(await bcrypt.compare(password || "", user.password))) {
    return res.status(401).json({ message: "Invalid email or password" });
  }
  // The role selector is a login check only; it never grants a role to an account.
  if (role && user.role !== role) {
    return res.status(403).json({ message: `This account is registered as ${user.role.toLowerCase()}, not ${String(role).toLowerCase()}. Select the correct role and try again.` });
  }
  if (user.accountStatus === "SUSPENDED") {
    return res.status(403).json({ message: "This account is suspended. Contact LegalEase support." });
  }
  res.json({ token: tokenFor(user), user: publicUser(user) });
}

export async function me(req, res) {
  res.json({ user: publicUser(req.user) });
}

export async function updateProfile(req, res) {
  const allowed = ["name", "phone", "location", "avatar"];
  for (const key of allowed) {
    if (req.body[key] !== undefined) req.user[key] = typeof req.body[key] === "string" ? req.body[key].trim() : req.body[key];
  }
  if (!req.user.name) return res.status(400).json({ message: "Name is required" });
  await req.user.save();
  res.json({ user: publicUser(req.user) });
}


export async function deleteAccount(req, res) {
  if (req.user.role === "ADMIN") return res.status(403).json({ message: "Admin accounts must be managed through the secure server-side setup process" });
  const userId = req.user._id;

  const citizenCases = await Case.find({ citizenId: userId }).select("_id");
  const citizenCaseIds = citizenCases.map(c => c._id);

  const documentFilters = [{ ownerId: userId }];
  if (citizenCaseIds.length) documentFilters.push({ caseId: { $in: citizenCaseIds } });
  const documentsToDelete = await Document.find({ $or: documentFilters });
  for (const doc of documentsToDelete) {
    if (doc.cloudinaryPublicId) await deleteCloudinaryAsset(doc.cloudinaryPublicId);
  }

  // A citizen owns their cases; remove the complete demo/workflow data attached to them.
  if (citizenCaseIds.length) {
    await Hearing.deleteMany({ caseId: { $in: citizenCaseIds } });
    await CaseRequest.deleteMany({ caseId: { $in: citizenCaseIds } });
    await Notification.deleteMany({ relatedCaseId: { $in: citizenCaseIds } });
    await Document.deleteMany({ caseId: { $in: citizenCaseIds } });
    await Case.deleteMany({ _id: { $in: citizenCaseIds } });
  }

  // If a lawyer is assigned to other users' cases, unassign them rather than deleting those cases.
  await Case.updateMany(
    { lawyerId: userId },
    { $set: { lawyerId: null }, $pull: { statusHistory: { changedBy: userId } } }
  );

  await CaseRequest.deleteMany({
    $or: [{ citizenId: userId }, { lawyerId: userId }]
  });
  await Hearing.deleteMany({
    $or: [{ citizenId: userId }, { lawyerId: userId }]
  });
  await Document.deleteMany({ ownerId: userId });
  await Message.deleteMany({
    $or: [{ senderId: userId }, { receiverId: userId }]
  });
  await Notification.deleteMany({ userId: userId });
  await LawyerProfile.deleteMany({ userId: userId });
  await User.deleteOne({ _id: userId });

  res.json({ message: "Account and profile deleted successfully" });
}
