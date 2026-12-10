import axios from "axios";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../config/axios.config";
import "./Login.css";

export default function Login() {
  const navigate = useNavigate();
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [notice, setNotice] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setNotice("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);

    try {
      const { data } = await api.post("/auth/login", {
        email: formData.get("email"),
        password: formData.get("password"),
      });

      if (typeof data.token !== "string" || data.token.length === 0) {
        throw new Error("La respuesta de autenticación no contiene un token válido.");
      }

      localStorage.setItem("token", data.token);
      navigate("/dashboard", { replace: true });
    } catch (error) {
      const responseMessage = axios.isAxiosError(error) ? error.response?.data?.message : null;
      setNotice(
        typeof responseMessage === "string"
          ? responseMessage
          : error instanceof Error
            ? error.message
            : "No se pudo iniciar sesión.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="login-page">
      <header className="login-header">
        <a className="wordcar-brand" href="/login" aria-label="Wordcar, inicio">
          <span className="wordcar-mark" aria-hidden="true">W</span>
          <span>WORDCAR</span>
        </a>
        <span className="header-caption">PLATAFORMA DE GESTIÓN</span>
      </header>

      <main className="login-layout">
        <section className="login-intro" aria-labelledby="intro-title">
          <p className="eyebrow">Todo en un solo lugar</p>
          <h1 id="intro-title">Tu negocio, siempre en movimiento.</h1>
          <p className="intro-copy">
            Accede a tus herramientas de gestión y mantén cada operación en marcha.
          </p>
          <div className="intro-decoration" aria-hidden="true">
            <span className="decoration-line" />
            <span className="decoration-dot" />
            <span className="decoration-line decoration-line-short" />
          </div>
          <p className="intro-caption">Una experiencia simple. Una gestión más clara.</p>
        </section>

        <section className="login-card" aria-labelledby="login-title">
          <div className="card-heading">
            <p className="eyebrow">Bienvenido de nuevo</p>
            <h2 id="login-title">Iniciar sesión</h2>
            <p>Ingresa tus credenciales para continuar.</p>
          </div>

          <form className="login-form" onSubmit={handleSubmit}>
            <div className="form-field">
              <label htmlFor="email">Correo electrónico</label>
              <input
                autoComplete="email"
                id="email"
                name="email"
                placeholder="nombre@ejemplo.com"
                required
                type="email"
              />
            </div>

            <div className="form-field">
              <div className="password-label-row">
                <label htmlFor="password">Contraseña</label>
                <button
                  aria-label={passwordVisible ? "Ocultar contraseña" : "Mostrar contraseña"}
                  className="password-toggle"
                  onClick={() => setPasswordVisible((visible) => !visible)}
                  type="button"
                >
                  {passwordVisible ? "Ocultar" : "Mostrar"}
                </button>
              </div>
              <input
                autoComplete="current-password"
                id="password"
                name="password"
                placeholder="Escribe tu contraseña"
                required
                type={passwordVisible ? "text" : "password"}
              />
            </div>

            <button className="login-submit" disabled={isSubmitting} type="submit">
              {isSubmitting ? "Iniciando sesión..." : "Iniciar sesión"}
              <span aria-hidden="true">→</span>
            </button>
            <p aria-live="polite" className="form-notice" role="status">
              {notice}
            </p>
          </form>

          <div className="card-footer">
            <span className="secure-indicator" aria-hidden="true" />
            <span>Acceso seguro a tu espacio de trabajo</span>
          </div>
        </section>
      </main>

      <footer className="login-footer">
        <span>© {new Date().getFullYear()} Wordcar</span>
        <span>Gestión hecha para avanzar.</span>
      </footer>
    </div>
  );
}
