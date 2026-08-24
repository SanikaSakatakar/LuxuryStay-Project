import api from "./api";

export async function getProfile() {
  const { data } = await api.get("/users/me");
  return data;
}

export async function updateProfile(payload) {
  const { data } = await api.put("/users/me", payload);
  return data;
}

export async function changePassword({ current, next }) {
  const { data } = await api.post("/auth/change-password", {
    currentPassword: current,
    newPassword: next,
  });
  return data;
}

export async function forgotPassword(email) {
  const { data } = await api.post("/auth/forgot-password", { email });
  return data;
}

export async function resetPassword(token, newPassword) {
  const { data } = await api.post("/auth/reset-password", { token, newPassword });
  return data;
}

export async function getAllUsers() {
  const { data } = await api.get("/users");
  return data;
}

export async function deleteUser(id) {
  await api.delete(`/users/${id}`);
  return { success: true };
}

export async function blockUser(id) {
  const { data } = await api.put(`/users/${id}/block`);
  return data;
}

export async function unblockUser(id) {
  const { data } = await api.put(`/users/${id}/unblock`);
  return data;
}

export async function changeUserRole(id, role) {
  const { data } = await api.put(`/users/${id}/role`, { role });
  return data;
}
