import "dotenv/config";
import express from "express";
import cors from "cors";
import morgan from "morgan";
import http from "http";
import { Server } from "socket.io";
import { connectDB } from "./config/db.js";
import { configureCloudinary } from "./config/cloudinary.js";
import authRoutes from "./routes/auth.js";
import caseRoutes from "./routes/cases.js";
import lawyerRoutes from "./routes/lawyers.js";
import documentRoutes from "./routes/documents.js";
import aiRoutes from "./routes/ai.js";
import hearingRoutes from "./routes/hearings.js";
import messageRoutes from "./routes/messages.js";
import notificationRoutes from "./routes/notifications.js";
import generatorRoutes from "./routes/generator.js";
import adminRoutes from "./routes/admin.js";
import emergencyRoutes from "./routes/emergencies.js";

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET is required in backend/.env");
}
if (!process.env.MONGO_URI) {
  throw new Error("MONGO_URI is required in backend/.env");
}
if (!process.env.AI_SERVICE_URL) {
  throw new Error("AI_SERVICE_URL is required in backend/.env");
}
configureCloudinary();

await connectDB();

const app = express();
const server = http.createServer(app);
const clientOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
  .split(",")
  .map(origin => origin.trim())
  .filter(Boolean);

for (const origin of [...clientOrigins]) {
  const url = new URL(origin);
  if (url.hostname === "localhost" || url.hostname === "127.0.0.1") {
    url.hostname = url.hostname === "localhost" ? "127.0.0.1" : "localhost";
    if (!clientOrigins.includes(url.origin)) clientOrigins.push(url.origin);
  }
}

const corsOptions = { origin: clientOrigins, methods: ["GET","POST","PUT","DELETE"] };
const io = new Server(server, { cors: corsOptions });

app.use(cors(corsOptions));
app.use(express.json({ limit: "2mb" }));
app.use(morgan("dev"));
app.use((req, res, next) => { req.io = io; next(); });

app.get("/api/health", (_, res) => res.json({ status: "ok", service: "LegalEase API" }));
app.use("/api/auth", authRoutes);
app.use("/api/cases", caseRoutes);
app.use("/api/lawyers", lawyerRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/hearings", hearingRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/emergencies", emergencyRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/generator", generatorRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || "Internal server error" });
});

io.on("connection", socket => {
  socket.on("join:user", userId => { if (userId) socket.join(`user:${userId}`); });
});

const port = Number(process.env.PORT || 5000);
server.listen(port, () => console.log(`LegalEase backend running at http://localhost:${port}`));
