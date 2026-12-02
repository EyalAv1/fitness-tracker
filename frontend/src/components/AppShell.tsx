import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import {
  BrandMark,
  IconBarcode,
  IconHome,
  IconLogout,
  IconPlus,
  IconUser,
} from "./Icons";

const navItems = [
  { to: "/dashboard", label: "Today", icon: IconHome },
  { to: "/food", label: "Log food", icon: IconPlus },
  { to: "/profile", label: "Profile", icon: IconUser },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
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
          Fitness Tracker
        </div>
        <nav aria-label="Main">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className="nav-link">
              <Icon />
              {label}
            </NavLink>
          ))}
          <button
            type="button"
            className="nav-link nav-link-button"
            onClick={() => navigate("/food?scan=1")}
          >
            <IconBarcode />
            Scan barcode
          </button>
        </nav>
        <div className="sidebar-footer">
          {user ? (
            <div className="sidebar-user">
              <div className="avatar">{initial}</div>
              <span>{displayName}</span>
            </div>
          ) : null}
          <button className="button button-ghost" onClick={handleLogout}>
            <IconLogout />
            Sign out
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="topbar">
        <div className="brand">
          <BrandMark className="brand-mark" />
          Fitness Tracker
        </div>
        <div className="topbar-actions">
          <button
            className="icon-button"
            onClick={() => navigate("/food?scan=1")}
            aria-label="Scan a barcode"
          >
            <IconBarcode />
          </button>
          <button
            className="icon-button"
            onClick={handleLogout}
            aria-label="Sign out"
          >
            <IconLogout />
          </button>
        </div>
      </header>

      <main className="main-content">{children}</main>

      {/* Mobile bottom tab bar */}
      <nav className="tabbar" aria-label="Main">
        {navItems.map(({ to, label, icon: Icon }) =>
          to === "/food" ? (
            <NavLink key={to} to={to} className="tab-link tab-link-primary">
              <span className="tab-fab">
                <Icon />
              </span>
              {label}
            </NavLink>
          ) : (
            <NavLink key={to} to={to} className="tab-link">
              <Icon />
              {label}
            </NavLink>
          ),
        )}
      </nav>
    </div>
  );
}
