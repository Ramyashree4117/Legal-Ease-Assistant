import { useEffect, useMemo, useState } from "react";
import { Mail, MapPin, BriefcaseBusiness, MessageSquare, Phone } from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import PageHeader from "../components/common/PageHeader";
import { useLanguage } from "../context/LanguageContext";

export default function Clients(){
  const { t } = useLanguage();
  const navigate=useNavigate();const [cases,setCases]=useState([]),[loading,setLoading]=useState(false),[error,setError]=useState("");
  useEffect(()=>{let cancelled=false;async function load(){try{setLoading(true);const {data}=await api.get("/cases");if(!cancelled)setCases(Array.isArray(data)?data:[])}catch(e){if(!cancelled){setCases([]);setError(e.response?.data?.message||"Unable to load clients.")}}finally{if(!cancelled)setLoading(false)}}load();return()=>{cancelled=true}},[]);
  const clients=useMemo(()=>{const map=new Map();cases.forEach(c=>{const p=c.citizenId;if(p?._id){const key=String(p._id);const old=map.get(key);map.set(key,{...p,caseCount:(old?.caseCount||0)+1})}});return [...map.values()]},[cases]);
  return <><PageHeader eyebrow={t("clients.eyebrow")} title={t("clients.title")} description={t("clients.description")}/>{error&&<div className="empty panel"><p>{error}</p></div>}{loading?<div className="empty panel"><p>{t("common.loading")}</p></div>:<div className="client-grid">{clients.map(c=><div className="panel client-card" key={c._id}><div className="profile-avatar">{c.name?.charAt(0)?.toUpperCase()||"C"}</div><h3>{c.name}</h3><p><Mail size={14}/> {c.email||"No email"}</p><p>{c.phone ? <><Phone size={14}/> <a href={`tel:${c.phone}`}>{c.phone}</a></> : <><Phone size={14}/> No phone number</>}</p>{c.location&&<small><MapPin size={14}/> {c.location}</small>}<div className="client-case-count"><BriefcaseBusiness size={15}/> {c.caseCount} {c.caseCount===1?t("clients.activeConn"):t("clients.activeConns")}</div><button className="btn primary full" onClick={()=>navigate("/app/messages")}><MessageSquare size={16}/> {t("clients.message")}</button></div>)}{!clients.length&&<div className="empty panel"><h3>{t("clients.empty")}</h3><p>{t("clients.emptySub")}</p></div>}</div>}</>;
}
