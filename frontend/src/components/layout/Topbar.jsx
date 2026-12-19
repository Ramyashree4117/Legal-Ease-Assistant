import { Link } from "react-router-dom";
import { Bell, Languages } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import GlobalVoiceBar from "../voice/GlobalVoiceBar";

export default function Topbar() {
  const { user } = useAuth();
  const { language, setLanguage, supportedLanguages, t } = useLanguage();

  return (
    <header className="topbar">
      <div>
        <span className="mobile-brand">⚖ {t("brand.name")}</span>
      </div>

      <div className="top-actions">
        {/* Global Voice Bar: Read Page Aloud (TTS) & Global Voice Navigation/Assistant */}
        <GlobalVoiceBar />

        {/* Global Language Selector */}
        <div className="lang-switcher" title={t("topbar.selectLanguage")}>
          <Languages size={17} aria-hidden="true" />
          <select
            id="global-language-selector"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            aria-label={t("topbar.selectLanguage")}
          >
            {supportedLanguages.map((lang) => (
              <option key={lang.id} value={lang.id}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>

        <Link
          to="/app/notifications"
          className="icon-btn"
          title={t("topbar.notifications")}
          aria-label={t("topbar.notifications")}
        >
          <Bell size={19} />
        </Link>

        <div className="user-chip">
          <span className="avatar">{user?.name?.[0] || "U"}</span>
          <span>{user?.name}</span>
        </div>
      </div>
    </header>
  );
}
