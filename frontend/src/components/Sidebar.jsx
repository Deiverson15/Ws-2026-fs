import AttachMoneyIcon from "@mui/icons-material/AttachMoney";
import DashboardCustomizeIcon from "@mui/icons-material/DashboardCustomize";
import InventoryIcon from "@mui/icons-material/Inventory";
import SecurityIcon from "@mui/icons-material/Security";
import SettingsIcon from "@mui/icons-material/Settings";
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";

const menuIcons = {
  DashboardCustomize: DashboardCustomizeIcon,
  Settings: SettingsIcon,
  Security: SecurityIcon,
  Inventory: InventoryIcon,
  AttachMoney: AttachMoneyIcon,
};

export default function Sidebar({
  isCollapsed,
  isOpen,
  menu,
  menuError,
  menuLoading,
  onClose,
  onLogout,
}) {
  const [expandedGroups, setExpandedGroups] = useState({});
  const location = useLocation();

  useEffect(() => {
    const activeGroup = menu.find((item) =>
      item.subModules?.some((subModule) => subModule.route === location.pathname)
    );

    if (activeGroup) {
      setExpandedGroups((groups) => ({ ...groups, [activeGroup.route]: true }));
    }
  }, [location.pathname, menu]);

  function renderIcon(icon) {
    const Icon = typeof icon === "string" && Object.hasOwn(menuIcons, icon)
      ? menuIcons[icon]
      : null;
    return Icon
      ? <Icon fontSize="inherit" />
      : typeof icon === "string" && icon.length > 0
        ? icon.slice(0, 1)
        : "?";
  }

  return (
    <aside
      className={`app-sidebar${isOpen ? " app-sidebar-open" : ""}${isCollapsed ? " app-sidebar-collapsed" : ""}`}
      id="app-sidebar"
    >
      <Link
        aria-label="Wordcar, ir al dashboard"
        className="sidebar-brand"
        onClick={onClose}
        title={isCollapsed ? "Wordcar" : undefined}
        to="/dashboard"
      >
        <span className="sidebar-brand-mark" aria-hidden="true">W</span>
        <span>
          <strong>WORDCAR</strong>
          <small>GESTIÓN DE FLOTA</small>
        </span>
      </Link>

      <nav
        aria-label="Navegación principal"
        className="sidebar-navigation"
        id="primary-navigation"
      >
        <p className="sidebar-section-label">MENÚ PRINCIPAL</p>
        {menuError ? (
          <p className="sidebar-menu-message" role="alert">{menuError}</p>
        ) : menuLoading ? (
          <p className="sidebar-menu-message" role="status">Cargando menú...</p>
        ) : menu.length === 0 ? (
          <p className="sidebar-menu-message" role="status">
            No hay opciones configuradas para este rol.
          </p>
        ) : (
          menu.map((item, index) => {
            const hasSubModules = item.subModules?.length > 0;
            const isExpanded = Boolean(expandedGroups[item.route]);
            const isChildActive = item.subModules?.some(
              (subModule) => subModule.route === location.pathname,
            );
            const submenuId = `sidebar-submenu-${index}`;

            return hasSubModules ? (
              <div className="sidebar-menu-group" key={item.route}>
                <button
                  aria-controls={submenuId}
                  aria-expanded={isExpanded}
                  className={`sidebar-group-toggle${isChildActive ? " sidebar-link-active" : ""}`}
                  onClick={() =>
                    setExpandedGroups((groups) => ({
                      ...groups,
                      [item.route]: !groups[item.route],
                    }))
                  }
                  title={isCollapsed ? item.name : undefined}
                  type="button"
                >
                  <span aria-hidden="true" className="sidebar-link-icon">
                    {renderIcon(item.icon)}
                  </span>
                  <span className="sidebar-link-label">{item.name}</span>
                  <span aria-hidden="true" className="sidebar-group-chevron">
                    {isExpanded ? "−" : "+"}
                  </span>
                </button>
                {isExpanded && (
                  <div className="sidebar-submenu" id={submenuId}>
                    {item.subModules.map((subModule) => (
                      <NavLink
                        className={({ isActive }) =>
                          `sidebar-submenu-link${isActive ? " sidebar-submenu-link-active" : ""}`
                        }
                        key={subModule.route}
                        onClick={onClose}
                        to={subModule.route}
                      >
                        {subModule.name}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <NavLink
                className={({ isActive }) =>
                  `sidebar-link${isActive ? " sidebar-link-active" : ""}`
                }
                key={item.route}
                onClick={onClose}
                title={isCollapsed ? item.name : undefined}
                to={item.route}
              >
                <span aria-hidden="true" className="sidebar-link-icon">
                  {renderIcon(item.icon)}
                </span>
                <span className="sidebar-link-label">{item.name}</span>
              </NavLink>
            );
          })
        )}
      </nav>

      <div className="sidebar-footer">
        <p>Tu operación, en un solo lugar.</p>
        <button className="sidebar-logout" onClick={onLogout} type="button">
          <span aria-hidden="true" className="sidebar-logout-icon">↪</span>
          <span className="sidebar-logout-label">Cerrar sesión</span>
        </button>
      </div>
    </aside>
  );
}