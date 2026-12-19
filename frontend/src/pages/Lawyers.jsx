import { useEffect, useState } from "react";
import { MapPin, Star, BriefcaseBusiness, X, MessageSquare, Send } from "lucide-react";
import api from "../services/api";
import PageHeader from "../components/common/PageHeader";
import { useLanguage } from "../context/LanguageContext";

function Stars({ value = 0, size = 15 }) {
  const rounded = Math.round(Number(value) || 0);
  return <span className="rating-stars" aria-label={`${Number(value || 0).toFixed(1)} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map(n => <Star key={n} size={size} fill={n <= rounded ? "currentColor" : "none"} />)}
  </span>;
}

export default function Lawyers() {
  const { t } = useLanguage();
  const [data, setData] = useState([]);
  const [cases, setCases] = useState([]);
  const [q, setQ] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [location, setLocation] = useState("");
  const [selected, setSelected] = useState(null);
  const [caseId, setCaseId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [reviews, setReviews] = useState([]);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewCaseId, setReviewCaseId] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  async function search() {
    try {
      setLoading(true); setError("");
      const { data: result } = await api.get("/lawyers", { params: { q, specialization, location } });
      setData(Array.isArray(result) ? result : []);
    } catch (e) { setError(e.response?.data?.message || t("lawyers.errorSearch")); }
    finally { setLoading(false); }
  }

  async function loadCases() {
    try { const { data: result } = await api.get("/cases"); setCases(Array.isArray(result) ? result : []); }
    catch { setCases([]); }
  }

  useEffect(() => { search(); loadCases(); }, []);

  async function openRequest(lawyer) {
    setSelected(lawyer);
    setCaseId(cases.find(c => !c.lawyerId)?._id || "");
    setReviewCaseId(cases.find(c => String(c.lawyerId?._id || c.lawyerId) === String(lawyer.user._id) && ["RESOLVED", "CLOSED"].includes(c.status))?._id || "");
    setMessage(""); setComment(""); setRating(5); setReviews([]);
    setReviewLoading(true);
    try {
      const { data: result } = await api.get(`/lawyers/${lawyer.user._id}/reviews`);
      setReviews(result.reviews || []);
      setSelected(current => current ? { ...current, profile: { ...current.profile, rating: result.rating, ratingCount: result.ratingCount } } : current);
      setData(prev => prev.map(item => String(item.user._id) === String(lawyer.user._id) ? { ...item, profile: { ...item.profile, rating: result.rating, ratingCount: result.ratingCount } } : item));
    } catch { setReviews([]); }
    finally { setReviewLoading(false); }
  }

  async function request() {
    if (!caseId) { setMessage("Create an unassigned case first, then choose it here."); return; }
    try {
      await api.post("/cases/requests", { caseId, lawyerId: selected.user._id });
      setMessage(t("lawyers.requestSent"));
      setCases(prev => prev.map(c => c._id === caseId ? { ...c, status: "LAWYER_REQUESTED" } : c));
    } catch (e) { setMessage(e.response?.data?.message || t("lawyers.errorRequest")); }
  }

  async function submitReview(e) {
    e.preventDefault();
    if (!reviewCaseId) return;
    try {
      setSubmittingReview(true);
      const { data: result } = await api.post(`/lawyers/${selected.user._id}/reviews`, { caseId: reviewCaseId, rating, comment });
      setMessage(result.message || "Your review has been saved.");
      const { data: refreshed } = await api.get(`/lawyers/${selected.user._id}/reviews`);
      setReviews(refreshed.reviews || []);
      setSelected(current => current ? { ...current, profile: { ...current.profile, rating: refreshed.rating, ratingCount: refreshed.ratingCount } } : current);
      setData(prev => prev.map(item => String(item.user._id) === String(selected.user._id) ? { ...item, profile: { ...item.profile, rating: refreshed.rating, ratingCount: refreshed.ratingCount } } : item));
      setComment("");
    } catch (e) { setMessage(e.response?.data?.message || t("lawyers.errorReview")); }
    finally { setSubmittingReview(false); }
  }

  const completedCases = selected ? cases.filter(c => String(c.lawyerId?._id || c.lawyerId) === String(selected.user._id) && ["RESOLVED", "CLOSED"].includes(c.status)) : [];
  const unassignedCases = cases.filter(c => !c.lawyerId && !["CLOSED", "RESOLVED"].includes(c.status));

  return <>
    <PageHeader eyebrow={t("lawyers.eyebrow")} title={t("lawyers.title")} description={t("lawyers.description")} />
    <form className="searchbar" onSubmit={e => { e.preventDefault(); search(); }}>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder={t("lawyers.search")} aria-label={t("lawyers.search")} />
      <input value={specialization} onChange={e => setSpecialization(e.target.value)} placeholder={t("lawyers.specialization")} aria-label={t("lawyers.specialization")} />
      <input value={location} onChange={e => setLocation(e.target.value)} placeholder={t("profile.location")} aria-label={t("profile.location")} />
      <button className="btn primary" type="submit" disabled={loading}>{loading ? t("lawyers.searching") : t("common.search")}</button>
    </form>
    {error && <div className="empty panel"><p>{error}</p></div>}
    {loading ? <div className="empty panel"><p>{t("common.loading")}</p></div> : <div className="lawyer-grid">
      {data.map(x => <article className="lawyer-card" key={x.user._id}>
        <div className="lawyer-avatar">{x.user.name?.charAt(0)?.toUpperCase()}</div>
        <h3>{x.user.name}</h3>
        <p>{x.profile?.specialization?.join(" · ") || "Legal practitioner"}</p>
        <div className="lawyer-rating-line"><Stars value={x.profile?.rating} /><b>{Number(x.profile?.rating || 0).toFixed(1)}</b><span>({x.profile?.ratingCount || 0} reviews)</span></div>
        <div className="lawyer-meta">
          <span><BriefcaseBusiness size={13} /> {x.profile?.experience || 0} yrs</span>
          <span><MapPin size={13} /> {x.profile?.location || x.user.location || "—"}</span>
        </div>
        <p className="muted lawyer-bio">{x.profile?.bio || "Professional profile available for consultation."}</p>
        <button className="btn primary full" onClick={() => openRequest(x)}>{t("cases.viewDetails")}</button>
      </article>)}
      {!data.length && <div className="empty panel">{t("lawyers.empty")}</div>}
    </div>}

    {selected && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setSelected(null); }}>
      <section className="modal lawyer-modal" role="dialog" aria-modal="true" aria-labelledby="lawyer-dialog-title">
        <div className="modal-head"><h2 id="lawyer-dialog-title">{selected.user.name}</h2><button type="button" onClick={() => setSelected(null)} aria-label="Close lawyer details"><X /></button></div>
        <p>{selected.profile?.bio || t("lawyers.noBio")}</p>
        <div className="lawyer-detail-grid">
          <div><small>{t("lawyers.specializationLabel")}</small><b>{selected.profile?.specialization?.join(", ") || "—"}</b></div>
          <div><small>{t("lawyers.experienceLabel")}</small><b>{selected.profile?.experience || 0} {t("common.years")}</b></div>
          <div><small>{t("profile.location")}</small><b>{selected.profile?.location || selected.user.location || "—"}</b></div>
          <div><small>{t("lawyers.overallRating")}</small><b className="lawyer-rating-line"><Stars value={selected.profile?.rating} /> {Number(selected.profile?.rating || 0).toFixed(1)} ({selected.profile?.ratingCount || 0})</b></div>
        </div>

        <div className="request-box">
          <h3>{t("lawyers.requestThis")}</h3>
          <label>{t("lawyers.chooseUnassigned")}
            <select value={caseId} onChange={e => setCaseId(e.target.value)}>
              <option value="">{t("lawyers.selectCase")}</option>
              {unassignedCases.map(c => <option key={c._id} value={c._id}>{c.title} · {c.caseType}</option>)}
            </select>
          </label>
          <button className="btn primary full" onClick={request} disabled={!caseId}> <Send size={15}/> {t("lawyers.sendRequest")}</button>
        </div>

        <div className="request-box">
          <div className="section-heading"><h3>{t("lawyers.clientReviews")}</h3><span className="muted">{selected.profile?.ratingCount || 0} {t("lawyers.total")}</span></div>
          {reviewLoading ? <p className="muted">{t("lawyers.loadingReviews")}</p> : reviews.length ? <div className="lawyer-review-list">{reviews.map(review => <article className="lawyer-review" key={review._id}>
            <div className="row"><b>{review.citizenId?.name || t("lawyers.verifiedClient")}</b><Stars value={review.rating} size={13}/><small>{new Date(review.createdAt).toLocaleDateString()}</small></div>
            {review.comment && <p>{review.comment}</p>}
          </article>)}</div> : <p className="muted">{t("lawyers.noReviews")}</p>}
          {completedCases.length > 0 && <form className="lawyer-review-form" onSubmit={submitReview}>
            <h4>{t("lawyers.rateAfterCase")}</h4>
            <label>{t("lawyers.completedCase")}
              <select value={reviewCaseId} onChange={e => setReviewCaseId(e.target.value)} required>
                <option value="">{t("lawyers.chooseCompleted")}</option>
                {completedCases.map(c => <option key={c._id} value={c._id}>{c.title}</option>)}
              </select>
            </label>
            <div className="rating-picker" role="group" aria-label={t("lawyers.chooseRating")}>
              {[1,2,3,4,5].map(n => <button type="button" key={n} className={n <= rating ? "active" : ""} onClick={() => setRating(n)} aria-label={`${n} stars`}><Star size={25} fill={n <= rating ? "currentColor" : "none"}/></button>)}
              <b>{rating}/5</b>
            </div>
            <label>{t("lawyers.reviewOptional")}<textarea rows="3" maxLength={1200} value={comment} onChange={e => setComment(e.target.value)} placeholder={t("lawyers.reviewPlaceholder")} /></label>
            <button className="btn primary" disabled={!reviewCaseId || submittingReview}>{submittingReview ? t("common.saving") : t("lawyers.submitReview")}</button>
          </form>}
        </div>
        {message && <p className="notice">{message}</p>}
      </section>
    </div>}
  </>;
}
