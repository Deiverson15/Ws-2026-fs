import EmailOutlined from "@mui/icons-material/EmailOutlined";
import LockOutlined from "@mui/icons-material/LockOutlined";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import axios from "axios";
import { useState } from "react";
import { updateEmail, updatePassword } from "../services/auth.services";
import "./CredentialSettings.css";

function getErrorMessage(error) {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string") {
      return message;
    }
  }

  return error instanceof Error
    ? error.message
    : "No se pudo guardar el cambio de credenciales.";
}

function PasswordField({
  autoComplete,
  id,
  label,
  onChange,
  name,
  value,
  visible,
  onToggleVisibility,
}) {
  return (
    <div className="credential-field">
      <label htmlFor={id}>{label}</label>
      <div className="credential-password-input">
        <input
          autoComplete={autoComplete}
          id={id}
          name={name}
          onChange={onChange}
          required
          type={visible ? "text" : "password"}
          value={value}
        />
        <button
          aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
          className="credential-visibility-button"
          onClick={onToggleVisibility}
          type="button"
        >
          {visible
            ? <VisibilityOff aria-hidden="true" fontSize="small" />
            : <Visibility aria-hidden="true" fontSize="small" />}
        </button>
      </div>
    </div>
  );
}

export default function CredentialSettings({ mode }) {
  const isEmailMode = mode === "email";
  const [values, setValues] = useState({
    currentEmail: "",
    newEmail: "",
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setError("");
    setNotice("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (!isEmailMode && values.newPassword !== values.confirmPassword) {
      setError("La nueva contraseña y su confirmación no coinciden.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = isEmailMode
        ? await updateEmail({
          currentEmail: values.currentEmail.trim(),
          newEmail: values.newEmail.trim(),
          currentPassword: values.currentPassword,
        })
        : await updatePassword({
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
        });

      if (typeof result?.message !== "string") {
        throw new Error("La respuesta del servidor no tiene el formato esperado.");
      }

      setNotice(result.message);
      setValues((current) => ({
        ...current,
        currentEmail: "",
        newEmail: "",
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      }));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  }

  const PageIcon = isEmailMode ? EmailOutlined : LockOutlined;

  return (
    <section aria-labelledby="credential-title" className="credential-view">
      <header className="credential-page-heading">
        <div>
          <p className="credential-eyebrow">CONFIGURACIÓN / CREDENCIALES</p>
          <h2 id="credential-title">
            {isEmailMode ? "Actualizar email" : "Actualizar contraseña"}
          </h2>
          <p>
            {isEmailMode
              ? "Cambia el correo asociado a tu cuenta de forma segura."
              : "Mantén protegida tu cuenta con una contraseña actualizada."}
          </p>
        </div>
        <span aria-hidden="true" className="credential-heading-icon">
          <PageIcon />
        </span>
      </header>

      <div className="credential-card">
        <div className="credential-card-heading">
          <span aria-hidden="true" className="credential-card-icon">
            <PageIcon />
          </span>
          <div>
            <p className="credential-card-eyebrow">VERIFICACIÓN DE SEGURIDAD</p>
            <h3>
              {isEmailMode
                ? "Confirma tu identidad para cambiar el email"
                : "Confirma tu identidad para cambiar la contraseña"}
            </h3>
            <p>
              {isEmailMode
                ? "Necesitamos tu email actual y contraseña para verificar que eres el titular de la cuenta."
                : "Ingresa tu contraseña actual y elige una nueva para continuar."}
            </p>
          </div>
        </div>

        <form className="credential-form" onSubmit={handleSubmit}>
          <div className="credential-form-grid">
            {isEmailMode ? (
              <>
                <div className="credential-field">
                  <label htmlFor="currentEmail">Email actual</label>
                  <input
                    autoComplete="email"
                    id="currentEmail"
                    maxLength={120}
                    name="currentEmail"
                    onChange={handleChange}
                    placeholder="actual@ejemplo.com"
                    required
                    type="email"
                    value={values.currentEmail}
                  />
                </div>
                <div className="credential-field">
                  <label htmlFor="newEmail">Email nuevo</label>
                  <input
                    autoComplete="email"
                    id="newEmail"
                    maxLength={120}
                    name="newEmail"
                    onChange={handleChange}
                    placeholder="nuevo@ejemplo.com"
                    required
                    type="email"
                    value={values.newEmail}
                  />
                </div>
                <PasswordField
                  autoComplete="current-password"
                  id="emailCurrentPassword"
                  label="Contraseña actual"
                  name="currentPassword"
                  onChange={handleChange}
                  onToggleVisibility={() => setPasswordVisible((visible) => !visible)}
                  value={values.currentPassword}
                  visible={passwordVisible}
                />
              </>
            ) : (
              <>
                <PasswordField
                  autoComplete="current-password"
                  id="passwordCurrentPassword"
                  label="Contraseña actual"
                  name="currentPassword"
                  onChange={handleChange}
                  onToggleVisibility={() => setPasswordVisible((visible) => !visible)}
                  value={values.currentPassword}
                  visible={passwordVisible}
                />
                <PasswordField
                  autoComplete="new-password"
                  id="newPassword"
                  label="Contraseña nueva"
                  name="newPassword"
                  onChange={handleChange}
                  onToggleVisibility={() => setPasswordVisible((visible) => !visible)}
                  value={values.newPassword}
                  visible={passwordVisible}
                />
                <PasswordField
                  autoComplete="new-password"
                  id="confirmPassword"
                  label="Confirmar contraseña nueva"
                  name="confirmPassword"
                  onChange={handleChange}
                  onToggleVisibility={() => setPasswordVisible((visible) => !visible)}
                  value={values.confirmPassword}
                  visible={passwordVisible}
                />
              </>
            )}
          </div>

          {error && (
            <p className="credential-feedback credential-feedback-error" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="credential-feedback credential-feedback-success" role="status">
              {notice}
            </p>
          )}

          <div className="credential-form-actions">
            <p>
              {isEmailMode
                ? "Se enviará una notificación a tu email anterior y al nuevo."
                : "La nueva contraseña debe tener hasta 72 bytes."}
            </p>
            <button className="credential-submit" disabled={isSubmitting} type="submit">
              {isSubmitting
                ? "Guardando..."
                : isEmailMode
                  ? "Actualizar email"
                  : "Actualizar contraseña"}
              {!isSubmitting && <span aria-hidden="true">→</span>}
            </button>
          </div>
        </form>

        <div className="credential-security-note">
          <span aria-hidden="true">i</span>
          <p>Tu sesión se verifica de forma segura antes de guardar los cambios.</p>
        </div>
      </div>
    </section>
  );
}
