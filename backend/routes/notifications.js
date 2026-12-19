import { Router } from "express";
import { protect } from "../middleware/auth.js";

import {
  listNotifications,
  unreadNotificationCount,
  readNotification,
  readAllNotifications,
} from "../controllers/notifications.js";

const router = Router();

router.use(protect);

router.get("/", listNotifications);

router.get("/unread-count", unreadNotificationCount);

router.put("/read-all", readAllNotifications);

router.put("/:id/read", readNotification);

export default router;