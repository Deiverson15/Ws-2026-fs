import { BrowserRouter, Navigate, Outlet, Route, Routes } from "react-router-dom";
import Layout from "../components/layout";
import Dashboard from "../view/Dashboard";
import AccountManager from "../view/AccountManager";
import Login from "../view/Login";
import NotFound from "../view/NotFound";
import RestorePassword from "../view/RestorePassword";
import CredentialSettings from "../view/CredentialSettings";

function RequireAuth() {
  return localStorage.getItem("token")
    ? <Outlet />
    : <Navigate to="/login" replace />;
}

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<RequireAuth />}>
          <Route element={<Layout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/config/user" element={<AccountManager />} />
            <Route path="/config/restart-pass" element={<RestorePassword />} />
            <Route
              path="/config/update-password"
              element={<CredentialSettings mode="password" />}
            />
            <Route
              path="/config/update-email"
              element={<CredentialSettings mode="email" />}
            />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
