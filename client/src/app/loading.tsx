export default function Loading() {
  return (
    <div
      role="status"
      className="flex min-h-[60dvh] items-center justify-center gap-3 text-sm text-foreground/70"
    >
      <span
        className="size-5 animate-spin rounded-full border-2 border-primary/20 border-t-primary"
        aria-hidden="true"
      />
      Loading your space…
    </div>
  );
}
