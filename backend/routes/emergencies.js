import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { createEmergencyRequest, listMyEmergencies } from "../controllers/emergencies.js";
const router = Router(); router.use(protect); router.get("/", listMyEmergencies); router.post("/", createEmergencyRequest); export default router;
