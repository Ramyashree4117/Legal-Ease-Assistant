import { useEffect, useState } from "react";
import api from "../services/api";
import PageHeader from "../components/common/PageHeader";
import { useLanguage } from "../context/LanguageContext";

export default function Requests(){
  const { t } = useLanguage();
  const [items,setItems]=useState([]),[loading,setLoading]=useState(false),[error,setError]=useState(""),[processing,setProcessing]=useState(null);
  async function load(){try{setLoading(true);setError("");const {data}=await api.get("/cases/requests");setItems(Array.isArray(data)?data:[])}catch(e){setError(e.response?.data?.message||"Unable to load case requests.");setItems([])}finally{setLoading(false)}}
  useEffect(()=>{load()},[]);
  async function respond(id,status){try{setProcessing(id);await api.put(`/cases/requests/${id}`,{status});await load()}catch(e){setError(e.response?.data?.message||"Unable to update request.")}finally{setProcessing(null)}}
  return <><PageHeader eyebrow={t("requests.eyebrow")} title={t("requests.title")} description={t("requests.description")}/>{error&&<div className="empty panel"><p>{error}</p></div>}{loading?<div className="empty panel"><p>{t("common.loading")}</p></div>:<div className="request-list">{items.map(r=><div className="panel request-card" key={r._id}><div><h3>{r.caseId?.title||"Untitled case"}</h3><p>{r.caseId?.description||"No description provided."}</p><small>{t("auth.citizen")}: {r.citizenId?.name||"Unknown"} · {r.citizenId?.location||"Location not set"}</small></div><div className="row">{r.status==="PENDING"?<><button className="btn ghost" disabled={processing===r._id} onClick={()=>respond(r._id,"REJECTED")}>{t("requests.decline")}</button><button className="btn primary" disabled={processing===r._id} onClick={()=>respond(r._id,"ACCEPTED")}>{processing===r._id?t("requests.updating"):t("requests.accept")}</button></>:<span className="badge">{r.status}</span>}</div></div>)}{!items.length&&<div className="empty panel"><h3>{t("requests.empty")}</h3><p>{t("requests.emptySub")}</p></div>}</div>}</>;
}
