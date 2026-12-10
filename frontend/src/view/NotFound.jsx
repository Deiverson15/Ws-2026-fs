import { Link } from "react-router-dom";
import "./NotFound.css";

export default function NotFound() {
  const homePath = localStorage.getItem("token") ? "/dashboard" : "/login";

  return (
    <section aria-labelledby="not-found-title" className="not-found-page">
      <div className="not-found-card">
        <p className="not-found-code">404</p>
        <h1 id="not-found-title">No encontramos esta página</h1>
        <p className="not-found-description">
          La ruta que intentas visitar no existe o ya no está disponible.
        </p>
        <Link className="not-found-link" to={homePath}>
          Volver al inicio
        </Link>
      </div>
    </section>
  );
}
