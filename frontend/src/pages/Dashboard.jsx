import { Link } from "react-router-dom";
import {
  Bot,
  FileText,
  FolderKanban,
  CalendarDays,
  ArrowRight,
  Bell,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { useEffect, useState } from "react";
import api from "../services/api";
import StatCard from "../components/common/StatCard";
import PageHeader from "../components/common/PageHeader";
import { useSocket } from "../context/SocketContext";

function formatDate(date) {
  if (!date) return "Date not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "Date not available";
  }

  return parsed.toLocaleString();
}

function statusLabel(status) {
  return String(status || "UNKNOWN").replaceAll("_", " ");
}

export default function Dashboard() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { lastNotification } = useSocket();

  const [cases, setCases] = useState([]);
  const [hearings, setHearings] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDashboard() {
    setLoading(true);
    setError("");

    const results = await Promise.allSettled([
      api.get("/cases"),
      api.get("/hearings"),
      api.get("/documents"),
      api.get("/notifications"),
    ]);

    const errors = [];

    const [casesResult, hearingsResult, documentsResult, notificationsResult] =
      results;

    if (casesResult.status === "fulfilled") {
      setCases(
        Array.isArray(casesResult.value.data)
          ? casesResult.value.data
          : []
      );
    } else {
      setCases([]);
      errors.push(
        casesResult.reason?.response?.data?.message ||
          "Unable to load cases."
      );
    }

    if (hearingsResult.status === "fulfilled") {
      setHearings(
        Array.isArray(hearingsResult.value.data)
          ? hearingsResult.value.data
          : []
      );
    } else {
      setHearings([]);
      errors.push(
        hearingsResult.reason?.response?.data?.message ||
          "Unable to load hearings."
      );
    }

    if (documentsResult.status === "fulfilled") {
      setDocuments(
        Array.isArray(documentsResult.value.data)
          ? documentsResult.value.data
          : []
      );
    } else {
      setDocuments([]);
      errors.push(
        documentsResult.reason?.response?.data?.message ||
          "Unable to load documents."
      );
    }

    if (notificationsResult.status === "fulfilled") {
      setNotifications(
        Array.isArray(notificationsResult.value.data)
          ? notificationsResult.value.data
          : []
      );
    } else {
      setNotifications([]);
      errors.push(
        notificationsResult.reason?.response?.data?.message ||
          "Unable to load notifications."
      );
    }

    if (errors.length) {
      setError(errors.join(" "));
    }

    setLoading(false);
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  /*
   * When a new notification arrives through Socket.IO,
   * immediately add it to the dashboard.
   */
  useEffect(() => {
    if (!lastNotification) return;

    setNotifications((previous) => {
      const exists = previous.some(
        (item) => item._id === lastNotification._id
      );

      if (exists) return previous;

      return [lastNotification, ...previous];
    });
  }, [lastNotification]);

  const unreadNotifications = notifications.filter(
    (notification) => !notification.isRead
  ).length;

  const activeCases = cases.filter(
    (item) => !["RESOLVED", "CLOSED"].includes(item.status)
  ).length;

  const upcomingHearings = hearings.filter(
    (item) =>
      item.status === "SCHEDULED" &&
      item.date &&
      new Date(item.date) >= new Date()
  );

  const firstName = user?.name?.split(" ")?.[0] || "User";

  return (
    <>
      <PageHeader
        eyebrow={
          user?.role === "LAWYER" ? t("requests.eyebrow") : t("dashboard.eyebrow")
        }
        title={`${t("dashboard.welcome")}, ${firstName}.`}
        description={t("dashboard.description")}
        action={
          <button
            className="btn ghost"
            onClick={loadDashboard}
            disabled={loading}
            title={t("common.refresh")}
          >
            <RefreshCw size={16} />
            {loading ? t("common.loading") : t("common.refresh")}
          </button>
        }
      />

      {error && (
        <div className="error-box dashboard-error">
          <AlertCircle size={17} />
          <div>
            <b>{t("common.retry")}</b>
            <p>{error}</p>
            <button className="btn ghost" onClick={loadDashboard}>
              {t("common.retry")}
            </button>
          </div>
        </div>
      )}

      <div className="stats">
        <StatCard
          icon={<FolderKanban size={21} />}
          label={t("dashboard.activeCases")}
          value={loading ? "..." : activeCases}
        />

        <StatCard
          icon={<FileText size={21} />}
          label={t("dashboard.stat.documents")}
          value={loading ? "..." : documents.length}
        />

        <StatCard
          icon={<CalendarDays size={21} />}
          label={t("dashboard.stat.hearings")}
          value={loading ? "..." : upcomingHearings.length}
        />

        <StatCard
          icon={<Bell size={21} />}
          label={t("dashboard.unreadNotifications")}
          value={loading ? "..." : unreadNotifications}
        />
      </div>

      <div className="dashboard-grid">
        <section className="panel highlight">
          <div className="panel-title">
            <div>
              <span className="eyebrow">{user?.role === "CITIZEN" ? t("nav.aiAssistant") : t("requests.eyebrow")}</span>
              <h2>{user?.role === "CITIZEN" ? t("dashboard.needHelp") : t("dashboard.keepCasework")}</h2>
            </div>
            <Bot size={25} />
          </div>

          <p>
            {user?.role === "CITIZEN"
              ? t("dashboard.needHelpDesc")
              : t("dashboard.keepCaseworkDesc")}
          </p>

          {user?.role === "CITIZEN" ? (
            <Link to="/app/ai" className="btn primary">
              {t("dashboard.openAI")}
              <ArrowRight size={17} />
            </Link>
          ) : (
            <Link to="/app/cases" className="btn primary">
              {t("dashboard.manageCases")}
              <ArrowRight size={17} />
            </Link>
          )}
        </section>

        <section className="panel">
          <div className="panel-title">
            <h2>{t("dashboard.upcomingHearings")}</h2>
            <CalendarDays size={20} />
          </div>

          {loading && (
            <div className="dashboard-loading">
              {t("common.loading")}
            </div>
          )}

          {!loading && upcomingHearings.slice(0, 3).map((hearing) => (
            <div className="list-row" key={hearing._id}>
              <div>
                <b>{hearing.caseId?.title || t("hearings.eyebrow")}</b>

                <small>
                  {formatDate(hearing.date)}
                </small>

                {hearing.location && (
                  <small>{hearing.location}</small>
                )}
              </div>

              <span className="badge">
                {hearing.status || "SCHEDULED"}
              </span>
            </div>
          ))}

          {!loading && upcomingHearings.length === 0 && (
            <div className="dashboard-empty">
              <CalendarDays size={22} />
              <p>{t("dashboard.noHearings")}</p>
              <Link to="/app/hearings" className="btn ghost">
                {t("dashboard.viewHearings")}
              </Link>
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-title">
            <h2>{t("dashboard.recentNotifications")}</h2>

            <Link to="/app/notifications">
              {t("common.viewAll")}
            </Link>
          </div>

          {loading && (
            <div className="dashboard-loading">
              {t("common.loading")}
            </div>
          )}

          {!loading &&
            notifications.slice(0, 4).map((notification) => (
              <div
                className={`list-row ${
                  !notification.isRead ? "notification-preview-unread" : ""
                }`}
                key={notification._id}
              >
                <div>
                  <b>{notification.title}</b>

                  <small>
                    {notification.message}
                  </small>

                  <small>
                    {formatDate(notification.createdAt)}
                  </small>
                </div>

                {!notification.isRead && (
                  <span className="unread">NEW</span>
                )}
              </div>
            ))}

          {!loading && notifications.length === 0 && (
            <div className="dashboard-empty">
              <Bell size={22} />
              <p>{t("notif.empty")}</p>
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-title">
            <h2>{t("dashboard.recentCases")}</h2>
            <Link to="/app/cases">{t("common.viewAll")}</Link>
          </div>

          {loading && (
            <div className="dashboard-loading">
              {t("common.loading")}
            </div>
          )}

          {!loading &&
            cases.slice(0, 5).map((item) => (
              <div className="list-row" key={item._id}>
                <div>
                  <b>{item.title}</b>

                  <small>
                    {item.title} · {item.caseType}
                  </small>
                </div>

                <span className={`status ${item.status}`}>
                  {statusLabel(item.status)}
                </span>
              </div>
            ))}

          {!loading && cases.length === 0 && (
            <div className="dashboard-empty">
              <FolderKanban size={22} />
              <p>{t("dashboard.noCases")}</p>

              {user?.role === "CITIZEN" && (
                <Link to="/app/cases" className="btn primary">
                  {t("cases.newCase")}
                </Link>
              )}
            </div>
          )}
        </section>

        <section className="panel wide">
          <div className="panel-title">
            <div>
              <span className="eyebrow">{t("docs.eyebrow")}</span>
              <h2>{t("docs.title")}</h2>
            </div>

            <FileText size={21} />
          </div>

          {loading && (
            <div className="dashboard-loading">
              {t("common.loading")}
            </div>
          )}

          {!loading &&
            documents.slice(0, 5).map((document) => (
              <div className="list-row" key={document._id}>
                <div>
                  <b>{document.name}</b>

                  <small>
                    {document.type || "UPLOAD"}
                    {document.mimeType
                      ? ` · ${document.mimeType}`
                      : ""}
                  </small>

                  <small>
                    {formatDate(document.createdAt)}
                  </small>
                </div>

                {document.summary && (
                  <span className="badge">
                    {t("docs.aiSummary")}
                  </span>
                )}
              </div>
            ))}

          {!loading && documents.length === 0 && (
            <div className="dashboard-empty">
              <FileText size={22} />
              <p>{t("docs.emptyTitle")}</p>

              <Link to="/app/documents" className="btn primary">
                {t("dashboard.viewDocuments")}
              </Link>
            </div>
          )}
        </section>
      </div>
    </>
  );
}