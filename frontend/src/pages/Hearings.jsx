import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  AlertCircle,
  RefreshCw,
  MapPin,
  Clock,
  FileText,
  CheckCircle2,
  XCircle,
  Plus,
} from "lucide-react";

import api from "../services/api";
import PageHeader from "../components/common/PageHeader";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

const EMPTY_FORM = {
  caseId: "",
  date: "",
  type: "Court Hearing",
  location: "",
  notes: "",
};

function formatDate(date) {
  if (!date) {
    return "Date not available";
  }

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "Invalid date";
  }

  return parsed.toLocaleDateString(
    "en-IN",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  );
}

function formatTime(date) {
  if (!date) {
    return "Time not available";
  }

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "Invalid time";
  }

  return parsed.toLocaleTimeString(
    "en-IN",
    {
      hour: "2-digit",
      minute: "2-digit",
    }
  );
}

function getDay(date) {
  if (!date) return "--";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "--";
  }

  return parsed.getDate();
}

function getMonth(date) {
  if (!date) return "---";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "---";
  }

  return parsed
    .toLocaleString("en-IN", {
      month: "short",
    })
    .toUpperCase();
}

function isUpcoming(date, status) {
  if (!date) return false;

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return false;
  }

  return (
    parsed >= new Date() &&
    status !== "CANCELLED" &&
    status !== "COMPLETED"
  );
}

export default function Hearings() {
  const { user } = useAuth();
  const { t } = useLanguage();

  const [items, setItems] = useState([]);
  const [cases, setCases] = useState([]);

  const [loading, setLoading] = useState(true);
  const [casesLoading, setCasesLoading] =
    useState(true);

  const [error, setError] = useState("");
  const [casesError, setCasesError] =
    useState("");

  const [form, setForm] =
    useState(EMPTY_FORM);

  const [creating, setCreating] =
    useState(false);

  const [showForm, setShowForm] =
    useState(false);

  /*
   * -----------------------------------------
   * LOAD HEARINGS
   * -----------------------------------------
   */
  async function loadHearings() {
    try {
      setLoading(true);
      setError("");

      const response =
        await api.get("/hearings");

      const data = Array.isArray(
        response.data
      )
        ? response.data
        : [];

      setItems(data);
    } catch (error) {
      console.error(
        "Hearings loading error:",
        error
      );

      setItems([]);

      setError(
        error.response?.data?.message ||
          "Unable to load hearings. Please make sure the backend is running."
      );
    } finally {
      setLoading(false);
    }
  }

  /*
   * -----------------------------------------
   * LOAD CASES
   * -----------------------------------------
   */
  async function loadCases() {
    try {
      setCasesLoading(true);
      setCasesError("");

      const response =
        await api.get("/cases");

      const data = Array.isArray(
        response.data
      )
        ? response.data
        : [];

      setCases(data);
    } catch (error) {
      console.error(
        "Hearing cases loading error:",
        error
      );

      setCases([]);

      setCasesError(
        error.response?.data?.message ||
          "Unable to load your cases."
      );
    } finally {
      setCasesLoading(false);
    }
  }

  /*
   * -----------------------------------------
   * INITIAL LOAD
   * -----------------------------------------
   */
  useEffect(() => {
    loadHearings();
    loadCases();
  }, []);

  /*
   * -----------------------------------------
   * UPCOMING HEARINGS
   * -----------------------------------------
   */
  const upcomingHearings = useMemo(() => {
    return items
      .filter((item) =>
        isUpcoming(
          item.date,
          item.status
        )
      )
      .sort(
        (a, b) =>
          new Date(a.date) -
          new Date(b.date)
      );
  }, [items]);

  /*
   * -----------------------------------------
   * OTHER HEARINGS
   * -----------------------------------------
   */
  const previousHearings = useMemo(() => {
    return items
      .filter(
        (item) =>
          !isUpcoming(
            item.date,
            item.status
          )
      )
      .sort(
        (a, b) =>
          new Date(b.date) -
          new Date(a.date)
      );
  }, [items]);

  /*
   * -----------------------------------------
   * ASSIGNED CASES FOR LAWYER
   * -----------------------------------------
   */
  const lawyerCases = useMemo(() => {
    if (user?.role !== "LAWYER") {
      return cases;
    }

    return cases.filter((item) => {
      const lawyerId =
        item.lawyerId?._id ||
        item.lawyerId;

      return (
        !lawyerId ||
        String(lawyerId) ===
          String(user.id || user._id)
      );
    });
  }, [cases, user]);

  /*
   * -----------------------------------------
   * FORM CHANGE
   * -----------------------------------------
   */
  function updateForm(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  /*
   * -----------------------------------------
   * CREATE HEARING
   * -----------------------------------------
   */
  async function create(event) {
    event.preventDefault();

    if (creating) return;

    setError("");

    if (!form.caseId) {
      setError(
        "Please select a case before scheduling the hearing."
      );
      return;
    }

    if (!form.date) {
      setError(
        "Please select a hearing date and time."
      );
      return;
    }

    const selectedDate =
      new Date(form.date);

    if (
      Number.isNaN(
        selectedDate.getTime()
      )
    ) {
      setError(
        "Please select a valid hearing date and time."
      );
      return;
    }

    if (
      selectedDate <= new Date()
    ) {
      setError(
        "Hearing date and time must be in the future."
      );
      return;
    }

    try {
      setCreating(true);

      await api.post(
        "/hearings",
        {
          caseId: form.caseId,
          date: selectedDate.toISOString(),
          type:
            form.type.trim() ||
            "Court Hearing",
          location:
            form.location.trim(),
          notes:
            form.notes.trim(),
        }
      );

      setForm(EMPTY_FORM);
      setShowForm(false);

      /*
       * Reload both lists so the newly-created
       * hearing immediately appears.
       */
      await Promise.all([
        loadHearings(),
        loadCases(),
      ]);
    } catch (error) {
      console.error(
        "Create hearing error:",
        error
      );

      setError(
        error.response?.data?.message ||
          error.response?.data?.detail ||
          "Unable to schedule the hearing."
      );
    } finally {
      setCreating(false);
    }
  }

  /*
   * -----------------------------------------
   * RENDER HEARING CARD
   * -----------------------------------------
   */
  function HearingCard({ hearing }) {
    const status =
      hearing.status || "SCHEDULED";

    const caseTitle =
      hearing.caseId?.title ||
      hearing.caseId?.title ||
      "Legal case";

    return (
      <div
        className={`hearing-row ${
          status === "CANCELLED"
            ? "hearing-cancelled"
            : ""
        }`}
        key={hearing._id}
      >
        <div className="date-box">
          <b>
            {getDay(hearing.date)}
          </b>

          <span>
            {getMonth(hearing.date)}
          </span>
        </div>

        <div className="hearing-main">
          <div className="hearing-title">
            <h3>{caseTitle}</h3>

            <span
              className={`badge hearing-status ${String(
                status
              ).toLowerCase()}`}
            >
              {status}
            </span>
          </div>

          

          <p className="hearing-date">
            <Clock size={14} />
            {formatDate(hearing.date)}
            {" · "}
            {formatTime(hearing.date)}
          </p>

          <p className="hearing-type">
            {hearing.type ||
              "Court Hearing"}
          </p>

          <p className="hearing-location">
            <MapPin size={14} />

            {hearing.location ||
              "Location not specified"}
          </p>

          {hearing.notes && (
            <div className="hearing-notes">
              {hearing.notes}
            </div>
          )}
        </div>

        <div className="hearing-status-icon">
          {status ===
            "COMPLETED" && (
            <CheckCircle2 size={20} />
          )}

          {status ===
            "CANCELLED" && (
            <XCircle size={20} />
          )}

          {status ===
            "SCHEDULED" && (
            <CalendarDays size={20} />
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow={t("hearings.eyebrow")}
        title={t("hearings.title")}
        description={t("hearings.description")}
        action={
          <div className="row">
            <button
              className="btn ghost"
              onClick={() => {
                loadHearings();
                loadCases();
              }}
              disabled={
                loading || casesLoading
              }
            >
              <RefreshCw
                size={16}
                className={
                  loading
                    ? "spin"
                    : ""
                }
              />
              {t("common.refresh")}
            </button>

            {user?.role ===
              "LAWYER" && (
              <button
                className="btn primary"
                onClick={() =>
                  setShowForm(
                    (previous) =>
                      !previous
                  )
                }
              >
                <Plus size={16} />
                {t("hearings.schedule")}
              </button>
            )}
          </div>
        }
      />

      {/* =========================================
          GLOBAL ERROR
          ========================================= */}
      {error && (
        <div className="error-box">
          <AlertCircle size={18} />

          <div>
            <b>Hearing error</b>

            <p>{error}</p>

            <button
              className="btn ghost"
              onClick={() => {
                setError("");
                loadHearings();
              }}
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {/* =========================================
          SCHEDULE FORM
          ========================================= */}
      {user?.role ===
        "LAWYER" &&
        showForm && (
          <form
            className="panel hearing-form"
            onSubmit={create}
          >
            <div className="panel-title">
              <div>
                <span className="eyebrow">
                  NEW HEARING
                </span>

                <h2>
                  Schedule a hearing
                </h2>
              </div>

              <CalendarDays size={21} />
            </div>

            <div className="form-grid">
              <label>
                Case

                <select
                  required
                  value={
                    form.caseId
                  }
                  onChange={(event) =>
                    updateForm(
                      "caseId",
                      event.target.value
                    )
                  }
                  disabled={
                    casesLoading
                  }
                >
                  <option value="">
                    {casesLoading
                      ? "Loading cases..."
                      : "Select assigned case"}
                  </option>

                  {lawyerCases.map(
                    (item) => (
                      <option
                        key={
                          item._id
                        }
                        value={
                          item._id
                        }
                      >
                        
                        {item.title ||
                          "Untitled case"}
                      </option>
                    )
                  )}
                </select>

                {casesError && (
                  <small className="field-error">
                    {casesError}
                  </small>
                )}
              </label>

              <label>
                Date & time

                <input
                  type="datetime-local"
                  required
                  value={
                    form.date
                  }
                  min={
                    new Date(
                      Date.now() +
                        60 *
                          1000
                    )
                      .toISOString()
                      .slice(
                        0,
                        16
                      )
                  }
                  onChange={(event) =>
                    updateForm(
                      "date",
                      event.target.value
                    )
                  }
                />
              </label>

              <label>
                Type

                <input
                  value={
                    form.type
                  }
                  onChange={(event) =>
                    updateForm(
                      "type",
                      event.target.value
                    )
                  }
                  placeholder="Court Hearing"
                />
              </label>

              <label>
                Location

                <input
                  value={
                    form.location
                  }
                  onChange={(event) =>
                    updateForm(
                      "location",
                      event.target.value
                    )
                  }
                  placeholder="Court / office / online"
                />
              </label>

              <label className="full">
                Notes

                <textarea
                  rows="4"
                  value={
                    form.notes
                  }
                  onChange={(event) =>
                    updateForm(
                      "notes",
                      event.target.value
                    )
                  }
                  placeholder="Add any important notes for the citizen..."
                />
              </label>
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="btn ghost"
                onClick={() => {
                  setForm(
                    EMPTY_FORM
                  );
                  setShowForm(
                    false
                  );
                }}
                disabled={
                  creating
                }
              >
                Cancel
              </button>

              <button
                type="submit"
                className="btn primary"
                disabled={
                  creating ||
                  casesLoading
                }
              >
                {creating ? (
                  <>
                    <RefreshCw
                      size={16}
                      className="spin"
                    />
                    Scheduling...
                  </>
                ) : (
                  <>
                    <CalendarDays
                      size={16}
                    />
                    Schedule & notify
                    citizen
                  </>
                )}
              </button>
            </div>
          </form>
        )}

      {/* =========================================
          UPCOMING HEARINGS
          ========================================= */}
      <section className="panel">
        <div className="panel-title">
          <div>
            <span className="eyebrow">
              UPCOMING
            </span>

            <h2>
              Upcoming hearings
            </h2>
          </div>

          <span className="badge">
            {upcomingHearings.length}
          </span>
        </div>

        {loading ? (
          <div className="empty">
            <RefreshCw
              size={26}
              className="spin"
            />

            <h3>
              Loading hearings...
            </h3>

            <p>
              Please wait while we
              retrieve your hearings.
            </p>
          </div>
        ) : upcomingHearings.length ===
          0 ? (
          <div className="empty">
            <CalendarDays size={32} />

            <h3>
              No upcoming hearings
            </h3>

            <p>
              Scheduled hearings will
              appear here.
            </p>

            {user?.role ===
              "LAWYER" && (
              <button
                className="btn primary"
                onClick={() =>
                  setShowForm(
                    true
                  )
                }
              >
                <Plus size={16} />
                Schedule first hearing
              </button>
            )}
          </div>
        ) : (
          <div className="hearing-list">
            {upcomingHearings.map(
              (hearing) => (
                <HearingCard
                  key={
                    hearing._id
                  }
                  hearing={
                    hearing
                  }
                />
              )
            )}
          </div>
        )}
      </section>

      {/* =========================================
          PREVIOUS HEARINGS
          ========================================= */}
      {!loading &&
        previousHearings.length >
          0 && (
          <section
            className="panel"
            style={{
              marginTop: 18,
            }}
          >
            <div className="panel-title">
              <div>
                <span className="eyebrow">
                  HISTORY
                </span>

                <h2>
                  Previous hearings
                </h2>
              </div>

              <span className="badge">
                {
                  previousHearings.length
                }
              </span>
            </div>

            <div className="hearing-list">
              {previousHearings.map(
                (hearing) => (
                  <HearingCard
                    key={
                      hearing._id
                    }
                    hearing={
                      hearing
                    }
                  />
                )
              )}
            </div>
          </section>
        )}
    </>
  );
}