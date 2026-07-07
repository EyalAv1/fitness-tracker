import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="app-frame">
      <aside className="sidebar">
        <div className="brand">Fitness Tracker</div>
        <nav>
          <Link to="/dashboard">Dashboard</Link>
          <Link to="/food">Food & Meals</Link>
          <Link to="/profile">Profile</Link>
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
    </div>
  );
}
