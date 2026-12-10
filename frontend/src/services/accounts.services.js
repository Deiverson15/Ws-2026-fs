import api from "../config/axios.config";

export async function getAccounts() {
  const { data } = await api.get("/accounts/list");
  return data;
}

export async function createAccount(account) {
  const { data } = await api.post("/accounts", account);
  return data;
}

export async function updateAccount(id, account) {
  const { data } = await api.put(`/accounts/${id}`, account);
  return data;
}

export async function activateAccount(id) {
  const { data } = await api.put(`/accounts/${id}/activate`);
  return data;
}

export async function deactivateAccount(id) {
  const { data } = await api.put(`/accounts/${id}/deactivate`);
  return data;
}

export async function restorePassword(email) {
  const { data } = await api.post("/accounts/restore-password", { email });
  return data;
}
