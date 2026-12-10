import "./Dashboard.css";

const metrics = [
  { label: "Vehículos", description: "Flota registrada", marker: "V" },
  { label: "Viajes en curso", description: "Operaciones activas", marker: "T" },
  { label: "Conductores", description: "Equipo de trabajo", marker: "C" },
  { label: "Servicios pendientes", description: "Requieren atención", marker: "S" },
];

export default function Dashboard() {
  const today = new Intl.DateTimeFormat("es", {
    dateStyle: "full",
  }).format(new Date());

  return (
    <section aria-labelledby="dashboard-title" className="dashboard-view">
      <div className="dashboard-heading">
        <div>
          <p className="dashboard-eyebrow">RESUMEN GENERAL</p>
          <h2 id="dashboard-title">Tu operación de un vistazo</h2>
          <p className="dashboard-description">
            Administra la actividad de tu negocio desde un solo lugar.
          </p>
        </div>
        <time className="dashboard-date" dateTime={new Date().toISOString()}>
          {today}
        </time>
      </div>

      <div aria-label="Indicadores de operación" className="dashboard-metrics">
        {metrics.map((metric) => (
          <article className="metric-card" key={metric.label}>
            <div className="metric-card-heading">
              <span aria-hidden="true" className="metric-marker">
                {metric.marker}
              </span>
              <span className="metric-placeholder" aria-label="Sin datos disponibles">
                —
              </span>
            </div>
            <h3>{metric.label}</h3>
            <p>{metric.description}</p>
          </article>
        ))}
      </div>

      <section aria-labelledby="activity-title" className="dashboard-activity">
        <div className="activity-heading">
          <div>
            <h3 id="activity-title">Actividad reciente</h3>
            <p>Consulta aquí los últimos movimientos de tu operación.</p>
          </div>
          <span className="activity-status">ACTIVIDAD</span>
        </div>
        <div className="activity-empty">
          <span aria-hidden="true" className="activity-empty-icon">
            —
          </span>
          <h4>Aún no hay actividad</h4>
          <p>Cuando haya movimientos, aparecerán aquí.</p>
        </div>
      </section>
    </section>
  );
}