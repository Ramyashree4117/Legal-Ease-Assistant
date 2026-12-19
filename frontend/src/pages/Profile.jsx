import { useEffect, useState } from "react";
import { BadgeCheck, BriefcaseBusiness, Clock3, MapPin, Star, UserRound, Trash2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import api from "../services/api";
import PageHeader from "../components/common/PageHeader";

export default function Profile() {
  const { user, updateUser, deleteAccount } = useAuth();
  const { t } = useLanguage();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [account, setAccount] = useState({ name:"", phone:"", location:"" });
  const [form, setForm] = useState({ barId:"", specialization:"", experience:0, bio:"", location:"", availability:"" });

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!user) return;
      setAccount({ name:user.name || "", phone:user.phone || "", location:user.location || "" });
      try {
        setLoading(true); setError("");
        if (user.role === "LAWYER") {
          const { data } = await api.get("/lawyers/profile");
          if (cancelled) return;
          setProfile(data.profile || null);
          const p = data.profile || {};
          setForm({ barId:p.barId || "", specialization:Array.isArray(p.specialization) ? p.specialization.join(", ") : "", experience:p.experience || 0, bio:p.bio || "", location:p.location || user.location || "", availability:p.availability || "" });
        }
      } catch (e) { if (!cancelled) setError(e.response?.data?.message || "Unable to load profile."); }
      finally { if (!cancelled) setLoading(false); }
    }
    load();
    return () => { cancelled = true; };
  }, [user]);

  async function saveAccount(e) {
    e.preventDefault();
    try { setSaving(true); setError(""); setSuccess(""); const { data } = await api.put("/auth/profile", account); updateUser(data.user); setSuccess("Profile updated successfully."); }
    catch (e) { setError(e.response?.data?.message || "Unable to update profile."); }
    finally { setSaving(false); }
  }

  async function saveLawyer(e) {
    e.preventDefault();
    try {
      setSaving(true); setError(""); setSuccess("");
      const { data } = await api.put("/lawyers/profile", {
        ...form,
        specialization: form.specialization.split(",").map(x=>x.trim()).filter(Boolean),
        experience: Number(form.experience) || 0,
      });
      setProfile(data);
      setForm({
        barId:data.barId || "",
        specialization:Array.isArray(data.specialization) ? data.specialization.join(", ") : "",
        experience:data.experience || 0,
        bio:data.bio || "",
        location:data.location || user.location || "",
        availability:data.availability || "",
      });
      setSuccess("Professional profile updated successfully.");
    } catch (e) {
      setError(e.response?.data?.message || "Unable to update lawyer profile.");
    } finally { setSaving(false); }
  }

  async function removeAccount() {
    const confirmed = window.confirm("Delete your LegalEase account permanently? Your profile and account data will be removed. This action cannot be undone.");
    if (!confirmed) return;
    try {
      setSaving(true); setError(""); setSuccess("");
      await deleteAccount();
    } catch (e) {
      setError(e.response?.data?.message || "Unable to delete account.");
      setSaving(false);
    }
  }

  async function deleteLawyerProfile() {
    if (!window.confirm("Delete your professional lawyer profile? You can create it again later by saving this form.")) return;
    try {
      setSaving(true); setError(""); setSuccess("");
      await api.delete("/lawyers/profile");
      setProfile(null);
      setForm({ barId:"", specialization:"", experience:0, bio:"", location:user.location || "", availability:"" });
      setSuccess("Professional profile deleted successfully.");
    } catch (e) {
      setError(e.response?.data?.message || "Unable to delete lawyer profile.");
    } finally { setSaving(false); }
  }

  if (!user) return <div className="empty panel"><p>{t("common.loading")}</p></div>;
  const initial = user.name?.charAt(0)?.toUpperCase() || "U";
  return <>
    <PageHeader eyebrow={t("profile.eyebrow")} title={t("profile.title")} description={t("profile.description")}/>
    {error && <div className="empty panel"><p>{error}</p></div>}{success && <div className="success-note">{success}</div>}
    <div className="profile-page">
      <section className="panel profile-card"><div className="profile-avatar large">{initial}</div><div className="profile-main"><span className="eyebrow">{user.role === "LAWYER" ? t("requests.eyebrow") : "CITIZEN ACCOUNT"}</span><h2>{user.name}</h2><p>{user.email}</p><div className="profile-tags"><span className="badge">{user.role}</span>{user.location && <span className="profile-location"><MapPin size={15}/>{user.location}</span>}</div></div></section>
      <form className="panel profile-form" onSubmit={saveAccount}><div className="section-heading"><div><span className="eyebrow">{t("profile.eyebrow")}</span><h2>{t("profile.title")}</h2></div><UserRound size={23}/></div><div className="form-grid"><label>{t("profile.name")}<input required value={account.name} onChange={e=>setAccount({...account,name:e.target.value})}/></label><label>{t("profile.phone")}<input value={account.phone} onChange={e=>setAccount({...account,phone:e.target.value})}/></label><label>{t("profile.location")}<input value={account.location} onChange={e=>setAccount({...account,location:e.target.value})}/></label><label>{t("profile.email")}<input value={user.email} disabled/></label></div><div className="row"><button className="btn primary" disabled={saving}>{saving ? t("common.saving") : t("profile.save")}</button><button type="button" className="btn danger" onClick={removeAccount} disabled={saving}><Trash2 size={16}/>{t("common.delete")}</button></div></form>
      {user.role === "LAWYER" && <>
        {loading ? <div className="empty panel"><p>{t("common.loading")}</p></div> : <form className="panel profile-form" onSubmit={saveLawyer}><div className="section-heading"><div><span className="eyebrow">{t("requests.eyebrow")}</span><h2>{t("nav.profile")}</h2></div>{profile?.verificationStatus && <span className="badge"><BadgeCheck size={15}/>{profile.verificationStatus}</span>}</div><div className="form-grid"><label>Bar ID<input value={form.barId} onChange={e=>setForm({...form,barId:e.target.value})}/></label><label>{t("lawyers.experience")}<input type="number" min="0" value={form.experience} onChange={e=>setForm({...form,experience:e.target.value})}/></label><label>{t("lawyers.specialization")}<input value={form.specialization} onChange={e=>setForm({...form,specialization:e.target.value})}/><small>Separate with commas.</small></label><label>{t("profile.location")}<input value={form.location} onChange={e=>setForm({...form,location:e.target.value})}/></label><label>Availability<input value={form.availability} onChange={e=>setForm({...form,availability:e.target.value})}/></label></div><label>Biography<textarea rows="6" value={form.bio} onChange={e=>setForm({...form,bio:e.target.value})}/></label><div className="row">
  <button className="btn primary" disabled={saving}>{saving ? t("common.saving") : profile ? t("profile.save") : "Create professional profile"}</button>
  {profile && <button type="button" className="btn danger" onClick={deleteLawyerProfile} disabled={saving}><Trash2 size={16}/>{t("common.delete")}</button>}
</div></form>}
        {profile && <section className="profile-stats"><Stat icon={<BriefcaseBusiness size={20}/>} label={t("lawyers.experience")} value={`${profile.experience || 0} years`}/><Stat icon={<Star size={20}/>} label="Rating" value={profile.rating ?? "—"}/><Stat icon={<Clock3 size={20}/>} label="Availability" value={profile.availability || "—"}/></section>}
      </>}
    </div>
  </>;
}
function Stat({icon,label,value}) { return <div className="panel profile-stat">{icon}<div><small>{label}</small><strong>{value}</strong></div></div>; }
