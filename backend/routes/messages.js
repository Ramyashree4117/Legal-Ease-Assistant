import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { getMessages, sendMessage } from "../controllers/messages.js";
const router = Router(); router.use(protect);
router.get("/:userId", getMessages); router.post("/", sendMessage);
export default router;
