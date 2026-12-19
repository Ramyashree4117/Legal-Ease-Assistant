import mongoose from "mongoose";
import Message from "../models/Message.js";
import User from "../models/User.js";
import Case from "../models/Case.js";
import { createNotification } from "../services/notifications.js";

async function connected(req, otherId) {
  return Case.exists({
    $or: [
      { citizenId: req.user._id, lawyerId: otherId },
      { citizenId: otherId, lawyerId: req.user._id }
    ]
  });
}

export async function getMessages(req, res) {
  if (!mongoose.isValidObjectId(req.params.userId)) return res.status(400).json({ message: "Invalid user id" });
  const other = await User.findById(req.params.userId).select("name email role location");
  if (!other) return res.status(404).json({ message: "User not found" });
  if (!(await connected(req, other._id))) return res.status(403).json({ message: "Messaging is available only for users connected through a case." });
  const messages = await Message.find({
    $or: [
      { senderId: req.user._id, receiverId: other._id },
      { senderId: other._id, receiverId: req.user._id }
    ]
  }).sort("createdAt");
  res.json(messages);
}

export async function sendMessage(req, res) {
  const { receiverId } = req.body;
  const messageText = typeof req.body.message === "string" ? req.body.message.trim() : "";
  if (!mongoose.isValidObjectId(receiverId)) return res.status(400).json({ message: "Valid receiverId is required" });
  if (!messageText) return res.status(400).json({ message: "Message cannot be empty" });
  if (messageText.length > 5000) return res.status(400).json({ message: "Message is too long" });
  const receiver = await User.findById(receiverId).select("name email role");
  if (!receiver) return res.status(404).json({ message: "Recipient not found" });
  if (!(await connected(req, receiver._id))) return res.status(403).json({ message: "You can only message users connected through a case." });
  const message = await Message.create({ senderId: req.user._id, receiverId: receiver._id, message: messageText });
  req.io.to(`user:${receiver._id}`).emit("message:new", message);
  await createNotification({ io: req.io, userId: receiver._id, title: "New message", message: `${req.user.name} sent you a message.`, type: "MESSAGE" });
  res.status(201).json(message);
}
