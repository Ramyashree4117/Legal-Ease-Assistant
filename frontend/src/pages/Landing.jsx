import { Link } from "react-router-dom";
import { ArrowRight, Bot, FileText, Scale, ShieldCheck, FolderKanban, Bell, Languages } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import GlobalVoiceBar from "../components/voice/GlobalVoiceBar";

export default function Landing() {
  const { language, setLanguage, supportedLanguages, t } = useLanguage();

  return <div className="landing">
   <nav className="landing-nav">
     <div className="brand">⚖ <span>{t("brand.name")}</span></div>
     <div className="landing-links">
       <a href="#features">{t("landing.features")}</a>
       <a href="#how">{t("landing.how")}</a>
       <a href="#roles">{t("landing.forLawyers")}</a>
     </div>
     <div className="auth-links" style={{ display: "flex", alignItems: "center", gap: "10px" }}>
       <GlobalVoiceBar />
       <div className="lang-switcher" title={t("topbar.selectLanguage")}>
         <Languages size={16} />
         <select value={language} onChange={e => setLanguage(e.target.value)} aria-label={t("topbar.selectLanguage")}>
           {supportedLanguages.map(l => (
             <option key={l.id} value={l.id}>{l.label}</option>
           ))}
         </select>
       </div>
       <Link to="/login" className="btn ghost">{t("landing.login")}</Link>
       <Link to="/register" className="btn primary">{t("landing.getStarted")}</Link>
     </div>
   </nav>
   <section className="hero">
     <div className="hero-copy">
       <span className="eyebrow">{t("landing.heroEyebrow")}</span>
       <h1>{t("landing.heroTitle")}</h1>
       <p>{t("landing.heroSubtitle")}</p>
       <div className="hero-buttons">
         <Link to="/register" className="btn primary big">{t("landing.getStarted")} <ArrowRight size={18}/></Link>
         <Link to="/login" className="btn ghost big">{t("landing.exploreDemo")}</Link>
       </div>
       <div className="trust-row">
         <span>✓ {t("landing.trust1")}</span>
         <span>✓ {t("landing.trust2")}</span>
         <span>✓ {t("landing.trust3")}</span>
       </div>
     </div>
     <div className="hero-card">
       <div className="window-head"><span></span><span></span><span></span></div>
       <div className="ai-preview">
         <div className="mini-avatar">AI</div>
         <div><b>{t("brand.name")} {t("nav.aiAssistant")}</b><p>{t("ai.welcome")}</p></div>
       </div>
       <div className="suggestions">
         <span>{t("ai.prompt1")}</span>
         <span>{t("ai.prompt2")}</span>
         <span>{t("ai.prompt3")}</span>
       </div>
     </div>
   </section>
   <section id="features" className="section">
     <div className="section-head">
       <span className="eyebrow">{t("landing.featuresEyebrow")}</span>
       <h2>{t("landing.featuresTitle")}</h2>
     </div>
     <div className="feature-grid">
       {[[Bot, t("nav.aiAssistant"), t("ai.description")],
         [FileText, t("nav.documents"), t("docs.description")],
         [FolderKanban, t("nav.myCases"), t("cases.description")],
         [Scale, t("nav.findLawyer"), t("lawyers.description")],
         [Bell, t("nav.notifications"), t("notif.description")],
         [ShieldCheck, t("nav.profile"), t("profile.description")]].map(([I,tTitle,d])=>(
           <div className="feature-card" key={tTitle}>
             <div className="feature-icon"><I size={22}/></div>
             <h3>{tTitle}</h3>
             <p>{d}</p>
           </div>
         ))}
     </div>
   </section>
   <section id="how" className="section alt">
     <div className="section-head">
       <span className="eyebrow">{t("landing.howEyebrow")}</span>
       <h2>{t("landing.howTitle")}</h2>
     </div>
     <div className="steps">
       {["Ask","Understand","Upload","Connect","Track"].map((x,i)=>(
         <div className="step" key={x}>
           <span>0{i+1}</span>
           <h3>{x}</h3>
           <p>{["Describe your situation to the AI assistant.","Learn procedures in simple language.","Upload and summarize your legal documents.","Find and communicate with a lawyer.","Monitor cases and hearings."][i]}</p>
         </div>
       ))}
     </div>
   </section>
   <section id="roles" className="section split">
     <div>
       <span className="eyebrow">{t("landing.lawyersEyebrow")}</span>
       <h2>{t("landing.lawyersTitle")}</h2>
       <p>{t("landing.lawyersDesc")}</p>
       <Link to="/register" className="btn primary">{t("landing.joinLawyer")} <ArrowRight size={17}/></Link>
     </div>
     <div className="role-card">
       <UsersIcon/>
       <b>{t("requests.title")}</b>
       <b>{t("messages.title")}</b>
       <b>{t("hearings.schedule")}</b>
       <b>{t("docs.title")}</b>
     </div>
   </section>
   <footer>{t("landing.copyright")}</footer>
  </div>;
}
function UsersIcon(){return <div className="role-orb">⚖</div>}
