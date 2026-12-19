import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Bot,
  FolderKanban,
  FileText,
  Scale,
  MapPin,
  CalendarDays,
  Bell,
  MessageSquare,
  Users,
  UserRound,
  LogOut,
  Sparkles,
  ShieldCheck,
  ClipboardList,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";

const citizenItems = [
  ["/app/dashboard", "nav.dashboard", LayoutDashboard],
  ["/app/generator", "nav.docGenerator", Sparkles],
  ["/app/ai", "nav.aiAssistant", Bot],
  ["/app/cases", "nav.myCases", FolderKanban],
  ["/app/documents", "nav.documents", FileText],
  ["/app/lawyers", "nav.findLawyer", Scale],
  ["/app/resources", "nav.resources", MapPin],
  ["/app/hearings", "nav.hearings", CalendarDays],
  ["/app/notifications", "nav.notifications", Bell],
  ["/app/messages", "nav.messages", MessageSquare],
];

const lawyerItems = [
  ["/app/dashboard", "nav.dashboard", LayoutDashboard],
  ["/app/cases", "nav.myCases", FolderKanban],
  ["/app/requests", "nav.caseRequests", Users],
  ["/app/clients", "nav.clients", Users],
  ["/app/hearings", "nav.hearings", CalendarDays],
  ["/app/messages", "nav.messages", MessageSquare],
  ["/app/documents", "nav.documents", FileText],
  ["/app/notifications", "nav.notifications", Bell],
];

const adminItems = [
  ["/app/admin", "nav.admin", LayoutDashboard],
  ["/app/admin/users", "nav.adminUsers", Users],
  ["/app/admin/lawyers", "nav.adminLawyers", Scale],
  ["/app/admin/cases", "nav.adminCases", FolderKanban],
  ["/app/admin/reports", "nav.adminReports", ClipboardList],
  ["/app/admin/security", "nav.adminSecurity", ShieldCheck],
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const items = user?.role === "ADMIN" ? adminItems : user?.role === "LAWYER" ? lawyerItems : citizenItems;

  return (
    <aside className="sidebar">
      <div className="brand small">
        ⚖ <span>{t("brand.name")}</span>
      </div>
      <nav>
        {items.map(([to, key, Icon]) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => (isActive ? "nav active" : "nav")}
          >
            <Icon size={18} />
            {t(key)}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <NavLink to="/app/profile" className="nav">
          <UserRound size={18} /> {t("nav.profile")}
        </NavLink>
        <button className="nav logout" onClick={logout}>
          <LogOut size={18} /> {t("nav.logout")}
        </button>
      </div>
    </aside>
  );
}
