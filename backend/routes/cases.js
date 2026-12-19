import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { classifyCasePreview, createCase, getCase, lawyerRecommendations, listCases, requests, respondRequest, sendRequest, updateCase } from "../controllers/cases.js";

const router = Router();
router.use(protect);

// Specific paths MUST come before /:id.
router.post("/classify", classifyCasePreview);
router.get("/requests", requests);
router.post("/requests", sendRequest);
router.put("/requests/:id", respondRequest);

router.get("/", listCases);
router.post("/", createCase);
router.get("/:id/recommendations", lawyerRecommendations);
router.get("/:id", getCase);
router.put("/:id", updateCase);

export default router;
