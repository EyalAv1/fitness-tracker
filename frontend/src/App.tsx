import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./AuthContext";
import AppShell from "./components/AppShell";
import DashboardPage from "./pages/DashboardPage";
import FoodPage from "./pages/FoodPage";
import MealsPage from "./pages/MealsPage";
import ProfilePage from "./pages/ProfilePage";
import ProgressPage from "./pages/ProgressPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import { PageLoading } from "./components/ui";
import { useI18n } from "./i18n";

function RequireAuth({ children }: { children: JSX.Element }) {
  const { user, loading } = useAuth();
  const { t } = useI18n();

  if (loading) {
    return <PageLoading label={t("common.loading")} />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route
        path="/dashboard"
        element={
          <RequireAuth>
            <AppShell>
              <DashboardPage />
            </AppShell>
          </RequireAuth>
        }
      />
      <Route
        path="/food"
        element={
          <RequireAuth>
            <AppShell>
              <FoodPage />
            </AppShell>
          </RequireAuth>
        }
      />
      <Route
        path="/meals"
        element={
          <RequireAuth>
            <AppShell>
              <MealsPage />
            </AppShell>
          </RequireAuth>
        }
      />
      <Route
        path="/progress"
        element={
          <RequireAuth>
            <AppShell>
              <ProgressPage />
            </AppShell>
          </RequireAuth>
        }
      />
      <Route
        path="/profile"
        element={
          <RequireAuth>
            <AppShell>
              <ProfilePage />
            </AppShell>
          </RequireAuth>
        }
      />
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
