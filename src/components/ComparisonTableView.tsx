import { useState } from "react";
import type { FormEvent } from "react";
import { ChevronDown, ChevronRight, Plus, RotateCcw } from "lucide-react";
import type { ComparisonCriterion, OptionAnalysis } from "../types/decision";
import type { ComputedOptionScore } from "../utils/scoring";
import { getOptionColor } from "../utils/palette";

interface ComparisonTableViewProps {
  options: OptionAnalysis[];
  criteria: ComparisonCriterion[];
  criteriaWeights: Record<string, number>;
  scores: ComputedOptionScore[];
  onWeightChange: (criterionId: string, weight: number) => void;
  onResetWeights: () => void;
  onAddCriterion: (criterion: ComparisonCriterion) => void;
}

export function ComparisonTableView({
  options,
  criteria,
  criteriaWeights,
  scores,
  onWeightChange,
  onResetWeights,
  onAddCriterion,
}: ComparisonTableViewProps) {
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);
  const [showAddRow, setShowAddRow] = useState(false);
  const [newCritName, setNewCritName] = useState("");
  const [newCritWeight, setNewCritWeight] = useState(4);
  const [newScores, setNewScores] = useState<Record<string, number>>(() =>
    Object.fromEntries(options.map((o) => [o.id, 7]))
  );

  const highestScore = Math.max(...scores.map((s) => s.weightedCriteriaScore));
  const hasModifiedWeights = criteria.some(
    (c) => (criteriaWeights[c.id] ?? c.defaultWeight) !== c.defaultWeight
  );

  const handleAddCriterion = (e: FormEvent) => {
    e.preventDefault();
    if (!newCritName.trim()) return;
    const id = `custom-crit-${Date.now()}`;
    onAddCriterion({
      id,
      name: newCritName.trim(),
      description: "Custom decision criterion added by you.",
      defaultWeight: newCritWeight,
      cells: options.map((o) => ({
        optionId: o.id,
        score: newScores[o.id] ?? 7,
        summary: `Rated ${newScores[o.id] ?? 7}/10`,
        detail: "Manually scored criterion.",
      })),
    });
    setNewCritName("");
    setNewCritWeight(4);
    setShowAddRow(false);
  };

  return (
    <section aria-labelledby="comparison-table-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="comparison-table-heading" className="font-display text-xl font-semibold text-slate-900">
            Weighted Comparison Matrix
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Adjust criterion weights (1–5) to see how your priorities shift the leading choice. Click any row to inspect score reasoning.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {hasModifiedWeights && (
            <button
              type="button"
              onClick={onResetWeights}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset weights</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowAddRow((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-white border border-slate-200 hover:border-blue-300 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add criterion</span>
          </button>
        </div>
      </div>

      {showAddRow && (
        <form
          onSubmit={handleAddCriterion}
          className="bg-white border border-slate-200 rounded-xl p-4 space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Custom Criterion Name
              </label>
              <input
                type="text"
                value={newCritName}
                onChange={(e) => setNewCritName(e.target.value)}
                placeholder="e.g., Proximity to family, Reversibility, Monthly cashflow"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600"
                autoFocus
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Importance Weight (1–5)
              </label>
              <select
                value={newCritWeight}
                onChange={(e) => setNewCritWeight(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600 font-mono tabular-nums"
              >
                {[1, 2, 3, 4, 5].map((w) => (
                  <option key={w} value={w}>
                    Weight {w} {w === 5 ? "(Critical)" : w === 1 ? "(Low)" : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            {options.map((opt) => (
              <div key={opt.id}>
                <label className="block text-xs text-slate-600 mb-1 truncate">
                  {opt.name} score (1–10)
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={newScores[opt.id] ?? 7}
                  onChange={(e) =>
                    setNewScores((prev) => ({
                      ...prev,
                      [opt.id]: Math.max(1, Math.min(10, Number(e.target.value) || 1)),
                    }))
                  }
                  className="w-full px-3 py-1.5 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddRow(false)}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
            >
              Add to Matrix
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80">
                <th className="py-3.5 px-5 text-xs font-semibold text-slate-600 min-w-[200px]">
                  Criterion
                </th>
                <th className="py-3.5 px-4 text-xs font-semibold text-slate-600 w-36">
                  Weight
                </th>
                {options.map((opt, optIdx) => {
                  const optScore = scores.find((s) => s.optionId === opt.id);
                  const isLeader =
                    optScore &&
                    Math.abs(optScore.weightedCriteriaScore - highestScore) < 0.01;
                  const color = getOptionColor(optIdx);
                  return (
                    <th
                      key={opt.id}
                      className={`py-3.5 px-5 text-xs font-semibold min-w-[180px] ${
                        isLeader ? "text-slate-900 bg-blue-50/40" : "text-slate-900"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-xs shrink-0"
                            style={{ backgroundColor: color.hex }}
                            aria-hidden="true"
                          />
                          <span>{opt.name}</span>
                        </span>
                        {isLeader && (
                          <span className="text-[11px] font-semibold text-blue-700 whitespace-nowrap">
                            Leader
                          </span>
                        )}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200">
              {criteria.map((crit) => {
                const weight = criteriaWeights[crit.id] ?? crit.defaultWeight;
                const isExpanded = expandedRowId === crit.id;
                const bestCellScore = Math.max(...crit.cells.map((c) => c.score));

                return (
                  <FragmentRow
                    key={crit.id}
                    crit={crit}
                    weight={weight}
                    options={options}
                    isExpanded={isExpanded}
                    bestCellScore={bestCellScore}
                    onToggleExpand={() =>
                      setExpandedRowId((prev) => (prev === crit.id ? null : crit.id))
                    }
                    onWeightChange={(val) => onWeightChange(crit.id, val)}
                  />
                );
              })}
            </tbody>

            <tfoot>
              <tr className="border-t-2 border-slate-200 bg-slate-50/90">
                <td className="py-4 px-5 text-sm font-semibold text-slate-900">
                  Weighted Score
                </td>
                <td className="py-4 px-4 text-xs text-slate-500 font-mono tabular-nums">
                  Out of 10.0
                </td>
                {options.map((opt) => {
                  const optScore = scores.find((s) => s.optionId === opt.id);
                  const value = optScore ? optScore.weightedCriteriaScore : 0;
                  const isLeader = Math.abs(value - highestScore) < 0.01;
                  return (
                    <td
                      key={opt.id}
                      className={`py-4 px-5 ${isLeader ? "bg-blue-50/50" : ""}`}
                    >
                      <div className="flex items-baseline gap-2">
                        <span
                          className={`text-lg font-mono font-semibold tabular-nums ${
                            isLeader ? "text-blue-800" : "text-slate-900"
                          }`}
                        >
                          {value.toFixed(1)}
                        </span>
                        <span className="text-xs text-slate-500 font-mono tabular-nums">
                          / 10
                        </span>
                      </div>
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </section>
  );
}

interface FragmentRowProps {
  crit: ComparisonCriterion;
  weight: number;
  options: OptionAnalysis[];
  isExpanded: boolean;
  bestCellScore: number;
  onToggleExpand: () => void;
  onWeightChange: (weight: number) => void;
}

function FragmentRow({
  crit,
  weight,
  options,
  isExpanded,
  bestCellScore,
  onToggleExpand,
  onWeightChange,
}: FragmentRowProps) {
  return (
    <>
      <tr className="hover:bg-slate-50/60 transition-colors">
        <td className="py-3.5 px-5 align-top">
          <button
            type="button"
            onClick={onToggleExpand}
            className="text-left flex items-start gap-2 group w-full"
          >
            <span className="mt-0.5 text-slate-400 group-hover:text-slate-700 shrink-0">
              {isExpanded ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </span>
            <div>
              <div className="text-sm font-medium text-slate-900 group-hover:text-blue-700 transition-colors">
                {crit.name}
              </div>
              <div className="text-xs text-slate-500 mt-0.5 leading-snug">
                {crit.description}
              </div>
            </div>
          </button>
        </td>

        <td className="py-3.5 px-4 align-top">
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={0}
              max={5}
              step={1}
              value={weight}
              onChange={(e) => onWeightChange(Number(e.target.value))}
              aria-label={`Weight for ${crit.name}`}
              className="w-20 accent-blue-700 cursor-pointer"
            />
            <span className="text-xs font-mono tabular-nums font-medium text-slate-700 w-5 text-right">
              {weight}
            </span>
          </div>
          <span className="block text-[11px] text-slate-400 mt-0.5">
            {weight === 0
              ? "Ignored"
              : weight >= 4
              ? "High priority"
              : weight === 3
              ? "Balanced"
              : "Secondary"}
          </span>
        </td>

        {options.map((opt) => {
          const cell = crit.cells.find((c) => c.optionId === opt.id);
          const score = cell ? cell.score : 5;
          const isTop = score === bestCellScore;

          return (
            <td
              key={opt.id}
              onClick={onToggleExpand}
              className="py-3.5 px-5 align-top cursor-pointer"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs text-slate-700 leading-snug">
                  {cell?.summary || "—"}
                </span>
                <span
                  className={`text-sm font-mono tabular-nums shrink-0 ${
                    isTop
                      ? "font-semibold text-emerald-700"
                      : score <= 4
                      ? "font-medium text-red-700"
                      : "font-medium text-slate-800"
                  }`}
                >
                  {score}
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    isTop
                      ? "bg-emerald-600"
                      : score <= 4
                      ? "bg-red-500"
                      : "bg-slate-400"
                  }`}
                  style={{ width: `${score * 10}%` }}
                />
              </div>
            </td>
          );
        })}
      </tr>

      {isExpanded && (
        <tr className="bg-slate-50/70">
          <td colSpan={2 + options.length} className="px-5 py-4 border-t border-slate-100">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pl-6">
              {options.map((opt) => {
                const cell = crit.cells.find((c) => c.optionId === opt.id);
                return (
                  <div key={opt.id} className="space-y-1">
                    <div className="text-xs font-semibold text-slate-900">
                      {opt.name} ·{" "}
                      <span className="font-mono tabular-nums text-blue-700">
                        {cell?.score ?? 5}/10
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {cell?.detail || "No additional rationale."}
                    </p>
                  </div>
                );
              })}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
