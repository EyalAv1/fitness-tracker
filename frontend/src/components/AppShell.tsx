import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import {
  BrandMark,
  IconBarcode,
  IconChart,
  IconHome,
  IconLogout,
  IconPlus,
  IconUser,
} from "./Icons";
import { LanguageSwitch, TranslationKey, useI18n } from "../i18n";
import OfflineBanner from "./OfflineBanner";

const navItems: Array<{ to: string; label: TranslationKey; icon: typeof IconHome }> = [
  { to: "/dashboard", label: "nav.today", icon: IconHome },
  { to: "/food", label: "nav.log", icon: IconPlus },
  { to: "/progress", label: "nav.progress", icon: IconChart },
  { to: "/profile", label: "nav.profile", icon: IconUser },
];

// Phone tab bar: the log button sits in the middle.
const tabItems = [navItems[0], navItems[2], navItems[1], navItems[3]];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { t } = useI18n();
  const displayName = user?.name || user?.email || "";
  const initial = displayName.trim().charAt(0).toUpperCase() || "?";

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="app-frame">
      {/* Desktop side rail */}
      <aside className="sidebar">
        <div className="brand">
          <BrandMark className="brand-mark" />
          {t("app.name")}
        </div>
        <nav aria-label={t("nav.main")}>
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className="nav-link">
              <Icon />
              {t(label)}
            </NavLink>
          ))}
          <button
            type="button"
            className="nav-link nav-link-button"
            onClick={() => navigate("/food?scan=1")}
          >
            <IconBarcode />
            {t("nav.scan")}
          </button>
        </nav>
        <div className="sidebar-footer">
          <div style={{ paddingInline: 8 }}>
            <LanguageSwitch />
          </div>
          {user ? (
            <div className="sidebar-user">
              <div className="avatar">{initial}</div>
              <span>{displayName}</span>
            </div>
          ) : null}
          <button className="button button-ghost" onClick={handleLogout}>
            <IconLogout />
            {t("nav.signOut")}
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="topbar">
        <div className="brand">
          <BrandMark className="brand-mark" />
          {t("app.name")}
        </div>
        <div className="topbar-actions">
          <LanguageSwitch />
          <button
            className="icon-button"
            onClick={handleLogout}
            aria-label={t("nav.signOut")}
          >
            <IconLogout />
          </button>
        </div>
      </header>

      <main className="main-content">
        <OfflineBanner />
        {children}
      </main>

      {/* Mobile bottom tab bar */}
      <nav className="tabbar" aria-label={t("nav.main")}>
        {tabItems.slice(0, 2).map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className="tab-link">
            <Icon />
            {t(label)}
          </NavLink>
        ))}
        {tabItems.slice(2, 3).map(({ to, label, icon: Icon }) =>
          to === "/food" ? (
            <NavLink key={to} to={to} className="tab-link tab-link-primary">
              <span className="tab-fab">
                <Icon />
              </span>
              {t(label)}
            </NavLink>
          ) : (
            <NavLink key={to} to={to} className="tab-link">
              <Icon />
              {t(label)}
            </NavLink>
          ),
        )}
        <button
          type="button"
          className="tab-link tab-link-button"
          onClick={() => navigate("/food?scan=1")}
        >
          <IconBarcode />
          {t("nav.scanShort")}
        </button>
        {tabItems.slice(3).map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className="tab-link">
            <Icon />
            {t(label)}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
