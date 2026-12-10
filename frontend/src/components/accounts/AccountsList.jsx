function getFullName(person) {
  if (!person || typeof person !== "object" || Array.isArray(person)) {
    return "—";
  }

  return [person.name, person.surname].filter(Boolean).join(" ") || "—";
}

export default function AccountsList({
  accounts,
  activatingId,
  deactivatingId,
  onActivate,
  onDeactivate,
  onEdit,
}) {
  if (accounts.length === 0) {
    return (
      <div className="accounts-empty">
        <span aria-hidden="true" className="accounts-empty-icon">U</span>
        <h3>Aún no hay cuentas</h3>
        <p>Registra una cuenta con el formulario para verla en esta lista.</p>
      </div>
    );
  }

  return (
    <div className="accounts-table-scroll">
      <table className="accounts-table">
        <thead>
          <tr>
            <th scope="col">Persona</th>
            <th scope="col">Usuario</th>
            <th scope="col">Correo</th>
            <th scope="col">Rol</th>
            <th scope="col">Estado</th>
            <th scope="col"><span className="visually-hidden">Acciones</span></th>
          </tr>
        </thead>
        <tbody>
          {accounts.map((account) => (
            <tr key={account.id}>
              <td data-label="Persona">{getFullName(account.person)}</td>
              <td data-label="Usuario">{account.username}</td>
              <td data-label="Correo">{account.email}</td>
              <td data-label="Rol">{account.roleId}</td>
              <td data-label="Estado">
                <span
                  className={`accounts-status${account.isActive ? " accounts-status-active" : " accounts-status-pending"}`}
                >
                  {account.isActive ? "Activa" : "Inactiva"}
                </span>
              </td>
              <td className="accounts-row-actions" data-label="Acciones">
                <button
                  className="accounts-text-button"
                  onClick={() => onEdit(account)}
                  type="button"
                >
                  Editar
                </button>
                {!account.isActive && (
                  <button
                    className="accounts-text-button accounts-activate-button"
                    disabled={activatingId === account.id}
                    onClick={() => onActivate(account)}
                    type="button"
                  >
                    {activatingId === account.id ? "Activando..." : "Activar"}
                  </button>
                )}
                {account.isActive && (
                  <button
                    className="accounts-text-button accounts-deactivate-button"
                    disabled={deactivatingId === account.id}
                    onClick={() => onDeactivate(account)}
                    type="button"
                  >
                    {deactivatingId === account.id ? "Desactivando..." : "Desactivar"}
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}