import api from "../config/axios.config";

export async function updatePassword({ currentPassword, newPassword }) {
  const { data } = await api.post("/auth/update-password", {
    currentPassword,
    newPassword,
  });
  return data;
}

export async function updateEmail({ currentEmail, newEmail, currentPassword }) {
  const { data } = await api.post("/auth/update-email", {
    currentEmail,
    newEmail,
    currentPassword,
  });
  return data;
}
