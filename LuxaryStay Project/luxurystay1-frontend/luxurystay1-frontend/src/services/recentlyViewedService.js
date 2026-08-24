const KEY = "ls_recently_viewed";
const MAX = 8;

// Client-side only — no backend needed, works instantly per browser.
export function recordView(hotelId) {
  try {
    const ids = getRecentIds().filter((id) => id !== hotelId);
    ids.unshift(hotelId);
    localStorage.setItem(KEY, JSON.stringify(ids.slice(0, MAX)));
  } catch {
    /* localStorage unavailable — silently skip */
  }
}

export function getRecentIds() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}
