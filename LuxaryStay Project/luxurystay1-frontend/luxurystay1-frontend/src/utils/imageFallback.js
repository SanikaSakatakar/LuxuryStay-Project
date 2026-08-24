// Shared fallback for hotel/room images that fail to load (broken seed URL,
// deleted upload, offline network, etc.) — a self-contained inline SVG data
// URI, so it never depends on the network itself and can never 404.
export const FALLBACK_IMAGE =
  "data:image/svg+xml;charset=UTF-8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
      <rect width="800" height="600" fill="#1f2937"/>
      <g fill="none" stroke="#d4af37" stroke-width="3" opacity="0.7">
        <rect x="300" y="220" width="200" height="160" rx="8"/>
        <path d="M300 260 L400 190 L500 260" />
        <rect x="360" y="300" width="30" height="80"/>
        <rect x="330" y="240" width="24" height="24"/>
        <rect x="446" y="240" width="24" height="24"/>
      </g>
      <text x="400" y="430" font-family="Arial, sans-serif" font-size="20" fill="#9ca3af" text-anchor="middle">
        Image unavailable
      </text>
    </svg>`
  );

// Attach to an <img>'s onError to swap in the fallback and stop retry loops
// (guards against the fallback itself somehow erroring again).
export function handleImageError(e) {
  if (e.target.src !== FALLBACK_IMAGE) {
    e.target.onerror = null;
    e.target.src = FALLBACK_IMAGE;
  }
}
