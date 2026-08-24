export function HotelCardSkeleton() {
  return (
    <div className="rounded-3xl overflow-hidden bg-white/5 border border-white/10 animate-pulse">
      <div className="h-56 bg-white/10" />
      <div className="p-5 space-y-3">
        <div className="h-5 bg-white/10 rounded w-3/4" />
        <div className="h-4 bg-white/10 rounded w-1/2" />
        <div className="h-4 bg-white/10 rounded w-1/3" />
        <div className="h-10 bg-white/10 rounded-xl mt-4" />
      </div>
    </div>
  );
}

export function RowSkeleton() {
  return <div className="h-16 bg-white/5 rounded-xl animate-pulse w-full" />;
}
