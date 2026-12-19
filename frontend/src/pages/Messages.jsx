import { useEffect, useMemo, useState } from "react";
import { Send, MessageSquare, UserRound } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { useLanguage } from "../context/LanguageContext";
import api from "../services/api";
import PageHeader from "../components/common/PageHeader";

export default function Messages() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { lastMessage } = useSocket();
  const [cases,setCases] = useState([]), [selected,setSelected] = useState(null), [messages,setMessages] = useState([]), [text,setText] = useState("");
  const [loading,setLoading] = useState(false), [loadingMessages,setLoadingMessages] = useState(false), [sending,setSending] = useState(false), [error,setError] = useState("");

  useEffect(() => { let cancelled=false; async function load(){ try{setLoading(true);setError("");const {data}=await api.get("/cases");if(!cancelled)setCases(Array.isArray(data)?data:[]);}catch(e){if(!cancelled){setCases([]);setError(e.response?.data?.message||"Unable to load contacts.")}}finally{if(!cancelled)setLoading(false)}} load(); return()=>{cancelled=true}; },[]);
  const people = useMemo(() => { const map=new Map(); cases.forEach(c=>{const p=user?.role==="LAWYER"?c.citizenId:c.lawyerId;if(p?._id)map.set(String(p._id),p)});return [...map.values()]; },[cases,user]);
  useEffect(() => { let cancelled=false; async function load(){ if(!selected){setMessages([]);return} try{setLoadingMessages(true);setError("");const {data}=await api.get(`/messages/${selected._id}`);if(!cancelled)setMessages(Array.isArray(data)?data:[])}catch(e){if(!cancelled){setMessages([]);setError(e.response?.data?.message||"Unable to load conversation.")}}finally{if(!cancelled)setLoadingMessages(false)}} load(); return()=>{cancelled=true}; },[selected,lastMessage]);
  async function send(e){e.preventDefault();const value=text.trim();if(!value||!selected||sending)return;try{setSending(true);const {data}=await api.post("/messages",{receiverId:selected._id,message:value});setMessages(prev=>[...prev,data]);setText("")}catch(e){setError(e.response?.data?.message||"Unable to send message.")}finally{setSending(false)}}
  const uid=user?.id||user?._id;
  return <><PageHeader eyebrow={t("messages.eyebrow")} title={t("messages.title")} description={t("messages.description")}/>{error&&<div className="empty panel"><p>{error}</p></div>}<div className="message-layout panel"><aside className="people"><div className="people-title"><b>{t("clients.title")}</b><span>{people.length}</span></div>{loading&&<div className="people-loading">{t("common.loading")}</div>}{!loading&&people.map(p=><button type="button" className={selected?._id===p._id?"person active":"person"} key={p._id} onClick={()=>setSelected(p)}><span className="avatar">{p.name?.charAt(0)?.toUpperCase()||"U"}</span><span className="person-info"><b>{p.name}</b><small>{p.email}</small></span></button>)}{!loading&&!people.length&&<div className="empty"><UserRound size={28}/><p>{t("clients.empty")}</p><small>{user?.role==="LAWYER"?t("clients.emptySub"):t("dashboard.noMessages")}</small></div>}</aside><section className="conversation">{selected?<><div className="conversation-head"><b>{selected.name}</b><small>{selected.email}</small></div><div className="conversation-body">{loadingMessages&&<div className="empty"><p>{t("common.loading")}</p></div>}{!loadingMessages&&!messages.length&&<div className="empty"><MessageSquare size={32}/><p>{t("dashboard.noMessages")}</p></div>}{!loadingMessages&&messages.map(m=><div className={String(m.senderId)===String(uid)?"bubble mine":"bubble"} key={m._id}><span>{m.message}</span><small>{m.createdAt?new Date(m.createdAt).toLocaleString():""}</small></div>)}</div><form className="compose" onSubmit={send}><input value={text} onChange={e=>setText(e.target.value)} placeholder={t("messages.typePlaceholder")} maxLength={5000} disabled={sending}/><button className="btn primary" disabled={sending||!text.trim()}><Send size={17}/>{sending?t("common.saving"):t("messages.send")}</button></form></>:<div className="empty"><MessageSquare size={40}/><h3>{t("nav.messages")}</h3><p>{t("messages.description")}</p></div>}</section></div></>;
}
