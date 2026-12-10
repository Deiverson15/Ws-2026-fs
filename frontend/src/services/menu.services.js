import api from "../config/axios.config";

export async function getMenu() {
  const { data } = await api.get("/menu");
  return data.menu;
}

