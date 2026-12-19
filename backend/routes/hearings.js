import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { createHearing, listHearings, updateHearing } from "../controllers/hearings.js";
const router = Router(); router.use(protect);
router.get("/", listHearings); router.post("/", createHearing); router.put("/:id", updateHearing);
export default router;
