import Notification from "../models/Notification.js";

/**
 * GET /api/notifications
 * Get notifications for the logged-in user.
 */
export async function listNotifications(req, res) {
  try {
    const notifications = await Notification.find({
      userId: req.user._id,
    })
      .populate("relatedCaseId", "title status")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    res.json(notifications);
  } catch (error) {
    console.error("List notifications error:", error);

    res.status(500).json({
      message: "Failed to load notifications",
    });
  }
}

/**
 * GET /api/notifications/unread-count
 * Get unread notification count.
 */
export async function unreadNotificationCount(req, res) {
  try {
    const count = await Notification.countDocuments({
      userId: req.user._id,
      isRead: false,
    });

    res.json({
      count,
    });
  } catch (error) {
    console.error("Unread notification count error:", error);

    res.status(500).json({
      message: "Failed to load unread notification count",
    });
  }
}

/**
 * PUT /api/notifications/:id/read
 * Mark one notification as read.
 */
export async function readNotification(req, res) {
  try {
    const notification = await Notification.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user._id,
      },
      {
        $set: {
          isRead: true,
        },
      },
      {
        returnDocument: "after",
      }
    ).lean();

    if (!notification) {
      return res.status(404).json({
        message: "Notification not found",
      });
    }

    res.json(notification);
  } catch (error) {
    console.error("Read notification error:", error);

    res.status(500).json({
      message: "Failed to mark notification as read",
    });
  }
}

/**
 * PUT /api/notifications/read-all
 * Mark all notifications as read.
 */
export async function readAllNotifications(req, res) {
  try {
    const result = await Notification.updateMany(
      {
        userId: req.user._id,
        isRead: false,
      },
      {
        $set: {
          isRead: true,
        },
      }
    );

    res.json({
      message: "All notifications marked as read",
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    console.error("Read all notifications error:", error);

    res.status(500).json({
      message: "Failed to mark all notifications as read",
    });
  }
}