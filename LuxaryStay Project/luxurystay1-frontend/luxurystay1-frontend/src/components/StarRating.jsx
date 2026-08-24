import { FaStar, FaStarHalfAlt, FaRegStar } from "react-icons/fa";

export default function StarRating({ rating = 0, size = "text-sm" }) {
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;
  const empty = 5 - full - (half ? 1 : 0);

  return (
    <span className={`inline-flex items-center gap-0.5 text-amber-400 ${size}`}>
      {Array.from({ length: full }).map((_, i) => <FaStar key={"f" + i} />)}
      {half && <FaStarHalfAlt />}
      {Array.from({ length: empty }).map((_, i) => <FaRegStar key={"e" + i} />)}
    </span>
  );
}
