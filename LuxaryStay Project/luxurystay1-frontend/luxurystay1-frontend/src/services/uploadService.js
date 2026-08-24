import api from "./api";

// Real multipart upload — hits /api/uploads/image on the backend, which
// writes the file to disk and returns a URL you can store directly on a
// hotel/room type/review (e.g. as imageUrl or in imageUrls).
export async function uploadImage(file) {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await api.post("/uploads/image", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data.url; // relative path e.g. /uploads/xxxx.jpg
}

export async function uploadImages(files) {
  const formData = new FormData();
  files.forEach((f) => formData.append("files", f));
  const { data } = await api.post("/uploads/images", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data.urls;
}

// Uploaded files are served relative to the API origin, not the frontend
// origin — resolve /uploads/xxx.jpg into a full URL the <img> tag can load.
// Handles every shape real hotel data has actually been seen to contain:
//   - null / "" / undefined              -> returned as-is (caller's <img>
//                                            gets no src, so no broken-icon
//                                            flash before onError fallback)
//   - "https://..." / "http://..."       -> already absolute, used as-is
//   - "/uploads/x.jpg" or "/hotel-images/x.svg"  -> prefixed with the
//                                            backend origin
//   - "uploads/x.jpg" (no leading slash) -> same, but a naive string
//                                            concat here used to produce
//                                            "http://localhost:8080uploads/x.jpg"
//                                            (missing slash) -> guaranteed
//                                            404. Normalized below instead.
export function resolveUploadUrl(path) {
  if (!path) return path;
  const trimmed = path.trim();
  if (!trimmed) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const apiBase = api.defaults.baseURL?.replace(/\/api\/?$/, "") || "";
  const normalizedPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return apiBase + normalizedPath;
}
