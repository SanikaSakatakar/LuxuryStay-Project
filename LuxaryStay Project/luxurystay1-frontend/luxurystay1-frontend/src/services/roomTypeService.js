import api from "./api";
import { resolveUploadUrl } from "./uploadService";

const toArray = (s) => (s ? s.split(",").map((a) => a.trim()).filter(Boolean) : []);
const toCsv = (v) => (Array.isArray(v) ? v.join(",") : v || "");

// Same fix as hotelService: imageUrls uploaded via /api/uploads/image are
// stored as relative paths and must be resolved to the backend origin
// before being used in an <img src>, or they 404 against the frontend origin.
const normalize = (rt) => ({
  ...rt,
  amenities: toArray(rt.amenities),
  images: toArray(rt.imageUrls).map(resolveUploadUrl),
});

export async function getRoomTypesForHotel(hotelId) {
  const { data } = await api.get(`/room-types/hotel/${hotelId}`);
  return data.map(normalize);
}

export async function getAllRoomTypes() {
  const { data } = await api.get("/room-types");
  return data.map(normalize);
}

export async function createRoomType(hotelId, payload) {
  const { data } = await api.post("/room-types", {
    ...payload,
    amenities: toCsv(payload.amenities),
    imageUrls: toCsv(payload.images),
    hotel: { id: hotelId },
  });
  return normalize(data);
}

export async function updateRoomType(id, payload) {
  const { data } = await api.put(`/room-types/${id}`, {
    ...payload,
    amenities: toCsv(payload.amenities),
    imageUrls: toCsv(payload.images),
  });
  return normalize(data);
}

export async function deleteRoomType(id) {
  await api.delete(`/room-types/${id}`);
  return { success: true };
}

export async function getRoomTypeById(id) {
  const { data } = await api.get(`/room-types/${id}`);
  return normalize(data);
}
