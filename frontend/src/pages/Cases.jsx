import { useEffect, useMemo, useState } from "react";
import { Plus, X, Edit3, MessageSquare, CheckCircle2, Clock3 } from "lucide-react";
import api from "../services/api";
import PageHeader from "../components/common/PageHeader";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

const STATUS_ORDER = ["CREATED", "LAWYER_REQUESTED", "LAWYER_ASSIGNED", "IN_PROGRESS", "HEARING_SCHEDULED", "RESOLVED", "CLOSED"];
const nextStatuses = {
  CREATED: ["LAWYER_REQUESTED", "CLOSED"],
  LAWYER_REQUESTED: ["LAWYER_ASSIGNED", "CREATED", "CLOSED"],
  LAWYER_ASSIGNED: ["IN_PROGRESS", "CLOSED"],
  IN_PROGRESS: ["HEARING_SCHEDULED", "RESOLVED", "CLOSED"],
  HEARING_SCHEDULED: ["IN_PROGRESS", "RESOLVED", "CLOSED"],
  RESOLVED: ["CLOSED", "IN_PROGRESS"],
  CLOSED: []
};

const label = value => String(value || "").replaceAll("_", " ");

export default function Cases() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [cases, setCases] = useState([]);
  const [selected, setSelected] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ title: "", description: "", caseType: "Auto detect", location: user?.location || "", court: "" });
  const [note, setNote] = useState("");
  const [classification, setClassification] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [recommendationCase, setRecommendationCase] = useState(null);
  const [recommendationLoading, setRecommendationLoading] = useState(false);
  const [requestingLawyer, setRequestingLawyer] = useState("");

  async function loadCases() {
    try {
      setLoading(true); setError("");
      const { data } = await api.get("/cases");
      setCases(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e); setCases([]); setError(e.response?.data?.message || t("cases.errorLoad"));
    } finally { setLoading(false); }
  }
  useEffect(() => { loadCases(); }, []);

  async function openCase(item) {
    try {
      const { data } = await api.get(`/cases/${item._id}`);
      setSelected(data);
    } catch (e) { setError(e.response?.data?.message || t("cases.errorOpen")); }
  }

  async function detectType() {
    if (!form.description.trim()) return;
    try {
      const { data } = await api.post("/cases/classify", { title: form.title, description: form.description });
      setClassification(data);
    } catch (e) { setError(e.response?.data?.message || t("cases.errorDetect")); }
  }

  async function create(e) {
    e.preventDefault();
    try {
      setSelected(null);
      setRecommendationCase(null);
      const { data: created } = await api.post("/cases", form);
      setShowCreate(false);
      setForm({ title: "", description: "", caseType: "Auto detect", location: user?.location || "", court: "" });
      setClassification(null);
      await loadCases();
      await loadRecommendationsForCase(created);
    } catch (e) { setError(e.response?.data?.message || t("cases.errorCreate")); }
  }

  async function loadRecommendationsForCase(caseItem) {
    // Only one dialog may be mounted at a time. Close the case detail dialog
    // before opening the recommendation dialog to prevent stacked backdrops.
    setSelected(null);
    setEditing(false);
    setRecommendationCase(caseItem);
    setRecommendations([]);
    setRecommendationLoading(true);
    try {
      const { data } = await api.get(`/cases/${caseItem._id}/recommendations`);
      setRecommendations(data.recommendations || []);
    } catch (e) {
      setRecommendations([]);
      setError(e.response?.data?.message || t("cases.errorRecommendations"));
    } finally { setRecommendationLoading(false); }
  }

  async function requestRecommendedLawyer(lawyerId) {
    if (!recommendationCase?._id) return;
    try {
      setRequestingLawyer(lawyerId);
      await api.post("/cases/requests", { caseId: recommendationCase._id, lawyerId });
      setRecommendationCase(null);
      await loadCases();
    } catch (e) { setError(e.response?.data?.message || t("cases.errorRequest")); }
    finally { setRequestingLawyer(""); }
  }

  async function saveChanges(e) {
    e.preventDefault();
    try {
      const { data } = await api.put(`/cases/${selected._id}`, {
        title: form.title, description: form.description, caseType: form.caseType, location: form.location, court: form.court
      });
      setSelected(data); setEditing(false); await loadCases();
    } catch (e) { setError(e.response?.data?.message || t("cases.errorUpdate")); }
  }

  async function changeStatus(status) {
    const statusNote = window.prompt(`Optional note for ${label(status)}:`, "");
    if (statusNote === null) return;
    try {
      const { data } = await api.put(`/cases/${selected._id}`, { status, statusNote });
      setSelected(data); await loadCases();
    } catch (e) { setError(e.response?.data?.message || t("cases.errorStatus")); }
  }

  async function addNote(e) {
    e.preventDefault(); if (!note.trim()) return;
    try {
      const { data } = await api.put(`/cases/${selected._id}`, { note: note.trim() });
      setSelected(data); setNote(""); await loadCases();
    } catch (e) { setError(e.response?.data?.message || t("cases.errorNote")); }
  }

  const statusOptions = useMemo(() => nextStatuses[selected?.status] || [], [selected]);

  return <>
    <PageHeader
      eyebrow={user?.role === "LAWYER" ? t("requests.eyebrow") : t("cases.eyebrow")}
      title={t("cases.title")}
      description={t("cases.description")}
      action={user?.role === "CITIZEN" && (
        <button className="btn primary" onClick={() => setShowCreate(true)}>
          <Plus size={17}/> {t("cases.newCase")}
        </button>
      )}
    />
    {error && <div className="empty panel"><p>{error}</p></div>}
    {loading && <div className="empty panel"><p>{t("common.loading")}</p></div>}
    {!loading && <div className="case-grid">
      {cases.map(c => <div className="case-card" key={c._id}>
        <div className="case-top"><span className="case-type-label">{c.caseType}</span><span className={`status ${c.status}`}>{label(c.status)}</span></div>
        <h3>{c.title}</h3><p>{c.description}</p>
        <div className="case-meta"><span>{c.location || t("cases.locationUnset")}</span><span>{t("cases.opened")} {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : t("cases.recently")}</span></div>
        <div className="timeline-mini"><Clock3 size={14}/><span>{c.statusHistory?.length || 1} {t("cases.statusUpdates")}</span></div>
        <button className="btn ghost full" onClick={() => openCase(c)}>{t("cases.viewDetails")}</button>
      </div>)}
      {!cases.length && <div className="empty panel"><h3>{t("cases.empty")}</h3><p>{t("dashboard.noCases")}</p></div>}
    </div>}

    {showCreate && <Modal title={t("cases.newCase")} close={() => setShowCreate(false)}><form onSubmit={create}>
      <label>{t("generator.docTitle")}<input required value={form.title} onChange={e => setForm({...form, title:e.target.value})}/></label>
      <label>{t("cases.type")}<select value={form.caseType} onChange={e => {setForm({...form,caseType:e.target.value}); setClassification(null);}}><option value="Auto detect">{t("cases.autoDetect")}</option>{["Property / Rental","Family","Consumer","Employment","Cyber Crime","Criminal","Civil","Other"].map(x => <option key={x}>{x}</option>)}</select></label>
      <label>{t("generator.issue")}<textarea required rows="6" value={form.description} onChange={e => {setForm({...form,description:e.target.value}); setClassification(null);}} onBlur={detectType} placeholder={t("cases.descriptionPlaceholder")}/></label>
      <div className="case-detection-hint"><button type="button" className="btn ghost" onClick={detectType} disabled={!form.description.trim()}>{t("cases.detectType")}</button>{classification && <span><b>{classification.caseType}</b> {t("cases.detected")} · {Math.round(classification.confidence * 100)}% {t("cases.confidence")}</span>}<small>{t("cases.detectionHelp")}</small></div>
      <label>{t("profile.location")}<input value={form.location} onChange={e => setForm({...form, location:e.target.value})}/></label>
      <label>{t("cases.court")}<input value={form.court} onChange={e => setForm({...form, court:e.target.value})}/></label>
      <button className="btn primary full">{t("cases.newCase")}</button>
    </form></Modal>}

    {recommendationCase && <Modal title={t("cases.recommendedTitle")} close={() => setRecommendationCase(null)} wide>
      <p className="muted">{t("cases.caseTypeLabel")}: <b>{recommendationCase.caseType}</b> · {t("cases.recommendationExplanation")}</p>
      {recommendationLoading ? <div className="empty"><p>{t("cases.findingLawyers")}</p></div> : recommendations.length ? <div className="recommended-lawyer-list">{recommendations.map(item => <div className="recommended-lawyer" key={item.user._id}>
        <div><h3>{item.user.name}</h3><p>{item.profile.specialization?.join(" · ") || t("cases.generalPractice")}</p><small>{item.profile.location || item.user.location || t("cases.locationUnknown")} · {item.profile.experience || 0} {t("common.years")} · {t("cases.rating")} {Number(item.profile.rating || 0).toFixed(1)} ({item.profile.ratingCount || 0} {t("lawyers.reviews")})</small><div className="recommendation-reasons">{item.reasons.map(reason => <span key={reason}>{reason}</span>)}</div></div>
        <div className="recommendation-score"><b>{item.matchScore}%</b><small>{t("cases.match")}</small><button className="btn primary" disabled={!!requestingLawyer} onClick={() => requestRecommendedLawyer(item.user._id)}>{requestingLawyer === item.user._id ? t("cases.sending") : t("cases.requestLawyer")}</button></div>
      </div>)}</div> : <div className="empty"><p>{t("cases.noRecommendations")}</p></div>}
      <button className="btn ghost full" onClick={() => setRecommendationCase(null)}>{t("cases.continue")}</button>
    </Modal>}

    {selected && <Modal title={selected.title} close={() => {setSelected(null); setEditing(false);}} wide>
      <div className="case-detail-head"><div><p>{selected.description}</p></div><span className={`status ${selected.status}`}>{label(selected.status)}</span></div>
      <div className="detail-actions">
        {user?.role === "CITIZEN" && !selected.lawyerId && <><button className="btn ghost" onClick={() => {setForm({title:selected.title,description:selected.description,caseType:selected.caseType,location:selected.location || "",court:selected.court || ""}); setEditing(true);}}><Edit3 size={16}/> {t("common.edit")}</button><button className="btn primary" onClick={() => loadRecommendationsForCase(selected)}>{t("cases.findRecommended")}</button></>}
        {selected.lawyerId && <a className="btn ghost" href="/app/messages"><MessageSquare size={16}/> {t("nav.messages")}</a>}
        {user?.role === "LAWYER" && statusOptions.map(s => <button key={s} className="btn primary" onClick={() => changeStatus(s)}><CheckCircle2 size={16}/> {label(s)}</button>)}
      </div>

      {editing ? <form onSubmit={saveChanges} className="case-edit-form">
        <label>{t("generator.docTitle")}<input value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label>
        <label>{t("cases.type")}<input value={form.caseType} onChange={e=>setForm({...form,caseType:e.target.value})}/></label>
        <label>{t("generator.issue")}<textarea rows="5" value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label>
        <label>{t("profile.location")}<input value={form.location} onChange={e=>setForm({...form,location:e.target.value})}/></label>
        <label>{t("cases.court")}<input value={form.court} onChange={e=>setForm({...form,court:e.target.value})}/></label>
        <div className="row"><button type="submit" className="btn primary">{t("common.save")}</button><button type="button" className="btn ghost" onClick={()=>setEditing(false)}>{t("common.cancel")}</button></div>
      </form> : <>
        <div className="case-summary-grid"><div><small>{t("cases.type")}</small><b>{selected.caseType}</b>{selected.classification?.automatic && <small>{t("cases.automaticallyDetected")} · {Math.round((selected.classification.confidence || 0) * 100)}% {t("cases.confidence")}</small>}</div><div><small>{t("profile.location")}</small><b>{selected.location || "—"}</b></div><div><small>{t("cases.court")}</small><b>{selected.court || "—"}</b></div><div><small>{t("cases.lawyer")}</small><b>{selected.lawyerId?.name || t("common.none")}</b>{user?.role === "CITIZEN" && selected.lawyerId?.phone && <small className="lawyer-contact"><a href={`tel:${selected.lawyerId.phone}`}>{t("cases.lawyerPhone")}: {selected.lawyerId.phone}</a></small>}</div></div>
        <h3 className="subheading">{t("cases.timeline")}</h3>
        <div className="case-timeline">{(selected.statusHistory?.length ? selected.statusHistory : [{status:selected.status,createdAt:selected.createdAt,note:t("cases.currentStatus")}]).map((h,i)=><div className="timeline-item" key={h._id || `${h.status}-${i}`}><div className="timeline-marker">{i + 1}</div><div><div className="timeline-line"><b>{label(h.status)}</b><small>{h.createdAt ? new Date(h.createdAt).toLocaleString() : ""}</small></div><p>{h.note || t("cases.statusChanged", { status: label(h.status) })}</p>{h.changedBy?.name && <small>{t("cases.updatedBy")} {h.changedBy.name}</small>}</div></div>)}</div>
        <h3 className="subheading">{t("cases.notes")}</h3>
        <div className="case-notes">{selected.notes?.map((n,i)=><div key={n._id || i}><b>{n.authorId?.name || t("cases.participant")}</b><small>{n.createdAt ? new Date(n.createdAt).toLocaleString() : ""}</small><p>{n.text}</p></div>)}{!selected.notes?.length && <p className="muted">No notes yet.</p>}</div>
        <form className="note-form" onSubmit={addNote}><textarea rows="3" value={note} onChange={e=>setNote(e.target.value)} placeholder={t("cases.notePlaceholder")}/><button className="btn primary">{t("cases.addNote")}</button></form>
      </>}
    </Modal>}
  </>;
}

function Modal({title,close,children,wide=false}) { return <div className="modal-backdrop"><div className={`modal ${wide ? "modal-wide" : ""}`}><div className="modal-head"><h2>{title}</h2><button type="button" onClick={close}><X/></button></div>{children}</div></div>; }
