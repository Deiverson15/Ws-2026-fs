import axios from "axios";
import { useEffect, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { getMenu } from "../services/menu.services";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";
import "./layout.css";

function isValidRoute(route) {
  return typeof route === "string" && route.startsWith("/") && !route.startsWith("//");
}

function isValidSubModule(item) {
  return Boolean(
    item &&
    typeof item === "object" &&
    typeof item.name === "string" &&
    isValidRoute(item.route)
  );
}

function isValidMenuItem(item) {
  return Boolean(
    item &&
    typeof item === "object" &&
    typeof item.name === "string" &&
    typeof item.icon === "string" &&
    isValidRoute(item.route) &&
    Number.isFinite(item.order) &&
    (item.subModules === null ||
      (Array.isArray(item.subModules) && item.subModules.every(isValidSubModule)))
  );
}

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [menu, setMenu] = useState([]);
  const [menuLoading, setMenuLoading] = useState(true);
  const [menuError, setMenuError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;

    async function loadMenu() {
      try {
        const menuData = await getMenu();
        if (!Array.isArray(menuData) || !menuData.every(isValidMenuItem)) {
          throw new Error("El menú del rol tiene un formato inválido.");
        }

        if (active) {
          setMenu([...menuData].sort((first, second) => first.order - second.order));
        }
      } catch (error) {
        const responseMessage = axios.isAxiosError(error)
          ? error.response?.data?.message
          : null;
        if (active) {
          setMenuError(
            typeof responseMessage === "string"
              ? responseMessage
              : error instanceof Error
                ? error.message
                : "No se pudo cargar el menú.",
          );
        }
      } finally {
        if (active) {
          setMenuLoading(false);
        }
      }
    }

    loadMenu();
    return () => {
      active = false;
    };
  }, []);

  function handleLogout() {
    localStorage.removeItem("token");
    navigate("/login", { replace: true });
  }

  function handleMenuToggle() {
    if (window.matchMedia("(max-width: 760px)").matches) {
      setSidebarOpen((open) => !open);
      return;
    }

    setSidebarCollapsed((collapsed) => !collapsed);
  }

  return (
    <div className={`app-shell${sidebarCollapsed ? " app-shell-collapsed" : ""}`}>
      <Sidebar
        isCollapsed={sidebarCollapsed}
        isOpen={sidebarOpen}
        menu={menu}
        menuError={menuError}
        menuLoading={menuLoading}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
      />
      {sidebarOpen && (
        <button
          aria-label="Cerrar menú de navegación"
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          type="button"
        />
      )}
      <div className="app-main">
        <TopBar
          onMenuClick={handleMenuToggle}
          title="Panel de control"
        />
        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}