import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Activity, Check, CheckCircle, Download, RefreshCw, Search, Shield, Users, Scale, FolderKanban } from "lucide-react";
import api from "../services/api";
import { useLanguage } from "../context/LanguageContext";

const sections = {
  admin: { titleKey: "nav.admin", endpoint: "/admin/overview" },
  users: { titleKey: "nav.adminUsers", endpoint: "/admin/users" },
  lawyers: { titleKey: "nav.adminLawyers", endpoint: "/admin/lawyers" },
  cases: { titleKey: "nav.adminCases", endpoint: "/admin/cases" },
  reports: { titleKey: "nav.adminReports", endpoint: "/admin/overview" },
  security: { titleKey: "nav.adminSecurity", endpoint: "/admin/audit-logs" },
};
const date = (v) => v ? new Date(v).toLocaleString() : "—";
const statusClass = (v) => `status ${String(v || "UNKNOWN").replaceAll(" ", "_")}`;

export default function AdminDashboard() {
  const { t } = useLanguage();
  const location = useLocation();
  const section = location.pathname.split("/")[3] || "admin";
  const active = sections[section] ? section : "admin";
  const [data, setData] = useState([]);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      if (active === "users") {
        const r = await api.get(sections.users.endpoint, { params: { q: search, role: roleFilter, status: statusFilter } }); setData(r.data);
      } else if (active === "admin" || active === "reports") {
        const [o, users, lawyers, cases] = await Promise.all([
          api.get("/admin/overview"), api.get("/admin/users"), api.get("/admin/lawyers"), api.get("/admin/cases")
        ]);
        setOverview(o.data); setData({ users: users.data, lawyers: lawyers.data, cases: cases.data });
      } else {
        const r = await api.get(sections[active].endpoint); setData(r.data);
      }
    } catch (e) { setError(e.response?.data?.message || t("admin.loadError")); }
    finally { setLoading(false); }
  }, [active, search, roleFilter, statusFilter]);
  useEffect(() => { load(); }, [load]);

  async function action(key, fn) {
    setBusy(key); setNotice(""); setError("");
    try { await fn(); setNotice(t("admin.saved")); await load(); }
    catch (e) { setError(e.response?.data?.message || t("admin.actionError")); }
    finally { setBusy(""); }
  }

  const visibleUsers = useMemo(() => Array.isArray(data) ? data : [], [data]);
  function exportCsv(rows, filename) {
    if (!rows?.length) return;
    const cols = Object.keys(rows[0]);
    const cell = (v) => `"${String(v == null ? "" : typeof v === "object" ? (v.name || v.email || v._id || JSON.stringify(v)) : v).replaceAll('"', '""')}"`;
    const csv = [cols.map(cell).join(","), ...rows.map(row => cols.map(c => cell(row[c])).join(","))].join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" })); const a = document.createElement("a"); a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url);
  }

  return <div className="admin-page">
    <div className="page-header"><div><span className="eyebrow">{t("admin.controlCenter")}</span><h1>{t(sections[active].titleKey)}</h1><p>{t("admin.description")}</p></div><button className="btn" onClick={load} disabled={loading}><RefreshCw size={16}/> {t("common.refresh")}</button></div>
    <div className="admin-tabs">{Object.entries(sections).map(([key, value]) => <Link key={key} className={active === key ? "admin-tab active" : "admin-tab"} to={key === "admin" ? "/app/admin" : `/app/admin/${key}`}>{t(value.titleKey)}</Link>)}</div>
    {error && <div className="error-box">{error}</div>}{notice && <div className="success-note">{notice}</div>}
    {loading ? <div className="panel">{t("admin.loading")}</div> : <>
      {(active === "admin" || active === "reports") && overview && <>
        <div className="admin-stat-grid">
          <Stat icon={<Users/>} label="Total users" value={overview.users}/><Stat icon={<Scale/>} label="Lawyers" value={overview.lawyers}/><Stat icon={<FolderKanban/>} label="Open cases" value={overview.openCases}/>
          <Stat icon={<CheckCircle/>} label="Resolved cases" value={overview.resolvedCases}/><Stat icon={<Shield/>} label="Pending lawyer checks" value={overview.pendingLawyers}/><Stat icon={<Activity/>} label="Total cases" value={overview.cases}/>
        </div>
        {active === "admin" ? <div className="admin-columns">
          <section className="panel"><div className="panel-title"><h2>{t("admin.priorityActions")}</h2></div><div className="admin-action-list"><Link to="/app/admin/lawyers"><Scale/>{t("admin.reviewLawyers")} <b>{overview.pendingLawyers}</b></Link><Link to="/app/admin/users"><Users/>{t("admin.reviewUsers")} <b>{overview.users}</b></Link><Link to="/app/admin/security"><Shield/>{t("admin.reviewSecurity")} <b>Open</b></Link></div></section>
          <section className="panel"><div className="panel-title"><h2>{t("admin.platformHealth")}</h2></div><div className="admin-metric-row"><span>{t("admin.citizens")}</span><b>{overview.citizens}</b></div><div className="admin-metric-row"><span>{t("admin.suspendedAccounts")}</span><b>{overview.suspendedUsers}</b></div><div className="admin-metric-row"><span>{t("admin.totalCases")}</span><b>{overview.cases}</b></div></section>
        </div> : <section className="panel"><h2>{t("admin.operationalSummary")}</h2><p>{t("admin.operationalDescription")}</p><div className="admin-metric-row"><span>{t("admin.activeCases")}</span><b>{overview.openCases}</b></div><div className="admin-metric-row"><span>{t("admin.resolvedCases")}</span><b>{overview.resolvedCases}</b></div><div className="admin-metric-row"><span>{t("admin.pendingVerification")}</span><b>{overview.pendingLawyers}</b></div><div className="admin-metric-row"><span>{t("admin.suspendedUserAccounts")}</span><b>{overview.suspendedUsers}</b></div></section>}
      </>}
      {active === "users" && <section className="panel"><div className="admin-toolbar"><label className="admin-search"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder={t("admin.searchUsers")}/></label><select value={roleFilter} onChange={e=>setRoleFilter(e.target.value)}><option value="ALL">{t("admin.allRoles")}</option><option value="CITIZEN">{t("admin.citizens")}</option><option value="LAWYER">{t("admin.lawyers")}</option></select><select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="ALL">{t("admin.allStatuses")}</option><option value="ACTIVE">{t("admin.active")}</option><option value="SUSPENDED">{t("admin.suspended")}</option></select><button className="btn" onClick={()=>exportCsv(visibleUsers,"legalease-users.csv")}><Download size={15}/> {t("admin.exportCsv")}</button></div><Table headers={["User","Role","Phone","Status","Joined","Action"]} empty="No users match your filters." rows={visibleUsers.map(u=><tr key={u._id}><td><b>{u.name}</b><small>{u.email}</small></td><td>{u.role}</td><td>{u.phone || "—"}</td><td><span className={statusClass(u.accountStatus)}>{u.accountStatus || "ACTIVE"}</span></td><td>{date(u.createdAt)}</td><td><button className="btn small-btn" disabled={busy===u._id} onClick={()=>action(u._id,()=>api.put(`/admin/users/${u._id}/status`,{status:u.accountStatus === "SUSPENDED" ? "ACTIVE" : "SUSPENDED"}))}>{u.accountStatus === "SUSPENDED" ? "Reactivate" : "Suspend"}</button></td></tr>)}/></section>}
      {active === "lawyers" && <section className="panel"><div className="admin-toolbar"><p className="muted">{t("admin.reviewProfessional")}</p><button className="btn" onClick={()=>exportCsv(data.map(p=>({name:p.userId?.name,email:p.userId?.email,barId:p.barId,verificationStatus:p.verificationStatus,experience:p.experience,location:p.location})),"legalease-lawyers.csv")}><Download size={15}/> {t("admin.exportCsv")}</button></div><Table headers={["Lawyer","Bar ID","Specialization","Experience","Verification","Action"]} empty="No lawyer profiles found." rows={visibleUsers.map(p=><tr key={p._id}><td><b>{p.userId?.name || "Unknown"}</b><small>{p.userId?.email}</small></td><td>{p.barId || "Not provided"}</td><td>{(p.specialization || []).join(", ") || "—"}</td><td>{p.experience || 0} years</td><td><span className={statusClass(p.verificationStatus)}>{p.verificationStatus}</span></td><td className="admin-button-group"><button className="btn small-btn" disabled={busy===p._id} onClick={()=>action(p._id,()=>api.put(`/admin/lawyers/${p.userId?._id}/verification`,{status:"VERIFIED"}))}><Check size={14}/> {t("admin.approve")}</button><button className="btn small-btn danger-btn" disabled={busy===p._id} onClick={()=>action(p._id,()=>api.put(`/admin/lawyers/${p.userId?._id}/verification`,{status:"REJECTED"}))}>{t("admin.reject")}</button></td></tr>)}/></section>}
      {active === "cases" && <section className="panel"><div className="admin-toolbar"><p className="muted">{t("admin.reviewCases")}</p><button className="btn" onClick={()=>exportCsv(data.map(c=>({title:c.title,status:c.status,citizen:c.citizenId?.name,lawyer:c.lawyerId?.name,updatedAt:c.updatedAt})),"legalease-cases.csv")}><Download size={15}/> {t("admin.exportCsv")}</button></div><Table headers={["Case","Citizen","Assigned lawyer","Status","Updated","Change status"]} empty="No cases found." rows={visibleUsers.map(c=><tr key={c._id}><td><b>{c.title}</b></td><td>{c.citizenId?.name || "—"}<small>{c.citizenId?.email}</small></td><td>{c.lawyerId?.name || "Unassigned"}</td><td><span className={statusClass(c.status)}>{c.status}</span></td><td>{date(c.updatedAt)}</td><td><select aria-label="Case status" value={c.status} onChange={e=>action(c._id,()=>api.put(`/admin/cases/${c._id}/status`,{status:e.target.value,note:"Updated by LegalEase admin"}))}>{["CREATED","LAWYER_REQUESTED","LAWYER_ASSIGNED","IN_PROGRESS","HEARING_SCHEDULED","RESOLVED","CLOSED"].map(s=><option key={s}>{s}</option>)}</select></td></tr>)}/></section>}

      {active === "security" && <section className="panel"><div className="admin-toolbar"><p className="muted">{t("admin.auditDescription")}</p><button className="btn" onClick={()=>exportCsv(data.map(l=>({admin:l.adminId?.email,action:l.action,targetType:l.targetType,details:l.details,createdAt:l.createdAt})),"legalease-audit-logs.csv")}><Download size={15}/> {t("admin.exportCsv")}</button></div><Table headers={["Time","Admin","Action","Target","Details"]} empty="No admin audit events recorded." rows={visibleUsers.map(l=><tr key={l._id}><td>{date(l.createdAt)}</td><td>{l.adminId?.name || "—"}<small>{l.adminId?.email}</small></td><td>{l.action}</td><td>{l.targetType}</td><td>{l.details || "—"}</td></tr>)}/></section>}
    </>}
  </div>;
}
function Stat({icon,label,value}) { return <div className="admin-stat"><div className="admin-stat-icon">{icon}</div><div><span>{label}</span><strong>{value ?? "—"}</strong></div></div>; }
function Table({headers,rows,empty}) { return <div className="admin-table-wrap"><table className="admin-table"><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.length ? rows : <tr><td colSpan={headers.length} className="admin-empty">{empty}</td></tr>}</tbody></table></div>; }
