import { Router } from "express";
import { deleteAccount, login, me, register, updateProfile } from "../controllers/auth.js";
import { protect } from "../middleware/auth.js";

const router = Router();
router.post("/register", register);
router.post("/login", login);
router.get("/me", protect, me);
router.put("/profile", protect, updateProfile);
router.delete("/profile", protect, deleteAccount);
export default router;
