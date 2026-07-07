import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";

function DashboardIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M4 13h6a1 1 0 0 0 1-1V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1Zm0 8h6a1 1 0 0 0 1-1v-4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1Zm10 0h6a1 1 0 0 0 1-1V11a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1ZM14 3a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4a1 1 0 0 0-1-1h-6Z"
      />
    </svg>
  );
}

function FoodIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M7 2a1 1 0 0 1 1 1v7h1V3a1 1 0 1 1 2 0v7h1V3a1 1 0 1 1 2 0v7a4 4 0 0 1-3 3.87V21a1 1 0 1 1-2 0v-7.13A4 4 0 0 1 6 10V3a1 1 0 0 1 1-1Zm10 0a1 1 0 0 1 1 1v18a1 1 0 1 1-2 0v-7h-1a1 1 0 0 1-1-1V8a6 6 0 0 1 3-6Z"
      />
    </svg>
  );
}

function ScanIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M4 7.5A3.5 3.5 0 0 1 7.5 4H10a1 1 0 1 1 0 2H7.5A1.5 1.5 0 0 0 6 7.5V10a1 1 0 1 1-2 0V7.5Zm14.5-1.5A1.5 1.5 0 0 0 17 7.5V10a1 1 0 1 1-2 0V7.5A3.5 3.5 0 0 1 18.5 4H21a1 1 0 1 1 0 2h-2.5ZM4 14a1 1 0 0 1 1 1v1.5A1.5 1.5 0 0 0 6.5 18H10a1 1 0 1 1 0 2H6.5A3.5 3.5 0 0 1 3 16.5V15a1 1 0 0 1 1-1Zm16 0a1 1 0 0 1 1 1v1.5a3.5 3.5 0 0 1-3.5 3.5H14a1 1 0 1 1 0-2h3.5a1.5 1.5 0 0 0 1.5-1.5V15a1 1 0 0 1 1-1Z"
      />
    </svg>
  );
}

function MealsIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M5 3a1 1 0 0 1 1 1v8H4V4a1 1 0 0 1 1-1Zm4 0a1 1 0 0 1 1 1v8H8V4a1 1 0 0 1 1-1Zm2 0a1 1 0 0 1 1 1v8h-1V4a1 1 0 0 1 1-1Zm2 0a1 1 0 0 1 1 1v18a1 1 0 1 1-2 0v-6.5A5.5 5.5 0 0 1 8 10V4a1 1 0 0 1 1-1h4Zm6 0a1 1 0 0 1 1 1v18a1 1 0 1 1-2 0v-7h-1a1 1 0 0 1-1-1V8a5 5 0 0 1 3-5Z"
      />
    </svg>
  );
}

function ProfileIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 12.2a4.2 4.2 0 1 0-4.2-4.2A4.2 4.2 0 0 0 12 12.2Zm0 2c-4.4 0-8 2.8-8 6.3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1c0-3.5-3.6-6.3-8-6.3Z"
      />
    </svg>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isFoodPage = location.pathname.startsWith("/food");

  return (
    <div className="app-frame">
      <aside className="sidebar">
        <div className="brand">Fitness Tracker</div>
        <nav>
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              isActive ? "sidebar-link active" : "sidebar-link"
            }
          >
            <DashboardIcon />
            <span>Dashboard</span>
          </NavLink>
          <NavLink
            to="/food"
            className={({ isActive }) =>
              isActive ? "sidebar-link active" : "sidebar-link"
            }
          >
            <FoodIcon />
            <span>Food &amp; Meals</span>
          </NavLink>
          <button
            type="button"
            className={`sidebar-link sidebar-link--scan${isFoodPage ? " active" : ""}`}
            onClick={() => navigate("/food?scan=1")}
          >
            <ScanIcon />
            <span>Scan products</span>
          </button>
          <NavLink
            to="/profile"
            className={({ isActive }) =>
              isActive ? "sidebar-link active" : "sidebar-link"
            }
          >
            <ProfileIcon />
            <span>Profile</span>
          </NavLink>
        </nav>
        <div className="sidebar-footer">
          {user ? (
            <div className="sidebar-user">{user.name || user.email}</div>
          ) : null}
          <button
            className="button button-secondary"
            onClick={() => {
              logout();
              navigate("/login");
            }}
          >
            Sign out
          </button>
        </div>
      </aside>
      <main className="main-content">{children}</main>

      <nav className="mobile-nav" aria-label="Primary">
        <div className="mobile-nav__panel">
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              isActive ? "mobile-nav__item active" : "mobile-nav__item"
            }
          >
            <DashboardIcon />
            <span>Dashboard</span>
          </NavLink>
          <NavLink
            to="/food"
            className={({ isActive }) =>
              isActive ? "mobile-nav__item active" : "mobile-nav__item"
            }
          >
            <FoodIcon />
            <span>Food</span>
          </NavLink>
          <button
            type="button"
            className={`mobile-nav__scan${isFoodPage ? " active" : ""}`}
            onClick={() => navigate("/food?scan=1")}
            aria-label="Scan products"
          >
            <ScanIcon />
            <span>Scan</span>
          </button>
          <NavLink
            to="/meals"
            className={({ isActive }) =>
              isActive ? "mobile-nav__item active" : "mobile-nav__item"
            }
          >
            <MealsIcon />
            <span>Meals</span>
          </NavLink>
          <NavLink
            to="/profile"
            className={({ isActive }) =>
              isActive ? "mobile-nav__item active" : "mobile-nav__item"
            }
          >
            <ProfileIcon />
            <span>Profile</span>
          </NavLink>
        </div>
      </nav>
    </div>
  );
}
