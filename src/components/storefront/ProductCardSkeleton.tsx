export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      <div className="aspect-3/4 w-full animate-pulse bg-muted" />
      <div className="h-3 w-1/2 animate-pulse bg-muted" />
      <div className="h-4 w-3/4 animate-pulse bg-muted" />
      <div className="h-4 w-1/3 animate-pulse bg-muted" />
    </div>
  );
}
