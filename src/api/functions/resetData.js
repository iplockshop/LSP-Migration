import { api } from "@/api/apiClient";

export async function resetData() {
  return api.post("/admin/reset");
}
