import api from "./api";

export async function getAnalyticsSummary() {
  const { data } = await api.get("/admin/analytics/summary");
  return data;
}

export async function getMonthlyRevenue() {
  const { data } = await api.get("/admin/analytics/revenue/monthly");
  return data;
}

export async function getYearlyRevenue() {
  const { data } = await api.get("/admin/analytics/revenue/yearly");
  return data;
}

export async function getMostBookedHotels() {
  const { data } = await api.get("/admin/analytics/hotels/most-booked");
  return data;
}

export async function getLeastBookedHotels() {
  const { data } = await api.get("/admin/analytics/hotels/least-booked");
  return data;
}

export async function getRecentBookingsAdmin() {
  const { data } = await api.get("/admin/analytics/bookings/recent");
  return data;
}
