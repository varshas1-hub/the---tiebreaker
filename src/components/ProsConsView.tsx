import { useState } from "react";
import type { FormEvent } from "react";
import { Check, Eye, EyeOff, Plus, Star, ThumbsDown, ThumbsUp } from "lucide-react";
import type { ImpactLevel, OptionAnalysis, ProConPoint } from "../types/decision";
import { getOptionColor } from "../utils/palette";

interface ProsConsViewProps {
  options: OptionAnalysis[];
  pinnedPointIds: string[];
  dismissedPointIds: string[];
  onTogglePin: (pointId: string) => void;
  onToggleDismiss: (pointId: string) => void;
  onAddCustomPoint: (
    optionId: string,
    kind: "pros" | "cons",
    point: Omit<ProConPoint, "id">
  ) => void;
}

const IMPACT_LABEL: Record<ImpactLevel, string> = {
  high: "High impact",
  medium: "Medium impact",
  low: "Low impact",
};

const IMPACT_COLOR: Record<ImpactLevel, string> = {
  high: "text-slate-900 font-semibold",
  medium: "text-slate-600",
  low: "text-slate-500",
};

export function ProsConsView({
  options,
  pinnedPointIds,
  dismissedPointIds,
  onTogglePin,
  onToggleDismiss,
  onAddCustomPoint,
}: ProsConsViewProps) {
  const [filterMode, setFilterMode] = useState<"all" | "high" | "pinned">("all");
  const [showDismissed, setShowDismissed] = useState(false);
  const [addingFor, setAddingFor] = useState<{ optionId: string; kind: "pros" | "cons" } | null>(null);
  const [newText, setNewText] = useState("");
  const [newCategory, setNewCategory] = useState("Personal Priority");
  const [newImpact, setNewImpact] = useState<ImpactLevel>("high");

  const pinnedSet = new Set(pinnedPointIds);
  const dismissedSet = new Set(dismissedPointIds);

  const filterPoints = (points: ProConPoint[]) => {
    return points.filter((p) => {
      if (!showDismissed && dismissedSet.has(p.id)) return false;
      if (filterMode === "high" && p.impact !== "high") return false;
      if (filterMode === "pinned" && !pinnedSet.has(p.id)) return false;
      return true;
    });
  };

  const handleAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!addingFor || !newText.trim()) return;
    onAddCustomPoint(addingFor.optionId, addingFor.kind, {
      text: newText.trim(),
      category: newCategory.trim() || "Custom",
      impact: newImpact,
      explanation: "Added manually to reflect your own decision priority.",
    });
    setNewText("");
    setAddingFor(null);
  };

  const gridColsClass =
    options.length === 2
      ? "grid-cols-1 lg:grid-cols-2"
      : options.length === 3
      ? "grid-cols-1 lg:grid-cols-3"
      : "grid-cols-1 lg:grid-cols-2";

  return (
    <section aria-labelledby="pros-cons-heading" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="pros-cons-heading" className="font-display text-xl font-semibold text-slate-900">
            Pros &amp; Cons Ledger
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Star arguments that carry extra weight for you, or mute points that do not apply.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: "all", label: "All Points" },
                { id: "high", label: "High Impact" },
                { id: "pinned", label: "Prioritized" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterMode(f.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  filterMode === f.id
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {dismissedPointIds.length > 0 && (
            <button
              type="button"
              onClick={() => setShowDismissed((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg whitespace-nowrap"
            >
              {showDismissed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>
                {showDismissed ? "Hide muted" : `Show muted (${dismissedPointIds.length})`}
              </span>
            </button>
          )}
        </div>
      </div>

      <div className={`grid gap-6 ${gridColsClass}`}>
        {options.map((option, optIdx) => {
          const visiblePros = filterPoints(option.pros);
          const visibleCons = filterPoints(option.cons);
          const color = getOptionColor(optIdx);

          return (
            <div
              key={option.id}
              className="bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden"
            >
              <div className="h-1 w-full" style={{ backgroundColor: color.hex }} />
              <div className={`px-6 py-5 border-b border-slate-200 ${color.bgSoftClass}`}>
                <h3 className="text-base font-semibold text-slate-900">{option.name}</h3>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">{option.tagline}</p>
                <p className="mt-2 text-xs text-slate-500">
                  <span className="font-medium text-slate-700">Best if:</span> {option.bestFor}
                </p>
              </div>

              <div className="p-6 space-y-6 flex-1">
                {/* Pros section */}
                <div>
                  <div className="flex items-center justify-between pb-2.5 border-b border-slate-200">
                    <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
                      <ThumbsUp className="w-4 h-4 text-emerald-700" />
                      <span>Pros</span>
                      <span className="text-xs font-mono tabular-nums text-slate-500 font-normal">
                        ({visiblePros.length})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setAddingFor({ optionId: option.id, kind: "pros" })
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-blue-700 whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add pro</span>
                    </button>
                  </div>

                  {addingFor?.optionId === option.id && addingFor.kind === "pros" && (
                    <form
                      onSubmit={handleAddSubmit}
                      className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5"
                    >
                      <input
                        type="text"
                        value={newText}
                        onChange={(e) => setNewText(e.target.value)}
                        placeholder="Add your own advantage..."
                        className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-blue-600"
                        autoFocus
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={newCategory}
                            onChange={(e) => setNewCategory(e.target.value)}
                            placeholder="Category"
                            className="w-28 px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-md"
                          />
                          <select
                            value={newImpact}
                            onChange={(e) => setNewImpact(e.target.value as ImpactLevel)}
                            className="px-2 py-1 text-xs bg-white border border-slate-200 rounded-md"
                          >
                            <option value="high">High impact</option>
                            <option value="medium">Medium impact</option>
                            <option value="low">Low impact</option>
                          </select>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setAddingFor(null)}
                            className="px-2.5 py-1 text-xs text-slate-600 hover:text-slate-900"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800"
                          >
                            <Check className="w-3 h-3" />
                            <span>Save</span>
                          </button>
                        </div>
                      </div>
                    </form>
                  )}

                  {visiblePros.length === 0 ? (
                    <p className="py-4 text-xs text-slate-500">
                      No advantages match the active filter.
                    </p>
                  ) : (
                    <ul className="divide-y divide-slate-100">
                      {visiblePros.map((point) => {
                        const isPinned = pinnedSet.has(point.id);
                        const isDismissed = dismissedSet.has(point.id);

                        return (
                          <li
                            key={point.id}
                            className={`py-3.5 transition-opacity ${
                              isDismissed ? "opacity-45" : ""
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0 flex-1">
                                <p
                                  className={`text-sm font-medium text-slate-900 leading-snug ${
                                    isDismissed ? "line-through" : ""
                                  }`}
                                >
                                  {point.text}
                                </p>
                                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                                  <span>{point.category}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className={IMPACT_COLOR[point.impact]}>
                                    {IMPACT_LABEL[point.impact]}
                                  </span>
                                  {isPinned && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="text-blue-700 font-medium">
                                        Prioritized
                                      </span>
                                    </>
                                  )}
                                </div>
                                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                                  {point.explanation}
                                </p>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => onTogglePin(point.id)}
                                  title={isPinned ? "Remove priority" : "Mark as high priority"}
                                  aria-label={isPinned ? "Remove priority" : "Mark as high priority"}
                                  className={`p-1.5 rounded-md transition-colors ${
                                    isPinned
                                      ? "text-amber-600 bg-amber-50"
                                      : "text-slate-400 hover:text-amber-600 hover:bg-slate-50"
                                  }`}
                                >
                                  <Star
                                    className="w-3.5 h-3.5"
                                    fill={isPinned ? "currentColor" : "none"}
                                  />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onToggleDismiss(point.id)}
                                  title={isDismissed ? "Restore point" : "Mute point"}
                                  aria-label={isDismissed ? "Restore point" : "Mute point"}
                                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-50 rounded-md transition-colors"
                                >
                                  {isDismissed ? (
                                    <Eye className="w-3.5 h-3.5" />
                                  ) : (
                                    <EyeOff className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                {/* Cons section */}
                <div>
                  <div className="flex items-center justify-between pb-2.5 border-b border-slate-200">
                    <div className="flex items-center gap-2 text-sm font-semibold text-red-800">
                      <ThumbsDown className="w-4 h-4 text-red-700" />
                      <span>Cons</span>
                      <span className="text-xs font-mono tabular-nums text-slate-500 font-normal">
                        ({visibleCons.length})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setAddingFor({ optionId: option.id, kind: "cons" })
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-blue-700 whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add con</span>
                    </button>
                  </div>

                  {addingFor?.optionId === option.id && addingFor.kind === "cons" && (
                    <form
                      onSubmit={handleAddSubmit}
                      className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5"
                    >
                      <input
                        type="text"
                        value={newText}
                        onChange={(e) => setNewText(e.target.value)}
                        placeholder="Add your own risk or downside..."
                        className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-blue-600"
                        autoFocus
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={newCategory}
                            onChange={(e) => setNewCategory(e.target.value)}
                            placeholder="Category"
                            className="w-28 px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-md"
                          />
                          <select
                            value={newImpact}
                            onChange={(e) => setNewImpact(e.target.value as ImpactLevel)}
                            className="px-2 py-1 text-xs bg-white border border-slate-200 rounded-md"
                          >
                            <option value="high">High impact</option>
                            <option value="medium">Medium impact</option>
                            <option value="low">Low impact</option>
                          </select>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setAddingFor(null)}
                            className="px-2.5 py-1 text-xs text-slate-600 hover:text-slate-900"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800"
                          >
                            <Check className="w-3 h-3" />
                            <span>Save</span>
                          </button>
                        </div>
                      </div>
                    </form>
                  )}

                  {visibleCons.length === 0 ? (
                    <p className="py-4 text-xs text-slate-500">
                      No drawbacks match the active filter.
                    </p>
                  ) : (
                    <ul className="divide-y divide-slate-100">
                      {visibleCons.map((point) => {
                        const isPinned = pinnedSet.has(point.id);
                        const isDismissed = dismissedSet.has(point.id);

                        return (
                          <li
                            key={point.id}
                            className={`py-3.5 transition-opacity ${
                              isDismissed ? "opacity-45" : ""
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0 flex-1">
                                <p
                                  className={`text-sm font-medium text-slate-900 leading-snug ${
                                    isDismissed ? "line-through" : ""
                                  }`}
                                >
                                  {point.text}
                                </p>
                                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                                  <span>{point.category}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className={IMPACT_COLOR[point.impact]}>
                                    {IMPACT_LABEL[point.impact]}
                                  </span>
                                  {isPinned && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="text-red-700 font-medium">
                                        Critical concern
                                      </span>
                                    </>
                                  )}
                                </div>
                                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                                  {point.explanation}
                                </p>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => onTogglePin(point.id)}
                                  title={isPinned ? "Remove critical flag" : "Mark as critical concern"}
                                  aria-label={isPinned ? "Remove critical flag" : "Mark as critical concern"}
                                  className={`p-1.5 rounded-md transition-colors ${
                                    isPinned
                                      ? "text-red-600 bg-red-50"
                                      : "text-slate-400 hover:text-red-600 hover:bg-slate-50"
                                  }`}
                                >
                                  <Star
                                    className="w-3.5 h-3.5"
                                    fill={isPinned ? "currentColor" : "none"}
                                  />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onToggleDismiss(point.id)}
                                  title={isDismissed ? "Restore point" : "Mute point"}
                                  aria-label={isDismissed ? "Restore point" : "Mute point"}
                                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-50 rounded-md transition-colors"
                                >
                                  {isDismissed ? (
                                    <Eye className="w-3.5 h-3.5" />
                                  ) : (
                                    <EyeOff className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
