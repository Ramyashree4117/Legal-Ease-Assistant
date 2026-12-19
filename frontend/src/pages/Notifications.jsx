import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Bell,
  Check,
  CheckCheck,
  RefreshCw,
} from "lucide-react";

import api from "../services/api";
import PageHeader from "../components/common/PageHeader";
import { useSocket } from "../context/SocketContext";
import { useLanguage } from "../context/LanguageContext";

export default function Notifications() {
  const { socket } = useSocket();
  const { t } = useLanguage();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/notifications");

      setItems(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error("Notifications loading error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load notifications. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    if (!socket) {
      return undefined;
    }

    const handleNewNotification = (notification) => {
      setItems((current) => {
        const exists = current.some(
          (item) => item._id === notification._id
        );

        if (exists) {
          return current;
        }

        return [notification, ...current];
      });
    };

    socket.on("notification:new", handleNewNotification);

    return () => {
      socket.off("notification:new", handleNewNotification);
    };
  }, [socket]);

  async function markAsRead(id) {
    try {
      await api.put(`/notifications/${id}/read`);

      setItems((current) =>
        current.map((item) =>
          item._id === id ? { ...item, isRead: true } : item
        )
      );
    } catch (err) {
      console.error("Mark notification read error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to mark notification as read."
      );
    }
  }

  async function markAllAsRead() {
    try {
      setMarkingAll(true);
      setError("");

      await api.put("/notifications/read-all");

      setItems((current) =>
        current.map((item) => ({
          ...item,
          isRead: true,
        }))
      );
    } catch (err) {
      console.error("Mark all notifications error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to mark all notifications as read."
      );
    } finally {
      setMarkingAll(false);
    }
  }

  const unreadCount = items.filter((item) => !item.isRead).length;

  return (
    <>
      <PageHeader
        eyebrow={t("notif.eyebrow")}
        title={t("notif.title")}
        description={t("notif.description")}
      />

      <div className="notification-toolbar">
        <div>
          <strong>{unreadCount}</strong>{" "}
          {t("dashboard.unreadNotifications")}
        </div>

        <div className="notification-actions">
          <button
            className="btn secondary"
            onClick={loadNotifications}
            disabled={loading}
          >
            <RefreshCw size={16} />
            {t("common.refresh")}
          </button>

          {unreadCount > 0 && (
            <button
              className="btn primary"
              onClick={markAllAsRead}
              disabled={markingAll}
            >
              <CheckCheck size={16} />
              {markingAll ? t("common.saving") : "Mark all read"}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="page-error">
          <AlertCircle size={18} />
          <span>{error}</span>

          <button
            className="btn secondary"
            onClick={loadNotifications}
          >
            {t("common.retry")}
          </button>
        </div>
      )}

      {loading ? (
        <div className="empty panel">
          <RefreshCw className="spin" size={22} />
          <p>{t("common.loading")}</p>
        </div>
      ) : items.length === 0 ? (
        <div className="empty panel">
          <Bell size={32} />
          <h3>{t("notif.empty")}</h3>
          <p>
            {t("notif.description")}
          </p>
        </div>
      ) : (
        <div className="notification-list">
          {items.map((notification) => (
            <div
              key={notification._id}
              className={`notification ${
                notification.isRead ? "read" : ""
              }`}
              onClick={() =>
                !notification.isRead &&
                markAsRead(notification._id)
              }
            >
              <div className="notification-dot">
                <Bell size={17} />
              </div>

              <div className="notification-content">
                <div className="notification-title-row">
                  <b>{notification.title}</b>

                  {!notification.isRead && (
                    <span className="unread">NEW</span>
                  )}
                </div>

                <p>{notification.message}</p>

                {notification.relatedCaseId && (
                  <small>
                    Case:{" "}
                    {notification.relatedCaseId.title ||
                      "Related case"}
                  </small>
                )}

                <small>
                  {notification.createdAt
                    ? new Date(
                        notification.createdAt
                      ).toLocaleString()
                    : ""}
                </small>
              </div>

              {!notification.isRead && (
                <button
                  className="notification-read-btn"
                  title="Mark as read"
                  onClick={(event) => {
                    event.stopPropagation();
                    markAsRead(notification._id);
                  }}
                >
                  <Check size={16} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}