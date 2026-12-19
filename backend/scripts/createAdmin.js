import "dotenv/config";
import bcrypt from "bcryptjs";
import { connectDB } from "../config/db.js";
import User from "../models/User.js";

const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || "";
const name = process.env.ADMIN_NAME || "LegalEase Admin";
if (!email || password.length < 12) { console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 12 characters) in backend/.env first."); process.exit(1); }
await connectDB();
const existing = await User.findOne({ email });
if (existing && existing.role !== "ADMIN") { console.error("That email already belongs to a non-admin account. Use a separate admin email."); process.exit(1); }
const hash = await bcrypt.hash(password, 12);
if (existing) { existing.name = name; existing.password = hash; existing.accountStatus = "ACTIVE"; await existing.save(); console.log(`Admin password reset for ${email}`); }
else { await User.create({ name, email, password: hash, role: "ADMIN", accountStatus: "ACTIVE", location: "" }); console.log(`Admin created: ${email}`); }
process.exit(0);
