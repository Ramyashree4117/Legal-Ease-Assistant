import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { chat, explain } from "../controllers/ai.js";
const router = Router(); router.use(protect);
router.post("/chat", chat); router.post("/explain", explain);
export default router;
