import { useState } from "react";
import { Plus, Search, Trash2, X } from "lucide-react";
import type { SavedDecisionRecord } from "../types/decision";

interface DecisionSidebarProps {
  records: SavedDecisionRecord[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNewDecision: () => void;
  onDelete: (id: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function DecisionSidebar({
  records,
  activeId,
  onSelect,
  onNewDecision,
  onDelete,
  mobileOpen,
  onCloseMobile,
}: DecisionSidebarProps) {
  const [query, setQuery] = useState("");

  const filtered = records.filter((r) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      r.analysis.decisionTitle.toLowerCase().includes(q) ||
      r.analysis.decisionType.toLowerCase().includes(q) ||
      r.analysis.options.some((o) => o.name.toLowerCase().includes(q))
    );
  });

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      <div className="flex items-center justify-between px-4 py-4 border-b border-slate-200">
        <span className="text-xs font-semibold tracking-wide text-slate-500">
          Saved Decisions
        </span>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
          aria-label="Close sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-3 border-b border-slate-100 space-y-2.5">
        <button
          type="button"
          onClick={() => {
            onNewDecision();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>New Decision</span>
        </button>

        {records.length > 0 && (
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter history..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white transition-colors"
            />
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-2">
        {records.length === 0 ? (
          <div className="px-3 py-8 text-center">
            <p className="text-xs leading-relaxed text-slate-500">
              Your analyzed decisions are saved here locally so you can revisit weights and trade-offs anytime.
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-3 py-6 text-center">
            <p className="text-xs text-slate-500">No matching decisions.</p>
          </div>
        ) : (
          <ul className="space-y-1">
            {filtered.map((rec) => {
              const isActive = rec.analysis.id === activeId;
              const dateLabel = new Date(rec.updatedAt).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
              });

              return (
                <li key={rec.analysis.id} className="group relative">
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(rec.analysis.id);
                      onCloseMobile();
                    }}
                    className={`w-full text-left px-3 py-2.5 pr-8 rounded-lg transition-colors ${
                      isActive
                        ? "bg-slate-100 text-slate-900"
                        : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <p className="text-sm font-medium leading-snug line-clamp-2">
                      {rec.analysis.decisionTitle}
                    </p>
                    <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                      <span className="truncate max-w-[110px]">{rec.analysis.decisionType}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums shrink-0">{dateLabel}</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(rec.analysis.id);
                    }}
                    title="Delete saved decision"
                    aria-label={`Delete ${rec.analysis.decisionTitle}`}
                    className="opacity-0 group-hover:opacity-100 focus:opacity-100 absolute right-2 top-3 p-1 text-slate-400 hover:text-red-600 rounded transition-opacity"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 h-[calc(100vh-65px)] sticky top-[65px]">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] h-full bg-white shadow-xl z-10">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
