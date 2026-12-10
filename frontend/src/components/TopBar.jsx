export default function TopBar({ onMenuClick, title }) {
  return (
    <header className="topbar">
      <div className="topbar-heading">
        <button
          aria-controls="app-sidebar"
          aria-label="Contraer o expandir menú de navegación"
          className="topbar-menu-button"
          onClick={onMenuClick}
          type="button"
        >
          <span />
          <span />
          <span />
        </button>
        <div>
          <p className="topbar-eyebrow">WORDCAR / GESTIÓN</p>
          <h1>{title}</h1>
        </div>
      </div>

      <div className="topbar-account" aria-label="Sesión activa">
        <span className="topbar-avatar" aria-hidden="true">W</span>
        <span className="topbar-account-label">Sesión activa</span>
      </div>
    </header>
  );
}