import { useState } from "react";
import { useLanguage } from "../context/LanguageContext";
import {
  MapPin, Search, Navigation, Scale, Landmark, ShieldCheck,
  Building2, Phone, ExternalLink, Globe, BookOpen, Gavel
} from "lucide-react";
import PageHeader from "../components/common/PageHeader";

export default function NearbyLegalResources() {
  const { t } = useLanguage();
  const [location, setLocation] = useState("");
  const [gps, setGps] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const place = location.trim() || gps;

  function useLocation() {
    setError("");
    if (!navigator.geolocation) {
      setError(t("resources.locationUnsupported"));
      return;
    }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { setGps(`${coords.latitude},${coords.longitude}`); setLocation(""); setBusy(false); },
      (geoError) => {
        setError(geoError.code === 1 ? t("resources.locationDenied") : t("resources.locationFailed"));
        setBusy(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  }

  function mapsUrl(query) {
    const search = place ? `${query} near ${place}` : `${query} near me`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(search)}`;
  }

  const resourceTypes = [
    { id: "lawyers", title: t("resources.lawyersTitle"), description: t("resources.lawyersDesc"), query: "advocates and law firms", icon: Scale },
    { id: "courts", title: t("resources.courtsTitle"), description: t("resources.courtsDesc"), query: "courts and tribunals", icon: Landmark },
    { id: "police", title: t("resources.policeTitle"), description: t("resources.policeDesc"), query: "police stations", icon: ShieldCheck },
    { id: "legal-aid", title: t("resources.aidTitle"), description: t("resources.aidDesc"), query: "District Legal Services Authority legal aid office", icon: Building2 },
  ];
  const officialWebsites = [
    { title: "National Legal Services Authority (NALSA)", description: t("resources.nalsaDesc"), url: "https://nalsa.gov.in/", type: t("resources.legalAid"), icon: Scale },
    { title: "Karnataka State Legal Services Authority", description: t("resources.kslsaDesc"), url: "https://kslsa.kar.nic.in/", type: t("resources.karnataka"), icon: Building2 },
    { title: "eCourts Services", description: t("resources.ecourtsDesc"), url: "https://ecourts.gov.in/", type: t("resources.courtServices"), icon: Landmark },
    { title: "Supreme Court of India", description: t("resources.supremeDesc"), url: "https://www.sci.gov.in/", type: t("resources.judiciary"), icon: Gavel },
    { title: "Karnataka High Court", description: t("resources.highCourtDesc"), url: "https://karnatakajudiciary.kar.nic.in/", type: t("resources.karnataka"), icon: Landmark },
    { title: "Department of Justice", description: t("resources.justiceDesc"), url: "https://doj.gov.in/", type: t("resources.government"), icon: Globe },
    { title: "India Code", description: t("resources.indiaCodeDesc"), url: "https://www.indiacode.nic.in/", type: t("resources.lawDatabase"), icon: BookOpen },
    { title: "Legislative Department", description: t("resources.legislativeDesc"), url: "https://legislative.gov.in/", type: t("resources.government"), icon: BookOpen },
  ];

  return (
    <div className="nearby-resources-page">
      <PageHeader eyebrow={t("resources.eyebrow")} title={t("resources.title")} description={t("resources.description")} />
      <section className="panel resource-search-panel">
        <div className="resource-section-heading"><div><span className="eyebrow">{t("resources.discovery")}</span><h2>{t("resources.findSupport")}</h2><p className="muted">{t("resources.searchDescription")}</p></div><div className="resource-icon"><MapPin size={23} /></div></div>
        <div className="searchbar resource-searchbar">
          <input value={location} onChange={(event) => { setLocation(event.target.value); setGps(""); setError(""); }} onKeyDown={(event) => { if (event.key === "Enter") document.getElementById("nearby-resource-results")?.scrollIntoView({ behavior: "smooth" }); }} placeholder={t("resources.locationPlaceholder")} aria-label={t("resources.locationLabel")} />
          <button className="btn" type="button" onClick={useLocation} disabled={busy}><Navigation size={16} /> {busy ? t("resources.locating") : t("resources.useLocation")}</button>
        </div>
        {error && <p className="error-text" role="alert">{error}</p>}
        <p className="muted resource-location"><MapPin size={15} />{place ? <>{t("resources.searchArea")} <strong>{place}</strong></> : t("resources.noLocation")}</p>
      </section>
      <section id="nearby-resource-results" className="resource-section">
        <div className="resource-section-title"><div><span className="eyebrow">{t("resources.mapsSearch")}</span><h2>1. {t("resources.nearbyResources")}</h2><p className="muted">{t("resources.categoryDescription")}</p></div><span className="resource-count">{t("resources.categoryCount", { count: 4 })}</span></div>
        <div className="resource-grid">{resourceTypes.map(({ id, title, description, query, icon: Icon }) => <article className="panel resource-card" key={id}><div className="resource-icon"><Icon size={23} /></div><h3>{title}</h3><p className="muted">{description}</p><a className="btn primary resource-link" href={mapsUrl(query)} target="_blank" rel="noopener noreferrer"><Search size={16} /> {t("resources.findNearby")} <ExternalLink size={14} /></a></article>)}</div>
      </section>
      <section className="resource-section"><div className="resource-section-title"><div><span className="eyebrow">{t("resources.trustedInfo")}</span><h2>2. {t("resources.officialWebsites")}</h2><p className="muted">{t("resources.websitesDescription")}</p></div><span className="resource-count">{t("resources.websiteCount", { count: officialWebsites.length })}</span></div>
        <div className="official-resource-grid">{officialWebsites.map(({ title, description, url, type, icon: Icon }) => <a className="official-resource-card" href={url} key={title} target="_blank" rel="noopener noreferrer"><span className="official-resource-icon"><Icon size={20} /></span><span className="official-resource-copy"><span className="official-resource-type">{type}</span><strong>{title}</strong><small>{description}</small></span><ExternalLink className="official-resource-external" size={16} /></a>)}</div>
        <p className="resource-footnote">{t("resources.externalDisclaimer")}</p>
      </section>
      <section className="panel resource-notice"><h2><Phone size={18} /> {t("resources.immediateHelp")}</h2><p>{t("resources.emergencyText")} <strong>112</strong>. {t("resources.legalAidText")} <strong>15100</strong>. {t("resources.confirmDetails")}</p></section>
      <p className="muted resource-disclaimer">{t("resources.mapsDisclaimer")}</p>
    </div>
  );
}
