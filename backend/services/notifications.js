import Notification from "../models/Notification.js";

export async function createNotification({
  io,
  userId,
  title,
  message,
  type = "GENERAL",
  relatedCaseId = null,
}) {
  try {
    if (!userId) {
      throw new Error(
        "Notification userId is required."
      );
    }

    const notification = await Notification.create({
      userId,
      title,
      message,
      type,
      relatedCaseId,
      isRead: false,
    });
    if (io) {
      io.to(`user:${String(userId)}`).emit(
        "notification:new",
        notification.toObject()
      );
    }

    return notification;
  } catch (error) {
    console.error(
      "createNotification error:",
      error
    );
    throw error;
  }
}