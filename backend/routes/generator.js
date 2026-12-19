import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { validateRentalDepositRequest } from "../middleware/generatorValidation.js";
import {
  getTemplates,
  generateDraft,
  exportDocx,
  saveGeneratedDocument
} from "../controllers/generator.js";

const router = Router();

router.use(protect);

router.get("/templates", getTemplates);
router.post("/draft", validateRentalDepositRequest, generateDraft);
router.post("/export-docx", exportDocx);
router.post("/save", saveGeneratedDocument);

export default router;
