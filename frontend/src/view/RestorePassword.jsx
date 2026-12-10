import axios from "axios";
import { useState } from "react";
import { restorePassword } from "../services/accounts.services";
import "./RestorePassword.css";

function getErrorMessage(error) {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string") {
      return message;
    }
  }

  return error instanceof Error
    ? error.message
    : "No se pudo enviar la nueva contraseña.";
}

export default function RestorePassword() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setIsSubmitting(true);

    try {
      const result = await restorePassword(email.trim());
      if (typeof result?.message !== "string") {
        throw new Error("La respuesta del servidor no tiene el formato esperado.");
      }
      setNotice(result.message);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section aria-labelledby="restore-password-title" className="restore-password-view">
      <header className="restore-password-heading">
        <div>
          <p className="restore-password-eyebrow">CONFIGURACIÓN / SEGURIDAD</p>
          <h2 id="restore-password-title">Restaurar contraseña</h2>
          <p>Envía una nueva contraseña a la dirección de correo de la cuenta.</p>
        </div>
        <span aria-hidden="true" className="restore-password-heading-icon">↻</span>
      </header>

      <div className="restore-password-card">
        <div aria-hidden="true" className="restore-password-icon-wrap">
          <span className="restore-password-icon">✉</span>
        </div>

        <div className="restore-password-card-heading">
          <p className="restore-password-card-eyebrow">RECUPERACIÓN DE ACCESO</p>
          <h3>¿A qué cuenta enviaremos la contraseña?</h3>
          <p>
            Escribe el correo registrado. Generaremos una contraseña temporal de 8
            dígitos y la enviaremos a esa dirección.
          </p>
        </div>

        <form className="restore-password-form" onSubmit={handleSubmit}>
          <label htmlFor="restore-password-email">Correo electrónico</label>
          <div className="restore-password-input-wrap">
            <span aria-hidden="true">@</span>
            <input
              autoComplete="email"
              id="restore-password-email"
              maxLength={120}
              name="email"
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nombre@ejemplo.com"
              required
              type="email"
              value={email}
            />
          </div>
          <p className="restore-password-hint">
            La contraseña se enviará únicamente al correo asociado a la cuenta.
          </p>

          {error && <p className="restore-password-feedback restore-password-error" role="alert">{error}</p>}
          {notice && <p className="restore-password-feedback restore-password-success" role="status">{notice}</p>}

          <button
            className="restore-password-submit"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? "Enviando contraseña..." : "Enviar nueva contraseña"}
            {!isSubmitting && <span aria-hidden="true">→</span>}
          </button>
        </form>

        <div className="restore-password-security-note">
          <span aria-hidden="true">i</span>
          <p>La contraseña actual se reemplazará por la nueva que se envíe.</p>
        </div>
      </div>
    </section>
  );
}
