import api from "./api";

export async function getAllCoupons() {
  const { data } = await api.get("/coupons");
  return data;
}

export async function createCoupon(payload) {
  const { data } = await api.post("/coupons", payload);
  return data;
}

export async function updateCoupon(id, payload) {
  const { data } = await api.put(`/coupons/${id}`, payload);
  return data;
}

export async function deleteCoupon(id) {
  await api.delete(`/coupons/${id}`);
  return { success: true };
}

export async function applyCoupon(code, bookingAmount) {
  const { data } = await api.post("/coupons/apply", { code, bookingAmount });
  return data;
}
