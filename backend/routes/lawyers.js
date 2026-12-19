import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { deleteProfile, getLawyer, getLawyerReviews, getOwnProfile, searchLawyers, submitLawyerReview, updateProfile } from "../controllers/lawyers.js";

const router = Router();
router.use(protect);

router.get("/profile", getOwnProfile);
router.put("/profile", updateProfile);
router.delete("/profile", deleteProfile);
router.get("/", searchLawyers);
router.get("/:id/reviews", getLawyerReviews);
router.post("/:id/reviews", submitLawyerReview);
router.get("/:id", getLawyer);

export default router;
