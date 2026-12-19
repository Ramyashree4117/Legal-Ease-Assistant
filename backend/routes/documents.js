import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { upload } from "../middleware/upload.js";
import { deleteDocument, downloadDocument, listDocuments, summarize, uploadDocument } from "../controllers/documents.js";
const router = Router(); router.use(protect);
router.get("/", listDocuments); router.post("/upload", upload.single("file"), uploadDocument); router.get("/:id/download", downloadDocument); router.post("/:id/summarize", summarize); router.delete("/:id", deleteDocument);
export default router;
