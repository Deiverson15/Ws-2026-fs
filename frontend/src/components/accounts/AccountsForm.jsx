export default function AccountsForm({
  account,
  isSaving,
  onCancel,
  onSubmit,
}) {
  const person = account?.person ?? {};

  async function handleSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const password = formData.get("password");

    await onSubmit({
      email: formData.get("email").trim(),
      username: formData.get("username").trim(),
      ...(password ? { password } : {}),
      person: {
        name: formData.get("name").trim(),
        surname: formData.get("surname").trim(),
      },
      roleId: Number(formData.get("roleId")),
    });
  }

  return (
    <form className="accounts-form" onSubmit={handleSubmit}>
      <div className="accounts-form-heading">
        <div>
          <p className="accounts-eyebrow">
            {account ? "ACTUALIZAR ACCESO" : "NUEVO ACCESO"}
          </p>
          <h3>{account ? "Editar cuenta" : "Registrar cuenta"}</h3>
        </div>
        {account && <span className="accounts-record-id">Cuenta #{account.id}</span>}
      </div>

      <div className="accounts-form-grid">
        <label>
          Nombre
          <input
            autoComplete="given-name"
            defaultValue={person.name ?? ""}
            maxLength={80}
            name="name"
            required
          />
        </label>
        <label>
          Apellido
          <input
            autoComplete="family-name"
            defaultValue={person.surname ?? ""}
            maxLength={80}
            name="surname"
            required
          />
        </label>
        <label>
          Usuario
          <input
            autoComplete="username"
            defaultValue={account?.username ?? ""}
            maxLength={15}
            name="username"
            required
          />
        </label>
        <label>
          Correo electrónico
          <input
            autoComplete="email"
            defaultValue={account?.email ?? ""}
            maxLength={120}
            name="email"
            required
            type="email"
          />
        </label>
        <label>
          {account ? "Nueva contraseña (opcional)" : "Contraseña"}
          <input
            autoComplete="new-password"
            maxLength={72}
            minLength={8}
            name="password"
            required={!account}
            type="password"
          />
        </label>
        <label>
          ID del rol
          <input
            defaultValue={account?.roleId ?? ""}
            min="1"
            name="roleId"
            required
            step="1"
            type="number"
          />
        </label>
      </div>

      <div className="accounts-form-actions">
        {account && (
          <button
            className="accounts-button accounts-button-secondary"
            disabled={isSaving}
            onClick={onCancel}
            type="button"
          >
            Cancelar
          </button>
        )}
        <button className="accounts-button accounts-button-primary" disabled={isSaving}>
          {isSaving ? "Guardando..." : account ? "Guardar cambios" : "Crear cuenta"}
        </button>
      </div>
    </form>
  );
}