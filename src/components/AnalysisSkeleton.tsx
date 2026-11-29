export function AnalysisSkeleton() {
  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8 animate-pulse" aria-label="Analyzing decision">
      <div className="space-y-3 border-b border-slate-200 pb-6">
        <div className="h-3.5 w-32 bg-slate-200 rounded" />
        <div className="h-8 w-2/3 bg-slate-200 rounded" />
        <div className="h-4 w-1/2 bg-slate-100 rounded" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="h-4 w-24 bg-slate-200 rounded" />
            <div className="h-6 w-3/4 bg-slate-200 rounded" />
            <div className="h-3.5 w-full bg-slate-100 rounded" />
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="h-5 w-48 bg-slate-200 rounded" />
        {[1, 2, 3, 4].map((row) => (
          <div key={row} className="h-11 w-full bg-slate-100 rounded" />
        ))}
      </div>
    </div>
  );
}
