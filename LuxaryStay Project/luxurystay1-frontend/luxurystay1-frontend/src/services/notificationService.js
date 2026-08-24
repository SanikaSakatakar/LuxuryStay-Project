import api from "./api";

export async function getMyNotifications() {
  const { data } = await api.get("/notifications");
  return data;
}

export async function getUnreadCount() {
  const { data } = await api.get("/notifications/unread-count");
  return data.count;
}

export async function markNotificationRead(id) {
  await api.put(`/notifications/${id}/read`);
}

export async function markAllNotificationsRead() {
  await api.put("/notifications/read-all");
}

// ADMIN: every notification ever sent, across every user.
export async function getAllNotificationsAdmin() {
  const { data } = await api.get("/notifications/admin/all");
  return data;
}

// ADMIN: send one notification to every registered user at once.
export async function broadcastNotification({ title, message, type }) {
  const { data } = await api.post("/notifications/admin/broadcast", { title, message, type });
  return data;
}
