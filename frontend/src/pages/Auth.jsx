import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Languages } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import GlobalVoiceBar from "../components/voice/GlobalVoiceBar";

export default function Auth({ mode }) {
  const isLogin=mode==="login"; const {login,register}=useAuth(); const { t, language, setLanguage, supportedLanguages } = useLanguage(); const nav=useNavigate(); const loc=useLocation();
  const [show,setShow]=useState(false); const [show2,setShow2]=useState(false); const [error,setError]=useState(""); const [loading,setLoading]=useState(false);
  const [form,setForm]=useState({name:"",email:"",phone:"",password:"",confirmPassword:"",role:"CITIZEN",location:"Bengaluru, Karnataka",specialization:"",experience:"",barId:"",bio:""});
  function change(e){setForm({...form,[e.target.name]:e.target.value})}
  async function submit(e){e.preventDefault();setError("");if(!isLogin&&form.password!==form.confirmPassword)return setError("Passwords do not match.");setLoading(true);try{if(isLogin)await login({email:form.email,password:form.password,role:form.role});else await register({...form,specialization:form.specialization?form.specialization.split(",").map(x=>x.trim()):[]});nav("/app/dashboard");}catch(err){setError(err.response?.data?.message||"Something went wrong")}finally{setLoading(false)}}
  return <div className="auth-page">
    <div className="auth-brand" style={{ display: "flex", alignItems: "center", gap: "15px" }}>
      <Link to="/" className="brand">⚖ <span>{t("brand.name")}</span></Link>
      <GlobalVoiceBar />
      <div className="lang-switcher" style={{ background: "#fff" }} title={t("topbar.selectLanguage")}>
        <Languages size={15}/>
        <select value={language} onChange={e=>setLanguage(e.target.value)} aria-label={t("topbar.selectLanguage")}>
          {supportedLanguages.map(l=><option key={l.id} value={l.id}>{l.label}</option>)}
        </select>
      </div>
    </div>
    <div className="auth-card">
      <div className="auth-heading">
        <span className="eyebrow">{isLogin?t("auth.welcomeBack"):t("auth.getStarted")}</span>
        <h1>{isLogin?t("auth.signInTitle"):t("auth.createTitle")}</h1>
        <p>{isLogin?t("auth.signInSub"):t("auth.createSub")}</p>
      </div>
      {error&&<div className="error-box">{error}</div>}
      <form onSubmit={submit}>
        {isLogin&&<label>{t("auth.role")}<select name="role" value={form.role} onChange={change} required><option value="CITIZEN">Citizen</option><option value="LAWYER">Lawyer</option><option value="ADMIN">Admin</option></select></label>}
        {!isLogin&&<>
          <label>{t("auth.fullName")}<input name="name" value={form.name} onChange={change} required placeholder={t("auth.fullName")}/></label>
          <label>{t("auth.role")}<select name="role" value={form.role} onChange={change}><option value="CITIZEN">{t("auth.citizen")}</option><option value="LAWYER">{t("auth.lawyer")}</option></select></label>
          {form.role==="LAWYER"&&<>
            <label>{t("auth.specialization")}<input name="specialization" value={form.specialization} onChange={change} placeholder="Civil Law, Property Law"/></label>
            <label>{t("auth.experience")}<input name="experience" type="number" min="0" value={form.experience} onChange={change}/></label>
            <label>{t("auth.barId")}<input name="barId" value={form.barId} onChange={change}/></label>
          </>}
        </>}
        <label>{t("auth.email")}<input type="email" name="email" value={form.email} onChange={change} required placeholder="you@example.com"/></label>
        {!isLogin&&<label>{t("auth.phone")}<input name="phone" value={form.phone} onChange={change} placeholder="+91..."/></label>}
        <label>{t("auth.password")}<div className="password-wrap"><input type={show?"text":"password"} name="password" value={form.password} onChange={change} required minLength="8" placeholder="••••••••"/><button type="button" onClick={()=>setShow(!show)}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label>
        {!isLogin&&<label>{t("auth.confirmPassword")}<div className="password-wrap"><input type={show2?"text":"password"} name="confirmPassword" value={form.confirmPassword} onChange={change} required/><button type="button" onClick={()=>setShow2(!show2)}>{show2?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label>}
        <button className="btn primary full" disabled={loading}>{loading?t("auth.pleaseWait"):isLogin?t("auth.loginBtn"):t("auth.createBtn")}</button>
      </form>
      <p className="switch">{isLogin?t("auth.newToApp"):t("auth.alreadyHave")} <Link to={isLogin?"/register":"/login"}>{isLogin?t("auth.createBtn"):t("auth.loginBtn")}</Link></p>
      <Link className="back-home" to="/">{t("auth.backHome")}</Link>
    </div>
  </div>;
}
