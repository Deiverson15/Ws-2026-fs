import axios from "axios";
import { useCallback, useEffect, useState } from "react";
import AccountsForm from "../components/accounts/AccountsForm";
import AccountsList from "../components/accounts/AccountsList";
import {
  activateAccount,
  createAccount,
  deactivateAccount,
  getAccounts,
  updateAccount,
} from "../services/accounts.services";
import "./AccountManager.css";

function getErrorMessage(error, fallback) {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string") {
      return message;
    }
  }

  return error instanceof Error ? error.message : fallback;
}

export default function AccountManager() {
  const [accounts, setAccounts] = useState([]);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [activatingId, setActivatingId] = useState(null);
  const [deactivatingId, setDeactivatingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadAccounts = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const data = await getAccounts();
      if (!Array.isArray(data)) {
        throw new Error("La respuesta de cuentas tiene un formato inválido.");
      }
      setAccounts(data);
    } catch (loadError) {
      setError(getErrorMessage(loadError, "No se pudieron cargar las cuentas."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  async function handleSave(accountData) {
    setIsSaving(true);
    setError("");
    setNotice("");

    try {
      if (selectedAccount) {
        const { account } = await updateAccount(selectedAccount.id, accountData);
        setAccounts((currentAccounts) =>
          currentAccounts.map((item) => item.id === account.id ? account : item),
        );
        setNotice("Los cambios de la cuenta se guardaron correctamente.");
      } else {
        const { account } = await createAccount(accountData);
        setAccounts((currentAccounts) => [account, ...currentAccounts]);
        setNotice("La cuenta se creó correctamente y está pendiente de activación.");
      }

      setSelectedAccount(null);
    } catch (saveError) {
      const createdAccount = axios.isAxiosError(saveError)
        ? saveError.response?.data?.account
        : null;
      if (createdAccount) {
        setAccounts((currentAccounts) => [createdAccount, ...currentAccounts]);
      }
      setError(getErrorMessage(saveError, "No se pudo guardar la cuenta."));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleActivate(account) {
    setActivatingId(account.id);
    setError("");
    setNotice("");

    try {
      const { account: activatedAccount } = await activateAccount(account.id);
      setAccounts((currentAccounts) =>
        currentAccounts.map((item) =>
          item.id === activatedAccount.id ? activatedAccount : item,
        ),
      );
      setNotice(`La cuenta de ${account.username} se activó correctamente.`);
    } catch (activationError) {
      setError(getErrorMessage(activationError, "No se pudo activar la cuenta."));
    } finally {
      setActivatingId(null);
    }
  }

  async function handleDeactivate(account) {
    if (!window.confirm(`¿Desactivar la cuenta de ${account.username}?`)) {
      return;
    }

    setDeactivatingId(account.id);
    setError("");
    setNotice("");

    try {
      const { account: deactivatedAccount } = await deactivateAccount(account.id);
      setAccounts((currentAccounts) =>
        currentAccounts.map((item) =>
          item.id === deactivatedAccount.id ? deactivatedAccount : item,
        ),
      );
      setNotice(`La cuenta de ${account.username} se desactivó correctamente.`);
    } catch (deactivationError) {
      setError(getErrorMessage(deactivationError, "No se pudo desactivar la cuenta."));
    } finally {
      setDeactivatingId(null);
    }
  }

  return (
    <section aria-labelledby="accounts-title" className="accounts-view">
      <header className="accounts-page-heading">
        <div>
          <p className="accounts-eyebrow">CONFIGURACIÓN / USUARIOS</p>
          <h2 id="accounts-title">Cuentas de usuario</h2>
          <p>Administra los accesos, perfiles y roles de tu equipo.</p>
        </div>
        <span className="accounts-total">
          {accounts.length} {accounts.length === 1 ? "cuenta" : "cuentas"}
        </span>
      </header>

      {error && <p className="accounts-feedback accounts-feedback-error" role="alert">{error}</p>}
      {notice && <p className="accounts-feedback accounts-feedback-success" role="status">{notice}</p>}

      <AccountsForm
        account={selectedAccount}
        isSaving={isSaving}
        onCancel={() => {
          setSelectedAccount(null);
          setError("");
          setNotice("");
        }}
        onSubmit={handleSave}
      />

      <section aria-labelledby="accounts-list-title" className="accounts-list-card">
        <div className="accounts-list-heading">
          <div>
            <h3 id="accounts-list-title">Listado de cuentas</h3>
            <p>Consulta el estado y los datos de acceso registrados.</p>
          </div>
          <button
            className="accounts-button accounts-button-secondary"
            disabled={isLoading}
            onClick={loadAccounts}
            type="button"
          >
            {isLoading ? "Actualizando..." : "Actualizar lista"}
          </button>
        </div>

        {isLoading ? (
          <p className="accounts-loading" role="status">Cargando cuentas...</p>
        ) : error && accounts.length === 0 ? (
          <p className="accounts-loading">No se pudo mostrar el listado.</p>
        ) : (
          <AccountsList
            accounts={accounts}
            activatingId={activatingId}
            deactivatingId={deactivatingId}
            onActivate={handleActivate}
            onDeactivate={handleDeactivate}
            onEdit={(account) => {
              setSelectedAccount(account);
              setError("");
              setNotice("");
            }}
          />
        )}
      </section>
    </section>
  );
}