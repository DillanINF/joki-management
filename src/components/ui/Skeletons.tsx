export function PageSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-2">
          <div className="h-4 w-36 rounded bg-slate-200" />
          <div className="h-7 w-56 rounded bg-slate-200" />
        </div>
        <div className="h-9 w-40 rounded-lg bg-slate-200" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="h-4 w-28 rounded bg-slate-200" />
              <div className="h-8 w-8 rounded-lg bg-slate-100" />
            </div>
            <div className="h-7 w-36 rounded bg-slate-200" />
            <div className="h-3 w-24 rounded bg-slate-100" />
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-4">
        <div className="h-5 w-44 rounded bg-slate-200" />
        <div className="h-60 w-full rounded-lg bg-slate-100" />
      </div>
    </div>
  );
}
